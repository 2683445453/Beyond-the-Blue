import * as THREE from 'three'

const tau = Math.PI * 2

// One indexed mesh for the terrain, architecture and foreshore of each island.
export class Batch {
  constructor(x,z,a) {
    this.x=x; this.z=z; this.c=Math.cos(a); this.s=Math.sin(a)
    this.points=[]; this.paints=[]; this.indices=[]
  }
  map(x,z) {
    return [this.x+this.c*x-this.s*z,this.z+this.s*x+this.c*z]
  }
  point(x,y,z,ink,kind=0) {
    this.points.push(this.x+this.c*x-this.s*z,y,this.z+this.s*x+this.c*z)
    this.paints.push(ink>>16&255,ink>>8&255,ink&255,kind)
    return this.points.length/3-1
  }
  face(vertices,ink,kind=0) {
    const start=this.points.length/3
    for (let p of vertices) this.point(p[0],p[1],p[2],ink,kind)
    for(let i=2;i<vertices.length;i++) this.indices.push(start,start+i-1,start+i)
  }
  finish(material) {
    const geo=new THREE.BufferGeometry()
    geo.setAttribute('position',new THREE.Float32BufferAttribute(this.points,3))
    geo.setAttribute('pigment',new THREE.Uint8BufferAttribute(this.paints,4))
    geo.setIndex(this.indices)
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    return new THREE.Mesh(geo,material)
  }
}

// Local horizontal coordinate frames make roof overhangs, doorways and piers
// share the orientation of their parent structure.
export class Frame {
  constructor(batch,x=0,y=0,z=0,a=0) {
    this.b=batch; this.x=x; this.y=y; this.z=z; this.a=a
    this.c=Math.cos(a); this.s=Math.sin(a)
  }
  p(x,y,z) {
    return [this.x+x*this.c-z*this.s,this.y+y,this.z+x*this.s+z*this.c]
  }
  sub(x,y,z,a=0) { return new Frame(this.b,...this.p(x,y,z),this.a+a) }
  face(ink, ...p) { this.b.face(p.map(v=>this.p(...v)),ink) }
  box(x,y,z,w,h,d,ink,kind=0) {
    const x0=x-w/2,x1=x+w/2,y0=y-h/2,y1=y+h/2,z0=z-d/2,z1=z+d/2
    const a=this.p(x0,y0,z0),b=this.p(x1,y0,z0),c=this.p(x1,y0,z1),e=this.p(x0,y0,z1)
    const A=this.p(x0,y1,z0),B=this.p(x1,y1,z0),C=this.p(x1,y1,z1),E=this.p(x0,y1,z1)
    this.b.face([A,E,C,B],ink,kind)
    this.b.face([a,b,c,e],ink,kind)
    this.b.face([e,c,C,E],ink,kind)
    this.b.face([b,a,A,B],ink,kind)
    this.b.face([c,b,B,C],ink,kind)
    this.b.face([a,e,E,A],ink,kind)
  }
  tower(x,y,z,r,R,h,ink,n=16,kind=0) {
    const first=this.b.points.length/3
    const bottom=[],top=[]
    for(let i=0;i<n;i++) {
      const angle=(i+.5)*tau/n
      const dx=Math.cos(angle),dz=Math.sin(angle)
      const a=this.p(x+dx*r,y,z+dz*r),b=this.p(x+dx*R,y+h,z+dz*R)
      bottom.push(a); top.push(b)
      this.b.point(...a,ink,kind)
      this.b.point(...b,ink,kind)
      const j=first+i*2,k=first+(i+1)%n*2
      this.b.indices.push(j,j+1,k+1,j,k+1,k)
    }
    this.b.face(bottom,ink,kind)
    this.b.face(top.reverse(),ink,kind)
  }
  // A narrow section with four sides, for railings, flagpoles and rigging.
  beam(a,b,r,ink) {
    const p=new THREE.Vector3(...this.p(...a)),q=new THREE.Vector3(...this.p(...b))
    const line=q.clone().sub(p).normalize()
    const across=new THREE.Vector3(0,1,0)
    if (Math.abs(line.y)>.95) across.set(0,0,1)
    across.cross(line).normalize().multiplyScalar(r)
    const up=new THREE.Vector3().crossVectors(line,across)
    const offsets=[across,up,across.clone().negate(),up.clone().negate()]
    for(let i=0;i<4;i++){
      const u=offsets[i],v=offsets[(i+1)%4]
      this.b.face([p.clone().add(u).toArray(),p.clone().add(v).toArray(),
                   q.clone().add(v).toArray(),q.clone().add(u).toArray()],ink)
    }
  }
}

