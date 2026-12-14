import * as cdk from 'aws-cdk-lib';
import * as acm from 'aws-cdk-lib/aws-certificatemanager';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as route53 from 'aws-cdk-lib/aws-route53';
import * as targets from 'aws-cdk-lib/aws-route53-targets';
import * as s3 from 'aws-cdk-lib/aws-s3';
import { Construct } from 'constructs';
import { createViewerRequestFunctionCode } from './viewerRequestSource.ts';
import type {
  CanaryRoutingConfig,
  PreviewAccessControlConfig,
} from './viewerRequestSource.ts';

export interface CustomDomainConfig {
  /** Fully qualified domain name for the SPA (e.g. `app.example.com`). */
  readonly domainName: string;
  /** Route 53 hosted zone ID owning `zoneName`. */
  readonly hostedZoneId: string;
  /** Route 53 hosted zone name (e.g. `example.com`). */
  readonly zoneName: string;
  /**
   * Optional existing ACM certificate ARN in `us-east-1`.
   * If omitted, a DNS-validated certificate is provisioned in the hosted zone.
   */
  readonly certificateArn?: string;
}

export interface BuildOnceSpaConstructProps {
  /** Logical application name used in resource naming and outputs. */
  readonly appName: string;
  /** Deployment stage identifier (e.g. `dev`, `stg`, `prd`). */
  readonly environment: string;
  /** S3 prefix for ephemeral PR previews. Defaults to `'previews'`. */
  readonly previewPrefix?: string;
  /** S3 prefix for immutable pinned releases. Defaults to `'releases'`. */
  readonly releasePrefix?: string;
  /** Days before objects under `previewPrefix/` automatically expire. Defaults to `14`. */
  readonly previewRetentionDays?: number;
  /** Days before superseded S3 object versions expire. Defaults to `90`. */
  readonly noncurrentVersionExpirationDays?: number;
  /** S3 bucket removal policy. Defaults to `RETAIN` in `prd` and `DESTROY` otherwise. */
  readonly removalPolicy?: cdk.RemovalPolicy;
  /** Optional Route 53 + ACM custom domain configuration. */
  readonly domain?: CustomDomainConfig;
  /** CloudFront price class. Defaults to `PRICE_CLASS_100`. */
  readonly priceClass?: cloudfront.PriceClass;
  /** Optional internal-only access gating applied strictly to `/<previewPrefix>/*`. */
  readonly previewAccessControl?: PreviewAccessControlConfig;
  /** Optional progressive canary routing (`0..100%`) applied to root `/` traffic. */
  readonly canary?: CanaryRoutingConfig;
}

/**
 * Reusable AWS CDK v2 L3 construct for Build-Once, Deploy-Anywhere SPAs:
 * - Private, versioned S3 bucket (OAC-only access, SSL enforced)
 * - Automatic 14-day S3 lifecycle cleanup for ephemeral `previews/` deployments
 * - CloudFront Function (JS 2.0) for subpath-aware SPA deep-link routing
 * - Split CDN cache policies: long-lived immutable asset caching vs. short-TTL HTML/manifest
 * - Optional Route 53 A/AAAA alias + ACM TLS certificate
 */
export class BuildOnceSpaConstruct extends Construct {
  public readonly bucket: s3.Bucket;
  public readonly distribution: cloudfront.Distribution;
  public readonly viewerRequestFunction: cloudfront.Function;
  public readonly siteUrl: string;

  constructor(scope: Construct, id: string, props: BuildOnceSpaConstructProps) {
    super(scope, id);

    const previewPrefix = (props.previewPrefix ?? 'previews').replace(
      /^\/+|\/+$/g,
      '',
    );
    const releasePrefix = (props.releasePrefix ?? 'releases').replace(
      /^\/+|\/+$/g,
      '',
    );
    const previewRetentionDays = props.previewRetentionDays ?? 14;
    const noncurrentVersionExpirationDays =
      props.noncurrentVersionExpirationDays ?? 90;
    const isProduction =
      props.environment.toLowerCase() === 'prd' ||
      props.environment.toLowerCase() === 'prod' ||
      props.environment.toLowerCase() === 'production';

    const removalPolicy =
      props.removalPolicy ??
      (isProduction ? cdk.RemovalPolicy.RETAIN : cdk.RemovalPolicy.DESTROY);

    this.bucket = new s3.Bucket(this, 'SpaArtifactsBucket', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      versioned: true,
      removalPolicy,
      autoDeleteObjects: removalPolicy === cdk.RemovalPolicy.DESTROY,
      lifecycleRules: [
        {
          id: 'ExpireEphemeralPrPreviews',
          prefix: `${previewPrefix}/`,
          expiration: cdk.Duration.days(previewRetentionDays),
          noncurrentVersionExpiration: cdk.Duration.days(previewRetentionDays),
          abortIncompleteMultipartUploadAfter: cdk.Duration.days(1),
        },
        {
          id: 'ExpireOldNoncurrentVersions',
          noncurrentVersionExpiration: cdk.Duration.days(
            noncurrentVersionExpirationDays,
          ),
          abortIncompleteMultipartUploadAfter: cdk.Duration.days(3),
        },
      ],
    });

    this.viewerRequestFunction = new cloudfront.Function(
      this,
      'SubpathSpaRouterFunction',
      {
        runtime: cloudfront.FunctionRuntime.JS_2_0,
        comment: `${props.appName} (${props.environment}) subpath-aware SPA router, preview gate & canary controller`,
        code: cloudfront.FunctionCode.fromInline(
          createViewerRequestFunctionCode({
            subpathRoots: [previewPrefix, releasePrefix],
            previewPrefix,
            previewAccessControl: props.previewAccessControl,
            canary: props.canary,
          }),
        ),
      },
    );

