'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex');
const index=fs.readFileSync(path.join(root,'SHA256SUMS.txt'),'utf8').trim().split(/\r?\n/);
const errors=[],seen=new Set();
for(const line of index) {
    const match=/^([a-f0-9]{64})  ([a-zA-Z0-9_\-./]+)$/.exec(line);
    if(!match||match[2].includes('..')||match[2].startsWith('/')||seen.has(match[2])) {errors.push('Invalid index entry');continue;}
    const [,sum,file]=match;seen.add(file);
    try{if(hash(file)!==sum)errors.push(file+' differs');}catch{errors.push(file+' missing');}
}
for(const project of ['Starter','Reference']) {
    const meta=JSON.parse(fs.readFileSync(path.join(root,'Evidence',project,'build.json'),'utf8'));
    for(const f of meta.sourceFiles) {
        const name=project+'/'+f.file;
        if(!seen.has(name)||hash(name)!==f.sha256)errors.push(name+' differs from cold build');
    }
    for(const ev of JSON.parse(fs.readFileSync(path.join(root,'Evidence',project,'result.json'),'utf8')).trace) {
        if(ev.screen&&hash('Evidence/'+project+'/'+ev.screen)!==ev.sha256)errors.push(project+' screenshot differs');
    }
}
console.log(JSON.stringify({files:seen.size,errors,verdict:errors.length?'FAIL':'PASS'}));
if(errors.length)process.exitCode=1;
