// Shared world coordinates in metres. North is -Z. The terrain and map use the same shoreline.
export type Point = { x: number, z: number };
export const HOME: Point = { x: 0, z: 12 };
export const ALTAR: Point = { x: 0, z: 0 };
export const SITES = [
    { x: -21, z: 4, title: '潮汐石廊', gem: '潮汐', color: 0x26e8fa },
    { x: 20, z: 8, title: '琥珀林地', gem: '琥珀', color: 0xffb437 },
    { x: 4, z: -22, title: '星辉峰顶', gem: '星辉', color: 0xcf8aff }
];
export const TRAILS = [
    [0, 17, 0, 0], [0, 4, -21, 4], [0, 8, 20, 8], [0, 0, 4, -4],
    [4, -4, 4, -22], [-21, 4, -16, -9], [-16, -9, 4, -15],
    [4, -15, 16, -8], [16, -8, 20, 8]
];
export const dist = (x: number, z: number, p: Point) => Math.hypot(x - p.x, z - p.z);
export const clamp = (n: number, hi = 1) => Math.max(0, Math.min(hi, n));
export function trail(x: number, z: number) {
    let d = 100;
    for (const [a,b,c,e] of TRAILS) {
        const r = c-a, s = e-b;
        const t = clamp(((x-a)*r + (z-b)*s) / (r*r+s*s));
        d = Math.min(d, Math.hypot(x-a-t*r, z-b-t*s));
    }
    return d;
}
export function shore(x: number, z: number) {
    const a = Math.atan2(z, x);
    const outer = 29.8 + 2.1*Math.sin(a*5+.3) + 1.3*Math.cos(a*8) + .72*Math.sin(a*13)
        - Math.hypot(x*.95, z);
    const inlet = Math.hypot(x+10+.75*Math.sin((z-4)*.24), Math.min(0,z+5)) - 2.25 - clamp((z-7)*.12,4);
    return Math.min(outer, inlet);
}
export const bridge = (x: number, z: number) => x >= -13.8 && x <= -6.2 && Math.abs(z-4) < 1.48;
export function landY(x: number, z: number) {
    const d = shore(x,z);
    const peak = 3.9*Math.exp(-((x-4)**2+(z+22)**2)/94);
    const ridge = 1.3*Math.exp(-((x+20)**2+(z+7)**2)/66);
    const meadow = .86 + .18*Math.sin(.45*x)*Math.cos(.38*z)+.12*Math.cos(.69*z+x*.1) + peak + ridge;
    return Math.min(.46*d, meadow*clamp(d*.32+.35));
}
export function ground(x: number, z: number) {
    return bridge(x,z) ? 1.09 : Math.max(.02,landY(x,z));
}
export function seed(start: number) {
    let state = start>>>0;
    return () => ((state = (Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
}
type Solid = Point & { r: number, tree: boolean };
// Keep the roads clear and use the same trunks and boulders for scene and collision.
export const SOLIDS: Solid[] = [
    {x:0,z:-8,r:1.65,tree:false}, {x:-2.3,z:-8.6,r:1.18,tree:false},
    {x:-4.3,z:-8,r:1.1,tree:false}, {x:1.4,z:-9.7,r:1.12,tree:false},
    {x:6,z:12,r:1.24,tree:false}, {x:7.1,z:13.2,r:.78,tree:false}
];
const random = seed(7492);
for (let i=0; i<550; i++) {
    const x=random()*59-29.5, z=random()*56-28, tree=random()<.72;
    const r=tree?.25+random()*.17:.57+random()*.78;
    if (shore(x,z)<2.5 || trail(x,z)<r+1.25 || [HOME,ALTAR,...SITES].some(p=>dist(x,z,p)<r+4.1)) continue;
    if (SOLIDS.some(p=>dist(x,z,p)<p.r+r+1.44)) continue;
    if ((x<0 && x>-7 && z>8.7 && z<15.5) || (x>-3.6 && x<1 && z>2.5 && z<7)) continue;
    if (z>8 && z<13.3 && x>0 && x<20) continue;
    SOLIDS.push({x,z,r,tree});
}
export const zone = (x:number,z:number) => {
    if (Math.hypot(x,z)<5) return '日轮祭坛';
    if (bridge(x,z)) return '潮汐木桥';
    if (z < -12) return '星辉峰顶';
    if (x < -8) return '潮汐石廊';
    if (x > 9) return '琥珀林地';
    if (z > 9) return '南岸营地';
    return '风息草原';
};
export type Keys = { east: number, south: number, run: boolean, hold: boolean };
export const SKETCH = false;
export class Expedition {
    x = HOME.x; z = HOME.z; angle = 0;
    found = [false,false,false];
    won = false; map = false; moving = false; running = false;
    message = ''; life = 0;
    hold = 0; resets = 0; rescues = 0; completions = 0; jump = 0;
    get count() { return this.found.filter(Boolean).length; }
    get ready() { return this.count===3; }
    get near() { return dist(this.x,this.z,ALTAR) <= 2.45; }
    say(msg:string) { this.message = msg; this.life = 2.2; }
    private home() {
        this.x = HOME.x; this.z = HOME.z; this.angle = 0;
        this.moving = this.running = this.map = false; this.jump++;
    }
    private reset() {
        this.home(); this.found.fill(false); this.won=false;
        this.resets++; this.rescues=0; this.completions=0;
        this.say('新旅程开始  ·  遗物已复位');
    }
    private rescue(water:boolean) {
        this.home(); this.rescues++;
        this.say(water ? '落水获救  ·  已保留遗物' : '返回营地  ·  已保留遗物');
    }
    command(key:string) {
        if (this.won) return;
        if (key==='KeyM' || (key==='Escape' && this.map)) { this.map=!this.map; return; }
        if (key==='KeyR') { this.rescue(false); return; }
        if (key!=='KeyE' || this.map) return;
        if (!this.near) { this.say('靠近日轮祭坛后按 E'); return; }
        if (!this.ready) { this.say('祭坛沉睡中  ·  还缺 '+(3-this.count)+' 枚遗物'); return; }
        this.won=true; this.completions++; this.moving=this.running=false; this.life=0;
    }
    private obstructed(x:number,z:number) {
        return SOLIDS.some(o=>dist(x,z,o)<o.r+.27);
    }
    tick(dt:number, keys:Keys) {
        this.life=Math.max(0,this.life-dt);
        const before=this.hold;
        this.hold=keys.hold ? Math.min(1.2,before+dt) : 0;
        if (before<1.2 && this.hold>=1.2) this.reset();
        this.moving=false; this.running=false;
        if (this.won || this.map || keys.hold) return;
        const {east,south}=keys, len=Math.hypot(east,south);
        if (!len) return;
        const speed=keys.run?8.5:5.2;
        this.angle=Math.atan2(-east,-south);
        // Small axis-separated steps let the player slide around trunks without tunnelling.
        const n=Math.ceil(dt*speed/.095), step=(dt*speed)/(n*len);
        const ox=this.x, oz=this.z;
        for(let i=0;i<n;i++) {
            const x=this.x+east*step, z=this.z+south*step;
            if (!this.obstructed(x,this.z)) this.x=x;
            if (!this.obstructed(this.x,z)) this.z=z;
            if (shore(this.x,this.z)<0 && !bridge(this.x,this.z)) { this.rescue(true); return; }
            SITES.forEach((s,id)=>{
                if (!this.found[id] && dist(this.x,this.z,s)<1.65) {
                    this.found[id]=true;
                    this.say('获得'+s.gem+'遗物  ·  '+(this.ready?'返回日轮祭坛':this.count+' / 3'));
                }
            });
        }
        this.moving=this.x!==ox||this.z!==oz;
        this.running=this.moving && keys.run;
    }
}
