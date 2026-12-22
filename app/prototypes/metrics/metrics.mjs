export const START = '2026-01-01T00:00:00Z';
export const CUTOFF = '2026-12-17T00:00:00Z';

const WORD = String.raw`[\p{L}\p{N}_]`;
const patterns = Object.fromEntries(Object.entries({
  gtrust: '(?<![@#$])gtrust',
  threeThree: String.raw`(?<![.,+\-])3,3(?![.,]\d)`,
  intuition: '(?<![@#$])intuition',
  cashtag: String.raw`\$trust`,
  official: '@0xintuition',
}).map(([key, term]) => [key, new RegExp('(?<!' + WORD + ')' + term + '(?!' + WORD + ')', 'giu')]));
const ecosystemPhrase = /\b(?:intuition network|intuition protocol|intuition portal|intuition ecosystem|trust name service|intel?ligence on intuition)\b/iu;
const handlePattern = /^[A-Za-z0-9_]{1,15}$/;
const dayMs = 86400000;
const expressions = ['gtrust', 'threeThree', 'eye', 'intuition', 'cashtag'];

export function normalizeHandle(value) {
  const handle = value.trim().replace(/^@/, '');
  return handlePattern.test(handle) ? handle.toLowerCase() : null;
}

function count(text, regex) { return [...text.matchAll(regex)].length; }

export function classifyPost(post, eligibleContextIds = new Set()) {
  const text = post.text.normalize('NFC').replace(/https?:\/\/[^\s]+/giu, '');
  const counts = Object.fromEntries(Object.entries(patterns).map(([key, regex]) => [key, count(text, regex)]));
  // Keep the single eye and its presentation variants. The ZWJ speech-bubble compound is a different symbol.
  counts.eye = count(text, /(?<!\u200d)👁[\ufe0e\ufe0f]?(?![\ufe0e\ufe0f\u200d])/gu);
  const context = counts.official > 0 || counts.gtrust > 0 || ecosystemPhrase.test(text) ||
    eligibleContextIds.has(post.contextId) || (counts.cashtag > 0 && (counts.intuition > 0 || counts.eye > 0 || counts.threeThree > 0));
  if (!context) return null;
  return counts;
}

function rank(entries) {
  return [...entries].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
}

function increase(bins, key) { bins.set(key, (bins.get(key) ?? 0) + 1); }

export function activityShape(timestamps) {
  const days = new Map();
  const months = new Map();
  const weekdays = new Map();
  for (const stamp of timestamps) {
    const date = new Date(stamp).toISOString();
    increase(days, date.slice(0, 10));
    increase(months, date.slice(0, 7));
    increase(weekdays, String(new Date(date).getUTCDay()));
  }
  let run = 0;
  let streak = 0;
  let previous = -Infinity;
  for (const day of [...days.keys()].sort()) {
    const time = Date.parse(day);
    run = time - previous === dayMs ? run + 1 : 1;
    streak = Math.max(streak, run);
    previous = time;
  }
  return {
    activeDays: days.size, streak, activeMonths: months.size, dates:[...days.keys()].sort(),
    bestMonth: rank(months)[0] ?? null, bestDay: rank(days)[0] ?? null,
    bestWeekday: rank(weekdays)[0] ?? null, months: Object.fromEntries([...months].sort()),
  };
}

const coverageStates = new Set(['complete', 'partial', 'unavailable']);

