// A small procedural soundscape. No recording or external asset is required.
export function createSoundscape(){
  let audio,master,surf,road,wind,filter,noise,on=false,lastBeat=-1,lastBell=-1
  function gain(to,value=1){
    const node=audio.createGain();node.gain.value=value;node.connect(to)
    return node
  }
  function init(){
    audio=new AudioContext()
    const limiter=audio.createDynamicsCompressor()
    limiter.threshold.value=-12;limiter.ratio.value=5;limiter.connect(audio.destination)
    master=gain(limiter,0);surf=gain(master,.21);road=gain(master,.09);wind=gain(master,.05)
    noise=audio.createBuffer(2,7*audio.sampleRate,audio.sampleRate)
    for(let j=0;j<2;j++){
      const b=noise.getChannelData(j)
      for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1
    }
    function bed(to,type,f,q,rate){
      const src=audio.createBufferSource(),eq=audio.createBiquadFilter()
      src.buffer=noise;src.loop=true;src.playbackRate.value=rate;src.connect(eq)
      eq.type=type;eq.frequency.value=f;eq.Q.value=q;eq.connect(to)
      src.start(0,6*Math.random());return eq
    }
    filter=bed(surf,'lowpass',485,.45,.89)
    bed(wind,'bandpass',2150,.86,.865)
    bed(road,'lowpass',192,1.4,1.45)
    bed(road,'bandpass',93,2.5,1.01)
  }
  function chime(to,at,freq,level,decay,attack=.004){
    const src=audio.createOscillator(),env=gain(to,0)
    env.gain.setValueAtTime(0,at)
    env.gain.linearRampToValueAtTime(level,at+attack)
    env.gain.exponentialRampToValueAtTime(.00001,at+decay)
    src.frequency.value=freq;src.connect(env)
    src.start(at);src.stop(at+decay+.02)
  }
  function clack(t){
    for(const dt of [0,.135]){
      const s=audio.createBufferSource(),lp=audio.createBiquadFilter(),g=gain(road,0)
      s.buffer=noise;lp.type='lowpass';lp.frequency.value=1380
      s.connect(lp);lp.connect(g)
      g.gain.setValueAtTime(0,t+dt);g.gain.linearRampToValueAtTime(.47,t+dt+.006)
      g.gain.exponentialRampToValueAtTime(.0001,t+dt+.153)
      s.start(t+dt,2*Math.random(),.17)
      chime(road,t+dt,109+Math.random()*9,.116,.183)
      chime(road,t+dt+.005,347,.039,.158)
    }
  }
  async function toggle(){
    if(!audio)init()
    await audio.resume()
    on=!on
    master.gain.setTargetAtTime(on?.65:0,audio.currentTime,.18)
    return on
  }
  function update(t,s,inside,playing,dist){
    if(!on||audio.state!=='running')return
    const k=audio.currentTime
    const swell=.56+.29*Math.cos(.86*t)+.14*Math.cos(.42*t-.2)
    filter.frequency.setTargetAtTime(440+510*swell,k,.21)
    surf.gain.setTargetAtTime((inside?.132:.28)*(.45+swell),k,.26)
    wind.gain.setTargetAtTime((inside?.018:.049)*(.31+swell),k,.24)
    const close=inside?.46:.33*Math.min(1,34/Math.max(1,dist))
    road.gain.setTargetAtTime(playing?close:.002,k,.25)
    const n=Math.floor(s/7.94)
    if(playing&&n!==lastBeat){lastBeat=n;clack(k+.011)}
    if(inside&&playing&&Math.floor(t/8.97)!==lastBell){
      lastBell=Math.floor(t/8.97)
      const f=lastBell%2?1580:1396
      chime(master,k+.12,f,.017,2.26);chime(master,k+.126,f*2.79,.006,1.24)
      chime(master,k+.124,f*1.003,.007,2.54);chime(master,k+.53,f,.008,1.65)
    }
  }
  function visibility(){
    if(!audio)return
    if(document.hidden)audio.suspend()
    else if(on)audio.resume()
  }
  return {toggle,update,visibility}
}
