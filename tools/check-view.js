import * as T from 'three'
import {point,moveTrain} from '../src/path.js'
import assert from 'node:assert/strict'
import {createDirector,shotLengths} from '../src/director.js'
import {bankHeight} from '../src/meadow.js'

let train={cars:[new T.Group(),new T.Group()],cabin:{eye:new T.Vector3(),car:0}}
const cam=new T.PerspectiveCamera(40,16/9,.1,2500),dir=createDirector({camera:cam,train})
const anchor=new T.Vector3()
let view=new T.Vector3(),from=new T.Vector3(),hit=new T.Vector3()
const fmt=x=>Math.round(100*x)/100
for(const [w,h] of [[1600,900],[1024,576],[390,844],[840,390],[768,1024]]){
  global.innerHeight=h;global.innerWidth=w;cam.aspect=w/h
  for(const k of ['follow','free',0,1,2,4,5,6,7]){
    let s=0,t=0,steps=k==='follow'?3300:120,dt=k==='follow'?.2:shotLengths[k]/steps||.01
    const m=typeof k==='string'?k:'film'
    let range=[1,0,1,0],cnt=0,maxStep=0,missingFront=0,maxClip=0,minVeh=1
    dir.change(m,0)
    if(m==='film')dir.next(k)
    for(let i=0;i<steps;i++){
      if(i){s+=dt*(2.1+5*T.MathUtils.smoothstep(t,0,6)+.58*Math.sin(t*.109));t+=dt}
      moveTrain(train,s,t)
      dir.frame(s,t,dt,i?dt:0);cam.updateMatrixWorld()
      if(i)maxStep=Math.max(maxStep,from.distanceTo(cam.position)/dt)
      from.copy(cam.position)
      let left=1,right=0
      for(const side of [-1,1])for(let z of [-1.4,1.4])for(let y of [7.08,10.66]){
        point(s+side*16.2,y,z,anchor)
        view.copy(anchor).project(cam)
        const x=.5+.5*view.x,u=.5-.5*view.y
        if(side===1){range[0]=Math.min(range[0],x);range[1]=Math.max(range[1],x);range[2]=Math.min(range[2],u);range[3]=Math.max(range[3],u)}
        left=Math.min(x,left);right=Math.max(x,right)
        if(side===1&&(x<=0||x>=1))missingFront++
        if(side===1&&y<8)for(let j=2;j<28;j++){
          hit.copy(cam.position).lerp(anchor,j/28)
          const a=730*Math.atan2(hit.x,730-hit.z),d=730-Math.hypot(hit.x,730-hit.z)
          const cover=bankHeight(a,d)+.91-hit.y
          if(cover>0){cnt++;maxClip=Math.max(maxClip,cover);break}
        }
      }
      minVeh=Math.min(minVeh,right-left)
    }
    assert.equal(missingFront,0,`Front of train clipped at ${w}x${h}, shot ${k}`)
    assert.equal(cnt,0,`Meadow obscures train by ${maxClip} m, shot ${k}`)
    assert.ok(range.every(Number.isFinite)&&minVeh>.1&&maxStep<26,'Camera framing or continuity check failed')
  }
  console.log(w+'x'+h+' · framing and camera continuity passed')
}
