import { createHash } from 'node:crypto';

const RPC = 'https://rpc.intuition.systems/http';
const GRAPH = 'https://mainnet.intuition.sh/v1/graphql';
const EXPLORER = 'https://explorer.intuition.systems';
const MULTIVAULT = '0x6E35cF57A41fA15eA0EaE9C33e751b01A784Fe7e';
const BONDING = '0x635bBD1367B66E7B16a21D6E5A63C812fFC00617';
const IMPLEMENTATION_SLOT = '0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc';
const observed = {};
let rpcId = 0;

async function http(url, payload, origin) {
  try {
    const headers = payload ? { 'Content-Type': 'application/json' } : {};
    if (origin) headers.Origin = origin;
    const response = await fetch(url, {
      headers, method: payload ? 'POST' : 'GET',
      body: payload && JSON.stringify(payload), signal: AbortSignal.timeout(12000),
    });
    const body = await response.text();
    let data;
    try { data = JSON.parse(body); }
    catch { data = body.slice(0, 320); }
    return { status: response.status, cors: response.headers.get('access-control-allow-origin'), data };
  } catch (error) {
    return { transportError: error.cause?.code ?? error.message };
  }
}

function rpc(method, params = [], url = RPC) {
  return http(url, { jsonrpc: '2.0', id: ++rpcId, method, params }, 'https://wrapped.example');
}

async function inspect(key, request, summarize = value => value) {
  const { data, ...metadata } = await request;
  observed[key] = { ...metadata, data: summarize(data) };
  return data;
}

function describeCode(data) {
  if (!data?.result?.startsWith('0x')) return data;
  return { bytes: (data.result.length - 2) / 2,
    sha256: createHash('sha256').update(Buffer.from(data.result.slice(2), 'hex')).digest('hex') };
}

function summarizeLogs(data) {
  if (!Array.isArray(data?.result)) return data;
  return { returned: data.result.length, sample: data.result.slice(0, 2), topicCounts: Object.fromEntries(
    [...new Set(data.result.map(log => log.topics[0]))].map(topic => [
      topic, data.result.filter(log => log.topics[0] === topic).length,
    ]),
  ) };
}

function hex(block) { return '0x' + block.toString(16); }

async function blockAtOrAfter(timestamp, tip) {
  let lo = 0;
  let hi = tip;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    const response = await rpc('eth_getBlockByNumber', [hex(mid), false]);
    if (!response.data?.result?.timestamp) throw Error(JSON.stringify(response));
    if (Number(response.data.result.timestamp) < timestamp) lo = mid + 1;
    else hi = mid;
  }
  const next = (await rpc('eth_getBlockByNumber', [hex(lo), false])).data?.result;
  const prev = lo && (await rpc('eth_getBlockByNumber', [hex(lo - 1), false])).data?.result;
  if (!next || Number(next.timestamp) < timestamp || (prev && Number(prev.timestamp) >= timestamp)) {
    throw Error('UTC block boundary could not be witnessed');
  }
  return { number: lo, timestamp: Number(next.timestamp), hash: next.hash,
    previous: prev ? { number: lo - 1, timestamp: Number(prev.timestamp), hash: prev.hash } : null };
}

const schemaQuery = '{__schema{queryType{fields{name}}}}';
const probeOrigin = 'https://wrapped.example';
const [chain, tip] = await Promise.all([
  inspect('chain', rpc('eth_chainId')),
  inspect('tip', rpc('eth_getBlockByNumber', ['latest', false]), data => data?.result ? {
    number: Number(data.result.number), timestamp: Number(data.result.timestamp), hash: data.result.hash,
  } : data),
  inspect('alternativeRoot', rpc('eth_chainId', [], 'https://rpc.intuition.systems')),
  inspect('v1Schema', http(GRAPH, { query: schemaQuery }, probeOrigin)),
  inspect('explorerV2', http(EXPLORER + '/api/v2/stats')),
  inspect('explorerDocs', http(EXPLORER + '/apis'), data => typeof data === 'string' ? data.slice(0, 150) : data),
  inspect('explorerBlock', http(EXPLORER + '/api?module=block&action=getblocknobytime&timestamp=1767225600&closest=after')),
  inspect('explorerBondingAbi', http(EXPLORER + '/api?module=contract&action=getabi&address=' + BONDING), data => {
    try { return { status: data.status, events: JSON.parse(data.result).filter(item => item.type === 'event') }; }
    catch { return data; }
  }),
]);

if (Number(chain?.result) === 1155 && tip?.result) {
  const height = Number(tip.result.number);
  const safeHeight = Math.max(0, height - 128);
  const cutoffs = process.argv.includes('--boundaries')
    ? ['2026-01-01T00:00:00Z', '2026-06-01T00:00:00Z', '2026-12-17T00:00:00Z'] : [];
  for (const cutoff of cutoffs) {
    try { observed[cutoff] = await blockAtOrAfter(Date.parse(cutoff) / 1000, safeHeight); }
    catch (error) { observed[cutoff] = { error: error.message }; }
  }
  for (const [label, address] of [['multiVault', MULTIVAULT], ['trustBonding', BONDING]]) {
    const blocks = [safeHeight, ...cutoffs.map(cutoff => observed[cutoff]?.number).filter(Number.isInteger)];
    for (const block of new Set(blocks)) {
      await inspect(label + 'Code_' + block, rpc('eth_getCode', [address, hex(block)]), describeCode);
      await inspect(label + 'Implementation_' + block, rpc('eth_getStorageAt', [address, IMPLEMENTATION_SLOT, hex(block)]));
      await inspect(label + 'Logs_' + block, rpc('eth_getLogs', [{ address, fromBlock: hex(Math.max(0, block - 1999)), toBlock: hex(block) }]), summarizeLogs);
    }
  }
  await inspect('bondingToken', rpc('eth_call', [{ to: BONDING, data: '0xfc0c546a' }, hex(safeHeight)]));
}
console.log(JSON.stringify({ probe: 'credential-free read-only', observed }, null, 2));
