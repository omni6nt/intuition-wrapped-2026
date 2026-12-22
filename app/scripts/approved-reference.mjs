import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';

const hash=b=>createHash('sha256').update(b).digest('hex');
const files={
 collective:['Intuition-Wrapped-Final-Humanity-Preview.html','1d2dee38b17c935c1fa7cd88a51d11642ca869dc132b58dea1477c20210a9fbc'],
 personal:['Intuition-Wrapped-Integrated-V5.html','22d63ce42dac3bdd71e8466d4e6fdc858fb3f9a507418798c11d5776ab0b4e7d'],
 identity:['Intuition-Wrapped-Page08-V16.html','a6c3ffe883b49469c9576f2094745c23eddc76a37963d6d6f278b01b713bee96'],
};
const scriptBodies=s=>[...s.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]);
function section(s,first,last){const from=s.indexOf(first),to=s.indexOf(last,from+first.length);assert.ok(from>=0&&to>from,first);return s.slice(from,to);}
export async function approvedReference(base,original){
 const scripts={};
 for(const [key,[file,sha]] of Object.entries(files)){
   const bytes=await readFile(new URL('reference/'+file,base));
   assert.equal(hash(bytes),sha,'Unexpected approved reference bytes for '+file);
   scripts[key]=scriptBodies(bytes.toString('utf8'));
 }
 const baseline=scriptBodies(original);
 assert.equal(scripts.personal.length,14);
 for(let i=0;i<14;i++)assert.equal(hash(scripts.personal[i]),hash(baseline[i]),'Integrated V5 renderer mismatch at '+i);
 const geometry=script=>section(script,'return shape;})();','let flows=');
 assert.equal(geometry(scripts.identity.at(-1)),geometry(baseline[13]));
 const page08=section(scripts.identity.at(-1),'let flows=new Float32Array','let time=0,last=');
 const integrated=section(baseline[13],'let flows=new Float32Array','let time=0,last=');
 assert.equal(page08,integrated,'Page08 shape targets or buffer construction diverged');
 const art=scripts.collective.at(-1);
 const humanity=section(art,'const humanPeople=','let humanFit=');
 assert.equal((humanity.match(/"@EmREBEL"/g)??[]).length,1);
 const avatar=humanity.match(/emrebelAvatar\.src="data:image\/webp;base64,([A-Za-z0-9+/=]+)"/);
 assert.ok(avatar,'Approved community profile art not found');
 const watermark=section(art,'const fragmentMarkGaps=','function share(');
 return {humanity,watermark,avatarSHA256:hash(Buffer.from(avatar[1],'base64')),files};
}
