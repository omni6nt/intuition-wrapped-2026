import assert from 'node:assert/strict';
import {december} from './final-figures.mjs';

const names=Object.keys(december);
// The full-year edition cannot be built as final before the year ends or without its figures.
export function finalFigures({saved,draft,cutoff,now=Date.now()}){
  if(draft)return {...december,draft:true};
  assert.ok(now>=Date.parse(cutoff),'2026 has not ended yet (UTC). To preview, set WRAPPED_DRAFT to 1.');
  assert.ok(saved,'Final figures are missing. Run: node scripts/final-figures.mjs');
  assert.equal(saved.cutoff,cutoff,'Final figures are for a different cutoff');
  for(const name of names)assert.ok(Number.isFinite(saved[name])&&saved[name]>0,'Final figure missing: '+name);
  return {...Object.fromEntries(names.map(name=>[name,saved[name]])),draft:false};
}

export function patchFinalFigures(script,figures){
  const swap=(from,to)=>{assert.equal(script.split(from).length,2,'Final figure anchor must appear once: '+from.slice(0,60));script=script.replace(from,()=>to);};
  swap("[104621,'New indexed atoms'],[226349,'New indexed triples'],[3480,'Contributing wallets'],[710,'Unique predicates']",
    `[${figures.atoms},'New indexed atoms'],[${figures.triples},'New indexed triples'],[${figures.wallets},'Contributing wallets'],[${figures.predicates},'Unique predicates']`);
  swap("[27.16,'WTRUST locked at cutoff','M'],[48.07,'TRUST claimed','M']",
    `[${figures.lockedTrust},'WTRUST locked at ${figures.draft?'cutoff':'year end'}','M'],[${figures.claimedTrust},'TRUST claimed','M']`);
  swap('Through 19 Dec 2026 · UTC',figures.draft?'Draft · figures through 19 Dec 2026':'All of 2026 · UTC');
  return script;
}

export function markDraft(html){
  const title='<title>Intuition Wrapped 2026</title>';
  assert.ok(html.includes(title)&&html.includes('</main>'));
  return html.replace(title,'<title>DRAFT · Intuition Wrapped 2026</title>')
    .replace('</main>','</main><div style="position:fixed;left:0;right:0;bottom:0;z-index:2147483647;pointer-events:none;text-align:center;font:600 12px/1.8 Arial,sans-serif;background:#ffae23;color:#07080d">DRAFT · do not publish</div>');
}
