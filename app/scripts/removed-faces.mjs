import {createHash} from 'node:crypto';

// Accounts taken off the community faces, kept as SHA-256 so this list does not name them.
// To add one: node -e "console.log(require('crypto').createHash('sha256').update('handle').digest('hex'))"
export const removedFaces=new Set([
 'a8e5562fb50f0bc62f84a954e2e75ca65968bcd285109f04eabe4e79b8af7e02',
 '1468b022758ba52da7eab64010a2ff2aacd8bb79319a5d0c888c2eb061842048',
 'f7763b6abce03591325f2fab92e15b319b05ac155830b38c76bb50fd9c7be7e0',
]);
const removed=handle=>removedFaces.has(createHash('sha256').update(handle).digest('hex'));

// Takes the names and pictures of removed accounts out of the faces source.
export function removeFaces(source){
 const names=new Set(),pictures=new Set();
 const result=source
  .replace(/\["human_([A-Za-z0-9_]+)",\s*"@[A-Za-z0-9_]+"\](,\s*)?/g,(all,handle)=>removed(handle)?(names.add(handle),''):all)
  .replace(/"human_([A-Za-z0-9_]+)":\s*"data:[^"]*"(,\s*)?/g,(all,handle)=>removed(handle)?(pictures.add(handle),''):all);
 return {source:result,names:names.size,pictures:pictures.size};
}
