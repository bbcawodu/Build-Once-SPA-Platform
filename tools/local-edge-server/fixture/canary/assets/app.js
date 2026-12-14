const qs = window.location.search;
const versionRes = await fetch(`./version.json${qs}`);
const version = await versionRes.json();

document.getElementById('channel').textContent = version.channel;
document.getElementById('diagnostics').textContent = JSON.stringify(
  {
    browserUrl: `${window.location.pathname}${window.location.search}`,
    edgeOriginPrefix: '/releases/v2.5.0-rc1',
    cacheKeyVariance: ['cookie:spa_release_channel', 'query:release'],
    version,
  },
  null,
  2,
);
