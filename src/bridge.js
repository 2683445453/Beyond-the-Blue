import * as T from 'three'
import {R,SPAN,LENGTH,point,seedRandom} from './path.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const warm=new T.Color(),weld=new T.Vector3()
function segment(detail,utility=false){
  const parts=[],rand=seedRandom(1946)
  function paint(g,c){
    const pos=g.attributes.position
    const colors=new Float32Array(pos.count*3)
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
      warm.set(c)
      if(y<5.2)warm.multiplyScalar(.96-.4*Math.max(0,(y-3.6)*.8))
      if(y<1)warm.lerp(new T.Color(0x244b55),Math.min(1,(1.-y)*.88))
      warm.toArray(colors,i*3)
      point(x,y,z,weld);pos.setXYZ(i,weld.x,y,weld.z)
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3))
    parts.push(g.index?g.toNonIndexed():g)
  }
  function box(x,y,z,w,h,d,c,n=1,r=0){
    const geo=r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d,n,1,1)
    paint(geo.translate(x,y,z),c)
  }
  function tube(x,y,z,h,r,c){
    const geo=new T.CylinderGeometry(r,r*1.045,h,9)
    paint(geo.translate(x,y,z),c)
  }
  function beam(a,b,r,c){
    const A=new T.Vector3(...a),B=new T.Vector3(...b),C=A.clone().add(B).multiplyScalar(.5)
    let g=new T.CylinderGeometry(r,r,A.distanceTo(B)+.008,5)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize()))
    paint(g.translate(...C.toArray()),c)
  }
  const l=SPAN,u=l*.5,n=detail?5:2
  if(!utility){
    box(0,2.06,0,1.7,5.42,4.1,0xbdbaa5,1,.26)
    box(0,.1,0,1.91,.69,4.32,0x768a82,1,.12)
    box(0,4.76,0,1.95,.41,4.24,0xb8b6a3)
    box(0,5.06,0,2.26,.34,4.65,0xd8d4be)
    box(0,5.33,0,1.76,.22,3.89,0x39495a)
    box(u,5.84,0,l-.036,.8,3.52,0x455b67,n)
    box(u,6.338,0,l,.21,4.57,0xbdbeb1,n)
    box(u,6.454,0,l,.035,2.88,0x504340,n)
    for(const side of [-1,1]){
      box(u,5.47,side*1.82,l-.058,.114,.39,0x789698,n)
      box(u,5.91,side*1.83,l-.058,.79,.101,0x688789,n)
      box(u,6.21,side*1.83,l,.073,.37,0x405669,n)
      box(u,6.55,side*2.21,l,.18,.17,0xb2b0a1,n)
      box(u,6.68,side*.575,l,.16,.09,0x564643,n)
      box(u,6.77,side*.575,l,.063,.079,0xd0b8a1,n)
    }
    if(detail){
      for(let i=0;i<23;i++){
        const x=(i+.5)*l/23
        box(x,6.545,0,.225,.156,2.41,rand()<.45?0x756559:0x887366)
        for(let a of [-1,1])box(x,6.635,a*.575,.17,.05,.29,0x554a48)
      }
      for(const side of [-1,1]){
        const z=2.17*side
        box(u,6.08,2.11*side,l,.096,.138,0xab7253,4)
        box(u,5.908,2.11*side,l,.076,.12,0x334a56,4)
        for(let i=0;i<8;i++){
          let x=(i+.5)*l/8
          box(x,5.835,1.938*side,.096,.628,.263,0x91a19a)
          box(x,5.83,2.092*side,.088,.065,.298,0x445465)
          box(x,6.05,2.209*side,.088,.417,.071,0x688384)
        }
        // Slender rail for the service walk. Keep the ocean-side window view clear.
        for(let i=0;i<7;i++){
          let x=i*l/7
          box(x,7.014,z,.067,.82,.073,0x82908d)
        }
        box(u,7.425,z,l,.058,.079,0xd1c6a9,4)
        box(u,7.079,z,l,.026,.033,0x7e8881,4)
        box(0,6.375,2.305*side,.13,.35,.092,0x786f62)
        box(.179,1.373,2.044*side,.56,.87,.045,0xb2b5a0)
        for(let j=0;j<5;j++)box(.18,1.106+.138*j,2.073*side,.285,.066,.018,j%2?0xf9f3d6:0xbe6048)
      }
    }
  } else {
    // The diesel line carries only the local telephone wires, on the seaward edge.
    let z=-2.44
    box(0,6.29,z+.16,1.23,.36,.91,0x8c928b)
    tube(0,9.69,z,6.976,.098,0x765142)
    tube(0,6.846,z,1.1,.152,0x414255)
    box(0,12.9,z,.13,.12,1.96,0x5b4940)
    box(0,12.36,z,.12,.11,1.34,0x5b4940)
    beam([0,12.16,z],[0,12.88,z+.74],.025,0x333e47)
    beam([0,12.16,z],[0,12.88,z-.74],.025,0x333e47)
    for(const [dy,dz] of [[13.1,-.82],[13.1,-.31],[13.1,.82],[12.57,.56]]){
      tube(0,dy-.06,z+dz,.224,.041,0x5d6c69)
      tube(0,dy,z+dz,.081,.078,0xe3e8d9)
      for(let j=0;j<12;j++){
        const pt=i=>[3*l*i/12,dy+.03-Math.sin(i*Math.PI/12)*1.14,z+dz]
        beam(pt(j),pt(j+1),.0125,0x373243)
      }
    }
    box(0,8.2,z+.111,.191,.36,.024,0xeee8da)
    for(let j=0;j<6;j++)tube(0,7.544+.121*j,z,.1,.109,j%2?0xe6af3f:0x454347)
  }
  const result=mergeGeometries(parts)
  parts.forEach(g=>g.dispose())
  return result
}

