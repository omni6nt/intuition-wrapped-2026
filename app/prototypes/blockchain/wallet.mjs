import { activityShape, START, CUTOFF } from '../metrics/metrics.mjs';

const graph = 'https://mainnet.intuition.sh/v1/graphql';
const address = process.argv[2];
if (!/^0x[a-f0-9]{40}$/i.test(address ?? '')) throw Error('Expected a public 0x wallet address');
const definitions = {
  atoms: ['term_id', 'creator_id', 'term_id created_at transaction_hash'],
  triples: ['term_id', 'creator_id', 'term_id created_at transaction_hash'],
  deposits: ['id', 'sender_id', 'id term_id created_at transaction_hash assets_after_fees'],
  redemptions: ['id', 'sender_id', 'id term_id created_at transaction_hash assets'],
};

async function list(name, [key, actor, fields]) {
  let cursor = null;
  const rows = [];
  for (let page = 0; page < 20; page++) {
    const after = cursor ? ',' + key + ':{_gt:' + JSON.stringify(cursor) + '}' : '';
    const query = '{' + name + '(where:{' + actor + ':{_ilike:"' + address + '"},created_at:{_gte:"' +
      START + '",_lt:"' + CUTOFF + '"}' + after + '},order_by:{' + key + ':asc},limit:50){' + fields + '}}';
    try {
      const response = await fetch(graph, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }), signal: AbortSignal.timeout(10000) });
      const data = await response.json();
      if (!response.ok || data.errors || !Array.isArray(data.data?.[name])) {
        return { rows, status: 'source_error', pages: page, detail: data.errors ?? response.status };
      }
      const batch = data.data[name];
      if (!batch.length) return { rows, status: 'exhausted', pages: page + 1 };
      const next = batch.at(-1)[key];
      if (!next || next === cursor) return { rows, status: 'invalid_cursor', pages: page + 1 };
      rows.push(...batch);
      cursor = next;
    } catch (error) {
      return { rows, status: 'transport_error', pages: page, detail: error.cause?.code ?? error.message };
    }
  }
  return { rows, status: 'page_cap', pages: 20 };
}

const history = Object.fromEntries(await Promise.all(Object.entries(definitions).map(async ([name, definition]) =>
  [name, await list(name, definition)])));
const all = Object.values(history).flatMap(stream => stream.rows).sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
const amount = (rows, field) => rows.reduce((total, row) => total + BigInt(row[field]), 0n).toString();
console.log(JSON.stringify({
  wallet: address, coverage: 'partial', startInclusive: START, endExclusive: CUTOFF,
  scope: 'Indexed V1 creator and sender records only; net deposits; incomplete cross-version assurance.',
  streams: Object.fromEntries(Object.entries(history).map(([name, result]) => [name, {
    status: result.status, pages: result.pages, observed: result.rows.length, detail: result.detail, sample: result.rows.slice(0, 1),
  }])),
  metrics: {
    firstIndexed: all[0]?.created_at ?? null,
    uniqueTransactions: new Set(all.map(row => row.transaction_hash)).size,
    netDepositsBaseUnits: history.deposits.status === 'exhausted' || history.deposits.rows.length
      ? amount(history.deposits.rows, 'assets_after_fees') : null,
    indexedRedemptionAssetsBaseUnits: history.redemptions.status === 'exhausted' || history.redemptions.rows.length
      ? amount(history.redemptions.rows, 'assets') : null,
    ...activityShape(all.map(row => row.created_at)),
  },
}, null, 2));
