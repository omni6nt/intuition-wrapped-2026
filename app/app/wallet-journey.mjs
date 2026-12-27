import { classifyBehavior, closestIdentity, behavioralAchievements } from './behavioral-identity.mjs';
import { collectNarrativeMetrics, buildPersonalNarrative } from './personal-narrative.mjs';

import { generateWrapped, walletPattern } from './engine.mjs';
import { formatTrust } from '../prototypes/blockchain/wallet-engine.mjs';
import { classifyIdentity,earnedAchievements } from './identity.mjs';
import { combinedDates,normalizeX } from './social.mjs';

export const personaNames=['Architect','Weaver','Believer','Oracle','Connector','Signal','Explorer','Eternal'];
const money=(value)=>value==null?null:formatTrust(value)+' TRUST';
const supported=(wallet,key,stream)=>{
  const data=wallet.metrics[key], status=wallet.streams[stream]?.status;
  return data==null || ((data===0||data==='0')&&status!=='exhausted') ? null : data;
};
const qualify=v=>v!==null&&v!==undefined;
const rows=(...fields)=>fields.filter(([value])=>qualify(value));
const dayLabel=value=>new Date(value).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'});
const monthLabel=(value)=>new Date(value+'-01T00:00:00Z').toLocaleDateString('en-US',{month:'long',timeZone:'UTC'});
const personaDescription={
  Architect:'Observed atoms make your strongest identity signal.',
  Weaver:'Observed triples make your strongest identity signal.',
  Believer:'Sustained verified TrustBonding participation makes your strongest identity signal.',
  Oracle:'Observed support across distinct vaults makes your strongest identity signal.',
  Connector:'Direct indexed term relationships make your strongest identity signal.',
  Signal:'Your observed Intuition-related posts or replies make your strongest identity signal.',
  Explorer:'Activity across distinct terms makes your strongest identity signal.',
  Eternal:'Recurring activity across observed UTC dates makes your strongest identity signal.'
};

export function choosePersona(values){
  return classifyIdentity(values).identity;
}

function adaptJourney(result, social, unavailable = false) {
  const w = result?.wallet;
  const activity = w?.metrics?.activity;
  const merged = social && w ? combinedDates(activity?.dates, social.activity?.dates) : null;
  const rhythm = merged ?? activity ?? social?.activity;
  const metrics = collectNarrativeMetrics(result, social);
  const {identity,secondary} = classifyBehavior(metrics);
  const leaning = identity ? null : closestIdentity(metrics);
  const persona = identity ?? leaning;
  const descriptions = {Architect:'You turn ideas into things others can build upon.',Weaver:'You find connections where others see separate pieces.',Believer:'You commit to the process.',Oracle:'Your contributions give others something worth paying attention to.',Connector:'You bring people and ideas closer together.',Signal:'You make sure good ideas do not go unnoticed.',Explorer:'Curiosity takes you beyond the familiar.',Eternal:'You show up in more ways than one.'};
  const description = leaning ? 'Your story is just starting. So far, this is where you lean.' : descriptions[persona] ?? 'Based on observed public activity.';
  const narrative = buildPersonalNarrative(metrics, { persona, secondary, description, badges: behavioralAchievements(metrics) });
  // Loaded with nothing to count is not the same as failed to load.
  if (w && (result.connections?.metrics || !w.metrics.uniqueTerms))
    for (const slide of narrative.slides) if (!slide[3].length) slide[3] = [['Nothing yet', 'In this part of your year']];
  const cutoff = new Date(result?.cutoff ?? social.cutoff).toISOString().slice(0,10);
  // Loading stopped early or left records out. Say so instead of passing it off as the full year.
  const partial = Boolean(w && result.issues?.length);
  const source = w && social ? "Wallet and X" : w ? "Wallet" : "X";
  const scope = "Intuition Wrapped 2026" + (unavailable ? " Other source unavailable." : "") + (partial ? " · Some records could not be read, so totals may be lower than your real activity." : "");
  return { address: w?.wallet, persona, secondary, scope, standout: narrative.standout, months: Array.from({length:12}, (_,i) => rhythm?.months?.["2026-"+String(i+1).padStart(2,"0")] ?? null), slides: narrative.slides, profile: { id: social?.handle ?? w?.wallet, metrics: narrative.metrics, badges: narrative.badges, identity: persona?.toLowerCase() ?? null, secondary, line: description, scope: (partial ? "Partial " + source.toLowerCase() : source) + (cutoff === "2027-01-01" ? " activity in 2026 (UTC)" : " activity before " + cutoff + " UTC") } };
}
export function adaptWalletJourney(result, { socialUnavailable = false, social = null } = {}) {
  if (result?.status !== "observed") return null;
  return adaptJourney(result, social?.status === "observed" ? social : null, socialUnavailable);
}
export function adaptSocialJourney(social, { walletUnavailable = false } = {}) {
  if (social?.status !== "observed") return null;
  return adaptJourney(null, social, walletUnavailable);
}

