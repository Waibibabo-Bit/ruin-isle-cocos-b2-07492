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
export const SKETCH = true;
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
    // A04–A06: implement unique pickups, locked / ready / completed transitions.
    // A07–A09: implement rescue, hold-to-reset and the map toggle.
    command(key:string) {
        if (key==='KeyE') this.say('待实现  ·  遗物与祭坛');
    }
    // A02–A03: replace this camp walk with full-island navigation and collision.
    tick(dt:number, keys:Keys) {
        this.life=Math.max(0,this.life-dt);
        this.moving=!!(keys.east||keys.south);
        if (!this.moving) return;
        this.angle=Math.atan2(-keys.east,-keys.south);
        this.x=Math.max(-3,Math.min(3,this.x+keys.east*dt*4));
        this.z=Math.max(9,Math.min(15,this.z+keys.south*dt*4));
    }
}
