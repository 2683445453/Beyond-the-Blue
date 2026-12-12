import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {point,R,seedRandom} from './path.js'

function paintParts(){
  const bits=[],ink=new T.Color()
  function shape(g,color){
    const positions=g.attributes.position,arr=new Float32Array(positions.count*3)
    for(let i=0;i<positions.count;i++){
      ink.set(color)
      const y=positions.getY(i);ink.multiplyScalar(.74+.33*Math.min(1,Math.max(.01,(y+.08)*6)))
      ink.toArray(arr,i*3)
    }
    const h=new T.BufferGeometry()
    h.setAttribute('position',positions)
    h.setAttribute('color',new T.BufferAttribute(arr,3))
    if(g.index)h.setIndex(g.index)
    bits.push(g.index?h.toNonIndexed():h)
  }
  return {
    poly(v,c){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v.flat(),3));shape(g,c)},
    oval(x,y,z,a,b,c,col){shape(new T.SphereGeometry(1,10,7).scale(a,b,c).translate(x,y,z),col)},
    box(x,y,z,a,b,c,col){shape(new T.BoxGeometry(a,b,c).translate(x,y,z),col)},
    merge(){const geo=mergeGeometries(bits);geo.computeVertexNormals();return geo}
  }
}
function yacht(){
  let {poly,box,oval,merge}=paintParts()
  for(let side of [-1,1]){
    let last
    for(let i=0;i<=10;i++){
      const f=i/10,x=f*10.2-5.1,z=1.59*side*(1-.93*Math.pow((f-.38)*1.6,2))
      const y=.94+.49*f*f
      const row=[[x,-.42,z*.54],[x,.51,z*.95],[x,.63,z*.97],[x,y,z],[x,y,0]]
      if(i)for(let j=0;j<4;j++)poly([last[j],last[j+1],row[j],row[j],last[j+1],row[j+1]],[0x244c69,0xda7d3b,0xfffae7,0xddd0ab][j])
      last=row
    }
  }
  oval(-.17,.01,0,6.36,.117,1.76,0x247591)
  box(-.5,1.26,0,4.9,.55,1.98,0xfff5dd)
  box(-.52,1.57,0,4,.33,1.83,0x294d6e)
  box(-.52,1.79,0,4.47,.12,1.95,0xffffff)
  box(.18,7.53,0,.113,13.48,.115,0x565352)
  box(-2.29,2.558,0,5.33,.085,.116,0x805543)
  for(const side of [-1,1]){
    const xy=(u,v)=>[.19+(1-v)*side*u*4.9,(side===1?2.04:2.68)+v*(side===1?10.2:11.27)+.44*u*(1-v),Math.sin(u*3.14)*1.12*(1-v)]
    for(let i=0;i<7;i++){
      const a=i/7,b=(i+1)/7
      for(const [x,y,color] of [[0,.55,0xffffff],[.55,.61,side===1?0xfff6d4:0xe35c32],[.61,1,0xfffff9]]){
        poly([xy(a,x),xy(b,x),xy(a,y),xy(a,y),xy(b,x),xy(b,y)],color)
      }
    }
  }
  poly([[.18,14.24,0],[.18,13.63,0],[-1.53,14,.22]],0xe3472b)
  return merge()
}
function tern(){
  const {poly,oval,merge}=paintParts()
  oval(0,0,0,.254,.097,.099,0xfdfffa)
  oval(.215,.041,0,.123,.095,.091,0xffffff)
  oval(.347,.033,0,.081,.018,.024,0xf4a251)
  for(let side of [-1,1]){
    oval(.265,.07,side*.07,.018,.016,.018,0x19243e)
    let prev
    const lines=[[0,.13,-.17,.02],[.18,.15,-.134,.083],[.41,.146,-.059,.165],[.54,.091,-.065,.176],[.69,.021,-.14,.138],[.78,-.068,-.18,.106],[.915,-.237,-.23,.062]]
    for(const [z,f,b,y] of lines){
      const row=[[f,y-.024,z*side],[(f+b)*.57,y+.017,z*side],[b,y-.041,z*side]]
      if(prev)for(let i=0;i<2;i++)poly([prev[i],prev[i+1],row[i],row[i],prev[i+1],row[i+1]],z>.74?0x455472:i?0xf4f4ee:0xffffff)
      prev=row
    }
    poly([[-.10,.01,0],[-.39,.055,.137*side],[-.368,.035,0]],0xe7f4f7)
  }
  return merge()
}
export function createWildlife(islands){
  const group=new T.Group()
  const boats=[[-121,-296,.93,.29],[-207,-291,.52,.8],[106,-109,.92,-.45],[335,62,.85,2],[875,428,1,.5],[248,523,1,-2.4],[-218,844,.85,1.2],[226,1609,1,.23],[-913,695,1.34,.85],[-468,676,.94,-2.3]]
  const sails=new T.InstancedMesh(yacht(),new T.MeshLambertMaterial({color:0xffffff,vertexColors:true,emissive:0x424343,side:T.DoubleSide}),boats.length)
  group.add(sails)
  const birdMat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})
  const clock={value:0}
  birdMat.onBeforeCompile=g=>{
    g.uniforms.flight=clock
    g.vertexShader='uniform float flight;\n'+g.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      float t=flight+float(gl_InstanceID)*13.744;
      float reach=max(0.,abs(position.z)-.084);
      float flap=sin(t*7.11-reach*.98)*smoothstep(.19,.98,sin(t*1.23))*.69+.12*sin(t*1.36);
      transformed.y+=reach*flap;
      transformed.z*=1.-reach*.41*flap*flap;
    `)
  }
  const flock=[[-16,-34,22,1.25],[-12,-28,21.25,1.2],[-7,-45,26,1.15],[4,-19,20.38,1.41],[10,-20,21.2,1.63],[-33,-42,20.7,1.12]]
  const rand=seedRandom(123)
  for(let i=0;i<13;i++)flock.push([rand()*50-25,-66-rand()*37,18+rand()*13,.84+rand()*.41])
  for(let i=0;i<5;i++)flock.push([rand()*26-6,44+rand()*25,21+rand()*4,1.24])
  const birds=new T.InstancedMesh(tern(),birdMat,flock.length)
  birds.frustumCulled=false
  group.add(birds)
  const obj=new T.Object3D()
  function update(s,t){
    clock.value=t
    flock.forEach(([x,z,y,size],i)=>{
      const a=t*.223+i*1.86
      const u=s+x+12*Math.sin(.86*a)+11*Math.sin(.127*t+i*.55)
      point(u,y+Math.sin(a)*1.8+.88*Math.cos(a*2.1),z+6*Math.cos(a*1.52),obj.position)
      if(Math.abs(z)>41){
        const {x:X,z:Z}=obj.position
        obj.position.y+=18*Math.exp(-((X+147)**2+(Z+55)**2)/250)
        obj.position.y=Math.max(obj.position.y,islands.heightAt(X,Z)+3.25)
      }
      obj.rotation.set(-.22*Math.cos(a*1.5),-u/R+.29*Math.sin(a*1.52),.052*Math.sin(a*.9),'YXZ')
      obj.scale.setScalar(size)
      obj.updateMatrix()
      birds.setMatrixAt(i,obj.matrix)
    })
    birds.instanceMatrix.needsUpdate=true
    boats.forEach(([x,z,size,rot],i)=>{
      const a=t*.73+i
      obj.position.set(x+13*Math.sin(a*.045)*Math.cos(rot),-.123+.091*Math.cos(a*1.55),z-13*Math.sin(a*.045)*Math.sin(rot))
      obj.rotation.set(.039*Math.sin(a)+.094,rot+.28*Math.sin(a*.044),.033*Math.sin(a*1.34),'YXZ')
      obj.scale.setScalar(size);obj.updateMatrix();sails.setMatrixAt(i,obj.matrix)
    })
    sails.instanceMatrix.needsUpdate=true
  }
  return {group,update}
}
