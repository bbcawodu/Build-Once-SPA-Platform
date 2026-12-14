function resolveLocalBasePath(pathname) {
  const previewMatch = /^\/(previews|releases)\/[^/]+/.exec(pathname);
  return previewMatch ? previewMatch[0] : '/';
}

const basePath = resolveLocalBasePath(window.location.pathname);
const publicPath = basePath === '/' ? '/' : `${basePath}/`;

document.getElementById('link-home').href = publicPath;
document.getElementById('link-deep').href = `${publicPath}items/99`;
document.getElementById('brand-logo').src = `${publicPath}images/logo.svg`;

const versionRes = await fetch(`${publicPath}version.json`);
const version = await versionRes.json();

document.getElementById('channel').textContent = version.channel;
document.getElementById('diagnostics').textContent = JSON.stringify(
  {
    pathname: window.location.pathname,
    resolvedBasePath: basePath,
    webpackPublicPath: publicPath,
    version,
  },
  null,
  2,
);

const lazyMod = await import(`${publicPath}assets/lazy-chunk.js`);
document.getElementById('lazy-output').textContent = lazyMod.getLazyMessage(basePath);
