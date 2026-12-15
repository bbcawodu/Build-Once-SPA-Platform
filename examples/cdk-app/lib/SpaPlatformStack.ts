import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { BuildOnceSpaConstruct } from '@build-once-spa/cdk-spa-preview';
import type { BuildOnceSpaConstructProps } from '@build-once-spa/cdk-spa-preview';

/** CDK stack properties binding a deployable stack to its `BuildOnceSpaConstruct` config. */
export interface SpaPlatformStackProps extends cdk.StackProps {
  readonly spa: BuildOnceSpaConstructProps;
}

/**
 * Deployable AWS CDK v2 stack wrapping `BuildOnceSpaConstruct`.
 */
export class SpaPlatformStack extends cdk.Stack {
  public readonly spa: BuildOnceSpaConstruct;

  constructor(scope: Construct, id: string, props: SpaPlatformStackProps) {
    super(scope, id, props);

    this.spa = new BuildOnceSpaConstruct(this, 'BuildOnceSpa', props.spa);
  }
}