const roofs = [0x36536d,0x58728b,0x4b6275,0x537e8a,0xb96643,0xcd8154]
const walls = [0xffefca,0xfdf5e6,0xebd4b0,0xf8f4df,0xe1e7e4,0xdbb68a]

export function house(f,rand,w,d,n=1,keeper=false) {
  const h=n*2.88, g=.51, H=h+1.46
  const roof=keeper?0xc85232:roofs[Math.floor(rand()*roofs.length)]
  const wall=keeper?0xfffae4:walls[Math.floor(rand()*walls.length)]
  const sash=keeper?0x2f627a:0x355366, W=w/2+g
  const gable=keeper||rand()>.46,flat=gable?W:W-d*.27
  const trim=keeper?0x446370:0x5b5550
  const dark=keeper?0x325362:0x41484a
  const tile=(...p)=>f.b.face(p.map(v=>f.p(...v)),roof,5)
  f.box(0,-1.45,0,w+.25,3.25,d+.25,0x898e92)
  f.box(0,h/2,0,w,h,d,wall)
  f.box(0,h-.23,0,w+.055,.49,d+.064,keeper?0xadb6b9:0x99988e)
  f.box(0,h-.082,0,w+1.04,.154,d+1.031,dark)
  for(const sign of [-1,1]) {
    const x=sign*w/2
    const z=sign*(d/2+g)
    if(gable) {
      f.face(wall,[x,h,-d/2-.49],[x,h,d/2+.49],[x,H,0])
      f.box(x+sign*.032,h+.515,0,.105,.433,.81,sash)
      for(const end of [-1,1]) f.beam([sign*W,h,z*end],[sign*W,H,0],.088,dark)
    } else {
      tile([sign*W,h,z],[sign*W,h,-z],[sign*flat,H,0])
    }
    tile([-W,h,z],[W,h,z],[flat,H,0],[-flat,H,0])
    f.box(0,h-.05,z,w+g*2,.16,.15,roof)
    for(let level=0;level<n;level++) {
      const y=1.57+2.88*level
      const count=Math.max(2,Math.floor(w/2.15))
      const front=sign*(d/2+.038)
      const panel=(u,Y,B,L,dep,color)=>{
        const x0=u-B/2,x1=u+B/2,y0=Y-L/2,y1=Y+L/2,Z=front+sign*dep
        f.face(color,[x0,y0,Z],[x1,y0,Z],[x1,y1,Z],[x0,y1,Z])
      }
      for(let j=0;j<count;j++) {
        const u=w*((j+.5)/count-.5)
        const door=j===0&&level===0
        panel(u,y-(door?.435:0),door?1.26:1.628,door?2.26:1.38,.028,trim)
        panel(u,y,1.36,1.15,.068,sash)
        panel(u,y+.23,1.36,.59,.111,0x688797)
        panel(u,y,.089,1.23,.137,keeper?0xf8f3de:trim)
        if(keeper) panel(u,y+.121,1.423,.066,.148,0xf8f3de)
      }
      f.box(x+sign*.04,y,0,.09,1.15,1.8,sash)
      f.box(x+sign*.14,y,0,.112,1.18,.091,wall)
      f.box(0,y+.78,sign*(d/2+.19),w+.13,.089,.55,roof)
    }
  }
  f.box(0,H,0,flat*2+.29,.214,.254,roof)
  if(keeper) {
    for(let x=-w/2+.2;x<=w/2;x+=2.14) f.box(x,1.22,d/2+1.31,.093,2.44,.1,trim)
    f.box(0,2.45,d/2+.7,w,.112,1.58,roof)
    f.box(0,.111,d/2+.76,w,.211,1.61,0xbab3a1)
    const count=Math.floor(W/.384)
    for(let i=-count;i<=count;i++) f.beam([i*.384,H+.06,0],[i*.384,h+.06,d/2+g],.034,0xab4a31)
  }
  if(keeper||rand()<.22) f.box(-w*.28,h+.79,-d*.21,.55,2.53,.6,0xa89785)
  if (!keeper&&rand()<.4) {
    f.box(w*.22,H+.71,0,.062,2,.062,0x4a5056)
    f.box(w*.22,H+1.61,0,1.02,.06,.06,0x4a5056)
  }
}

