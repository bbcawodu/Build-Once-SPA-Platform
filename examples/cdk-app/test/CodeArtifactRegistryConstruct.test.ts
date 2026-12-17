import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import * as cdk from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { CodeArtifactRegistryConstruct } from '@build-once-spa/cdk-spa-preview';

describe('CodeArtifactRegistryConstruct (RFC-002 v1.2 IaC Registry)', () => {
  it('should synthesize domain, npmjs upstream repository, and scoped read/publish IAM policies', () => {
    const app = new cdk.App();
    const stack = new cdk.Stack(app, 'TestRegistryStack');

    new CodeArtifactRegistryConstruct(stack, 'PrivateNpmRegistry', {
      domainName: 'openclient-registry',
      repositoryName: 'internal-npm',
    });

    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::CodeArtifact::Domain', {
      DomainName: 'openclient-registry',
    });

    template.hasResourceProperties('AWS::CodeArtifact::Repository', {
      DomainName: 'openclient-registry',
      RepositoryName: 'internal-npm',
      ExternalConnections: ['public:npmjs'],
    });

    template.resourceCountIs('AWS::IAM::ManagedPolicy', 2);

    template.hasResourceProperties('AWS::IAM::ManagedPolicy', {
      PolicyDocument: {
        Statement: Match.arrayWith([
          Match.objectLike({
            Sid: 'AllowCodeArtifactServiceBearerToken',
            Action: 'sts:GetServiceBearerToken',
            Condition: {
              StringEquals: { 'sts:AWSServiceName': 'codeartifact.amazonaws.com' },
            },
          }),
          Match.objectLike({
            Sid: 'AllowScopedPackagePublish',
            Action: [
              'codeartifact:PublishPackageVersion',
              'codeartifact:PutPackageMetadata',
            ],
          }),
        ]),
      },
    });
  });

  it('should omit externalConnections when upstreamExternalConnection is explicitly null', () => {
    const app = new cdk.App();
    const stack = new cdk.Stack(app, 'IsolatedRegistryStack');

    new CodeArtifactRegistryConstruct(stack, 'AirgappedRegistry', {
      domainName: 'airgapped-npm',
      repositoryName: 'private-only',
      upstreamExternalConnection: null,
    });

    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::CodeArtifact::Repository', {
      DomainName: 'airgapped-npm',
      RepositoryName: 'private-only',
      ExternalConnections: Match.absent(),
    });
  });

  it('should fail fast when domainName or repositoryName violates CodeArtifact naming rules', () => {
    const app = new cdk.App();
    const stack = new cdk.Stack(app, 'InvalidRegistryStack');

    assert.throws(
      () =>
        new CodeArtifactRegistryConstruct(stack, 'BadDomain', {
          domainName: 'Invalid_Uppercase',
          repositoryName: 'valid-repo',
        }),
      /Invalid CodeArtifact domainName/,
    );

    assert.throws(
      () =>
        new CodeArtifactRegistryConstruct(stack, 'BadRepo', {
          domainName: 'valid-domain',
          repositoryName: '../bad',
        }),
      /Invalid CodeArtifact repositoryName/,
    );
  });
});
