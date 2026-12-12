import {createJourney} from './journey.js'
import {createDirector} from './director.js'
import {createSoundscape} from './sound.js'
import {smooth,point} from './path.js'

const $=id=>document.getElementById(id),body=document.body
const canvas=$('world'),guide=$('guide'),modes=['follow','cabin','film','free']
const touch=matchMedia('(pointer:coarse)').matches
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches
let toastTimer
function tell(message,time=1800){
  const box=$('notice');box.textContent=message
  box.classList.add('on')
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>box.classList.remove('on'),time)
}
function fail(err){
  console.error(err)
  const load=$('loading')
  load.style.opacity=1
  load.innerHTML='<div class="intro"><em>Beyond the Blue</em><p>无法启动三维场景，请在支持 WebGL 2 的浏览器中开启硬件加速后重试。</p></div>'
}
async function start(){
  const opts={},ride=await createJourney(canvas,opts)
  const dir=createDirector(ride),audio=createSoundscape(),cam=ride.camera
  let t=0,s=0,playing=!reduce,inside=false,rate=1,quiet=false,pausedByPage=false
  let lastFrame=0,lastInput=performance.now()
  const buttons=[...document.querySelectorAll('[data-view]')]
  let ratio=1,quality=1,sizePending=false
  function resize(){
    const maxArea=touch?2150000:3490000
    ratio=Math.min(Math.max(1.15,devicePixelRatio),2,Math.sqrt(maxArea/(innerWidth*innerHeight)))*quality
    ride.resize(innerWidth,innerHeight,ratio)
    sizePending=false
  }
  function input(){
    lastInput=performance.now()
    body.classList.remove('idle')
  }
  function setClean(val){
    quiet=val;body.classList.toggle('quiet',quiet)
    if(quiet)tell('轻点画面或按 H 恢复界面')
    else $('notice').classList.remove('on')
    input()
  }
  function mode(value,hint=true){
    if(!__REVIEW__&&!reduce&&body.dataset.mode)ride.transition()
    dir.change(value,s);body.dataset.mode=value
    for(let btn of buttons)btn.setAttribute('aria-pressed',String(btn.dataset.view===value))
    if(hint){
      const hints={
        follow:'拖动环绕列车，双击归位',
        cabin:touch?'滑动环顾车厢，双指缩放':'拖动环顾车厢，滚轮缩放',
        film:'镜头将自动切换',
        free:touch?'左手移动，右手转向，箭头升降':'WASD 移动 · Q / E 升降 · 拖动转向'
      }
      tell(hints[value],2100)
    }
    input()
  }
  function setInfo(id,text,key){
    $(id).setAttribute('aria-label',text)
    $(id).dataset.tip=text+' '+key
  }
  function playback(){
    $('play').classList.toggle('paused',!playing)
    setInfo('play',playing?'暂停':'继续','空格')
  }
  function togglePlay(){ playing=!playing;playback();input() }
  function speed(){
    rate=rate===1?1.5:rate===1.5?2:rate===2?.5:1
    $('speed').textContent=rate+'×'
    input()
  }
  async function sound(){
    try{
      const on=await audio.toggle()
      $('sound').setAttribute('aria-pressed',String(on))
      setInfo('sound',on?'关闭环境声':'开启环境声','M')
    }catch(err){tell('此浏览器暂不支持播放环境声')}
  }
  async function fullscreen(){
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch(e){tell('浏览器未能切换全屏')}
  }
  if(!document.fullscreenEnabled)$('full').style.display='none'
  document.addEventListener('fullscreenchange',()=>{
    $('full').classList.toggle('active',!!document.fullscreenElement)
    setInfo('full',document.fullscreenElement?'退出全屏':'全屏','F')
    sizePending=true
  })
  function photo(){
    const maxRatio=Math.min(3,Math.sqrt(6400000/(innerWidth*innerHeight)),4000/Math.max(innerWidth,innerHeight))
    const scale=Math.min(maxRatio,Math.max(ratio,2560/Math.max(innerWidth,innerHeight)))
    try{
      ride.resize(innerWidth,innerHeight,scale);ride.render(s,t)
      canvas.toBlob(blob=>{
        if(!blob)return tell('浏览器无法保存图片')
        const link=document.createElement('a')
        link.download='Beyond-the-Blue-'+new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')+'.png'
        link.href=URL.createObjectURL(blob);link.click()
        setTimeout(()=>URL.revokeObjectURL(link.href),10000)
        tell('风景照已生成')
      },'image/png')
      $('flash').animate([{opacity:.67},{opacity:0}],{duration:365})
    }catch(e){tell('无法生成风景照，请稍后再试')}
    finally{resize();ride.render(s,t)}
  }
  function help(){
    if(guide.open)guide.close()
    else {dir.keys.clear();$('notice').classList.remove('on');guide.showModal()}
  }
  for(let b of buttons)b.onclick=()=>mode(b.dataset.view)
  $('play').onclick=togglePlay;$('speed').onclick=speed;$('sound').onclick=sound
  $('full').onclick=fullscreen;$('photo').onclick=photo;$('clean').onclick=()=>setClean(true)
  $('help').onclick=$('close').onclick=help
  $('skip').onclick=()=>dir.next()
  guide.addEventListener('click',e=>{
    if(e.target===guide){
      const r=guide.getBoundingClientRect()
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)guide.close()
    }
  })
  guide.onclose=()=>{input();$('help').blur()}
  function reset(){if(dir.view==='film')dir.next();else mode(dir.view,false)}
  // Pointer gestures use the same camera rig on a phone and with a mouse.
  const pointers=new Map()
  let startX=0,startY=0,drag=false,lastTap=0,span=0
  const gap=()=>{const [p,q]=pointers.values();return Math.hypot(p.x-q.x,p.y-q.y)}
  canvas.onpointerdown=e=>{
    if(e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    document.activeElement?.blur()
    startX=e.clientX;startY=e.clientY;drag=pointers.size>0
    pointers.set(e.pointerId,{x:startX,y:startY})
    if(pointers.size===2)span=gap()
  }
  canvas.onpointermove=e=>{
    const p=pointers.get(e.pointerId)
    if(!p)return
    const dx=e.clientX-p.x,dy=e.clientY-p.y
    p.x=e.clientX;p.y=e.clientY
    if(Math.hypot(p.x-startX,p.y-startY)>4)drag=true
    if(pointers.size===2){
      const d=gap()
      if(d>5&&span>5)dir.dolly(Math.log(span/d)*675)
      span=d
    }else if(pointers.size===1&&drag)dir.rotate(dx,dy)
  }
  canvas.onpointerup=e=>{
    if(!pointers.delete(e.pointerId)||drag)return
    const now=performance.now()
    if(quiet){setClean(false);lastTap=0}
    else if(now-lastTap<325){reset();lastTap=0}
    else lastTap=now
  }
  canvas.onlostpointercapture=e=>pointers.delete(e.pointerId)
  canvas.onpointercancel=e=>pointers.delete(e.pointerId)
  canvas.onwheel=e=>{
    e.preventDefault()
    dir.dolly(e.deltaY*(e.deltaMode===1?20:1));input()
  }
  const stick=$('stick')
  stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);moveStick(e)}
  function moveStick(e){
    if(!stick.hasPointerCapture(e.pointerId))return
    const rect=stick.getBoundingClientRect()
    let x=e.clientX-rect.x-rect.width/2,y=e.clientY-rect.y-rect.height/2
    const dist=Math.max(32,Math.hypot(x,y));x/=dist;y/=dist
    dir.stick.x=x;dir.stick.z=-y
    stick.firstElementChild.style.transform='translate('+x*32+'px,'+y*32+'px)'
  }
  stick.onpointermove=moveStick
  stick.onlostpointercapture=()=>{dir.stick.x=dir.stick.z=0;stick.firstElementChild.style.transform=''}
  document.querySelectorAll('[data-y]').forEach(b=>{
    b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);dir.stick.y=+b.dataset.y}
    b.onlostpointercapture=()=>dir.stick.y=0
  })
  function keyDown(e){
    if(e.ctrlKey||e.altKey||e.metaKey||guide.open)return
    input()
    const k=e.code
    if(k==='Space'||k.startsWith('Arrow'))e.preventDefault()
    if(e.repeat)return
    dir.keys.add(k)
    if(/^Digit[1-4]$/.test(k))mode(modes[Number(k.slice(-1))-1])
    if(k==='Space')togglePlay()
    if(k==='KeyM')sound()
    if(k==='KeyH')setClean(!quiet)
    if(k==='KeyP')photo()
    if(k==='KeyF')fullscreen()
    if(k==='KeyR')mode(dir.view,false)
    if(k==='Escape'&&quiet)setClean(false)
    if(k==='Slash')help()
    if(dir.view==='film'&&k==='ArrowRight')dir.next()
    if(dir.view==='film'&&k==='ArrowLeft')dir.next(-1)
  }
  window.addEventListener('keydown',keyDown)
  window.addEventListener('keyup',e=>dir.keys.delete(e.code))
  window.addEventListener('blur',()=>{dir.keys.clear();dir.stick.set(0,0,0)})
  window.addEventListener('pointermove',input)
  window.addEventListener('pointerdown',input)
  window.addEventListener('resize',()=>{sizePending=true})
  window.addEventListener('visibilitychange',()=>{
    lastFrame=0;pausedByPage=document.hidden;audio.visibility()
  })
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    pausedByPage=true
    tell('图形设备连接中断，正在等待恢复',15000)
  })
  canvas.addEventListener('webglcontextrestored',()=>{
    pausedByPage=false;sizePending=true;tell('画面已恢复')
  })
  let sampleTime=0,frames=0,cooldown=32
  function adjust(dt){
    if(cooldown>0){cooldown--;return}
    frames++;sampleTime+=dt
    if(frames>=70||sampleTime>2.3){
      const fps=frames/sampleTime
      if(fps<34&&quality>.64){quality=Math.max(.62,quality*.84);sizePending=true;cooldown=28}
      else if(fps>56&&quality<1){quality=Math.min(1,quality+.075);sizePending=true;cooldown=270}
      frames=0;sampleTime=0
    }
  }
  const center=point(0,9)
  function paint(dt,advance){
    const speed=2.1+5*smooth(0,6,t)+.58*Math.sin(t*.109)
    t+=advance;s+=advance*speed
    if(sizePending)resize()
    ride.simulate(s,t,speed,inside)
    const nowInside=dir.frame(s,t,dt,advance)
    if(nowInside!==inside){inside=nowInside;ride.train.update(t,speed,inside)}
    ride.render(s,t)
    point(s,9,0,center)
    audio.update(t,s,inside,playing,cam.position.distanceTo(center))
  }
  function frame(now){
    if(!pausedByPage&&(!lastFrame||now-lastFrame>=10.5)){
      const dt=lastFrame?Math.min(.1,(now-lastFrame)*.001):0
      lastFrame=now
      if(playing)adjust(dt)
      const active=dir.keys.size||pointers.size||dir.stick.lengthSq()||sizePending||now-lastInput<1550
      if(playing||active)paint(dt,playing?dt*rate:0)
      const wait=dir.view==='film'?3100:dir.view==='cabin'?4200:7600
      if(!quiet&&!guide.open&&!pointers.size&&dir.view!=='free'&&playing&&now-lastInput>wait&&!document.activeElement?.matches('button:focus-visible')){
        body.classList.add('idle')
      }
    }
    requestAnimationFrame(frame)
  }
  resize();mode('follow',false);playback()
  paint(0,0)
  if(__REVIEW__){
    window.ready=true
    window.inspectView=name=>{
      const [kind,d,part,dx,dy]=name.split('_')
      s=+d||0;t=s/7;mode(kind,false)
      if(kind==='film')dir.next(Number(part)||0)
      if(dx)dir.rotate(+dx,+dy)
      paint(1,kind==='film'?4:0)
    }
    window.review={ride,dir,paint,mode}
    $('loading').remove()
  }else{
    requestAnimationFrame(()=>{
      $('loading').style.opacity='0'
      setTimeout(()=>$('loading').remove(),900)
      input();requestAnimationFrame(frame)
    })
  }
}
start().catch(fail)
