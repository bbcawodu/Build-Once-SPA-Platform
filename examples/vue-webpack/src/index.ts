import { setWebpackPublicPath } from '@build-once-spa/runtime-base-path';

/**
 * Resolve runtime subpath mount and assign `__webpack_public_path__` BEFORE
 * dynamically importing the Vue 3 bootstrap module and lazy route chunks.
 */
setWebpackPublicPath();

void import('./bootstrap');
