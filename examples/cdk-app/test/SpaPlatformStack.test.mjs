import test from 'node:test';
import assert from 'node:assert/strict';

import * as cdk from 'aws-cdk-lib';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { SpaPlatformStack } from '../lib/SpaPlatformStack.ts';

test('SpaPlatformStack synthesizes versioned private S3 bucket, 14-day preview lifecycle, OAC, JS 2.0 function, and split cache policies', () => {
  const app = new cdk.App();
  const stack = new SpaPlatformStack(app, 'TestSpaStack', {
    spa: {
      appName: 'clinical-portal',
      environment: 'stg',
      previewRetentionDays: 14,
      previewAccessControl: {
        allowedTokens: ['qa-secret'],
      },
    },
  });

  const template = Template.fromStack(stack);

  // Private, versioned, encrypted S3 bucket with 14-day previews/ lifecycle expiration
  template.hasResourceProperties('AWS::S3::Bucket', {
    VersioningConfiguration: { Status: 'Enabled' },
    PublicAccessBlockConfiguration: {
      BlockPublicAcls: true,
      BlockPublicPolicy: true,
      IgnorePublicAcls: true,
      RestrictPublicBuckets: true,
    },
    LifecycleConfiguration: {
      Rules: Match.arrayWith([
        Match.objectLike({
          Id: 'ExpireEphemeralPrPreviews',
          Prefix: 'previews/',
          ExpirationInDays: 14,
          Status: 'Enabled',
        }),
      ]),
    },
  });

  // CloudFront OAC + HTTP/2 & HTTP/3 Distribution
  template.resourceCountIs('AWS::CloudFront::OriginAccessControl', 1);
  template.hasResourceProperties('AWS::CloudFront::Distribution', {
    DistributionConfig: Match.objectLike({
      DefaultRootObject: 'index.html',
      HttpVersion: 'http2and3',
      Enabled: true,
    }),
  });

  // CloudFront Functions JS 2.0 edge router
  template.hasResourceProperties('AWS::CloudFront::Function', {
    FunctionConfig: Match.objectLike({
      Runtime: 'cloudfront-js-2.0',
    }),
  });

  // Split cache policies: 1-year immutable assets + short-TTL HTML/version.json
  template.hasResourceProperties('AWS::CloudFront::CachePolicy', {
    CachePolicyConfig: Match.objectLike({
      MaxTTL: 31536000,
    }),
  });
  template.hasResourceProperties('AWS::CloudFront::CachePolicy', {
    CachePolicyConfig: Match.objectLike({
      DefaultTTL: 60,
      MaxTTL: 300,
    }),
  });

  // RFC-002 v1.1: Preview SEO isolation via X-Robots-Tag: noindex, nofollow
  template.hasResourceProperties('AWS::CloudFront::ResponseHeadersPolicy', {
    ResponseHeadersPolicyConfig: Match.objectLike({
      CustomHeadersConfig: {
        Items: Match.arrayWith([
          Match.objectLike({
            Header: 'X-Robots-Tag',
            Value: 'noindex, nofollow',
            Override: true,
          }),
        ]),
      },
    }),
  });

  // Required stack outputs
  const outputs = template.findOutputs('*');
  const outputKeys = Object.keys(outputs);
  assert.ok(outputKeys.some((k) => k.includes('BucketName')));
  assert.ok(outputKeys.some((k) => k.includes('DistributionId')));
  assert.ok(outputKeys.some((k) => k.includes('SiteUrl')));
});

test('SpaPlatformStack enables canary cookie and query-string cache variance when canary is configured', () => {
  const app = new cdk.App();
  const stack = new SpaPlatformStack(app, 'CanarySpaStack', {
    spa: {
      appName: 'tv-portal',
      environment: 'prd',
      canary: {
        canaryReleasePath: '/releases/v2.5.0-rc1',
        rolloutPercentage: 10,
      },
    },
  });

  const template = Template.fromStack(stack);

  template.hasResourceProperties('AWS::CloudFront::CachePolicy', {
    CachePolicyConfig: Match.objectLike({
      DefaultTTL: 60,
      MaxTTL: 300,
      ParametersInCacheKeyAndForwardedToOrigin: Match.objectLike({
        CookiesConfig: {
          CookieBehavior: 'whitelist',
          Cookies: ['spa_release_channel'],
        },
        QueryStringsConfig: {
          QueryStringBehavior: 'whitelist',
          QueryStrings: ['release'],
        },
      }),
    }),
  });
});

test('SpaPlatformStack merges optional additionalBehaviors for API and media origins without displacing SPA entry behaviors', () => {
  const app = new cdk.App();
  const stack = new SpaPlatformStack(app, 'UnifiedOriginSpaStack', {
    spa: {
      appName: 'openclient-media',
      environment: 'dev',
      additionalBehaviors: {
        '/v1/*': {
          origin: new origins.HttpOrigin('api.example.com'),
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          allowedMethods: cloudfront.AllowedMethods.ALLOW_ALL,
          cachePolicy: cloudfront.CachePolicy.CACHING_DISABLED,
          originRequestPolicy: cloudfront.OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER,
        },
        '/jellyfin/*': {
          origin: new origins.HttpOrigin('media.internal.example.com'),
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          allowedMethods: cloudfront.AllowedMethods.ALLOW_ALL,
          cachePolicy: cloudfront.CachePolicy.CACHING_DISABLED,
          originRequestPolicy: cloudfront.OriginRequestPolicy.ALL_VIEWER,
        },
      },
    },
  });

  const template = Template.fromStack(stack);

  template.hasResourceProperties('AWS::CloudFront::Distribution', {
    DistributionConfig: Match.objectLike({
      CacheBehaviors: Match.arrayWith([
        Match.objectLike({ PathPattern: 'index.html' }),
        Match.objectLike({ PathPattern: '/v1/*' }),
        Match.objectLike({ PathPattern: '/jellyfin/*' }),
      ]),
      Origins: Match.arrayWith([
        Match.objectLike({ DomainName: 'api.example.com' }),
        Match.objectLike({ DomainName: 'media.internal.example.com' }),
      ]),
    }),
  });
});
