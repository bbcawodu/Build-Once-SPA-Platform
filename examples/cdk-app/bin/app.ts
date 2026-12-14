import * as cdk from 'aws-cdk-lib';
import { SpaPlatformStack } from '../lib/SpaPlatformStack.ts';
import { parseStackConfig } from '../lib/parseStackConfig.ts';

const app = new cdk.App();

const spaConfig = parseStackConfig({
  appName: app.node.tryGetContext('appName'),
  env: app.node.tryGetContext('env'),
  previewRetentionDays: app.node.tryGetContext('previewRetentionDays'),
  domainName: app.node.tryGetContext('domainName'),
  hostedZoneId: app.node.tryGetContext('hostedZoneId'),
  zoneName: app.node.tryGetContext('zoneName'),
  certificateArn: app.node.tryGetContext('certificateArn'),
  previewToken: app.node.tryGetContext('previewToken'),
  allowedPreviewIps: app.node.tryGetContext('allowedPreviewIps'),
  canaryReleasePath: app.node.tryGetContext('canaryReleasePath'),
  canaryRolloutPct: app.node.tryGetContext('canaryRolloutPct'),
});

const stackId = `${spaConfig.appName}-${spaConfig.environment}-spa`;

new SpaPlatformStack(app, stackId, {
  spa: spaConfig,
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION ?? 'us-east-1',
  },
});
