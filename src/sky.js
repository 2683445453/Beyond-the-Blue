import * as THREE from 'three'
import cloudURL from '../art/cumulus.webp'

// The three channels store accumulated direct light, skylight and opacity.
const skyGLSL = /* glsl */`
uniform sampler2D skyClouds;
uniform sampler2D skyWisp;
uniform float skyTime;
const vec3 summerSun = vec3(.521,.791,.340);
vec2 cloudST(vec3 d){
  return vec2(.5 + atan(d.x,-d.z)*.15915494 - skyTime*.000115,clamp(asin(clamp(d.y,0.,.8))*1.27323954,.001,.998));
}
vec3 skyBase(vec3 d){
  float h=max(0.,d.y);
  vec3 sky=mix(vec3(.776,.937,.986),vec3(.04,.566,.922),1.-exp(-7.32*h));
  sky=mix(sky,vec3(.028,.289,.753),smoothstep(.07,.98,h)*.91);
  float light=max(0.,dot(d,summerSun));
  return sky+vec3(.23,.162,.098)*pow(light,5.0);
}
vec3 skyMix(vec3 base,vec4 C,vec3 d){
  float op=C.b;
  vec2 lit=clamp(C.rg/max(.03,op),0.,1.);
  float h=clamp(d.y*3.2,0.,1.);
  vec3 blue=mix(vec3(.411,.592,.826),vec3(.816,.908,.99),lit.g);
  float direct=smoothstep(.033,.925,lit.r);
  vec3 color=mix(blue,vec3(1.035,1.042,1.014),direct*.905+lit.g*.105);
  color=mix(color,vec3(.956,.997,1.),.63*exp(-max(d.y,0.)*19.));
  return mix(base,color,smoothstep(-.012,.059,d.y)*op*(1.-smoothstep(.51,.715,d.y)));
}
vec3 skySimple(vec3 d){
  return skyMix(skyBase(d),textureLod(skyClouds,cloudST(d),1.7),d);
}
vec3 skyColor(vec3 d){
  vec2 uv=cloudST(d);
  vec3 base=skyBase(d);
  vec2 p=(d.xz/(.13+max(d.y,.01)))*vec2(.12,.68);
  p.y+=p.x*.65;
  p.x-=skyTime*.002;
  vec4 n=texture(skyWisp,p*.43);
  vec4 n2=texture(skyWisp,p*vec2(1.1,3.45)+n.xy*.048);
  float w=smoothstep(.55,.89,n.x*.64+n2.x*.36)*smoothstep(.005,.32,d.y);
  base=mix(base,vec3(.961,.993,1.),w*.27);
  float trail=smoothstep(.13,.65,d.y)*exp(-abs(dot(d,normalize(vec3(.82,-.32,-.38)))+.015+.008*n.y)*850.);
  base+=vec3(.43,.37,.34)*trail;
  float angle=1.-max(0.,dot(d,summerSun));
  base+=vec3(.79,.59,.35)*(.27*exp(-21.*angle)+.36*exp(-225.*angle)+1.9*exp(-1800.*angle));
  uv+=.00054*(n2.yz-.5)*vec2(.125,1.);
  return skyMix(base,textureLod(skyClouds,uv,0.),d);
}
`
function wispMap(){
  let n=1472,random=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)
  const size=512,b=new Uint8Array(size*size*4)
  for(let j=0;j<4;j++){
    const v=new Float32Array(size*size)
    for(let r=4;r<=512;r*=2){
      const a=Float32Array.from({length:r*r},()=>random()-.5)
      const w=1.18*Math.pow(4/r,.66)
      for(let y=0;y<size;y++){
        let Y=y*r/size,i=Y|0,l=Y-i;l=l*l*(3-2*l)
        for(let x=0;x<size;x++){
          let X=x*r/size,k=X|0,g=X-k;g=g*g*(3-2*g)
          let k2=(k+1)%r,i2=(i+1)%r
          v[x+y*size]+=((a[k+i*r]*(1-g)+a[k2+i*r]*g)*(1-l)+(a[k+i2*r]*(1-g)+a[k2+i2*r]*g)*l)*w
        }
      }
    }
    for(let i=0;i<v.length;i++)b[4*i+j]=Math.min(255,Math.max(0,127+v[i]*146))
  }
  const m=new THREE.DataTexture(b,size,size)
  m.minFilter=THREE.LinearMipMapLinearFilter;m.magFilter=THREE.LinearFilter
  m.wrapS=m.wrapT=THREE.RepeatWrapping;m.generateMipmaps=m.needsUpdate=true
  return m
}
export async function createSky(){
  const clouds=await new THREE.TextureLoader().loadAsync(cloudURL)
  clouds.wrapS=THREE.RepeatWrapping
  const skyUniforms={skyClouds:{value:clouds},skyWisp:{value:wispMap()},skyTime:{value:0}}
  const sky=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
    uniforms:skyUniforms,depthWrite:false,depthTest:false,
    vertexShader:`
      varying vec3 vDirection;
      void main(){
        vDirection=transpose(mat3(viewMatrix))*vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:`
      varying vec3 vDirection;
      ${skyGLSL}
      void main(){gl_FragColor=vec4(skyColor(normalize(vDirection)),1.);}`
  }))
  sky.frustumCulled=false;sky.renderOrder=-2000
  return {sky,skyGLSL,skyUniforms,update(t){skyUniforms.skyTime.value=t}}
}