export function lighthouse(f) {
  const chalk=0xfffcf0, red=0xf2452e, iron=0x254253, glass=0x27536a
  const drum=(y,r,R,h,c,n=24,k=0)=>f.tower(0,y,0,r,R,h,c,n,k)
  drum(-2,3.32,3.13,2.35,0xb9b8aa)
  drum(.32,3.22,3.22,.33,chalk)
  drum(.62,2.88,2.79,.55,0xe9e3d8)
  drum(1.12,2.68,2.01,8.38,chalk)
  drum(9.49,2.02,1.85,2.18,red)
  drum(11.66,1.85,1.73,1.79,chalk)
  drum(13.44,1.736,1.68,.53,0xb3c9dc)
  drum(13.83,1.71,2.23,.66,chalk)
  drum(14.4,2.43,2.43,.32,0xeeeadf)
  drum(14.7,2.45,2.45,.09,iron)
  drum(14.78,1.54,1.54,.47,red,16)
  drum(15.23,1.3,1.3,1.88,glass,16)
  drum(17.08,1.51,1.51,.14,iron,16)
  drum(17.21,1.77,1.77,.21,red)
  drum(17.39,1.7,1.19,.45,red)
  drum(17.83,1.19,.28,.58,red)
  drum(18.4,.16,.16,.57,iron,10)
  drum(18.94,.23,.13,.22,0xf9c270,10)
  drum(19.1,.045,.02,1.07,iron,8)
  for (let j=0;j<16;j++) {
    const r=f.sub(0,0,0,j*tau/16)
    r.box(0,15.26,2.33,.064,1,.064,iron)
    r.box(0,16.14,1.34,.094,1.85,.087,iron)
    const pane=r.sub(0,0,0,tau/32)
    for(let y of [15.24,15.74]) pane.box(0,y,2.286,.965,.057,.057,iron)
    pane.box(0,16.12,1.30,.401,.51,.069,j<6?0xffe6a6:0x8acecf,1)
  }
  for (let j=0;j<4;j++) {
    const r=f.sub(0,0,0,j*tau/4)
    for(let y of [4.36,7.55,12.73]) {
      const z=2.78-.08*y
      r.box(0,y,z,.45,.87,.19,iron)
      r.box(0,y-.44,z+.1,.62,.095,.19,0xfff4dd)
    }
    if (j===0) {
      r.box(0,1.9,2.62,1.29,2.54,.22,iron)
      r.box(0,2.45,2.75,.9,.87,.045,0x668daa)
      r.box(0,2.45,2.784,.087,.87,.045,iron)
      r.box(-.43,1.78,2.821,.143,.06,.1,0xc5b575)
      r.box(0,3.28,2.65,1.7,.17,.93,red)
      for(let s=0;s<3;s++) r.box(0,.25+s*.13,3.35-.37*s,1.72,.4,.4,0xc8c7b6)
    }
  }
}

export function gate(f) {
  const red=0xf34321, black=0x233640
  for (let sign of [-1,1]) {
    f.tower(sign*2.36,-1,0,.39,.31,7.84,red)
    f.tower(sign*2.36,-1,0,.41,.409,2.21,black)
    f.tower(sign*2.36,6.19,0,.441,.441,.247,black)
    f.beam([sign*3.41,6.91,0],[sign*4.7,7.08,0],.213,black)
  }
  f.box(0,4.93,0,7.35,.42,.382,red)
  f.box(0,5.64,0,.26,1.39,.26,red)
  f.box(0,6.54,0,8.35,.44,.605,red)
  f.box(0,6.91,0,7.27,.31,.873,black)
  f.box(0,5.67,.29,.69,1.13,.21,0x443f34)
  f.box(0,5.67,.417,.17,.77,.046,0xd1b275)
}

export function stoneLantern(f) {
  const a=0xa9a999,b=0x686f6d
  f.box(0,-.37,0,1.05,1.3,1.05,a)
  f.tower(0,.27,0,.325,.26,1.37,b,8)
  f.box(0,1.67,0,.95,.19,.95,a)
  f.box(0,2.07,0,.757,.65,.757,b)
  f.box(0,2.07,0,.807,.41,.439,0xfdd780)
  f.box(0,2.07,0,.439,.41,.807,0xfdd780)
  f.tower(0,2.38,0,1,.182,.46,b,4)
  f.tower(0,2.84,0,.184,.051,.322,a,8)
}

