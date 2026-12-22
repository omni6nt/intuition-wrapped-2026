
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

export function adaptWalletJourney(result,{socialUnavailable=false,social=null}={}){
  const w=result.wallet,m=w.metrics, activity=m.activity, c=result.connections?.metrics;
  if(result.status!=='observed') return null;
  const atoms=supported(w,'atomsCreated','atoms'), triples=supported(w,'triplesCreated','triples');
  const terms=m.uniqueTerms>0||w.indexedStreamsExhausted?m.uniqueTerms:null;
  const tx=m.uniqueIndexedTransactions>0||w.indexedStreamsExhausted?m.uniqueIndexedTransactions:null;
  const otherCreators=c?.observedOtherCreators>0?c.observedOtherCreators:null;
  const otherDepositors=c?.observedOtherDepositors>0?c.observedOtherDepositors:null;
  const merged=social?combinedDates(activity?.dates,social.activity.dates):null;
  const activeDays=merged?.activeDays??activity?.activeDays, streak=merged?.streak??activity?.streak;
  const identityEvidence={atoms,triples,terms,vaults:m.positiveDepositVaults,connectedCreators:otherCreators,activeDays,streak,originalPosts:social?.counts.original,replies:social?.counts.reply};
  const persona=choosePersona(identityEvidence);
  const cutoff=new Date(result.cutoff).toISOString().slice(0,10);
  const peak=merged?.peak??activity?.bestMonth?.[0];
  const presentPositive=value=>value>0?value:null;
  const months=Array.from({length:12},(_,i)=>(merged??activity)?.months?.['2026-'+String(i+1).padStart(2,'0')]??null);
  const featured=persona?'The '+persona:'Identity unavailable';
  const reward=money(result.bondClaims?.baseUnits);
  const facts=rows([presentPositive(activeDays),'Observed active days'],[presentPositive(streak),'Observed streak in days'],[atoms,'Indexed atoms'],[triples,'Indexed triples'],[reward,'Observed TRUST paid']);
  const identityRows=persona?[[social?'Wallet and X observations':'Indexed wallet activity','Classification basis']]:[];
  return {
    address:w.wallet,persona,months,scope:'Observed 2026 activity before '+cutoff+' UTC · '+(social?'partial wallet and '+social.provider+' coverage':result.coverage==='partial'||result.bondClaims?'partial coverage':'indexed scope')+(socialUnavailable?' · X activity unavailable':''),
    slides:[
      ['Journey',merged?.first?dayLabel(merged.first):m.firstObserved?dayLabel(m.firstObserved.timestamp):'Earliest activity unavailable',social?'Unique UTC activity dates from the public wallet and the supplied X username.':'The earliest dated graph activity found for this wallet.',rows([presentPositive(activeDays),'Observed active days'],[presentPositive(streak),'Observed streak in days'],[peak?monthLabel(peak):null,'Most active observed month']),'Every journey begins with a signal.'],
      ['Imprint','Your imprint',social?'Indexed creations and relevant X contributions.':'Creation found in the available V1 streams.',rows([atoms,'Indexed atoms'],[triples,'Indexed triples'],[presentPositive(social?.counts.original),'Observed X posts'],[presentPositive(social?.counts.reply),'Observed X replies'],[tx,'Distinct observed transactions']),'Every signal leaves a mark.'],
      ['Resonance','Resonance','Observed terms and activity rhythms.',rows([terms,'Distinct indexed terms'],[peak?monthLabel(peak):null,'Most active observed month']),'See the rhythm of your year.'],
      ['Conviction','Conviction','TrustBonding payments are observed claimant events from October 27 onward. Other sources may be incomplete.',rows([money(supported(w,'netDepositBaseUnits','deposits')),'Observed deposits after fees'],[money(supported(w,'redemptionAssetsBaseUnits','redemptions')),'Observed indexed redemptions'],[reward,'Observed TRUST paid since October 27']),'Your conviction has a record.'],
      ['Connections','Connections','Direct relationships observed in the available term records.',rows([otherCreators,'Observed creators supported'],[otherDepositors,'Observed depositors on your terms'],[terms,'Distinct indexed terms']),'The graph grows through connections.'],
      ['Identity',featured,persona?personaDescription[persona]:'There is insufficient observed evidence to assign an archetype.',identityRows,persona?'You’re '+featured+'.':'Your identity is still forming.'],
      ['Legacy',featured,'Keep a fragment of the public activity this edition could verify.',facts,persona?featured+'.':'Every signal leaves a mark.']
    ],
    profile:{id:w.wallet,metrics:facts,badges:earnedAchievements(identityEvidence),identity:persona?.toLowerCase()??null,line:persona?personaDescription[persona]:'Based on observed public activity.',scope:(social?'Wallet and X activity':'Wallet activity')+' · before '+cutoff+' UTC'}
  };
}

