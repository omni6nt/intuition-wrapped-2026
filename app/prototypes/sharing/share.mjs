const safeUrl=value=>{const url=new URL(value);if(url.protocol!=='https:'||url.username||url.password)throw Error('Public HTTPS URL required');return url.href;};
export function shareIntent({text,url}){if(typeof text!=='string'||!text.trim())throw Error('Share text required');const params=new URLSearchParams({text:text.trim(),url:safeUrl(url)});return 'https://twitter.com/intent/tweet?'+params.toString();}
// Call directly from a user gesture. Do not claim the file is attached to an X post.
export async function nativeImageShare(file,{navigator:nav=globalThis.navigator,title='Intuition Wrapped 2026'}={}){
 const data={files:[file],title};
 try{
  if(!file||file.type!=='image/png'||!nav?.share||!nav?.canShare?.(data))return 'unsupported';
  await nav.share(data);return 'handed_to_share_sheet';
 }catch(e){return e?.name==='AbortError'?'cancelled':'failed';}
}
export function makeShareSummary({identities=[],metrics=[],url}){
 const valid=metrics.filter(m=>m&&m.coverage==='complete'&&typeof m.label==='string'&&typeof m.value==='string');
 const lines=['My Intuition Wrapped 2026.',...valid.slice(0,3).map(m=>`${m.label}: ${m.value}`),...identities.slice(0,3).map(n=>`The ${n}`),'3,3 👁️'];
 return {text:lines.join('\n'),url:safeUrl(url)};
}
