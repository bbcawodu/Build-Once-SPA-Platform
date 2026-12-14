const versionRes = await fetch('./version.json');
const version = await versionRes.json();
document.getElementById('diagnostics').textContent = JSON.stringify(
  { pathname: window.location.pathname, version },
  null,
  2,
);
