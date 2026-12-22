import {readdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
for(const directory of ['app','prototypes','scripts','tests']){
  for(const file of await readdir(directory,{recursive:true})){
    if(!file.endsWith('.mjs'))continue;
    const checked=spawnSync(process.execPath,['--check',directory+'/'+file],{stdio:'inherit'});
    if(checked.status!==0)process.exit(checked.status??1);
  }
}
console.log('JavaScript syntax checks passed for app, scripts, prototypes and tests.');
