'use strict';
// Runs the identical evaluator twice, recording negative-control and reference results separately.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const folder=path.resolve(process.argv[2]||('isle-results-'+Date.now()));
if(fs.existsSync(folder)&&fs.readdirSync(folder).length)throw Error('Choose an empty results directory');
fs.mkdirSync(folder,{recursive:true});
const invoke=args=>spawnSync(process.execPath,args,{cwd:root,stdio:'inherit',windowsHide:true}).status;
const verify=invoke(['Tests/verify.cjs']);
const unit=invoke(['--disable-warning=MODULE_TYPELESS_PACKAGE_JSON','Tests/behavior.mjs']);
const launch=invoke(['Tests/launch.cjs',path.join(folder,'Entry')]);
const results={verify,unit,launch};
for(const name of ['Reference','Starter']){
    const dest=path.join(folder,name);
    const code=invoke(['Tests/browser.cjs','--build',path.join('Web',name),'--out',dest]);
    const p=path.join(dest,'result.json');
    const r=fs.existsSync(p)?JSON.parse(fs.readFileSync(p,'utf8')):{verdict:'BLOCKED'};
    results[name]={code,verdict:r.verdict,score:r.score,passed:r.passed,total:r.total,faults:r.faults};
}
const ref=results.Reference,base=results.Starter;
results.baselineReproduced=verify===0&&unit===0&&launch===0&&ref.code===0&&ref.score===100&&base.code===1&&base.score===10;
fs.writeFileSync(path.join(folder,'summary.json'),JSON.stringify(results,null,2)+'\n');
console.log(JSON.stringify(results));if(!results.baselineReproduced)process.exitCode=1;
