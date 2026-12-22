const address = '0x635bBD1367B66E7B16a21D6E5A63C812fFC00617';
const url = 'https://rpc.intuition.systems/http';
const topic = '0x9310ccfcb8de723f578a9e4282ea9f521f05ae40dc08f3068dfad528a65ee3c7';
const windows = [[156025, 156124], [4848837, 4849036], [12597296, 12599295]];
async function call(method, params) {
  try {
    const response = await fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 1, jsonrpc: '2.0', method, params }),
      signal: AbortSignal.timeout(12000),
    });
    return { status: response.status, body: await response.json() };
  } catch (error) { return { transportError: error.cause?.code ?? error.message }; }
}
const hex = value => '0x' + value.toString(16);
const signature = 'RewardsClaimed(address,address,uint256)';
const crossCheck = await call('web3_sha3', ['0x' + Buffer.from(signature).toString('hex')]);
if (crossCheck.body?.result && crossCheck.body.result !== topic) throw Error('ABI signature mismatch');
const data = [];
for (const [from, to] of windows) {
  const result = await call('eth_getLogs', [{ address, topics: [topic], fromBlock: hex(from), toBlock: hex(to) }]);
  if (!Array.isArray(result.body?.result)) {
    data.push({ from, to, ...result });
    continue;
  }
  const logs = result.body.result;
  const sample = logs.slice(0, 2).map(log => {
    if (log.topics.length !== 3 || !/^0x[a-f0-9]{64}$/i.test(log.data)) throw Error('Unexpected event layout');
    return { block: Number(log.blockNumber), logIndex: Number(log.logIndex), transactionHash: log.transactionHash,
      timestamp: new Date(Number(log.blockTimestamp) * 1000).toISOString(),
      claimant: '0x' + log.topics[1].slice(-40), recipient: '0x' + log.topics[2].slice(-40),
      paidBaseUnits: BigInt(log.data).toString(), epoch: null };
  });
  data.push({ from, to, httpStatus: result.status, returned: logs.length, sample });
}
console.log(JSON.stringify({ address, signature, topic, crossCheck, coverage: 'bounded_windows_only', data }, null, 2));
