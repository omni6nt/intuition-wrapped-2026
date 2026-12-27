import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {removeFaces,removedFaces} from '../scripts/removed-faces.mjs';

test('removed accounts lose their name and picture, and others stay',()=>{
 const hash=createHash('sha256').update('gone_user').digest('hex');
 removedFaces.add(hash);
 try{
  const out=removeFaces('[["human_a", "@a"], ["human_gone_user", "@gone_user"], ["human_b", "@b"]];{"human_a": "data:x", "human_gone_user": "data:y", "human_b": "data:z"}');
  assert.equal(out.source,'[["human_a", "@a"], ["human_b", "@b"]];{"human_a": "data:x", "human_b": "data:z"}');
  assert.equal(out.names,1);assert.equal(out.pictures,1);
 }finally{removedFaces.delete(hash);}
});
