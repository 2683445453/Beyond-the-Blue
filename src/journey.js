import {createLens} from './lens.js'
import {createWildlife} from './wildlife.js'
import {createIslands} from './islands.js'
import {createMeadow,bankHeight} from './meadow.js'
import * as T from 'three'
import {createSky} from './sky.js'
import {createBridge} from './bridge.js'
import {createOcean} from './ocean.js'
import {createTrain} from './train.js'
import {point,moveTrain,R,LENGTH} from './path.js'

export async function createJourney(canvas,opts={}){
  const r=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
  r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.059,2500)
  scene.fog=new T.FogExp2(0xb9e3ef,.00235)
  const ambient=new T.HemisphereLight(0xdff5ff,0xb6c6e5,1.85)
  const sun=new T.DirectionalLight(0xfff0d4,2.1)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-33,right:33,bottom:-33,top:33,near:1,far:150})
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.normalBias=.033;sun.shadow.bias=-.00017
  const sunVector=new T.Vector3(.52,.79,.34).multiplyScalar(72)
  scene.add(sun,sun.target,ambient)
  const sky=await createSky()
  scene.add(sky.sky)
  const bridge=createBridge(sky.skyUniforms.skyTime)
  scene.add(bridge.group)
  const train=createTrain(sky)
  scene.add(...train.cars)
  const islands=createIslands({scene,skyUniforms:sky.skyUniforms})
  scene.add(islands.group)
  const meadow=createMeadow(sky.skyUniforms,islands.forest)
  scene.add(meadow.group)
  const ocean=createOcean({scene,camera,bankHeight,coasts:islands.coasts,skyGLSL:sky.skyGLSL,skyUniforms:sky.skyUniforms})
  const fauna=createWildlife(islands)
  scene.add(ocean.mesh,fauna.group)
  const lens=createLens(r);r.info.autoReset=false
  function simulate(s,t,v,inCabin){
    moveTrain(train,s,t);train.update(t,v,inCabin)
    point(s,6,0,sun.target.position)
    sun.position.copy(sun.target.position).add(sunVector)
    sun.intensity=2.13+.11*Math.cos(t*.44)+.16*Math.sin(s*.057)
    ambient.intensity=1.86+.12*Math.sin(t*.16)
    sky.update(t)
    fauna.update(s,t)
  }
  function render(s,t){
    bridge.update(camera)
    islands.update(t,camera)
    meadow.update(t,camera,canvas.height)
    ocean.update(t,camera,r,s)
    r.info.reset();r.render(scene,camera)
    if(opts.grade!==false)lens.render(camera.near<.08?0:1)
  }
  function resize(w,h,scale=1){
    r.setPixelRatio(scale)
    r.setSize(w,h,false)
    lens.resize(canvas.width,canvas.height)
    camera.aspect=w/h;camera.updateProjectionMatrix()
  }
  return {r,scene,camera,train,bridge,ocean,sky,islands,simulate,render,resize,transition:lens.transition}
}
