'use strict';
// Black box. Visit the published page, send ordinary keys, inspect only the visible
// viewport, HUD accessibility text and the read-only observation contract.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {openServer}=require('../Play.cjs');
const {chromium}=require('playwright');
const raw=process.argv.slice(2);
const opt=(k,d)=>raw.includes(k)?raw[raw.indexOf(k)+1]:d;
const root=path.resolve(opt('--build',path.join(__dirname,'../Web/Reference')));
const out=path.resolve(opt('--out','isle-run-'+Date.now()));
const expected=JSON.parse(fs.readFileSync(path.join(__dirname,'expectations.json'),'utf8'));
const results=[],faults=[],trace=[];
const start=new Date().toISOString();
let browser,server,page,url,last,engine;
const now=()=>Math.round((Date.now()-Date.parse(start))/10)/100;
const num=n=>Math.round(n*100)/100;
const verify=(ok,why)=>{if(!ok) throw Error(why);};
const safe=msg=>String(msg).split('\n')[0].replace(/[a-zA-Z]:[\\/].*/,'[local]').slice(0,180);
const wait=ms=>page.waitForTimeout(ms);
const hash=buf=>crypto.createHash('sha256').update(buf).digest('hex');
const hud='#isle-hud';
async function state() {
    const s=await page.locator(hud).evaluate(el=>({...JSON.parse(el.dataset.state),label:el.getAttribute('aria-label')}));
    last={x:num(s.x),z:num(s.z),camX:num(s.camX),camZ:num(s.camZ),count:s.count,found:s.found,near:s.near,ready:s.ready,won:s.won,map:s.map,completions:s.completions,resets:s.resets,rescues:s.rescues,label:s.label};
    verify(Number.isFinite(s.x+s.z+s.camX+s.camZ)&&s.label.includes(s.count+'/3'),'Invalid HUD observation or counter mismatch');
    return last;
}
async function tap(k) {
    await page.keyboard.press(k);await wait(145);
    trace.push({t:now(),key:k,action:'press',state:await state()});return last;
}
async function held(k,ms) {
    await page.keyboard.down(k);
    try {await wait(ms);} finally {await page.keyboard.up(k);}
    await wait(100);trace.push({t:now(),key:k,action:'hold',ms,state:await state()});return last;
}
async function travel(axis,goal,run=false) {
    let s=await state(),sign=Math.sign(goal-s[axis]);
    if(Math.abs(s[axis]-goal)<=.25)return s;
    const k=axis==='x'?(sign>0?'d':'a'):(sign>0?'s':'w');
    let previous=s[axis],changed=Date.now(),begin=changed,initial=s.rescues;
    if(run)await page.keyboard.down('Shift');
    await page.keyboard.down(k);
    try {
        do {
            await wait(22);s=await state();
            if(s.rescues!==initial)break;
            if(Math.abs(s[axis]-previous)>.02) {previous=s[axis];changed=Date.now();}
            if(Date.now()-changed>620||Date.now()-begin>18000)break;
        }while(sign*(goal-s[axis])>.15);
    }finally{
        await page.keyboard.up(k);
        if(run)await page.keyboard.up('Shift');
    }
    await wait(85);s=await state();
    trace.push({t:now(),key:k,action:run?'run':'walk',axis,goal,state:s});
    verify(Math.abs(s[axis]-goal)<.74&&s.rescues===initial,'Cannot reach '+axis+'='+goal+' at ('+s.x+','+s.z+'), check path, collisions and input');
    return s;
}
async function shot(name) {
    const box=await page.locator('#GameCanvas').boundingBox();
    const buf=await page.screenshot({type:'png',clip:box,timeout:12000});
    fs.writeFileSync(path.join(out,name+'.png'),buf);
    trace.push({t:now(),screen:name+'.png',sha256:hash(buf),state:await state()});return buf;
}
// Sample the actual composited browser screenshot, including the WebGL layer.
// Decode with a disconnected image, without reading or writing game objects.
async function pixels(buf) {
    return page.evaluate(async b64=>{
        const img=new Image();img.src='data:image/png;base64,'+b64;await img.decode();
        const c=document.createElement('canvas');c.width=1280;c.height=720;
        const ctx=c.getContext('2d');ctx.drawImage(img,0,0,1280,720);
        const bytes=ctx.getImageData(0,0,1280,720).data;
        const palette=new Set();let red=0;
        for(let y=161;y<567;y+=3) for(let x=285;x<995;x+=3) {
            const i=(y*1280+x)*4;
            palette.add((bytes[i]>>4)*256+(bytes[i+1]>>4)*16+(bytes[i+2]>>4));
            if(bytes[i]>165 && bytes[i]>1.55*bytes[i+1] && bytes[i+2]<100)red++;
        }
        const jewels=[167,200,233].map(x=>{
            let light=0;
            for(let i=-4;i<=4;i++) for(let j=-4;j<=4;j++) {
                const n=((90+j)*1280+x+i)*4;
                if(Math.max(bytes[n],bytes[n+1],bytes[n+2])>135)light++;
            }
            return light>40;
        });
        return {palette:palette.size,red,jewels};
    },buf.toString('base64'));
}
async function observe(id,proc) {
    const item=expected.find(o=>o.id===id);
    const from=trace.length;
    let actual={},error;
    try{actual=await proc()||{};}catch(e){error=safe(e.message);}
    const row={id,points:item.points,result:error?'FAIL':'PASS',expected:item.expected,actual:{...actual,state:last},trace:[from,trace.length],...(error?{diagnosis:error}:{})};
    results.push(row);console.log(id,row.result,error||'');
}
async function fresh() {
    await page.goto(url+'?inspect=1',{waitUntil:'domcontentloaded',timeout:25000});
    await page.waitForSelector('#isle-hud[data-state]',{timeout:25000});
    await wait(440);await state();
}
async function replay() {
    await fresh();
    await observe('A01',async()=>{
        const r=await page.locator('#GameCanvas').boundingBox();
        const frame=await pixels(await shot('01-home'));
        verify(last.count===0&&!last.ready&&!last.won&&last.label.includes('遗迹岛探索'),'Bad new game state');
        verify(r.width>760&&r.height>420&&r.x>=-1&&r.x+r.width<=1281&&r.y+r.height<=761,'Canvas clipped at desktop size');
        verify(frame.palette>39&&frame.red>8&&!frame.jewels.some(Boolean),'Missing rendered landscape, character or empty HUD slots');
        return {frame,width:num(r.width),height:num(r.height)};
    });
    await observe('A02',async()=>{
        const begin=await state();await held('ArrowUp',480);await wait(420);const end=await state();
        verify(begin.z-end.z>1&&begin.camZ-end.camZ>.65&&Math.abs(end.camZ-end.z)<.58,'Arrow movement or follow camera absent');
        await wait(120);verify((await state()).z===end.z,'Movement persists after key up');
        return {moved:num(begin.z-end.z),camera:num(begin.camZ-end.camZ)};
    });
    await observe('A09',async()=>{
        const before=await state();await tap('m');await shot('02-chart');const after=await held('d',220);
        await tap('Escape');verify(after.map&&!last.map&&after.x===before.x,'Map did not pause, open or close');
    });
    await observe('A05',async()=>{
        await travel('x',0);await travel('z',0);const s=await tap('e');await shot('03-locked');
        verify(s.near&&s.count===0&&!s.won&&s.label.includes('还缺 3'),'No visible locked response with zero relics');
    });
    await observe('A03',async()=>{
        const s=await held('w',1760);
        verify(s.z>-6.65&&s.z<-5.55&&s.rescues===0,'North ridge should stop the player');
        await travel('z',4);await travel('x',-10);await shot('04-bridge');
        verify(last.rescues===0,'Fell through bridge');
    });
    await observe('A04',async()=>{
        await travel('z',4);await travel('x',-21);const before=await state();
        const frame=await pixels(await shot('05-tide'));
        await travel('x',-17);const after=await travel('x',-21);
        verify(before.count===1&&after.count===1&&after.found[0]&&!after.ready,'West relic not unique on re-entry');
        verify(frame.jewels.join()==='true,false,false','First HUD jewel did not fill');return {frame};
    });
    await observe('A07',async()=>{
        const s=await tap('r');verify(s.count===1&&Math.abs(s.z-12)<.04&&Math.abs(s.camZ-12)<.05&&s.x===0,'Respawn must preserve one relic and refocus');
        await travel('z',8);
        await page.keyboard.down('a');
        try { await page.waitForFunction(n=>JSON.parse(document.querySelector('#isle-hud').dataset.state).rescues>n,s.rescues,{timeout:6500}); }
        finally { await page.keyboard.up('a'); }
        await wait(145);const home=await state();trace.push({t:now(),action:'walk into inlet',key:'a',state:home});
        await shot('06-rescue');
        verify(home.count===1&&home.found[0]&&Math.abs(home.x)<.88&&home.z===12&&home.label.includes('落水获救'),'Water rescue lost progress or missed spawn');
    });
    await observe('A05b',async()=>{
        await travel('x',0);await travel('z',8);await travel('x',20,true);
        const frame=await pixels(await shot('07-amber'));
        verify(last.count===2&&frame.jewels.join()==='true,true,false','Second relic or HUD missing');
        await tap('r');await travel('z',0);const s=await tap('e');
        verify(s.count===2&&!s.ready&&s.near&&!s.won&&s.label.includes('还缺 1'),'Premature activation or missing remaining count');
        return {frame};
    });
    await observe('A06',async()=>{
        await travel('x',4);await travel('z',-22,true);const s=await tap('e');
        const frame=await pixels(await shot('08-star'));
        verify(s.ready&&!s.won&&s.count===3&&frame.jewels.every(Boolean),'Third relic, range check or HUD failed');
        await tap('r');verify(last.ready&&last.count===3,'Respawn cleared unlock');
        await travel('z',0);verify(!last.won&&last.near,'Entrance should wait for interaction');
        await shot('09-ready');await tap('e');await tap('e');await wait(320);const end=await state();
        await shot('10-lit');
        verify(end.won&&end.completions===1&&end.label.includes('已点亮'),'Completion missing or repeated');
        return {frame};
    });
    await observe('A08',async()=>{
        const short=await held('t',420);
        verify(short.won&&short.count===3&&short.resets===0,'Completion prerequisite missing or short tap cleared progress');
        await page.keyboard.down('t');
        try {await page.waitForFunction(()=>JSON.parse(document.querySelector('#isle-hud').dataset.state).resets===1,null,{timeout:5000});}
        finally {await page.keyboard.up('t');}
        await wait(200);const s=await state();trace.push({t:now(),key:'t',action:'hold through reset',state:s});
        const frame=await pixels(await shot('11-reset'));
        verify(!s.won&&!s.ready&&!s.map&&s.count===0&&s.z===12&&s.x===0&&!frame.jewels.some(Boolean),'HUD, spawn or mission not restored');
        await travel('z',8);await travel('x',20,true);
        verify(last.count===1&&last.found[1],'Relic could not be collected after reset');return {frame};
    });
}
async function main() {
    if(fs.existsSync(out)&&fs.readdirSync(out).length)throw Error('Choose an empty output folder');
    fs.mkdirSync(out,{recursive:true});
    try{
        const built=JSON.parse(fs.readFileSync(path.join(root,'src','settings.json'),'utf8'));
        engine=built.CocosEngine;
        verify(built.engine.platform==='web-desktop'&&engine==='3.8.8','Expected a Creator 3.8.8 Web Desktop build');
        ({server,url}=await openServer(root));
        browser=await chromium.launch({channel:opt('--channel','msedge'),headless:true,args:['--enable-unsafe-swiftshader','--disable-background-networking']});
        page=await browser.newPage({viewport:{width:1280,height:760},locale:'zh-CN',deviceScaleFactor:1,serviceWorkers:'block'});
        await page.route('**/*',route=>{
            if(route.request().url().startsWith(url)||route.request().url().startsWith('data:'))return route.continue();
            faults.push('Non-local request blocked');return route.abort();
        });
        page.on('pageerror',e=>{if(faults.length<5)faults.push('page: '+safe(e.message));});
        page.on('console',m=>{if(m.type()==='error'&&faults.length<5)faults.push('console: '+safe(m.text()));});
        page.on('response',r=>{if(!r.ok()&&faults.length<5)faults.push('HTTP '+r.status()+' '+new URL(r.url()).pathname);});
        await replay();
    }catch(e){faults.push(safe(e.message));}
    finally {
        const version=browser?.version()||null;
        await browser?.close();if(server)server.close();
        for(const row of expected)if(!results.some(t=>t.id===row.id))results.push({...row,result:'BLOCKED',diagnosis:'Check setup, startup and earlier faults'});
        const passed=results.filter(r=>r.result==='PASS');
        const ok=passed.length===expected.length&&!faults.length;
        const score=passed.reduce((a,r)=>a+r.points,0);
        const report={schema:'isle-observation/1',start,end:new Date().toISOString(),engine,node:process.version,playwright:require('playwright/package.json').version,browser:version,viewport:[1280,760],passed:passed.length,total:expected.length,score,verdict:ok?'PASS':'FAIL',faults,results,trace};
        fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');
        console.log(JSON.stringify({verdict:report.verdict,score,passed:passed.length,total:expected.length,faults}));
        process.exitCode=ok?0:(faults.length?2:1);
    }
}
main().catch(e=>{console.error(safe(e.message));process.exitCode=2;});
