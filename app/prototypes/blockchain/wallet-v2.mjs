import {retrieveWallet,summarizeWallet} from './wallet-engine.mjs';
const [address,cutoff]=process.argv.slice(2);
const history=await retrieveWallet(address,{cutoff,onProgress:x=>console.error(JSON.stringify(x))});
console.log(JSON.stringify(summarizeWallet(history),null,2));
