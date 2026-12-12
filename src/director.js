import * as T from 'three'
import {R,point,local,smooth} from './path.js'
import {bankHeight} from './meadow.js'
const {sin,cos,exp,atan2,PI,max,min}=Math
const {clamp,lerp}=T.MathUtils
export const shotLengths=[12,10,11,11,12,10,13,12]
const shotStart=shotLengths.map((_,i)=>shotLengths.slice(0,i).reduce((a,b)=>a+b,0))
const runTime=shotLengths.reduce((a,b)=>a+b,0)

export function createDirector(ride){
  const {camera:cam,train}=ride
  const home=()=>({yaw:0,pitch:0,zoom:1})
  let view='follow',goal=home(),active=home(),manual=false,sequence=0,shot=0,glide=1
  const forward=new T.Vector3(),right=new T.Vector3(),aim=new T.Vector3(),v=new T.Vector3()
  const freePos=new T.Vector3(),velo=new T.Vector3(),keys=new Set(),stick=new T.Vector3()
  function clampFloor(){
    const [s,d]=local(cam.position)
    let h=bankHeight(s,d)
    if(Math.abs(d)>43&&ride.islands?.heightAt)h=max(h,ride.islands.heightAt(cam.position.x,cam.position.z))
    if(h>-.1)cam.position.y=max(cam.position.y,h+1.67)
    if(Math.abs(d)<3.2&&cam.position.y>4.95)cam.position.y=max(cam.position.y,11.36)
    cam.position.y=clamp(cam.position.y,.78,228)
  }
  function change(mode,s){
    view=mode
    active=home();goal=home();manual=false;shot=0;sequence=0;glide=1
    if(mode==='free'){
      const narrow=smooth(1.1,.45,cam.aspect)
      point(s-30-narrow*23,19+narrow*3,24,freePos)
      point(s+6-8*narrow,8.8,0,aim).sub(freePos).normalize()
      active.yaw=goal.yaw=atan2(aim.x,-aim.z)
      active.pitch=goal.pitch=Math.asin(aim.y)
      velo.set(0,0,0)
    }
    keys.clear();stick.set(0,0,0)
  }
  function rotate(dx,dy){
    if(view==='film')return
    const scale=2.81/max(380,innerHeight)
    goal.yaw-=dx*scale
    goal.pitch=clamp(goal.pitch+dy*scale,view==='follow'?-.29:-1.37,1.34)
    manual=true
  }
  function dolly(d){
    if(view==='free'){
      cam.getWorldDirection(forward)
      freePos.addScaledVector(forward,-d*.056)
    }else if(view!=='film')goal.zoom=clamp(goal.zoom*Math.exp(clamp(d,-540,540)*.0014),view==='cabin'?.65:.42,view==='cabin'?1.43:2.32)
  }
  function next(step=1){sequence=shotStart[(shot+step+shotLengths.length)%shotLengths.length]}
  function cabin(t,auto=0){
    const {cabin,cars}=train
    const car=cars[cabin.car]
    cam.position.copy(cabin.eye)
    cam.position.y+=.006*sin(t*2.16)
    car.localToWorld(cam.position)
    let yaw=active.yaw+.136+auto+.237*smooth(.89,.43,cam.aspect), pitch=-.003+active.pitch+.005*sin(t*.8)
    aim.set(sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch)).applyQuaternion(car.quaternion).add(cam.position)
    cam.lookAt(aim)
    cam.fov=(60+smooth(1.35,.58,cam.aspect)*8)*active.zoom
  }
  function outside(s,x,y,z,tx,ty,fov){
    point(s+x,y,z,cam.position)
    clampFloor()
    point(s+tx,ty,0,aim)
    cam.lookAt(aim)
    cam.fov=clamp(fov+smooth(1.47,.56,cam.aspect)*24,21,86)
  }
  function follow(s,t,dt){
    glide=lerp(glide,manual?0:1,1-exp(-dt*2.4))
    const portrait=smooth(1.23,.5,cam.aspect)
    const tight=smooth(820,425,innerHeight)
    const drift=glide*smooth(4,24,t)
    const pull=drift*smooth(.47,.999,cos(.091*t+2.62))
    const p=active.pitch+.12+drift*(.034+.032*sin(t*.12))+pull*.17
    const a=.92+active.yaw+drift*(.17*cos(t*.083)-.044)*(1-.71*portrait)+portrait*.171
    const dist=(40.35+10.4*portrait+20.5*pull)*active.zoom
    let x=dist*sin(a)*cos(p),z=dist*cos(a)*cos(p)
    const high=8.95+sin(p)*dist+.10*cos(t*.53)
    const lift=3.77+.14*sin(t*.42)-1.03*tight-1.1*drift+.8*pull
    const y=8.76+lift*min(1.,active.zoom)*smooth(-.02,.11,p)*smooth(.64,.21,p)
    outside(s,x,high,z,1.32+2.68*portrait,y,38.65+drift*1.8+portrait*2.35)
  }
  function fly(dt){
    const down=(k)=>keys.has(k)?1:0
    const u=active.yaw,w=active.pitch
    forward.set(sin(u)*cos(w),sin(w),-cos(u)*cos(w))
    right.set(cos(u),0,sin(u))
    v.set(0,down('KeyE')-down('KeyQ')+stick.y,0)
      .addScaledVector(forward,down('KeyW')-down('KeyS')+down('ArrowUp')-down('ArrowDown')+stick.z)
      .addScaledVector(right,down('KeyD')-down('KeyA')+down('ArrowRight')-down('ArrowLeft')+stick.x)
    if(v.length()>1)v.normalize()
    v.multiplyScalar(keys.has('ShiftLeft')||keys.has('ShiftRight')?58:14.2)
    velo.lerp(v,1-exp(-dt*7.4));freePos.addScaledVector(velo,dt)
    const d=Math.hypot(freePos.x,freePos.z-R)
    if(d>1500){freePos.x*=1500/d;freePos.z=R+(freePos.z-R)*1500/d}
    freePos.y=clamp(freePos.y,.78,228);cam.position.copy(freePos);clampFloor()
    freePos.y=cam.position.y
    cam.lookAt(aim.copy(cam.position).add(forward));cam.fov=58
  }
  function cinema(s,t,elapsed){
    sequence=(sequence+elapsed)%runTime
    shot=0
    while(shotStart[shot+1]<=sequence)shot++
    const u=(sequence-shotStart[shot])/shotLengths[shot]
    const p=.47*u+.53*smooth(0,1,u)
    const n=smooth(1.34,.44,cam.aspect),short=smooth(820,425,innerHeight)
    switch(shot){
      case 0: outside(s,54-24*p+13*n,29-15*p+1.5*n,33-10*p,4-p+1.8*n,11+.61*p-short,38-p+n*4);break
      case 1: outside(s,-32-9*p-7*n,6.7+5*p,-15-9*p,-8+8*p+2*n,9+1.6*p,39);break
      case 2: outside(s,23+5*p+3*n,11+1.27*p,10-3.4*p,11-3*p+3*n,9.13-.28*short,42-6*p);break
      case 3: cabin(t,-.32+.64*p);return true
      case 4: outside(s,-55+60*p,34+19*p,-47+6*p,1+9*p,8.6,46-4*p);break
      case 5: outside(s,23-42*p,16.7+3.2*p+n*12,29+35*n,4-7*p,10.8-short*.7,43+4*sin(p*PI)+5*n);break
      case 6: outside(s,-45+10*p-n*10,19-7*p,17-6*p,9-5*p-3*n,8.45,42-6*p);break
      case 7: outside(s,34+26*p+10*n,13.66+20*p+1.2*n,26+17*p,4*n,11.86+4*p-short,39+4*p);break
    }
    return false
  }
  function frame(s,t,dt,elapsed){
    let inside=false
    const k=1-exp(-dt*11)
    for(let key of ['yaw','pitch','zoom'])active[key]=lerp(active[key],goal[key],k)
    if(view==='follow')follow(s,t,dt)
    if(view==='free')fly(dt)
    if(view==='cabin'){cabin(t);inside=true}
    if(view==='film')inside=cinema(s,t,elapsed)
    cam.near=inside?.042:.119
    cam.updateProjectionMatrix()
    return inside
  }
  return {frame,change,rotate,dolly,next,keys,stick,get view(){return view},get shot(){return shot}}
}
