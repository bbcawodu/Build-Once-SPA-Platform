import { setWebpackPublicPath } from '@build-once-spa/runtime-base-path';

/**
 * Step 1: Resolve the active subpath mount (e.g. `/`, `/previews/pr-142`, or
 * `/releases/v2.4.0`) and assign Webpack's `__webpack_public_path__` BEFORE
 * any application modules or lazy chunks execute.
 */
setWebpackPublicPath();

/**
 * Step 2: Dynamically import the application bootstrap module so React,
 * React Router, and all code-split routes inherit the runtime public path.
 */
void import('./bootstrap');
