import { Node, MeshRenderer, Material, utils, gfx, Mesh } from 'cc';
export type V = [number,number,number];
export const TAU = Math.PI*2;
export const tint=(c:number,k:number) => {
    const v=(n:number)=>Math.min(255,Math.max(0,Math.round((n&255)*k)));
    return (v(c>>16)<<16)+(v(c>>8)<<8)+v(c);
};

// Flat triangle colours are baked once. All fixed objects share a handful of buffers.
export class Chisel {
    pos:number[]=[]; rgb:number[]=[];
    tri(a:V,b:V,c:V,ink:number,lit=true) {
        let q=1;
        if(lit) {
            const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],l=c[0]-a[0],m=c[1]-a[1],n=c[2]-a[2];
            const x=v*n-w*m, y=w*l-u*n, z=u*m-v*l;
            const sun=(-.52*x+.77*y+.37*z)/(Math.hypot(x,y,z)||1);
            q=.77+.31*Math.max(0,sun)+.06*sun;
        }
        const r=(ink>>16&255)*q/255,g=(ink>>8&255)*q/255,blue=(ink&255)*(.88*q+.12)/255;
        this.pos.push(...a,...b,...c);
        for(let i=0;i<3;i++) this.rgb.push(r,g,blue,1);
    }
    quad(a:V,b:V,c:V,d:V,col:number,lit=true) {
        this.tri(a,b,c,col,lit); this.tri(a,c,d,col,lit);
    }
    box(x:number,y:number,z:number,w:number,h:number,d:number,c:number,a=0) {
        const si=Math.sin(a),co=Math.cos(a);
        const p=(u:number,v:number,t:number):V=>[x+(u*w*co+t*d*si)/2,y+v*h/2,z+(t*d*co-u*w*si)/2];
        const a0=p(-1,-1,-1),b0=p(-1,-1,1),c0=p(1,-1,1),d0=p(1,-1,-1),
              a1=p(-1,1,-1),b1=p(-1,1,1),c1=p(1,1,1),d1=p(1,1,-1);
        this.quad(a1,b1,c1,d1,c); this.quad(d0,c0,b0,a0,c);
        this.quad(a0,b0,b1,a1,c); this.quad(b0,c0,c1,b1,c);
        this.quad(c0,d0,d1,c1,c); this.quad(d0,a0,a1,d1,c);
    }
    tower(x:number,y:number,z:number,lo:number,hi:number,h:number,c:number,sides=7,rz=1,a=0,dx=0) {
        const p=(i:number,t:number):V=>[x+dx*t+Math.cos(i*TAU/sides+a)*(t?hi:lo),y+h*t,z+Math.sin(i*TAU/sides+a)*(t?hi:lo)*rz];
        for(let i=0;i<sides;i++) {
            const s=p(i,0),t=p(i+1,0),u=p(i,1),v=p(i+1,1);
            if (hi) { this.tri(s,u,v,c); this.tri([x+dx,y+h,z],v,u,c); }
            if (lo) { this.tri(s,v,t,c); this.tri([x,y,z],s,t,c); }
        }
    }
    ring(x:number,y:number,z:number,r:number,w:number,c:number,sides=32) {
        const p=(i:number,t:number):V=>[x+(r+t)*Math.cos(i*TAU/sides),y,z+(r+t)*Math.sin(i*TAU/sides)];
        for(let i=0;i<sides;i++) this.quad(p(i,0),p(i+1,0),p(i+1,w),p(i,w),c,false);
    }
    jewel(x:number,y:number,z:number,r:number,h:number,c:number) {
        this.tower(x,y-h*.5,z,0,r,h*.54,c,5);
        this.tower(x,y+h*.04,z,r,0,h*.46,tint(c,1.22),5);
    }
    // Split the triangle soup on face boundaries. No 16-bit index wrapping.
    emit(parent:Node,mat:Material,meshes:Mesh[],name:string) {
        const root=new Node(name); parent.addChild(root);
        for(let i=0;i<this.pos.length/3;i+=54000) {
            const body=new Node('Faces'); root.addChild(body);
            const rd=body.addComponent(MeshRenderer);
            const mesh=utils.createMesh({
                positions:this.pos.slice(i*3,(i+54000)*3),
                colors:this.rgb.slice(i*4,(i+54000)*4)
            },undefined,{calculateBounds:true});
            rd.mesh=mesh; rd.setMaterial(mat,0); meshes.push(mesh);
        }
        return root;
    }
}
export function pigment() {
    const material=new Material();
    material.initialize({effectName:'builtin-unlit',defines:{USE_VERTEX_COLOR:true},
        states:{rasterizerState:{cullMode:gfx.CullMode.NONE}}});
    return material;
}
