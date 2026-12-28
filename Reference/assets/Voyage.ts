import { _decorator, Component, Node, Camera, Color, Material, Mesh, game, Vec3 } from 'cc';
import { Expedition, HOME, SITES, SKETCH, landY } from './Island';
import { Chisel, pigment } from './Chisel';
import { scenery, explorer, boot, gem, sunWheel, footing } from './Atoll';
import { Chart } from './Chart';
const { ccclass } = _decorator;
const accepted = new Set(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight',
    'ShiftLeft','ShiftRight','KeyE','KeyR','KeyM','Escape','KeyT']);

@ccclass('Voyage')
export class Voyage extends Component {
    private state=new Expedition();
    private held=new Set<string>();
    private hero:Node;
    private boots:Node[]=[];
    private shadow:Node;
    private sky:Node;
    private chart:Chart;
    private mat:Material;
    private meshes:Mesh[]=[];
    private gems:Node[]=[];
    private sockets:Node[]=[];
    private wheel:Node;
    private t=0; private phase=0;
    private cx=HOME.x; private cz=HOME.z; private cy=1; private jump=0;
    private down=(e:KeyboardEvent)=>{
        if(!accepted.has(e.code) || e.ctrlKey || e.metaKey || e.altKey) return;
        e.preventDefault();
        if(!this.held.has(e.code)&&!e.repeat) this.state.command(e.code);
        this.held.add(e.code);
    };
    private up=(e:KeyboardEvent)=>{this.held.delete(e.code);};
    private release=()=>{this.held.clear();};
    start() {
        this.mat=pigment();
        this.sky=new Node('Following camera');this.node.addChild(this.sky);
        const lens=this.sky.addComponent(Camera);
        lens.projection=Camera.ProjectionType.ORTHO; lens.orthoHeight=10.95;
        lens.near=.12; lens.far=150;
        lens.clearFlags=Camera.ClearFlag.SOLID_COLOR;
        lens.clearColor=new Color(46,150,184,255);
        const emit=(g:Chisel,name:string,p=this.node)=>g.emit(p,this.mat,this.meshes,name);
        emit(scenery(),'Ruin island');
        this.hero=emit(explorer(),'Surveyor');
        for(const s of [-1,1]) {
            const foot=emit(boot(),'Boot',this.hero);
            foot.setPosition(s*.174,.47,0);this.boots.push(foot);
        }
        const disk=new Chisel();disk.tower(0,0,0,.56,.56,.018,0x626843,12,.65);
        this.shadow=emit(disk,'Footprint');
        for(const spot of SITES) {
            this.gems.push(emit(gem(spot.color),spot.gem));
            this.sockets.push(emit(gem(spot.color),'Sun key'));
        }
        this.wheel=emit(sunWheel(),'Sun disc');
        this.chart=new Chart(game.canvas as HTMLCanvasElement);
        window.addEventListener('keydown',this.down);
        window.addEventListener('keyup',this.up);
        window.addEventListener('blur',this.release);
        document.addEventListener('visibilitychange',this.release);
    }
    update(elapsed:number) {
        const dt=Math.min(.08,elapsed), s=this.state;
        this.t+=dt;
        const key=(a:string,b:string)=>Number(this.held.has(a)||this.held.has(b));
        s.tick(dt,{east:key('KeyD','ArrowRight')-key('KeyA','ArrowLeft'),
            south:key('KeyS','ArrowDown')-key('KeyW','ArrowUp'),
            run:!!key('ShiftLeft','ShiftRight'),hold:this.held.has('KeyT')});
        const y=footing(s.x,s.z);
        if(s.moving) this.phase+=dt*(s.running?16:11);
        const stride=s.moving?Math.sin(this.phase):0;
        this.hero.setPosition(s.x,y+Math.abs(stride)*.083+.023,s.z);
        this.hero.setRotationFromEuler(0,s.angle*180/Math.PI,0);
        this.boots[0].setRotationFromEuler(stride*39,0,0);
        this.boots[1].setRotationFromEuler(-stride*39,0,0);
        this.shadow.setPosition(s.x+.095,y+.047,s.z-.04);
        // Exponential follow, with an immediate cut on rescue and reset.
        const k=s.jump!==this.jump?1:1-Math.exp(-dt*7.2);
        this.jump=s.jump;
        { this.cx+=(s.x-this.cx)*k; this.cz+=(s.z-this.cz)*k; this.cy+=(y-this.cy)*k; }
        this.sky.setPosition(this.cx, this.cy+28,this.cz+24.7);
        this.sky.lookAt(new Vec3(this.cx,this.cy,this.cz-2.9));
        this.gems.forEach((g,i)=>{
            const p=SITES[i];g.active=!s.found[i];
            g.setPosition(p.x,landY(p.x,p.z)+2.04+.2*Math.sin(this.t*2.5+i),p.z);
            g.setRotationFromEuler(0,this.t*64,0);
            const r=this.sockets[i];r.active=s.found[i];
            r.setPosition((i-1)*1.22,4.3-.27*Math.abs(i-1),-.88);
            r.setRotationFromEuler(0,this.t*70,0);r.setScale(.64,.64,.64);
        });
        this.wheel.active=s.ready;
        this.wheel.setPosition(0,4.18,-1.12);
        this.wheel.setRotationFromEuler(90,0,this.t*(s.won?35:10));
        const f=s.won?1.49:1;this.wheel.setScale(f,f,f);
        this.chart.draw(s,this.cx,this.cz,this.t);
    }
    onDestroy() {
        window.removeEventListener('keydown',this.down);
        window.removeEventListener('keyup',this.up);
        window.removeEventListener('blur',this.release);
        document.removeEventListener('visibilitychange',this.release);
        this.chart?.dispose(); for(const mesh of this.meshes) mesh.destroy(); this.mat?.destroy();
    }
}