    const assetCachePolicy = new cloudfront.CachePolicy(
      this,
      'ImmutableAssetCachePolicy',
      {
        comment: `Long-lived caching for content-hashed assets (${props.appName}-${props.environment})`,
        defaultTtl: cdk.Duration.days(1),
        minTtl: cdk.Duration.seconds(0),
        maxTtl: cdk.Duration.days(365),
        enableAcceptEncodingGzip: true,
        enableAcceptEncodingBrotli: true,
        queryStringBehavior: cloudfront.CacheQueryStringBehavior.none(),
        headerBehavior: cloudfront.CacheHeaderBehavior.none(),
        cookieBehavior: cloudfront.CacheCookieBehavior.none(),
      },
    );

    const canaryCookieName =
      props.canary?.cookieName ?? 'spa_release_channel';
    const canaryQueryParam = props.canary?.queryParamName ?? 'release';

    const htmlEntryCachePolicy = new cloudfront.CachePolicy(
      this,
      'HtmlEntryCachePolicy',
      {
        comment: `Short-TTL caching for HTML entrypoints and version manifests (${props.appName}-${props.environment})`,
        defaultTtl: cdk.Duration.seconds(60),
        minTtl: cdk.Duration.seconds(0),
        maxTtl: cdk.Duration.seconds(300),
        enableAcceptEncodingGzip: true,
        enableAcceptEncodingBrotli: true,
        queryStringBehavior: props.canary
          ? cloudfront.CacheQueryStringBehavior.allowList(canaryQueryParam)
          : cloudfront.CacheQueryStringBehavior.none(),
        headerBehavior: cloudfront.CacheHeaderBehavior.none(),
        cookieBehavior: props.canary
          ? cloudfront.CacheCookieBehavior.allowList(canaryCookieName)
          : cloudfront.CacheCookieBehavior.none(),
      },
    );

    const s3Origin = origins.S3BucketOrigin.withOriginAccessControl(
      this.bucket,
    );

    let hostedZone: route53.IHostedZone | undefined;
    let certificate: acm.ICertificate | undefined;

    if (props.domain) {
      hostedZone = route53.HostedZone.fromHostedZoneAttributes(
        this,
        'HostedZone',
        {
          hostedZoneId: props.domain.hostedZoneId,
          zoneName: props.domain.zoneName,
        },
      );

      certificate = props.domain.certificateArn
        ? acm.Certificate.fromCertificateArn(
            this,
            'ImportedCertificate',
            props.domain.certificateArn,
          )
        : new acm.Certificate(this, 'SiteCertificate', {
            domainName: props.domain.domainName,
            validation: acm.CertificateValidation.fromDns(hostedZone),
          });
    }

    const viewerRequestAssociation: cloudfront.FunctionAssociation = {
      function: this.viewerRequestFunction,
      eventType: cloudfront.FunctionEventType.VIEWER_REQUEST,
    };

    const htmlBehavior: cloudfront.BehaviorOptions = {
      origin: s3Origin,
      viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
      allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD_OPTIONS,
      cachePolicy: htmlEntryCachePolicy,
      compress: true,
      functionAssociations: [viewerRequestAssociation],
    };

    this.distribution = new cloudfront.Distribution(this, 'SpaDistribution', {
      comment: `${props.appName} (${props.environment}) Build-Once SPA Distribution`,
      defaultRootObject: 'index.html',
      httpVersion: cloudfront.HttpVersion.HTTP2_AND_3,
      priceClass: props.priceClass ?? cloudfront.PriceClass.PRICE_CLASS_100,
      domainNames: props.domain ? [props.domain.domainName] : undefined,
      certificate,
      defaultBehavior: {
        origin: s3Origin,
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD_OPTIONS,
        cachePolicy: assetCachePolicy,
        compress: true,
        functionAssociations: [viewerRequestAssociation],
      },
      additionalBehaviors: {
        'index.html': htmlBehavior,
        '*/index.html': htmlBehavior,
        'version.json': htmlBehavior,
        '*/version.json': htmlBehavior,
      },
    });

    if (props.domain && hostedZone) {
      new route53.ARecord(this, 'AliasRecordA', {
        zone: hostedZone,
        recordName: props.domain.domainName,
        target: route53.RecordTarget.fromAlias(
          new targets.CloudFrontTarget(this.distribution),
        ),
      });

      new route53.AaaaRecord(this, 'AliasRecordAAAA', {
        zone: hostedZone,
        recordName: props.domain.domainName,
        target: route53.RecordTarget.fromAlias(
          new targets.CloudFrontTarget(this.distribution),
        ),
      });
    }

    this.siteUrl = props.domain
      ? `https://${props.domain.domainName}`
      : `https://${this.distribution.distributionDomainName}`;

    new cdk.CfnOutput(this, 'BucketName', {
      value: this.bucket.bucketName,
      description: 'Private S3 bucket hosting build-once SPA artifacts and PR previews',
    });

    new cdk.CfnOutput(this, 'DistributionId', {
      value: this.distribution.distributionId,
      description: 'CloudFront distribution ID for cache invalidation',
    });

    new cdk.CfnOutput(this, 'DistributionDomainName', {
      value: this.distribution.distributionDomainName,
      description: 'CloudFront distribution domain name',
    });

    new cdk.CfnOutput(this, 'SiteUrl', {
      value: this.siteUrl,
      description: 'Primary HTTPS endpoint for the SPA distribution',
    });
  }
}
