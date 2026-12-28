import { strict as assert } from 'node:assert';
import { Expedition, HOME, SITES, SOLIDS, shore, bridge, dist } from '../Reference/assets/Island.ts';

const cases=[];
function check(id,label,test) {
    try { test(); cases.push({id,label,result:'PASS'}); }
    catch(error) { cases.push({id,label,result:'FAIL',reason:error.message});process.exitCode=1; }
}
function move(s,x,z,seconds,run=false,hold=false) {
    while(seconds>1e-8) {
        const dt=Math.min(1/60,seconds);
        s.tick(dt,{east:x,south:z,run,hold});seconds-=dt;
    }
}
function to(s,x,z) {
    if(Math.abs(x-s.x)>.005) move(s,Math.sign(x-s.x),0,Math.abs(x-s.x)/5.2);
    if(Math.abs(z-s.z)>.005) move(s,0,Math.sign(z-s.z),Math.abs(z-s.z)/5.2);
    assert.ok(Math.hypot(s.x-x,s.z-z)<.02,'Blocked at '+s.x.toFixed(2)+','+s.z.toFixed(2)+' going to '+x+','+z);
}
function home(s) { assert.equal(s.x,HOME.x);assert.equal(s.z,HOME.z); }
function gate(s) { s.command('KeyR');to(s,0,0);assert.ok(s.near); }
function pick(s,i) {
    s.command('KeyR');
    if(i===0) {to(s,0,4);to(s,-21,4);}
    if(i===1) {to(s,0,8);to(s,20,8);}
    if(i===2) {to(s,0,0);to(s,4,0);to(s,4,-22);}
    assert.ok(s.found[i],SITES[i].title);
}
function full(order=[0,1,2]) {
    const s=new Expedition();
    order.forEach((id,i)=>{pick(s,id);assert.equal(s.count,i+1);});
    assert.ok(s.ready&&!s.won);return s;
}
check('A01','spawn / empty / locked',()=>{
    const s=new Expedition();home(s);assert.equal(s.count,0);assert.ok(!s.ready&&!s.won&&!s.map);
});
check('A02','walk / idle / diagonal / sprint',()=>{
    for(const [x,z,run,d] of [[0,-1,false,2.6],[1,-1,false,2.6],[0,-1,true,4.25]]) {
        const s=new Expedition();move(s,x,z,.5,run);
        assert.ok(Math.abs(dist(s.x,s.z,HOME)-d)<.001);const p=s.z;
        move(s,0,0,1);assert.equal(s.z,p);assert.ok(!s.moving);
    }
});
check('A03a','solid blocks north shortcut',()=>{
    const s=new Expedition();move(s,0,-1,4,true);
    assert.ok(s.z>-6.1 && s.z<-5.9);assert.ok(SOLIDS.every(o=>dist(s.x,s.z,o)>=o.r+.27));
});
check('A03b','water channel / bridge',()=>{
    const s=new Expedition();to(s,0,4);to(s,-10,4);
    assert.ok(bridge(s.x,s.z)&&shore(s.x,s.z)<0);
    to(s,-21,4);assert.equal(s.rescues,0);
});
check('A04','every pickup is unique after walking away and back',()=>{
    for(const i of [0,1,2]) {
        const s=new Expedition();pick(s,i);move(s,0,0,2);pick(s,i);
        assert.equal(s.count,1);assert.ok(!s.ready);
    }
});
check('A05','deny with 0, 1 or 2 relics',()=>{
    const s=new Expedition();
    for(let n=0;n<3;n++) {
        if(n)pick(s,n-1);gate(s);s.command('KeyE');
        assert.ok(!s.won && !s.ready && s.message.includes(String(3-n)));assert.equal(s.completions,0);
    }
});
check('A06a','all six orders / range / activate once',()=>{
    for(const order of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]) {
        const s=full(order);s.command('KeyE');assert.ok(!s.won);
        gate(s);assert.ok(!s.won);s.command('KeyE');s.command('KeyE');
        assert.ok(s.won);assert.equal(s.completions,1);
    }
});
check('A06b','finish without voluntary rescue',()=>{
    const s=new Expedition();
    for(const p of [[0,4],[-21,4],[0,4],[0,8],[20,8],[0,8],[0,0],[4,0],[4,-22],[4,0],[0,0]]) to(s,...p);
    s.command('KeyE');assert.ok(s.won);assert.equal(s.rescues,0);
});
check('A07a','R preserves partial and full progress',()=>{
    const s=new Expedition();
    for(let i=0;i<3;i++) {pick(s,i);s.command('KeyR');home(s);assert.equal(s.count,i+1);}
    assert.ok(s.ready);
});
check('A07b','inlet rescue preserves relic',()=>{
    const s=new Expedition();pick(s,1);s.command('KeyR');to(s,0,8);
    const n=s.rescues;
    for(let i=0;i<160&&s.rescues===n;i++) move(s,-1,0,1/60);
    home(s);assert.equal(s.rescues,n+1);assert.deepEqual(s.found,[false,true,false]);
});
check('A07c','outer coast rescue',()=>{
    const s=new Expedition();to(s,0,8);to(s,20,8);
    for(let i=0;i<200&&!s.rescues;i++)move(s,1,0,1/60,true);
    home(s);assert.equal(s.rescues,1);assert.equal(s.count,1);
});
check('A08a','hold threshold / one reset per hold / replay',()=>{
    const s=full();gate(s);s.command('KeyE');assert.ok(s.won);
    move(s,0,0,1.15,false,true);assert.ok(s.won);move(s,0,0,.1);
    move(s,0,0,2.9,false,true);home(s);assert.equal(s.resets,1);assert.equal(s.count,0);
    assert.ok(!s.ready&&!s.won);move(s,0,0,.1);
    for(const i of [2,0,1])pick(s,i);gate(s);s.command('KeyE');assert.ok(s.won);
});
check('A08b','reset during play',()=>{
    const s=new Expedition();pick(s,0);move(s,0,0,1.25,false,true);home(s);assert.equal(s.count,0);
    assert.deepEqual(s.found,[false,false,false]);assert.equal(s.resets,1);
});
check('A09','chart pauses motion / closes',()=>{
    const s=new Expedition();s.command('KeyM');assert.ok(s.map);move(s,1,0,1);home(s);s.command('Escape');
    assert.ok(!s.map);move(s,1,0,.1);assert.ok(s.x>0);
});
console.log(JSON.stringify({runtime:process.version,cases,passed:cases.filter(c=>c.result==='PASS').length,total:cases.length},null,2));
