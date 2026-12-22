const windows = [
  ['2026-01-01', '2026-02-01'],
  ['2026-06-01', '2026-07-01'],
  ['2026-12-01', '2026-12-17'],
];

const probes = windows.map(([start, end], index) => {
  const terms = ['(@0xIntuition OR gTRUST OR $TRUST OR Intuition)', '("3,3" OR "👁️")', '(@0xIntuition OR gTRUST OR $TRUST OR Intuition) is:reply'];
  const url = new URL('https://api.x.com/2/tweets/search/all');
  url.search = new URLSearchParams({
    query: 'from:omni6nt ' + terms[index] + ' -is:retweet',
    start_time: start + 'T00:00:00Z', end_time: end + 'T00:00:00Z', max_results: '10',
  });
  return url;
});
probes.push(new URL('https://api.x.com/2/users/by/username/omni6nt'));
const webSearch = new URL('https://x.com/search');
webSearch.search = new URLSearchParams({ q: 'from:omni6nt (@0xIntuition OR gTRUST OR $TRUST OR Intuition) since:2026-01-01 until:2026-12-17', f: 'live' });
probes.push(webSearch, new URL('https://api.weirapp.io/'), new URL('https://weirapp.io/tools/x-wrapped'));

for (const url of probes) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(10000), redirect: 'manual' });
    const body = await response.text();
    let sample;
    try { sample = JSON.parse(body); }
    catch { sample = body.slice(0, 180); }
    console.log(JSON.stringify({ url, status: response.status, location: response.headers.get('location'), sample }));
  } catch (error) {
    console.log(JSON.stringify({ url, transportError: error.cause?.code ?? error.message }));
  }
}
