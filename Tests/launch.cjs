'use strict';
// Smoke check the actual CLI launcher without the observation query or any injected commands.
const {spawn}=require('node:child_process'),{strict:assert}=require('node:assert');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const out=path.resolve(process.argv[2]||('smoke-'+Date.now()));
const log={schema:'isle-launch/1',node:process.version,started:new Date().toISOString(),runs:[]};
async function check(browser,starter){
    const key=starter?'Starter':'Reference';
    const cli=spawn(process.execPath,[path.join(__dirname,'../Play.cjs'),...(starter?['--starter']:[])],{stdio:['ignore','pipe','pipe'],windowsHide:true});
    let page;
    const row={project:key,viewport:[1152,720],requests:0,external:0,consoleErrors:0};log.runs.push(row);
    try{
        const url=await new Promise((resolve,reject)=>{
            const timer=setTimeout(()=>reject(Error('Local launch timed out')),5000);
            cli.stdout.on('data',buf=>{const match=String(buf).match(/http:\/\/localhost:\d+\//);if(match){clearTimeout(timer);resolve(match[0]);}});
            cli.once('exit',()=>{clearTimeout(timer);reject(Error('CLI stopped'));});
        });
        const other=await fetch(url+'Docs/01-Brief.md');assert.equal(other.status,404);row.separateBuildRoot=true;
        page=await browser.newPage({viewport:{width:1152,height:720},locale:'zh-CN',serviceWorkers:'block'});
        await page.route('**/*',route=>{row.requests++;if(route.request().url().startsWith(url))return route.continue();row.external++;return route.abort();});
        page.on('pageerror',()=>row.consoleErrors++);page.on('console',m=>{if(m.type()==='error')row.consoleErrors++;});
        await page.goto(url,{waitUntil:'domcontentloaded'});
        const hud=page.locator('#isle-hud');
        await hud.waitFor({timeout:22000});await page.waitForTimeout(350);
        assert.equal(await hud.getAttribute('data-state'),null);row.inspectAbsent=true;
        row.before=await hud.getAttribute('aria-label');
        assert.ok(row.before.includes('0/3')&&row.before.includes('南岸营地'));
        row.canvas=await page.locator('#GameCanvas').boundingBox();
        assert.ok(row.canvas.width>=1100&&row.canvas.y+row.canvas.height<=720);
        await page.keyboard.down('w');
        try {
            await page.waitForFunction(()=>!document.querySelector('#isle-hud').getAttribute('aria-label').includes('南岸营地'),null,{timeout:6000});
        } finally {await page.keyboard.up('w');}
        row.walk=await hud.getAttribute('aria-label');assert.ok(row.walk.includes('风息草原'));
        await page.keyboard.press('r');await page.waitForTimeout(230);
        row.afterR=await hud.getAttribute('aria-label');
        if(!starter) assert.ok(row.afterR.includes('南岸营地')&&row.afterR.includes('返回营地'));
        assert.equal(row.consoleErrors,0);assert.equal(row.external,0);row.verdict='PASS';
    }finally{await page?.close();cli.kill();}
}
(async()=>{
    if(fs.existsSync(out)&&fs.readdirSync(out).length)throw Error('Choose an empty results directory');
    fs.mkdirSync(out,{recursive:true});
    const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--disable-background-networking']});
    log.browser=browser.version();
    try{await check(browser,false);await check(browser,true);log.verdict='PASS';}
    finally{await browser.close();log.end=new Date().toISOString();fs.writeFileSync(path.join(out,'launch.json'),JSON.stringify(log,null,2)+'\n');}
    console.log(JSON.stringify(log));
})().catch(e=>{console.error(e.message);process.exitCode=1});