export function createBridge(clock){
  const group=new T.Group(),stone=new T.MeshLambertMaterial({vertexColors:true})
  stone.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 ironPos; varying float spanSeed;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nironPos=position;spanSeed=dot(instanceMatrix[3].xz,vec2(.59,.37));')
    shader.uniforms.dapple=clock
    shader.fragmentShader='varying vec3 ironPos;varying float spanSeed;uniform float dapple;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 rp=(ironPos.xz+ironPos.yy*vec2(.28,.07));
      float p=fract(52.982*fract(dot(floor(rp*27.),vec2(.06711,.005837))));
      float q=fract(52.982*fract(dot(floor(rp*5.),vec2(.06711,.005837))));
      float distToEye=length(vViewPosition);
      diffuseColor.rgb*=1.+(.21*(p-.5)+.16*(q-.5))*(1.-smoothstep(12.,57.,distToEye));
      float bank=smoothstep(.1,.98,ironPos.y)*(1.-smoothstep(1.1,4.9,ironPos.y));
      float distort=cos(rp.y*2.4+ironPos.y*3.2+spanSeed+dapple*1.2);
      float water=sin(rp.x*3.92+rp.y*4.32+dapple*1.93+spanSeed+distort*1.18)+.54*cos(ironPos.y*7.05-rp.x*5.1+dapple*.81+spanSeed);
      diffuseColor.rgb+=vec3(.025,.093,.11)*bank*(.6+.136*water);
      diffuseColor.rgb*=1.-.24*smoothstep(3.77,4.55,ironPos.y)*(1.-step(4.58,ironPos.y));
    `).replace('#include <fog_fragment>',`
      vec3 mist=mix(vec3(.328,.614,.814),vec3(.524,.802,.947),smoothstep(445.,1100.,distToEye));
      gl_FragColor.rgb=mix(gl_FragColor.rgb,mist,1.-exp(-.00000375*distToEye*distToEye));
    `)
  }
  const segments=[segment(false),segment(true),segment(true,true)]
  const m=new T.Matrix4(),p=new T.Vector3()
  const blocks=[]
  for(let k=0;k<288;k+=6){
    const sub=segments.map((geometry,j)=>{
      const mesh=new T.InstancedMesh(geometry,stone,j===2?2:6)
      for(let i=0;i<mesh.count;i++){
        const s=(k+i*(j===2?3:1))*SPAN
        m.makeRotationY(-s/R);m.setPosition(point(s,0,0,p))
        mesh.setMatrixAt(i,m)
      }
      mesh.receiveShadow=true;mesh.castShadow=j===2
      mesh.computeBoundingSphere()
      group.add(mesh);return mesh
    })
    blocks.push({p:point((k+3)*SPAN,6.5),sub})
  }
  function update(camera){
    for(let {p,sub} of blocks){
      const dist=p.distanceTo(camera.position)
      sub[0].visible=dist>189&&dist<1140
      sub[1].visible=dist<=189
      sub[2].visible=dist<332
    }
  }
  return {group,update}
}
