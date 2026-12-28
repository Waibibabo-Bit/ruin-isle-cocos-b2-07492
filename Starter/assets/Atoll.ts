import { Chisel, TAU, tint, V } from './Chisel';
import { shore, landY, ground, trail, seed, SITES, SOLIDS, bridge, clamp } from './Island';

const rock=0x88959c, bone=0xffe8b3, brick=0xc7895b, dark=0x304456, gold=0xffc54f, timber=0x995537;
const random=seed(2850);
const pick=(a:number[])=>a[Math.floor(random()*a.length)];
const jitter=(r:number)=>r*(random()-.5);
function shade(g:Chisel,x:number,z:number,r:number,c=0x5e975f,rz=.68) {
    const p=(a:number):V=>{
        const u=x+Math.cos(a)*r,v=z+Math.sin(a)*r*rz;
        return [u,landY(u,v)+.047,v];
    };
    for(let i=0;i<10;i++) g.tri([x,landY(x,z)+.05,z],p(i*TAU/10),p((i+1)*TAU/10),c,false);
}
function face(g:Chisel,a:V,b:V,c:V) {
    const x=(a[0]+b[0]+c[0])/3,z=(a[2]+b[2]+c[2])/3;
    const d=shore(x,z);
    if(d<-.95) return;
    const path=trail(x,z)+jitter(.33), field=Math.sin(.7*x+.3*z)+Math.cos(z*.67)+Math.cos(.52*x-.8*z);
    let col=field>1.3?0xacd962:field<-.8?0x80c56f:0x95d065;
    if (x>9) col=field<-.6?0xacc457:field>1.4?0xe0c961:0xc5ce63;
    if (z<-11) col=field<-.5?0x6cba97:field>1?0x95d3ac:0x85caa1;
    if (z<-19 && x<9 && x>-2) col=field<0?0xb7dadd:0xc7e3d9;
    if(path<1.04) col=path<.72?0xeccc88:0xdccd7e;
    if(d<2.25+jitter(.44)) col=d<.81?0xe7bb7b:0xffdf98;
    g.tri(a,b,c,tint(col,1+jitter(.07)));
}
function groundPlane(g:Chisel) {
    // Jittered ground triangulation. Water has a coarser mosaic and bright shoals.
    const rows:V[][]=[];
    for(let j=-65;j<=65;j++) {
        const row:V[]=[];
        for(let i=-65;i<=65;i++) {
            const x=.56*i+jitter(.22),z=.56*j+jitter(.22);
            row.push([x,landY(x,z),z]);
        }
        rows.push(row);
    }
    for(let j=0;j<130;j++) for(let i=0;i<130;i++) {
        const a=rows[j][i],b=rows[j+1][i],c=rows[j+1][i+1],d=rows[j][i+1];
        if (random()<.5) {face(g,a,b,c);face(g,a,c,d);} else {face(g,b,c,d);face(g,b,d,a);}
    }
    g.quad([-100,-.1,-100],[-100,-.1,100],[100,-.1,100],[100,-.1,-100],0x298fb6,false);
    for(let i=-48;i<48;i++) for(let j=-48;j<48;j++) {
        const x=i*1.25,z=j*1.25,s=1.25, d=shore(x+.63,z+.63);
        if(d>2) continue;
        const u=clamp((-d+.24*Math.sin(z*1.7)+.36*Math.cos(x*2))/8);
        const col=(Math.round(31+96*(1-u)**3)<<16)+(Math.round(150+80*(1-u))<<8)+Math.round(182+31*(1-u));
        g.tri([x,0,z],[x,0,z+s],[x+s,0,z+s],tint(col,1+jitter(.065)),false);
        g.tri([x,0,z],[x+s,0,z+s],[x+s,0,z],tint(col,1+jitter(.065)),false);
        if(random()<.15 || d>-.65) g.box(x+.62,.012,z+.55,random()*.65+.18,.012,.065,d>-2?0xe4ffdc:0x7edbdd);
    }
    for(let i=0;i<6200;i++) {
        const x=jitter(63), z=jitter(60), y=landY(x,z), t=trail(x,z);
        if (shore(x,z)<1.5 || bridge(x,z) || Math.hypot(x,z)<3 || SITES.some(s=>Math.hypot(x-s.x,z-s.z)<2)) continue;
        if(t<1.23) {
            if(random()<.36) g.tower(x,y+.02,z,.16,.14,.045,pick([0xffe3a0,0xd6ac72,0xeab97d]),5,.66);
            continue;
        }
        const c=pick(z<-11?[0x408d77,0x65ab93,0xb4e6a6]:x>9?[0x99a743,0xffd75a,0xdbaa4c]:[0x73ac52,0xaad655,0xceea6b,0x439963]);
        const h=.13+random()*.24;
        for(let j=-1;j<=1;j++)
            g.tri([x+j*.06-.058,y-.04,z],[x+.17*j,y+h*(1-.34*Math.abs(j)),z-.04],[x+.058+j*.06,y-.035,z+.03],c,false);
        if(random()<.13) g.tower(x,y+h*.53,z,.022,.092,.1,pick([0xff7961,0xfff5bd,0xffb241,0xfff7eb]),5);
    }
}
function pine(g:Chisel,x:number,z:number,r:number) {
    const y=landY(x,z), s=r*3, autumn=x>9, frosty=z<-13;
    shade(g,x+.36,z-.18,s*1.29,autumn?0x9caa4b:frosty?0x549a82:0x589857);
    g.tower(x,y-.14,z,r,.14,s*2,0x794735,6);
    if(autumn) {
        const col=pick([0xf38b36,0xf9b631,0xe15c3f,0xe78825]);
        for(let j=0;j<3;j++) {
            const u=x+Math.sin(j*2)*s*.52,v=z+Math.cos(j*2)*s*.52,h=(j===0?2.4:1.75)*s;
            g.tower(u,y+h-.62*s,v,.39*s,s*.91,.72*s,col,6);
            g.tower(u,y+h+.1*s,v,.91*s,.47*s,.84*s,tint(col,1.16),6);
        }
    } else {
        const col=pick(frosty?[0x216a72,0x348878,0x3a787f]:[0x25875b,0x23916d,0x387e56,0x158069]);
        for(let i=0;i<3;i++) {
            const rad=(1.14-.2*i)*s;
            g.tower(x,y+s*(.86+.66*i),z,rad,.02,1.65*s,tint(col,.91+.2*i),7,1,.27*i);
            if(frosty && i===2) g.tower(x,y+s*2.88,z,rad*.68,0,1.02*s,0xe7f7ef,7,1,.54);
        }
    }
}
function crag(g:Chisel,x:number,z:number,r:number) {
    const y=landY(x,z), h=r*(.96+.8*random()),c=pick(z<-11?[0x748d9c,0x617890]:[0x7e9495,0x78898e,0x978d77]);
    shade(g,x+.24,z,r*1.26,z<-11?0x568c85:0x679457,1);
    g.tower(x,y-.21,z,r,r*.85,h*.72,c,6,.96,.3);
    g.tower(x,y+h*.72-.21,z,.85*r,.52*r,h*.28+.16,tint(c,1.13),6,.96,.3,-.18*r);
    if(z<-11) g.tower(x-.18*r,y+h-.06,z,.57*r,.45*r,.13,0xe1f4eb,6,.96,.3);
    else g.tower(x-.22*r,y+h-.06,z,.45*r,.39*r,.085,0x90b848,6,.96,.3);
}
function pillar(g:Chisel,x:number,y:number,z:number,h:number,col:number,r=.45) {
    g.box(x,y+.14,z,r*2.88,.28,r*2.88,dark);
    g.box(x,y+.38,z,r*2.39,.22,r*2.39,bone);
    g.box(x,y+h*.5,z,r*2,h-.44,r*2,0x81979b);
    g.box(x,y+h*.56,z+r,r*.4,h*.47,.06,dark);
    g.jewel(x,y+h*.71,z+r+.06,r*.43,r,col);
    g.box(x,y+h-.35,z,r*2.14,.13,r*2.14,gold);
    g.box(x,y+h-.08,z,r*2.54,.27,r*2.54,0xffedc1);
}
function banner(g:Chisel,x:number,z:number,h:number,col:number) {
    const y=landY(x,z);
    g.tower(x,y-.15,z,.092,.064,h+.2,timber,6);
    g.jewel(x,y+h+.09,z,.13,.26,gold);
    g.quad([x,y+h-.14,z],[x+.57,y+h-.22,z+.14],[x+.57,y+h-.86,z+.14],[x,y+h-.74,z],col,false);
    g.tri([x+.57,y+h-.22,z+.14],[x+1.11,y+h-.37,z-.08],[x+.57,y+h-.86,z+.14],tint(col,.88),false);
    g.box(x+.13,y+h-.46,z+.06,.083,.59,.085,bone);
}
function monuments(g:Chisel) {
    // Walk-through central gate and radial sockets.
    const y=1.13;
    g.tower(0,.48,0,3.25,3.02,.45,0x748482,16);
    g.tower(0,.9,0,2.94,2.75,y-.9,0xe6cf9e,16);
    g.ring(0,y+.01,0,2.27,.1,0x9f6848);
    g.ring(0,y+.02,0,1.54,.08,gold);
    g.ring(0,y+.02,0,.55,.28,0x95714e,6);
    for(let j=0;j<12;j++) {
        const a=j*TAU/12;
        g.box(Math.sin(a)*1.88,y+.022,Math.cos(a)*1.88,.14,.045,.37,brick,a);
    }
    for(const s of [-1,1]) {
        pillar(g,s*2,y,-1.32,4.32,gold,.56);
        pillar(g,s*2.65,y-.35,1.08,1.54,0x50cfc9,.36);
        banner(g,s*3.58,-1.44,3.77,0xe34f3e);
    }
    g.box(0,y+4.42,-1.32,5.86,.55,1.34,dark);
    g.box(0,y+4.78,-1.32,6.25,.23,1.64,bone);
    g.box(0,y+4.97,-1.32,5.35,.17,1.23,brick);
    for(let i=-2;i<=2;i++) g.box(i*.8,y+4.4,-.62,.26,.32,.11,gold);
    g.jewel(0,y+5.14,-1.31,.53,1.41,gold);
    for(let i=0;i<3;i++) {
        const {x,z,color}=SITES[i], base=landY(x,z)+.19;
        g.tower(x,base-.44,z,2.04,1.9,.36,0x807c68,10);
        g.tower(x,base-.08,z,1.8,1.74,.15,0xffe4ab,10);
        g.ring(x,base+.077,z,1.47,.11,color,10);
        g.tower(x,base+.07,z,.68,.55,.52,dark,6);
        g.tower(x,base+.59,z,.64,.64,.11,gold,6);
        for(const j of [-1,1]) {
            pillar(g,x+j*2.1,base-.48,z-1.43,2.7+i*.59,color);
            banner(g,x+j*2.78,z+.49,2.28,color);
        }
        if(i===0) {
            for(const j of [-1,1]) {
                pillar(g,x-2.4,base-.4,z+j*3.26,3+j*.59,color);
                g.box(x-2.4,base+2.22+j*.59,z+j*3.26,1.4,.24,1.4,bone,.24);
            }
        }
        if(i===1) for(let k=0;k<9;k++) {
            const a=k*.53;
            g.jewel(x+Math.cos(a)*3,base+.35,z-2-Math.sin(a)*1.24,.41,1.4+random(),color);
        }
        if(i===2) for(let k=-2;k<=2;k++) {
            g.tower(x+k*1.14,base-1,z-3.8,.72,.41,4.53-Math.abs(k),dark,5);
            g.jewel(x+k*1.14,base+3.5-Math.abs(k),z-3.8,.39,1.28,color);
        }
    }
}
function camp(g:Chisel) {
    const x=-3.96,z=11.76,y=landY(x,z);
    shade(g,x+.18,z,2.14,0x629c56,.95);
    // A saffron ridge tent with an open flap, bedroll and survey crates.
    for(const s of [-1,1]) {
        const u=x+s*1.54;
        g.quad([x,y+2.17,z-1.47],[x,y+2.17,z+1.47],[u,y,z+1.47],[u,y,z-1.47],s===1?0xda6940:0xf6ad4a,false);
        g.tri([x,y+2.17,z+1.47],[u,y,z+1.47],[x,y,z+1.47],0xfaad55,false);
        g.tri([x,y+2.17,z-1.47],[u,y,z-1.47],[x,y,z-1.47],brick,false);
        g.box(u,y+.12,z,.1,.2,3.1,timber);
        g.tower(x,y-.12,z+s*1.5,.076,.065,2.52,timber);
    }
    g.tri([x,y+1.6,z+1.495],[x+.77,y,z+1.495],[x-.77,y,z+1.495],dark,false);
    g.box(x,y+2.16,z,.14,.14,3.33,timber);
    banner(g,-5.94,10.74,3.35,0xf85739);
    for(let j=0;j<2;j++) {
        const xx=-2.31+j*.63, zz=13.53+j*.54, h=landY(xx,zz);
        g.box(xx,h+.32,zz,.76,.65,.71,0xc88749);
        for(const k of [-1,1]) g.box(xx+.23*k,h+.34,zz,.11,.69,.74,timber);
    }
    for(let j=0;j<9;j++) {
        const a=TAU*j/9;
        g.tower(3.1+Math.cos(a)*.75,landY(3.1,13),13+Math.sin(a)*.75,.29,.22,.28,rock,6);
    }
    g.tower(3.1,landY(3.1,13),13,.59,.53,.16,dark,9);
    g.jewel(3.1,landY(3.1,13)+.56,13,.43,1.15,0xff812e);
    g.jewel(3.08,landY(3.1,13)+.42,13.26,.27,.94,0xffdb50);
    for(const [xx,zz,dir] of [[1.59,9.7,1],[-1.76,5.64,-1],[5.6,-6,1]]) {
        const h=landY(xx,zz);
        g.tower(xx,h-.1,zz,.096,.096,1.93,timber);
        g.box(xx,h+1.42,zz,1.19,.45,.14,brick);
        g.tri([xx+.54*dir,h+1.8,zz],[xx+dir*.94,h+1.42,zz],[xx+.54*dir,h+1.07,zz],brick,false);
        g.box(xx,h+1.42,zz+.08,.65,.09,.06,bone);
    }
    for(const k of [-1,1]) {
        g.box(-10,.89,4+k*1.24,7.92,.25,.18,timber);
        for(let j=0;j<=4;j++) {
            g.tower(-13.68+j*1.84,.05,4+k*1.46,.145,.128,1.69,timber,6);
            g.tower(-13.68+j*1.84,1.5,4+k*1.46,.15,.15,.105,bone,6);
        }
    }
    for(let i=0;i<18;i++) g.box(-13.69+i*.435,1,4,.41,.18,3.02+jitter(.24),pick([0xc6824f,0xd69458,0xc87b43]));
}
export function scenery() {
    const g=new Chisel();
    groundPlane(g); camp(g); monuments(g);
    for(const s of SOLIDS) (s.tree?pine:crag)(g,s.x,s.z,s.r);
    return g;
}
export function explorer() {
    const g=new Chisel();
    g.tower(0,.39,0,.42,.27,.62,0x17657a,8,.79);
    g.tower(0,.48,0,.418,.4,.095,0xfee2a4,8,.81);
    g.tower(0,.82,0,.34,.38,.16,timber,8,.79);
    g.box(0,1.34,-.046,.68,.65,.62,0xf6bb82);
    g.tower(0,1.13,.012,.48,.52,.54,0x4e3031,9,.91);
    g.box(0,1.33,-.335,.59,.42,.18,0xffce92);
    for (const s of [-1,1]) {
        g.box(.145*s,1.37,-.436,.066,.107,.035,0x162b3c);
        g.box(.404*s,.81,.003,.19,.41,.32,0x197785);
        g.box(.404*s,.59,-.056,.19,.18,.25,0xfabd7b);
    }
    g.tower(0,1.015,0,.48,.45,.18,0xf34129,9,.92);
    g.box(-.32,.91,.37,.18,.63,.088,0xde3622,.23);
    g.box(0,.76,.355,.55,.51,.264,0x784133);
    g.box(0,.85,.39,.56,.24,.25,0xc88240);
    g.box(0,.78,.533,.12,.14,.035,gold);
    g.tower(0,1.6,0,.73,.68,.087,0xffdf82,12);
    g.tower(0,1.68,0,.49,.367,.32,0xf3ad41,10);
    g.tower(0,1.68,0,.508,.48,.126,0xda3d2e,10);
    g.jewel(.39,1.99,.04,.113,.51,0x35cbbb);
    return g;
}
export function boot() {
    const g=new Chisel();
    g.box(0,-.14,0,.23,.3,.26,dark);
    g.box(0,-.33,-.067,.26,.24,.4,0x663b33);
    g.box(0,-.4,-.067,.27,.086,.42,0x3e3441);
    return g;
}
export function gem(c:number) {
    const g=new Chisel();
    g.jewel(0,0,0,.465,1.47,c);
    g.ring(0,.02,0,.64,.065,0xffe980,10);
    for(let i=0;i<4;i++) g.jewel(.7*Math.cos(i*1.571),.06,.7*Math.sin(i*1.571),.089,.28,0xfff3ad);
    return g;
}
export function sunWheel() {
    const g=new Chisel();
    g.ring(0,0,0,1.22,.18,0xffd252,24);
    g.ring(0,0,0,1.01,.065,0xfff8b4,24);
    for(let i=0;i<12;i++) {
        const a=i*TAU/12;
        g.tri([1.34*Math.cos(a-.1),0,1.34*Math.sin(a-.1)],
              [1.34*Math.cos(a+.1),0,1.34*Math.sin(a+.1)],
              [1.75*Math.cos(a),0,1.75*Math.sin(a)],0xffe576,false);
    }
    return g;
}
export function footing(x:number,z:number) {
    let h=ground(x,z);
    if(Math.hypot(x,z)<2.97) h=Math.max(h,1.13);
    for(const s of SITES) if(Math.hypot(x-s.x,z-s.z)<1.88) h=Math.max(h,landY(s.x,s.z)+.26);
    return h;
}
