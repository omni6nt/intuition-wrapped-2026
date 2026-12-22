
import { generateWrapped, walletPattern } from './engine.mjs';
import { formatTrust } from '../prototypes/blockchain/wallet-engine.mjs';
import { classifyIdentity,earnedAchievements } from './identity.mjs';
import { normalizeX,socialPolicy } from './social.mjs';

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

export function adaptWalletJourney(result,{socialUnavailable=false}={}){
  const w=result.wallet,m=w.metrics, activity=m.activity, c=result.connections?.metrics;
  if(result.status!=='observed') return null;
  const atoms=supported(w,'atomsCreated','atoms'), triples=supported(w,'triplesCreated','triples');
  const terms=m.uniqueTerms>0||w.indexedStreamsExhausted?m.uniqueTerms:null;
  const tx=m.uniqueIndexedTransactions>0||w.indexedStreamsExhausted?m.uniqueIndexedTransactions:null;
  const otherCreators=c?.observedOtherCreators>0?c.observedOtherCreators:null;
  const otherDepositors=c?.observedOtherDepositors>0?c.observedOtherDepositors:null;
  const identityEvidence={atoms,triples,terms,vaults:m.positiveDepositVaults,connectedCreators:otherCreators,activeDays:activity?.activeDays,streak:activity?.streak};
  const persona=choosePersona(identityEvidence);
  const cutoff=new Date(result.cutoff).toISOString().slice(0,10);
  const peak=activity?.bestMonth?.[0];
  const presentPositive=value=>value>0?value:null;
  const months=Array.from({length:12},(_,i)=>activity?.months?.['2026-'+String(i+1).padStart(2,'0')]??null);
  const featured=persona?'The '+persona:'Identity unavailable';
  const reward=money(result.bondClaims?.baseUnits);
  const facts=rows([presentPositive(activity?.activeDays),'Observed active days'],[presentPositive(activity?.streak),'Observed streak in days'],[atoms,'Indexed atoms'],[triples,'Indexed triples'],[reward,'Observed TRUST paid']);
  const identityRows=persona?[['Indexed wallet activity','Classification basis']]:[];
  return {
    address:w.wallet,persona,months,scope:'Observed 2026 activity before '+cutoff+' UTC · '+(result.coverage==='partial'||result.bondClaims?'partial coverage':'indexed scope')+(socialUnavailable?' · X activity unavailable':''),
    slides:[
      ['Journey',m.firstObserved?dayLabel(m.firstObserved.timestamp):'Earliest activity unavailable','The earliest dated graph activity found for this wallet.',rows([presentPositive(activity?.activeDays),'Observed active days'],[presentPositive(activity?.streak),'Observed streak in days'],[peak?monthLabel(peak):null,'Most active observed month']),'Every journey begins with a signal.'],
      ['Imprint','Your imprint','Creation found in the available V1 streams.',rows([atoms,'Indexed atoms'],[triples,'Indexed triples'],[tx,'Distinct observed transactions']),'Every signal leaves a mark.'],
      ['Resonance','Resonance','Observed terms and activity rhythms.',rows([terms,'Distinct indexed terms'],[peak?monthLabel(peak):null,'Most active observed month']),'See the rhythm of your year.'],
      ['Conviction','Conviction','TrustBonding payments are observed claimant events from October 27 onward. Other sources may be incomplete.',rows([money(supported(w,'netDepositBaseUnits','deposits')),'Observed deposits after fees'],[money(supported(w,'redemptionAssetsBaseUnits','redemptions')),'Observed indexed redemptions'],[reward,'Observed TRUST paid since October 27']),'Your conviction has a record.'],
      ['Connections','Connections','Direct relationships observed in the available term records.',rows([otherCreators,'Observed creators supported'],[otherDepositors,'Observed depositors on your terms'],[terms,'Distinct indexed terms']),'The graph grows through connections.'],
      ['Identity',featured,persona?personaDescription[persona]:'There is insufficient observed evidence to assign an archetype.',identityRows,persona?'You’re '+featured+'.':'Your identity is still forming.'],
      ['Legacy',featured,'Keep a fragment of the public activity this edition could verify.',facts,persona?featured+'.':'Every signal leaves a mark.']
    ],
    profile:{id:w.wallet,metrics:facts,badges:earnedAchievements(identityEvidence),identity:persona?.toLowerCase()??null,line:persona?personaDescription[persona]:'Based on observed wallet activity.',scope:'Wallet activity · before '+cutoff+' UTC'}
  };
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
    if(!input.value.trim()&&handle&&!socialPolicy.enabled){error.textContent='X history is unavailable in this edition. Retry later or enter a public Intuition wallet address.';return;}
    const id=new AbortController();request=id;
    dialog.close();loading.hidden=false;main.inert=true;skip.inert=true;
    document.querySelector('#gathering .dismiss').focus();
    info.textContent='Reading the public index. No signature is required.';
    const clock=performance.now();
    window.beginWalletLoading?.(clock);
    try{
      const result=await generateWrapped(input.value,{signal:id.signal,onProgress:({stream})=>{
        if(request===id) info.textContent='Gathering observed '+stream+' activity.';
      }});
      if(request!==id)return;
      const state=adaptWalletJourney(result,{socialUnavailable:Boolean(handle&&!socialPolicy.enabled)});
      if(!state) {
        reopen();
        error.textContent=result.status==='empty_in_scope'?'No activity was found in the available index window. Try another wallet.':'The public index did not supply usable activity. Retry or explore A Year of Intuition.';
        return;
      }
      request=null;loading.hidden=true;
      window.openJourney(state,window.walletLoadingPoints??[],(performance.now()-clock)/1000);
    }catch(e){
      if(request===id){reopen();error.textContent='The lookup could not be completed. Try again.';}
    }
  });
}

