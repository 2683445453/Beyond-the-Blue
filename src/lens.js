import * as T from 'three'
// Resolve the antialiased frame once. Keep all following passes in display space,
// so the custom ocean and sky can share a palette with the physical materials.
const screen=/*glsl*/`
  varying vec2 v;
  void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}
`
const extract=/*glsl*/`
  uniform sampler2D source;
  uniform vec2 texel;
  varying vec2 v;
  vec3 bright(vec2 uv) {
    vec3 c=texture2D(source,uv).rgb;
    float y=dot(c,vec3(.28,.57,.15));
    return c*smoothstep(.65,1.,y);
  }
  void main(){
    vec2 d=texel*1.16;
    vec3 b=bright(v+d)+bright(v-d)+bright(v+vec2(-d.x,d.y))+bright(v+vec2(d.x,-d.y));
    gl_FragColor=vec4(.25*b,1.);
  }`
const blur=/*glsl*/`
  uniform sampler2D channel;
  uniform vec2 axis;
  varying vec2 v;
  void main(){
    vec3 c=texture2D(channel,v).rgb*.227027;
    c+=.316216*(texture2D(channel,v+1.384615*axis).rgb+texture2D(channel,v-1.384615*axis).rgb);
    c+=.070270*(texture2D(channel,v+3.230769*axis).rgb+texture2D(channel,v-3.230769*axis).rgb);
    gl_FragColor=vec4(c,1.);
  }`
const finish=/*glsl*/`
  uniform sampler2D source, shine, before;
  uniform float dissolve;
  uniform vec2 texel;
  uniform float closeup;
  varying vec2 v;
  void main(){
    vec3 c=texture2D(source,v).rgb;
    vec3 bloom=texture2D(shine,v).rgb;
    float fg=closeup*(1.-smoothstep(.0,.435,v.y+.345*v.x));
    vec2 o=texel*vec2(.485+2.0*fg,.485+1.28*fg);
    vec3 b=.25*(texture2D(source,v+o).rgb+texture2D(source,v-o).rgb+
        texture2D(source,v+vec2(-o.x,o.y)).rgb+texture2D(source,v+vec2(o.x,-o.y)).rgb);
    c=mix(c,b,.21+.54*fg);
    float light=dot(c,vec3(.2126,.7152,.0722));
    vec3 lifted=c*1.071-.038;
    lifted+=vec3(.035,.038,.087)*pow(1.-light,2.);
    vec3 soft=lifted*(1.07-.07*lifted);
    c=mix(lifted,soft,.57);
    c+=vec3(.19,.185,.158)*bloom*(1.-c*.915);
    c+=vec3(.047,.033,.013)*smoothstep(.41,.9,light)*(1.-c);
    vec2 q=v-.5;
    c*=1.011-.255*pow(dot(q,q),1.56);
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    c+=.013*(grain-.5);
    if(dissolve>0.)c=mix(c,texture2D(before,v).rgb,dissolve);
    gl_FragColor=vec4(c,1.);
  }
`
export function createLens(r){
  let map,previous,since=-1000
  const u={source:{value:null},shine:{value:null},texel:{value:new T.Vector2()},axis:{value:new T.Vector2()},channel:{value:null},closeup:{value:0}}
  u.before={value:null};u.dissolve={value:0}
  const a=new T.WebGLRenderTarget(1,1,{depthBuffer:false}),b=a.clone(),cam=new T.OrthographicCamera()
  const make=(shader)=>new T.ShaderMaterial({uniforms:u,vertexShader:screen,fragmentShader:shader,depthWrite:false,depthTest:false})
  const lift=make(extract),soften=make(blur),grade=make(finish)
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),lift)
  quad.frustumCulled=false
  function resize(w,h){
    previous?.dispose();previous=null;u.before.value=null;since=-1000
    map?.dispose();map=new T.FramebufferTexture(w,h)
    map.magFilter=map.minFilter=T.LinearFilter
    u.source.value=map;u.texel.value.set(1/w,1/h)
    a.setSize(Math.ceil(w/4),Math.ceil(h/4));b.setSize(a.width,a.height)
    u.shine.value=a.texture
  }
  function transition(){
    if(!map)return
    if(!previous){
      previous=new T.FramebufferTexture(map.image.width,map.image.height)
      previous.magFilter=previous.minFilter=T.LinearFilter
    }
    const swap=previous
    previous=map;map=swap
    u.source.value=map;u.before.value=previous
    since=performance.now()
  }
  function render(near){
    u.dissolve.value=1-T.MathUtils.smoothstep(performance.now()-since,0,370)
    u.closeup.value=near
    r.copyFramebufferToTexture(map)
    const ac=r.autoClear;r.autoClear=false
    quad.material=lift
    r.setRenderTarget(a);r.render(quad,cam)
    quad.material=soften;u.channel.value=a.texture
    u.axis.value.set(1.69/a.width,0);r.setRenderTarget(b);r.render(quad,cam)
    u.channel.value=b.texture;u.axis.value.set(0,1.69/a.height);r.setRenderTarget(a);r.render(quad,cam)
    quad.material=grade
    r.setRenderTarget(null);r.render(quad,cam)
    r.autoClear=ac
  }
  return {resize,render,transition}
}
