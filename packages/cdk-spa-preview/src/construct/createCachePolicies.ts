import * as cdk from 'aws-cdk-lib';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import type { Construct } from 'constructs';
import type { CanaryRoutingConfig } from '../viewerRequestSource.ts';

export function createSpaCachePolicies(
  scope: Construct,
  {
    appName,
    environment,
    canary,
  }: {
    appName: string;
    environment: string;
    canary?: CanaryRoutingConfig;
  },
): {
  assetCachePolicy: cloudfront.CachePolicy;
  htmlEntryCachePolicy: cloudfront.CachePolicy;
} {
  const assetCachePolicy = new cloudfront.CachePolicy(
    scope,
    'ImmutableAssetCachePolicy',
    {
      comment: `Long-lived caching for content-hashed assets (${appName}-${environment})`,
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

  const canaryCookieName = canary?.cookieName ?? 'spa_release_channel';
  const canaryQueryParam = canary?.queryParamName ?? 'release';

  const htmlEntryCachePolicy = new cloudfront.CachePolicy(
    scope,
    'HtmlEntryCachePolicy',
    {
      comment: `Short-TTL caching for HTML entrypoints and version manifests (${appName}-${environment})`,
      defaultTtl: cdk.Duration.seconds(60),
      minTtl: cdk.Duration.seconds(0),
      maxTtl: cdk.Duration.seconds(300),
      enableAcceptEncodingGzip: true,
      enableAcceptEncodingBrotli: true,
      queryStringBehavior: canary
        ? cloudfront.CacheQueryStringBehavior.allowList(canaryQueryParam)
        : cloudfront.CacheQueryStringBehavior.none(),
      headerBehavior: cloudfront.CacheHeaderBehavior.none(),
      cookieBehavior: canary
        ? cloudfront.CacheCookieBehavior.allowList(canaryCookieName)
        : cloudfront.CacheCookieBehavior.none(),
    },
  );

  return { assetCachePolicy, htmlEntryCachePolicy };
}
