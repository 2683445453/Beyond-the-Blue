import * as T from 'three'
import {LENGTH,point,seedRandom,smooth} from './path.js'
import {Grove} from './islands-grove.js'
const coves=[[-104,242],[497,633],[983,1274],[1719,1868],[2470,2821],[3028,3194],[3600,3841],[4210,4335]]
const {sin,cos,min,max,abs,PI}=Math
function wave(s,d){return .26*sin(.29*s+d*.64)+.13*cos(s*.79-d*.74)+.19*sin(s*.18-d*.88)+.35*sin(s*.065-d*.28)}
function amp(s){
  if(s< -300)s+=LENGTH
  if(s>LENGTH-205)s-=LENGTH
  for(const [a,b] of coves)if(s>=a&&s<=b)return smooth(a,a+32,s)*smooth(b,b-34,s)
  return 0
}
export function bankHeight(s,d){
  if(s< -300)s+=LENGTH
  if(s>LENGTH-205)s-=LENGTH
  const f=amp(s)
  if(!f||d<7||d>47)return -2
  const w=wave(s,d),start=11+1.43*cos(s*.133)+1.2*sin(s*.24)+1.7*w
  const h=min(14.4,13.18+.322*(d-25)+w*.72+.32*sin(s*.122))
  const edge=smooth(start,20.1+sin(s*.096)+.58*w,d)*smooth(46+1.3*w,31.,d)
  return -2+f*edge*h
}
const grassVS=/*glsl*/`
attribute vec4 offset;
attribute vec4 tint;
varying vec3 paint;
varying float haze;
uniform float grassTime;
void main(){
  float dist=length(cameraPosition-offset.xyz);
  float lod=1.-smoothstep(23.,42.,dist);
  float fade=lod*smoothstep(.14,1.45,dist);
  float x=offset.x,z=offset.z,t=grassTime;
  float wind=sin(x*.82+z*.47-t*2.38)+.46*sin(x*1.51+z*2.1-t*3.1)+.43*sin(x*.37-z*1.9-t*1.59);
  float h=position.y;
  float a=tint.w;
  vec3 p=vec3(mat2(cos(a),sin(a),-sin(a),cos(a))*position.xz,h).xzy*offset.w;
  p.xz+=vec2(.177+.114*wind,.06*cos(wind))*max(0.,h*h)*offset.w;
  p.y-=.04*abs(wind)*h*h;
  vec3 xyz=offset.xyz+p*fade;
  float sun=.93+.08*sin(x*.66+z*.61-t*1.31)+.06*sin(x*.36-z*.167-t*.67);
  paint=color*mix(vec3(1.),tint.xyz,clamp((1.-color.b)*1.3,0.,1.))*sun;
  haze=dist*.001;
  gl_Position=projectionMatrix*viewMatrix*vec4(xyz,1.);
}`
const grassFS=/*glsl*/`
varying vec3 paint;
varying float haze;
void main(){gl_FragColor=vec4(mix(paint,vec3(.75,.94,1.),haze),1.);}
`
function lawnRibbons(type){
  const rand=seedRandom(490+type),geo=new T.BufferGeometry()
  const pos=[],col=[],ids=[]
  function vert(p,c,b=1){
    col.push(c[0]*b,c[1]*b,c[2]*b)
    return pos.push(...p)/3-1
  }
  function strip(x,y,z,a,l,w,h,lean,c0,c1,c2){
    const dx=cos(a),dz=sin(a)
    const pt=(r,wi,Y)=>[x+l*r*dx-wi*dz,y+Y*h,z+l*r*dz+wi*dx]
    const i=vert(pt(0,-w,0),c0)
    vert(pt(0,w,0),c0)
    vert(pt(lean,-w*.65,.59),c1);vert(pt(lean,w*.65,.59),c1)
    vert(pt(1,0,1),c2)
    ids.push(i,i+1,i+2,i+1,i+3,i+2,i+2,i+3,i+4)
  }
  if(type===0){
    for(let i=0;i<19;i++){
      const a=rand()*PI*2,r=rand()*.38,l=.07+rand()*.27,b=rand()
      strip(r*cos(a),-.138,r*sin(a),a,l,.014+.026*rand(),.36+.34*rand(),.26,
        [.10,.26,.13],[.19+.19*b,.49+.14*b,.15],[.53+.3*b,.77+.14*b,.27+.07*b])
    }
  }else{
    const stem=[.3,.49,.14],leaf=[.49,.71,.125],lit=[.8,.89,.29]
    const h=.73, lean=.063
    strip(0,-.045,0,.25,lean,.013,.82,.4,stem,leaf,lit)
    strip(.025,-.02,-.03,1.15,lean,.012,.81,.54,stem,leaf,lit)
    for(let i=0;i<5;i++)strip(.015,.09+i*.09,0,i*2.35,.18,.022,.16,.41,stem,leaf,lit)
    if(type===4){
      for(let j=0;j<8;j++){
        let y=.59+j*.048,a=j*2.1,r=.056-j*.004
        strip(.042,y,.018,a,r*1.36,r,.091,.79,[.22,.18,.54],[.38+j*.031,.31+j*.046,.92],[.82,.78,1.06])
        strip(.042,y,.018,a+3,r,r,.079,.54,[.19,.24,.52],[.38+j*.04,.44+j*.042,.85],[.77,.74,1.])
      }
    }else{
      const petal=[[],[1.16,1.15,1.107],[1.16,.80,.105],[1.2,.45,.59]][type]
      const tint=[[],[.75,.82,.94],[1.08,.43,.055],[.92,.19,.43]][type]
      const ctr=[.054,h,.015],N=new T.Vector3(.56,.72,.46).normalize(),U=new T.Vector3(0,-.54,.84).normalize(),V=N.clone().cross(U)
      function face(a,r,b){
        return [0,1,2].map((i)=>ctr[i]+(U.getComponent(i)*cos(a)+V.getComponent(i)*sin(a))*r+N.getComponent(i)*b)
      }
      const n=type===1?12:8
      const c=vert(face(0,0,.056),[1.18,.8,.14])
      for(let j=0;j<n;j++){
        const a=j*2*PI/n,delta=PI/n,size=.109+.021*rand(),glow=.92+rand()*.14
        let i=vert(face(a-delta,.045,.022),tint)
        vert(face(a+delta,.045,.022),tint)
        vert(face(a-delta*.86,size*.79,.005),petal,glow)
        vert(face(a+delta*.86,size*.79,.005),petal,glow)
        vert(face(a,size,.009),petal,glow)
        const hub=vert(face(a-delta,.044,.029),[1.,.54,.05])
        vert(face(a+delta,.044,.029),[1.,.69,.05])
        ids.push(i,i+1,i+2,i+2,i+1,i+3,i+2,i+3,i+4,c,hub,hub+1)
      }
    }
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
  geo.setIndex(ids)
  return geo
}
// Petal-sized splashes of colour stay visible after the close-up geometry
// recedes. These share the same ground profile as the individual stems.
function fieldImpressions(clock,pixels){
  return new T.ShaderMaterial({
    uniforms:{clock,pixels},depthWrite:true,
    vertexShader:`
      attribute vec4 bud;
      uniform float clock,pixels;
      varying vec3 tone;
      varying float shade;
      void main(){
        vec3 p=position;
        p.x+=.062*sin(clock*1.7-.81*p.x-p.z);
        float dist=length(cameraPosition-p);
        float fade=smoothstep(19.,35.,dist)*(1.-smoothstep(85.,175.,dist));
        float w=bud.w*min(1.,.023*dist+.29)*3.38;
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(pixels*.5*projectionMatrix[1][1]*w/max(1.,-eye.z),1.,22.);
        if(fade<.02)gl_Position=vec4(2.,2.,2.,1.);
        tone=mix(vec3(.247,.461,.139),bud.xyz,fade*.92);
        shade=.84+.17*sin(p.x*2.74+p.z*1.56);
      }`,
    fragmentShader:`
      varying vec3 tone;
      varying float shade;
      void main(){
        vec2 p=vec2(gl_PointCoord.x-.5,1.-gl_PointCoord.y);
        vec2 flower=(p-vec2(.08,.73))*vec2(.96,1.24);
        float radius=length(flower);
        if(radius<.13+.026*cos(6.*atan(flower.y,flower.x))){
          gl_FragColor=vec4((tone.g<.8||radius>.054?tone:vec3(.95,.68,.17))*shade,1.);
          return;
        }
        float blade=abs(p.x-.11*p.y);
        float tuft=min(abs(p.x+.34*p.y),abs(p.x-.516*p.y));
        if(blade>.033*(1.-p.y)&&tuft>.069*(1.-p.y*1.81))discard;
        gl_FragColor=vec4(mix(vec3(.14,.32,.12),vec3(.57,.76,.185),p.y*1.5)*shade,1.);
      }`
  })
}
export function createMeadow(skyUniforms,forest){
  const group=new T.Group(),patches=[],TICK={value:0},pixels={value:900}
  const speckles=fieldImpressions(TICK,pixels),fields=[]
  const material=new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,uniforms:{grassTime:TICK},vertexShader:grassVS,fragmentShader:grassFS})
  const ribbons=Array.from({length:5},(_,i)=>lawnRibbons(i))
  const ground=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  ground.onBeforeCompile=shader=>{
    shader.uniforms.grain=skyUniforms.skyWisp
    shader.uniforms.clockMeadow=TICK
    shader.vertexShader='varying vec3 patchPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npatchPos=position;')
    shader.fragmentShader='varying vec3 patchPos;uniform sampler2D grain;uniform float clockMeadow;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 p=patchPos.xz+patchPos.y*vec2(.48,.13);
      float wave=texture2D(grain,p*.02-clockMeadow*.009).g;
      vec3 variation=texture2D(grain,p*.145).rgb+texture2D(grain,p*.51).rgb*.52;
      diffuseColor.rgb*=.58+.32*wave+.57*(variation.x+.3*variation.y-.42);
      float mottled=smoothstep(.71,1.1,variation.g)*smoothstep(4.,9.,patchPos.y);
      diffuseColor.rgb+=vec3(.115,.093,.019)*mottled;
      float flakes=texture2D(grain,p*1.45).g;
      diffuseColor.rgb*=.83+.36*flakes;
    `)
  }
  const rand=seedRandom(10999)
  const C=new T.Color(),V=new T.Vector3()
  const baseRocks=new T.DodecahedronGeometry(1,0)
  const stones=[]
  for(const [start,end] of coves){
    const pos=[],cols=[],idx=[]
    const n=Math.ceil((end-start)/.75),m=50
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const s=start+(end-start)*i/n,d=7+j*.8,h=bankHeight(s,d),k=pos.length/3
      point(s,h,d,V);pos.push(...V.toArray())
      C.set(h<.75?0x789b94:h<2?0xe6cf9a:h<4?0x858a7a:h<6.65?0x437351:h<9.5?0x38621b:0x487421)
      C.multiplyScalar(.83+.38*rand()+wave(s,d)*.33)
      cols.push(C.r,C.g,C.b)
      if(i*j)idx.push(k,k-1,k-m-1,k-m-1,k-1,k-m-2)
      if(h<6&&h>-.9&&rand()<.125){
        const B=new T.Object3D()
        B.position.copy(V);B.rotation.set(rand(),rand()*6.2,.2*rand())
        const r=.5+1.32*rand()
        B.scale.set(r*1.39,r,r*(.56+.31*rand()));B.updateMatrix()
        stones.push([B.matrix,C.set(rand()<.39?0x93a090:0xabaa96).multiplyScalar(.65+rand()*.5).clone()])
      }
    }
    let geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.setIndex(idx);geo.computeVertexNormals()
    let land=new T.Mesh(geo,ground)
    group.add(land)
    const flora=seedRandom(99014+start),buds=[],roots=[]
    const bushes=new Grove({map(s,d){point(s,0,d,V);return [V.x,V.z]}})
    for(let j=0;j<(end-start)*51;j++){
      const s=start+flora()*(end-start),d=16.5+flora()*21
      let h=bankHeight(s,d)
      if(h<5.2)continue
      const bloom=sin(.93*s+d*.47)+cos(.23*s-d*1.13)
      if(flora()<.57-.2*bloom)continue
      point(s,h+.109+flora()*.148,d,V);roots.push(V.x,V.y,V.z)
      const hue=flora()
      if(hue<.32)buds.push(.96,.953,.87,.095+.117*flora())
      else if(hue<.51)buds.push(.99,.732,.162,.11+.126*flora())
      else if(hue<.66)buds.push(.49,.46,.92,.14+.086*flora())
      else buds.push(.58,.75,.14,.16+.13*flora())
    }
    const dots=new T.BufferGeometry()
    dots.setAttribute('position',new T.Float32BufferAttribute(roots,3))
    dots.setAttribute('bud',new T.Float32BufferAttribute(buds,4))
    const raised=new T.Points(dots,speckles)
    dots.computeBoundingSphere();fields.push(raised);group.add(raised)
    for(let j=start+7;j<end-8;j+=3.5+flora()*6){
      const near=flora()<.42
      const d0=near?18:37
      const size=near?1.55:4.1
      const count=3+Math.floor(flora()*7)
      for(let i=0;i<count;i++){
        const s=j+flora()*6,d=d0-1.6+flora()*3,h=bankHeight(s,d)
        if(h<1.1||near&&h>8.23)continue
        const len=size*(.55+flora()*.77)
        bushes.add(s,h-len*.24,d,len*1.44,len,Math.floor(flora()*8),.91+.23*flora())
      }
    }
    if(forest&&bushes.anchors.length)group.add(bushes.finish(forest))
    for(let a=start;a<end;a+=24){
      patches.push({a,b:min(end,a+24),center:point(a+12,8,27),meshes:null})
    }
  }
  const rocks=new T.InstancedMesh(baseRocks,new T.MeshLambertMaterial(),stones.length)
  stones.forEach(([m,c],i)=>{rocks.setMatrixAt(i,m);rocks.setColorAt(i,c)})
  group.add(rocks)
  function grow(patch){
    const {a,b}=patch,rnd=seedRandom(47*a+277),data=ribbons.map(()=>({off:[],tint:[]}))
    for(let i=0;i<(b-a)*141;i++){
      const s=a+rnd()*(b-a),d=15.2+rnd()*22.8,h=bankHeight(s,d)
      if(h<6.32) continue
      point(s,h-.025,d,V)
      const field=sin(s*.57+d*.72)+sin(s*1.47+d*.52)+sin(s*.42-d*1.43)
      const color=sin(s*.29-d*.56)+cos(s*.44+d*.62)
      let type=0
      if(rnd()<.32+field*.098){
        type=rnd()<.53?1:color>.9?3:color<-.29?4:2
      }
      const v=.63+.66*rnd()+.06*field
      const hue=rnd()*.19+.055*field,light=.88+rnd()*.24
      data[type].off.push(V.x,V.y,V.z,v)
      data[type].tint.push((.62+hue)*light,light,.94+.27*rnd(),type===0?rnd()*6.28:rnd()*2.9-1.4)
    }
    patch.meshes=data.map(({off,tint},i)=>{
      const base=ribbons[i],geo=new T.InstancedBufferGeometry()
      geo.setIndex(base.index)
      geo.setAttribute('position',base.attributes.position);geo.setAttribute('color',base.attributes.color)
      geo.setAttribute('offset',new T.InstancedBufferAttribute(new Float32Array(off),4))
      geo.setAttribute('tint',new T.InstancedBufferAttribute(new Float32Array(tint),4))
      geo.instanceCount=off.length/4;geo.boundingSphere=new T.Sphere(patch.center,19)
      let mesh=new T.Mesh(geo,material);group.add(mesh);return mesh
    })
  }
  function update(t,camera,height){
    TICK.value=t;pixels.value=height
    for(const field of fields){
      const {center,radius}=field.geometry.boundingSphere
      field.visible=center.distanceTo(camera.position)<radius+167
    }
    for(const patch of patches){
      const dist=patch.center.distanceTo(camera.position)
      if(!patch.meshes&&dist<83)grow(patch)
      if(patch.meshes)for(const mesh of patch.meshes)mesh.visible=dist<61
    }
  }
  return {group,update}
}