async function retrieveSocial(handle,signal){
  if(!handle)return null;
  try{
    const response=await fetch('/api/social-history',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({handle}),signal:AbortSignal.any([signal,AbortSignal.timeout(52000)])});
    if(response.ok)return await response.json();
  }catch{}
  return {status:'unavailable'};
}

export function installWalletGateway(){
  const form=document.querySelector('#identity-form'), input=document.querySelector('#wallet-input'), social=document.querySelector('#social-input');
  const clear=document.querySelector('#wallet-clear');
  const dialog=document.querySelector('#gateway'), submit=form.querySelector('.reveal');
  const error=form.querySelector('.error'), loading=document.querySelector('#gathering');
  const info=document.querySelector('#load-detail'), main=document.querySelector('main');
  let request=null;
  function sync() {
    const value=input.value.trim(), handle=social?.value.trim()??'';
    if(clear)clear.hidden=!value;
    const validWallet=walletPattern.test(value), validHandle=normalizeX(handle);
    submit.disabled=Boolean(value&&!validWallet||handle&&!validHandle||!value&&!handle);
    error.textContent=value&&!validWallet?'Enter a public 0x address with 40 hexadecimal characters.':handle&&!validHandle?'Use an X username with 1–15 letters, numbers or underscores.':'';
  }
  const release=()=>{
    request?.abort();request=null;
    loading.hidden=true;main.inert=false;
  };
  function reopen(){
    release();if(!dialog.open)dialog.showModal();sync();input.focus();
  }
  document.querySelector('#my').onclick=()=>{dialog.showModal();sync();input.focus();};
  document.querySelector('#gateway .dismiss').onclick=()=>dialog.close();
  clear?.addEventListener('click',()=>{input.value='';sync();input.focus();});
  form.addEventListener('input',sync);
  document.querySelector('#gathering .dismiss').onclick=reopen;
  document.querySelector('#gathering .back').onclick=reopen;
  document.addEventListener('keydown', e=>{if(!loading.hidden&&e.key==='Escape')reopen();});
  form.addEventListener('submit',async e=>{
    e.preventDefault();sync();if(submit.disabled||request)return;
    const handle=null;
    const address=input.value.trim();
    const id=new AbortController();request=id;
    dialog.close();loading.hidden=false;main.inert=true;
    document.querySelector('#gathering .dismiss').focus();
    info.textContent=address?'Reading the public index. No signature is required.':'Searching available public X history.';
    const clock=performance.now();
    window.beginWalletLoading?.(clock);
    try{
      const wallet=address?generateWrapped(address,{signal:id.signal,onProgress:({stream,waiting})=>{
        if(request===id) info.textContent=waiting?'The public index is busy. Waiting a moment, then carrying on.':'Gathering observed '+stream+' activity.';
      }}).catch(()=>null):null;
      const result=await wallet; const x=null;
      if(request!==id)return;
      // Never show part of a wallet's year as if it were all of it.
      if(result?.incomplete?.length){
        reopen();
        error.textContent='Not all your activity loaded. The index may be busy, so give it a minute, then tap again to continue.';
        return;
      }
      const observed=x?.status==='observed'?x:null;
      const state=(result?.status==='observed'?adaptWalletJourney(result,{social:observed,socialUnavailable:Boolean(handle&&!observed)}):null)??adaptSocialJourney(observed,{walletUnavailable:Boolean(address)});
      if(!state) {
        reopen();
        error.textContent=!address&&x?.status==='empty_in_scope'?'No relevant X activity was found in the available search results. Try another username or a wallet.':!address?'X history is unavailable in this edition. Retry later or enter a public Intuition wallet address.':result?.status==='empty_in_scope'?'No activity was found in the available index window. Try another wallet.':'The public index did not supply usable activity. Retry or explore A Year of Intuition.';
        return;
      }
      request=null;loading.hidden=true;
      window.openJourney(state,window.walletLoadingPoints??[],(performance.now()-clock)/1000);
    }catch(e){
      if(request===id){reopen();error.textContent='The lookup could not be completed. Try again.';}
    }
  });
}