export function socialMetrics(posts, {
  authorId, coverage, roster = new Set(), eligibleContextIds = new Set(), cutoff = CUTOFF,
}) {
  if (!coverageStates.has(coverage)) throw Error('Unknown coverage');
  if (coverage === 'unavailable') return { coverage, metrics: null };
  if (!authorId) throw Error('A stable author ID is required');
  const cutoffMs = Date.parse(cutoff);
  if (!Number.isFinite(cutoffMs) || cutoffMs <= Date.parse(START) || cutoffMs > Date.parse('2027-01-01')) {
    throw Error('Invalid 2026 cutoff');
  }
  const selected = new Map();
  for (const post of posts) {
    const timestamp = Date.parse(post.createdAt);
    if (post.authorId !== authorId || !post.id || !Number.isFinite(timestamp) ||
      timestamp < Date.parse(START) || timestamp >= cutoffMs || !post.observedAt) continue;
    const old = selected.get(post.id);
    if (!old || Date.parse(post.observedAt) >= Date.parse(old.observedAt)) selected.set(post.id, post);
  }
  const rows = [];
  const language = Object.fromEntries(expressions.map(key => [key, 0]));
  const mentions = new Map();
  const interactions = new Map();
  let tags = 0, cashtagPosts = 0;
  for (const post of selected.values()) {
    if (post.deleted || post.visibility !== 'public' || post.type === 'repost' || typeof post.text !== 'string') continue;
    const counts = classifyPost(post, eligibleContextIds);
    if (!counts) continue;
    rows.push(post);
    tags += Number(counts.official > 0);
    cashtagPosts += Number(counts.cashtag > 0);
    for (const key of expressions) language[key] += counts[key];
    const eligible = id => id !== authorId && roster.has(id);
    const named = [...new Set(post.mentionIds ?? [])].filter(eligible);
    const targets = [...new Set([...named, post.replyToId, post.quoteAuthorId])].filter(eligible);
    for (const id of named) increase(mentions, id);
    for (const id of targets) increase(interactions, id);
  }
  rows.sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt) || a.id.localeCompare(b.id, 'en'));
  const engagementKeys = ['likes', 'replies', 'reposts', 'quotes'];
  const scored = rows.map(post => {
    const values = engagementKeys.map(key => post.engagement?.[key]);
    return { id: post.id, score: values.every(value => Number.isSafeInteger(value) && value >= 0)
      ? values.reduce((sum, value) => sum + value, 0) : null };
  }).filter(post => post.score !== null);
  scored.sort((a, b) => b.score - a.score);
  return {
    coverage,
    metrics: {
      genesis: rows.length ? { id: rows[0].id, date: new Date(rows[0].createdAt).toISOString().slice(0, 10) } : null,
      posts: rows.length, tags, cashtagPosts,
      engagement: { leader: scored[0] ?? null, scored: scored.length, comparable: scored.length === rows.length },
      ...activityShape(rows.map(post => post.createdAt)),
      language,
      signature: rank(new Map(['gtrust', 'eye', 'threeThree'].map(key => [key, language[key]])))[0]?.[1]
        ? rank(new Map(['gtrust', 'eye', 'threeThree'].map(key => [key, language[key]])))[0][0] : null,
      mentions: rank(mentions), interactions: rank(interactions), connections: interactions.size,
    },
  };
}

export function walletMetrics(events, { wallet, cutoff = CUTOFF, coverage }) {
  if (!coverageStates.has(coverage)) throw Error('Unknown coverage');
  if (coverage === 'unavailable') return { coverage, metrics: null };
  if (!/^0x[a-f0-9]{40}$/i.test(wallet)) throw Error('Invalid address');
  const address = wallet.toLowerCase();
  const unique = new Map();
  for (const event of events) {
    if (event.chainId !== 1155 || event.removed || !event.transactionHash || !Number.isSafeInteger(event.logIndex)) continue;
    const timestamp = Date.parse(event.timestamp);
    if (timestamp >= Date.parse(START) && timestamp < Date.parse(cutoff)) {
      unique.set(event.chainId + ':' + event.transactionHash.toLowerCase() + ':' + event.logIndex, event);
    }
  }
  const all = [...unique.values()].sort((a, b) => a.block - b.block || a.logIndex - b.logIndex);
  const personal = all.filter(event => event.wallet?.toLowerCase() === address);
  const atoms = personal.filter(event => event.kind === 'atom');
  const triples = personal.filter(event => event.kind === 'triple');
  const created = new Set([...atoms, ...triples].map(event => event.termId));
  const entities = new Set(), claims = new Set(), counterclaims = new Set();
  const support = new Map();
  let deposited = 0n, redeemed = 0n, supportReceived = 0n;
  for (const event of all) {
    const own = event.wallet?.toLowerCase() === address;
    if (event.kind === 'deposit' && !own && created.has(event.termId)) supportReceived += BigInt(event.assets);
    if (!own) continue;
    if (event.termId) entities.add(event.termId);
    if (event.kind === 'deposit') {
      const value = BigInt(event.assets);
      deposited += value;
      support.set(event.termId, (support.get(event.termId) ?? 0n) + value);
      if (event.side === 'for') claims.add(event.claimId);
      if (event.side === 'against') counterclaims.add(event.claimId);
    }
    if (event.kind === 'redeem') redeemed += BigInt(event.assets);
  }
  const mostSupported = [...support].sort((a, b) => a[1] === b[1] ? a[0].localeCompare(b[0], 'en') : a[1] > b[1] ? -1 : 1)[0];
  return { coverage, metrics: {
    first: personal[0]?.timestamp ?? null, firstAtom: atoms[0]?.timestamp ?? null,
    firstTriple: triples[0]?.timestamp ?? null, atoms: new Set(atoms.map(event => event.termId)).size,
    triples: new Set(triples.map(event => event.termId)).size, entities: entities.size, claims: claims.size,
    counterclaims: counterclaims.size, deposited: deposited.toString(), redeemed: redeemed.toString(),
    supportReceived: supportReceived.toString(), events: personal.length,
    transactions: new Set(personal.map(event => event.transactionHash.toLowerCase())).size,
    mostSupported: mostSupported ? { termId: mostSupported[0], assets: mostSupported[1].toString() } : null,
    ...activityShape(personal.map(event => event.timestamp)),
  } };
}