export function adaptSocialJourney(social,{walletUnavailable=false}={}){
  if(social?.status!=='observed')return null;
  const {activity,counts,handle,provider}=social;
  const evidence={activeDays:activity.activeDays,streak:activity.streak,originalPosts:counts.original,replies:counts.reply};
  const persona=choosePersona(evidence), featured=persona?'The '+persona:'Identity unavailable';
  const facts=rows([activity.activeDays,'Observed active days'],[activity.streak,'Observed streak in days'],[counts.original||null,'Observed X posts'],[counts.reply||null,'Observed X replies']);
  const cutoff=social.cutoff.slice(0,10), scope=`Observed X activity before ${cutoff} UTC · partial ${provider} coverage`+(walletUnavailable?' · wallet data unavailable':'');
  return {persona,scope,months:Array.from({length:12},(_,i)=>activity.months['2026-'+String(i+1).padStart(2,'0')]??null),
    slides:[
      ['Journey',dayLabel(activity.first),'First relevant X activity observed in the available search results.',facts.slice(0,2),'Every journey begins with a signal.'],
      ['Imprint','Your imprint','Observed public posts, replies and quotes about Intuition.',rows([counts.original||null,'Original posts'],[counts.reply||null,'Replies'],[counts.quote||null,'Quotes'],[counts.repost||null,'Reposts, tracked separately']),'Every signal leaves a mark.'],
      ['Resonance','Resonance','The month with the most observed active days.',rows([activity.peak?monthLabel(activity.peak):null,'Peak month']),'See the rhythm of your year.'],
      ['Conviction','Showing up','Consistency in the available social results.',facts.slice(0,2),'Your conviction has a record.'],
      ['Connections','Connections','Observed replies and quotes. Unique accounts could not be established.',rows([counts.reply||null,'Replies'],[counts.quote||null,'Quotes']),'The graph grows through connections.'],
      ['Identity',featured,persona?personaDescription[persona]:'There is insufficient observed evidence to assign an archetype.',persona?[['Relevant X activity','Classification basis']]:[],persona?'You’re '+featured+'.':'Your identity is still forming.'],
      ['Legacy',featured,'Keep a fragment of the public activity this edition could verify.',facts,persona?featured+'.':'Every signal leaves a mark.']
    ],profile:{id:handle,metrics:facts,badges:earnedAchievements(evidence),identity:persona?.toLowerCase()??null,line:persona?personaDescription[persona]:'Based on observed public activity.',scope:`X activity · before ${cutoff} UTC`}};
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
  const dialog=document.querySelector('#gateway'), submit=form.querySelector('.reveal');
  const error=form.querySelector('.error'), loading=document.querySelector('#gathering');
  const info=document.querySelector('#load-detail'), main=document.querySelector('main'), skip=document.querySelector('#skip');
  let request=null;
  function sync() {
    const value=input.value.trim(), handle=social?.value.trim()??'';
    const validWallet=walletPattern.test(value), validHandle=normalizeX(handle);
    submit.disabled=Boolean(value&&!validWallet||handle&&!validHandle||!value&&!handle);
    error.textContent=value&&!validWallet?'Enter a public 0x address with 40 hexadecimal characters.':handle&&!validHandle?'Use an X username with 1–15 letters, numbers or underscores.':'';
  }
  const release=()=>{
    request?.abort();request=null;
    loading.hidden=true;main.inert=false;skip.inert=false;
  };
  function reopen(){
    release();if(!dialog.open)dialog.showModal();sync();input.focus();
  }
  document.querySelector('#my').onclick=()=>{dialog.showModal();sync();input.focus();};
  document.querySelector('#gateway .dismiss').onclick=()=>dialog.close();
  form.addEventListener('input',sync);
  document.querySelector('#gathering .dismiss').onclick=reopen;
  document.querySelector('#gathering .back').onclick=reopen;
  document.addEventListener('keydown', e=>{if(!loading.hidden&&e.key==='Escape')reopen();});
  form.addEventListener('submit',async e=>{
    e.preventDefault();sync();if(submit.disabled||request)return;
    const handle=normalizeX(social?.value.trim()??'');
    const address=input.value.trim();
    const id=new AbortController();request=id;
    dialog.close();loading.hidden=false;main.inert=true;skip.inert=true;
    document.querySelector('#gathering .dismiss').focus();
    info.textContent=address?'Reading the public index. No signature is required.':'Searching available public X history.';
    const clock=performance.now();
    window.beginWalletLoading?.(clock);
    try{
      const wallet=address?generateWrapped(address,{signal:id.signal,onProgress:({stream})=>{
        if(request===id) info.textContent='Gathering observed '+stream+' activity.';
      }}).catch(()=>null):null;
      const [result,x]=await Promise.all([wallet,retrieveSocial(handle,id.signal)]);
      if(request!==id)return;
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