export function seat(f) {
  const iron=0x36504b,wood=0xb78a51
  for(let side of [-1,1]) {
    f.box(side*.78,.201,.24,.084,.553,.079,iron)
    f.box(side*.78,.396,-.24,.084,.985,.079,iron)
  }
  for(let i=-1;i<=1;i++) f.box(0,.473,i*.183,2.02,.081,.16,wood)
  for(let y of [.73,.923]) f.box(0,y,-.185,2.02,.152,.074,wood)
}

// A little striped canopy and fish crates on the quay.
export function market(f,ink) {
  const iron=0x475154
  f.box(0,-.55,0,4.6,1.37,2.86,0xafa894)
  f.box(0,.45,0,3.98,.89,1.77,0x936f52)
  f.box(0,.992,0,4.13,.145,1.86,0xd7c9a1)
  for (const x of [-1.97,1.97]) {
    f.box(x,1.76,-.86,.096,3.51,.096,iron)
    f.box(x,1.37,.953,.096,2.74,.096,iron)
  }
  for(let i=0;i<9;i++) {
    const x=i*.51-2.295,colour=i%2?0xf9f5d7:ink
    f.face(colour,[x,3.48,-1.05],[x,2.55,1.54],[x+.51,2.55,1.54],[x+.51,3.48,-1.05])
    f.face(colour,[x,2.55,1.54],[x,2.19,1.54],[x+.51,2.19,1.54],[x+.51,2.55,1.54])
  }
  for(let j=0;j<3;j++) f.box(-1.25+j*1.25,1.18,0,1.13,.216,.81,j===1?0x517584:0xf3e7c0)
}

function skiff(f,rand) {
  const sides=rand()<.5?0x3078a0:0x244a6d
  const spine=[[-3,1.1,.72],[-1.4,1.25,.85],[1.65,1.09,.96],[3.73,.09,1.29]]
  for(let j=1;j<spine.length;j++) {
    const [x,w,h]=spine[j-1],[X,W,H]=spine[j]
    for(let side of [-1,1]) {
      f.face(sides,[x,-.45,w*.55*side],[X,-.45,W*.55*side],[X,H*.55,W*.88*side],[x,h*.55,w*.88*side])
      f.face(0xfff9e1,[x,h*.55,w*.88*side],[X,H*.55,W*.88*side],[X,H,W*side],[x,h,w*side])
      f.beam([x,h,w*side],[X,H,W*side],.071,sides)
    }
    f.face(0xe7dabf,[x,h,w],[x,h,-w],[X,H,-W],[X,H,W])
  }
  f.box(-2.95,.35,0,.11,.76,2.03,sides)
  f.box(.39,1.2,0,2.01,.79,1.76,0xfcf8ea)
  f.box(.39,1.84,0,1.87,.58,1.69,0x3e7281)
  f.box(.39,2.18,0,2.22,.13,1.97,0xe8fbf9)
  f.box(-.52,2.92,0,.073,3.81,.073,0x344954)
  f.beam([-.52,4.63,0],[3,1.13,0],.023,0x355262)
  f.box(-.59,4.27,.36,.055,.4,.68,0xe55239)
}

export function dock(f,rand,length) {
  f.box(0,.05,-length*.5,3.6,2.49,length,0x909697)
  f.box(0,1.29,-length*.5,3.81,.25,length+.22,0xddd7c7)
  f.box(0,.04,0,14,2.45,3.6,0x858c90)
  f.box(0,1.29,0,14.25,.24,3.88,0xd5cfbe)
  for(let x of [-6,-3,3,6]) f.tower(x,1.31,1.28,.21,.21,.44,0x454c54,8)
  skiff(f.sub(-2.3,0,3.88,.05),rand)
  skiff(f.sub(3.92,0,-5.03,Math.PI*.51),rand)
  f.tower(-6,1.42,-.82,.349,.202,2.81,0xd64726,8)
  f.tower(-6,4.23,-.82,.26,.24,.57,0xffeac0,8)
  f.tower(-6,4.8,-.82,.264,.04,.25,0xd64726,8)
  for(let j=0;j<4;j++) {
    f.box(3.1+j*.805,1.67,-.43,.76,.52,1.11,j===1?0xc17133:0x548a9d)
    f.box(3.1+j*.805,1.95,-.43,.799,.094,1.14,0xaececc)
  }
}
