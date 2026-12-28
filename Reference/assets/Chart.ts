import { Expedition, SITES, SKETCH, shore, TRAILS, SOLIDS, zone } from './Island';

const deep='#102f3a', cream='#fff6d6', mint='#a2f6ce', gold='#ffda78', white='#fffefa';
const color=(i:number)=>'#'+SITES[i].color.toString(16).padStart(6,'0');
const font='system-ui, "Microsoft YaHei", sans-serif';

// Web Desktop vector overlay. Only the HUD is drawn here, every character and landscape
// triangle is rendered in the Cocos scene. No network, textures, icons or embedded fonts.
export class Chart {
    ui=document.createElement('canvas');
    c=this.ui.getContext('2d')!;
    base=document.createElement('canvas');
    game:HTMLCanvasElement;
    probe=new URLSearchParams(location.search).has('inspect');
    constructor(game:HTMLCanvasElement) {
        this.game=game;
        this.ui.id='isle-hud'; this.ui.setAttribute('role','img');
        this.ui.style.cssText='position:fixed;pointer-events:none;z-index:30;display:block';
        document.body.appendChild(this.ui);
        this.base.width=this.base.height=576;
        const m=this.base.getContext('2d')!;
        m.fillStyle='#276271';m.fillRect(0,0,576,576);
        for(let x=0;x<576;x+=2) for(let z=0;z<576;z+=2) {
            const a=(x-288)/8,b=(z-288)/8,d=shore(a,b);
            if(d < -2.25) continue;
            m.fillStyle=d<0?'#368998':d<1.8?'#ecd598':b<-13?'#79b7ad':a>9?'#c7bb69':'#89bb79';
            m.fillRect(x,z,2,2);
        }
        m.translate(288,288); m.scale(8,8);
        m.strokeStyle='#ffe7a9';m.lineWidth=1.35;m.lineCap='round';
        for(const [x,z,u,v] of TRAILS) {m.beginPath();m.moveTo(x,z);m.lineTo(u,v);m.stroke();}
        m.fillStyle='#a76641';m.fillRect(-14,2.54,8,2.92);
        for(const p of SOLIDS) {
            m.fillStyle=p.tree?'#428669':'#687879';
            m.beginPath(); m.arc(p.x,p.z,p.tree?.69:p.r,0,Math.PI*2);m.fill();
        }
        m.fillStyle='#ee6943';m.beginPath();m.moveTo(-1,13);m.lineTo(0,11);m.lineTo(1,13);m.fill();
    }
    box(x:number,y:number,w:number,h:number,r:number,fill:string,edge='') {
        const c=this.c;c.beginPath();c.roundRect(x,y,w,h,r);
        c.fillStyle=fill;c.fill();
        if(edge) {c.lineWidth=1.4;c.strokeStyle=edge;c.stroke();}
    }
    text(t:string,x:number,y:number,size:number,ink=cream,weight=600,align:CanvasTextAlign='center') {
        const c=this.c; c.font=weight+' '+size+'px '+font;c.textBaseline='middle';
        c.fillStyle=ink;c.textAlign=align;c.fillText(t,x,y);
    }
    disc(x:number,y:number,r:number,fill:string,edge='',w=1) {
        const c=this.c;c.beginPath();c.arc(x,y,r,0,Math.PI*2);
        if(fill){c.fillStyle=fill;c.fill();}
        if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke();}
    }
    diamond(x:number,y:number,r:number,fill:string,edge:string) {
        const c=this.c;c.beginPath();c.moveTo(x,y-1.22*r);c.lineTo(x+r,y);c.lineTo(x,y+1.22*r);
        c.lineTo(x-r,y);c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=edge;c.lineWidth=2;c.stroke();
        if(fill!==deep) { c.beginPath();c.moveTo(x,y-r*.87);c.lineTo(x-r*.71,y);c.lineTo(x,y+r*.28);c.fillStyle='#ffffffac';c.fill(); }
    }
    compass(s:Expedition,x:number,y:number,r:number,large:boolean) {
        const c=this.c,unit=r/36;
        c.save();c.translate(x,y); this.disc(0,0,r+7,deep,'#ffe2a1',2);
        c.save(); c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.clip();
        c.drawImage(this.base,-r,-r,2*r,2*r);c.restore();
        this.disc(0,0,large?10:5,deep,gold,2);
        if(large) {this.text('日',0,1,13,gold);this.text('南岸营地',0,15*unit,14,deep,800);}
        for(let i=0;i<3;i++) {
            const t=SITES[i],u=t.x*unit,v=t.z*unit;
            this.diamond(u,v,large?11:6,s.found[i]?deep:color(i),s.found[i]?cream:deep);
            if(s.found[i]) this.text('✓',u,v,large?15:10,white);
            if(large) {
                this.box(u-45,v+17,90,25,7,deep+'e8');
                this.text(t.title,u,v+29,15,cream);
            }
        }
        c.save(); c.translate(s.x*unit,s.z*unit);c.rotate(-s.angle);
        const f=large?1.28:.95; c.scale(f,f);
        c.beginPath(); c.moveTo(0,-11); c.lineTo(7,7); c.lineTo(0,4); c.lineTo(-7,7); c.closePath();
        c.fillStyle=white;c.fill();c.strokeStyle=deep;c.lineWidth=2.1;c.stroke();c.restore();
        this.disc(0,-r,11,deep);this.text('N',0,-r,12,gold,800);c.restore();
    }
    draw(s:Expedition,camX:number,camZ:number,seconds:number) {
        const rect=this.game.getBoundingClientRect();
        if(!rect.width||!rect.height) return;
        const style=this.ui.style;
        style.left=rect.left+'px';style.top=rect.top+'px';style.width=rect.width+'px';style.height=rect.height+'px';
        const W=Math.max(1000,720*rect.width/rect.height), H=720;
        const px=Math.min(2,Math.max(1,rect.width*devicePixelRatio/W));
        if(this.ui.width!==Math.round(W*px)||this.ui.height!==Math.round(H*px)) {
            this.ui.width=Math.round(W*px);this.ui.height=Math.round(H*px);
        }
        const c=this.c;c.setTransform(px,0,0,px,0,0);c.clearRect(0,0,W,H);
        const q=W/2;
        this.box(24,23,244,101,19,deep+'ed','#ffffff74');
        this.text('遗迹岛探索',44,50,22,white,750,'left');
        this.text(SKETCH?'起始工程':'遗物    '+s.count+' / 3',44,91,17,gold,700,'left');
        for(let i=0;i<3;i++) this.diamond(167+33*i,90,10,s.found[i]?color(i):deep,color(i));
        this.box(q-84,25,168,39,19,deep+'e0','#ffffff66');
        this.text('◇   '+zone(s.x,s.z),q,45,17,cream);
        if(!SKETCH) {
            this.compass(s,W-108,111,75,false);
            this.box(W-168,202,120,32,16,deep+'e9');
            this.text('M   岛屿地图',W-108,218,14,white);
        }
        const hint=SKETCH?'营地走查   ·   待实现探索任务':
            s.near?(s.ready?'E   点亮日轮祭坛':'E   查看祭坛   ·   尚缺 '+(3-s.count)+' 枚'):
            s.ready?'集齐三枚遗物   ·   返回日轮祭坛':
            '寻访三处遗迹   ·   靠近拾取遗物';
        const tip=s.life>0?s.message:hint;
        if(!s.won) {
            const panel=Math.max(268,tip.length*18+46);
            this.box(q-panel/2,H-121,panel,43,21,deep+'eb',s.life>0||s.ready?gold:'#fff5cb88');
            this.text(tip,q,H-99,17,s.life>0||s.ready?gold:white);
            const controls=SKETCH?[['WASD','营地移动']]:[['WASD','移动'],['Shift','奔跑'],['E','交互'],['R','重生'],['T','长按重置']];
            const span=SKETCH?174:596;
            this.box(q-span/2,H-64,span,46,14,deep+'e9','#ffffff57');
            let x=q-span/2+18;
            for(const [key,label] of controls) {
                const w=key.length>1?61:28;
                this.box(x,H-54,w,26,6,'#ffffff1e','#fff4d9a6');
                this.text(key,x+w/2,H-41,14,cream,750);this.text(label,x+w+10,H-41,15,white,500,'left');
                x+=w+10+label.length*15+24;
            }
        }
        if(s.map) {
            this.box(0,0,W,H,0,'#061925ae');
            this.box(q-449,63,898,594,30,deep,'#ffecb6');
            this.compass(s,q-143,360,246,true);
            this.text('遗迹岛航图',q+155,158,30,white,750,'left');
            this.text('北向上  ·  白色指针是你',q+155,202,16,mint,500,'left');
            for(let i=0;i<3;i++) {
                const y=272+57*i;
                this.diamond(q+167,y,10,color(i),cream);
                this.text(SITES[i].title,q+193,y,17,white,700,'left');
                this.text(s.found[i]?'已取得':'待探索',q+387,y,15,s.found[i]?mint:gold,600,'right');
            }
            this.text('从西侧木桥穿过水道',q+155,455,16,cream,500,'left');
            this.text('集齐后到中心按 E 点亮祭坛',q+155,487,16,cream,500,'left');
            this.box(q+155,548,233,46,14,gold);
            this.text('M  /  Esc     收起地图',q+271,571,17,deep,750);
        }
        if(s.won) {
            this.box(0,0,W,H,0,'#081d2931');
            this.box(q-214,H-227,428,194,24,deep+'f6',gold);
            for(let i=0;i<3;i++) this.diamond(q-37+i*37,H-193,10,color(i),cream);
            this.text('日轮已点亮',q,H-146,31,gold,800);
            this.text('三枚遗物归位  ·  探索完成',q,H-101,18,white);
            this.text('长按 T 开启新旅程',q,H-64,15,mint);
        }
        if (s.hold>0 && s.hold<1.2) {
            this.box(q-130,91,260,40,12,deep);
            this.box(q-117,107,234,8,4,'#356574');
            this.box(q-117,107,234*s.hold/1.2,8,4,gold);
        }
        this.ui.setAttribute('aria-label','遗迹岛探索 '+zone(s.x,s.z)+' 遗物 '+s.count+'/3 '+(s.won?'已点亮':tip));
        if(this.probe) this.ui.dataset.state=JSON.stringify({
            x:s.x,z:s.z,camX,camZ,seconds,count:s.count,found:s.found,won:s.won,near:s.near,
            ready:s.ready,map:s.map,message:s.message,resets:s.resets,rescues:s.rescues,
            completions:s.completions,starter:SKETCH,zone:zone(s.x,s.z)
        });
    }
    dispose() { this.ui.remove(); }
}
