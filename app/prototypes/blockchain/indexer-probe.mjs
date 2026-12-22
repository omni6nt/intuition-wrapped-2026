import { readFile } from 'node:fs/promises';

const rpc = 'https://rpc.intuition.systems/http';
const graph = 'https://mainnet.intuition.sh/v1/graphql';
const explorer = 'https://explorer.intuition.systems';
const multivault = '0x6e35cf57a41fa15ea0eae9c33e751b01a784fe7e';
const bonding = '0x635bbd1367b66e7b16a21d6e5a63c812ffc00617';
async function request(url, body, headers = {}) {
  const started = Date.now();
  try {
    const response = await fetch(url, { method: body ? 'POST' : 'GET', headers: body
      ? { 'Content-Type': 'application/json', ...headers } : headers,
      body: body && JSON.stringify(body), signal: AbortSignal.timeout(10000) });
    const raw = await response.text();
    let value;
    try { value = JSON.parse(raw); } catch { value = raw.slice(0, 120); }
    return { status: response.status, bytes: Buffer.byteLength(raw), elapsedMs: Date.now() - started, value };
  } catch (error) {
    return { elapsedMs: Date.now() - started, error: error.cause?.code ?? error.message };
  }
}
const query = query => request(graph, { query });
const read = (method, params) => request(rpc, { jsonrpc: '2.0', id: 1, method, params });
const hex = number => '0x' + number.toString(16);
const types = ['atoms', 'triples', 'deposits', 'redemptions', 'events', 'accounts'];
const schema = await query('{' + types.map(name =>
  name + ':__type(name:"' + name + '"){fields{name} inputFields{name}}').join(' ') + '}');
const fields = Object.fromEntries(types.map(name => [name, schema.value?.data?.[name]?.fields?.map(field => field.name) ?? []]));
const prior = JSON.parse((await readFile(new URL('../../evidence/chain-probe.json', import.meta.url), 'utf8')).replace(/^\ufeff/, ''));
const walletTopic = prior.observed.trustBondingLogs_12616986?.data?.sample?.[0]?.topics?.[1];
const wallet = walletTopic ? '0x' + walletTopic.slice(-40) : null;
const windows = [['2026-01-01', '2026-02-01'], ['2026-06-01', '2026-07-01'], ['2026-12-01', '2026-12-17']];
const output = { schema, wallet };
for (const [start, end] of windows) {
  const selections = ['atoms', 'triples', 'deposits', 'redemptions'].flatMap(name => {
    const stamp = ['created_at', 'block_timestamp'].find(field => fields[name].includes(field));
    if (!stamp) return [];
    const selected = ['id', 'term_id', 'transaction_hash', 'block_number', 'creator_id', 'sender_id', 'receiver_id', 'assets_after_fees', 'assets', 'shares', 'curve_id', stamp];
    const criteria = stamp + ':{_gte:"' + start + 'T00:00:00Z",_lt:"' + end + 'T00:00:00Z"}';
    return [name + '(where:{' + criteria + '},limit:2,order_by:{' + stamp + ':desc}){' +
      [...new Set(selected.filter(field => fields[name].includes(field)))].join(' ') + '}'];
  });
  if (selections.length) output[start] = await query('{' + selections.join(' ') + '}');
}
const walletSelections = wallet && ['atoms', 'triples', 'deposits', 'redemptions'].flatMap(name => {
  const stamp = ['created_at', 'block_timestamp'].find(field => fields[name].includes(field));
  const actor = ['creator_id', 'sender_id', 'receiver_id'].find(field => fields[name].includes(field));
  if (!stamp || !actor) return [];
  return [name + '(where:{' + actor + ':{_ilike:"' + wallet + '"},' + stamp +
    ':{_gte:"2026-01-01T00:00:00Z",_lt:"2026-12-17T00:00:00Z"}},limit:3,order_by:{' + stamp + ':desc}){' +
    ['id', 'term_id', actor, stamp].filter(field => fields[name].includes(field)).join(' ') + '}'];
});
if (walletSelections?.length) output.walletRows = await query('{' + walletSelections.join(' ') + '}');
for (const [label, from, to] of [['jan100', 156025,156124], ['jan2000',156025,158024], ['june10000',4848837,4858836]]) {
  const result = await read('eth_getLogs', [{ address: multivault, fromBlock: hex(from), toBlock: hex(to) }]);
  if (Array.isArray(result.value?.result)) {
    result.value = { returned: result.value.result.length, sample: result.value.result.slice(0, 1) };
  }
  output[label] = result;
}

const upgradeTopic = '0xbc7cd75a20ee27fd9adebab32041f755214dbc6bffa90cc0225b39da2e5c2d3b';
for (const [name, address] of [['vault', multivault], ['bonding', bonding]]) {
  const url = new URL('/api', explorer);
  url.search = new URLSearchParams({ module: 'logs', action: 'getLogs', fromBlock: '156025', toBlock: '12599295', address, topic0: upgradeTopic });
  const response = await request(url);
  if (Array.isArray(response.value?.result)) response.value.result = response.value.result.slice(0, 30);
  output[name + 'ExplorerUpgrades'] = response;
}
console.log(JSON.stringify(output, null, 2));
