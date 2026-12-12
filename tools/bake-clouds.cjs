const {chromium}=require('playwright-core')
const fs=require('node:fs')
const width=Number(process.argv[2] || 4096)
async function bake(W){
  let seed=729
  const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const cv=document.createElement("canvas"),H=W/8
  cv.width=W;cv.height=H
  const gl=cv.getContext("webgl2",{antialias:false,alpha:false,preserveDrawingBuffer:true})
  function shader(type,str){
    const s=gl.createShader(type);gl.shaderSource(s,'#version 300 es\n'+str);gl.compileShader(s)
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
    return s
  }
  const prog=gl.createProgram()
  gl.attachShader(prog,shader(gl.VERTEX_SHADER,`
    out vec2 uv;
    void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0.,1.);}
  `))
  gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,`
    precision highp float;
    precision highp sampler3D;
    uniform sampler3D sdf,noiseTex;
    in vec2 uv;
    out vec4 frag;
    float n(vec3 p){
      return texture(noiseTex,p*(1./64.)).x-.5;
    }
    vec3 loopDomain(vec3 p){
      float r=57.29578+p.z, a=radians(p.x);
      return vec3(sin(a)*r,p.y,cos(a)*r);
    }
    float map(vec3 p){
      vec3 warp=texture(noiseTex,loopDomain(p)*.006+0.1).yzx-.5;
      vec3 q=(p+warp*1.13);
      float dist=texture(sdf,vec3((q.x+180.)/360.,(q.y+1.)/46.,(q.z+14.)/28.)).r*14.-3.5;
      if(dist < -2.0)return dist;
      q=loopDomain(q)+warp*.47;
      float f=n(q*.78)*.98+n(q*1.66)*.58+n(q*3.41)*.30+n(q*7.02)*.16+n(q*13.6)*.082+n(q*27.9)*.043;
      return dist+f*clamp(.37+p.y*.165,.34,1.06);
    }
    float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
    void main(){
      vec2 angle=vec2(uv.x*360.-180.,uv.y*45.);
      float j=hash(gl_FragCoord.xy);
      vec3 p=vec3(angle,13.6-j*.12);
      vec3 L=normalize(vec3(-.63,.91,-.31+.53*cos(radians(angle.x-48.))));
      vec3 col=vec3(0.);
      float T=1.;
      for(int i=0;i<185;i++){
        if(p.z< -13.8 || T<.006)break;
        float d=map(p);
        if(d>-.08){
          float rho=smoothstep(-.08,.23,d);
          float a=1.-exp(-rho*1.05);
          float sun=0.;
          sun+=smoothstep(-.12,.18,map(p+L*.16))*.39;
          sun+=smoothstep(-.16,.36,map(p+L*.39))*.5;
          sun+=smoothstep(-.18,.49,map(p+L*.81))*.62;
          sun+=smoothstep(-.24,.68,map(p+L*1.47))*.77;
          sun+=smoothstep(-.4,.85,map(p+L*2.4))*.82;
          sun+=smoothstep(-.52,.97,map(p+L*3.95))*.94;
          sun+=smoothstep(-.6,1.2,map(p+L*6.))*.94;
          float bright=exp(-sun*.77);
          float ao=map(p+vec3(0.,1.36,0.));
          float indirect=clamp(.36-ao*.093+p.y*.021,.05,.96);
          col+=vec3(bright,indirect,1.)*a*T;
          T*=1.-a;
        }
        p.z-=max(.135,-d*.67);
      }
      frag=vec4(col,1.);
    }
  `))
  gl.linkProgram(prog)
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
  gl.useProgram(prog)
  function tex3D(index,name,w,h,d,data,noise=false){
    gl.activeTexture(gl.TEXTURE0+index);let t=gl.createTexture(),k=gl.TEXTURE_3D
    gl.bindTexture(k,t)
    gl.texImage3D(k,0,noise?gl.RGBA8:gl.R8,w,h,d,0,noise?gl.RGBA:gl.RED,gl.UNSIGNED_BYTE,data)
    gl.texParameteri(k,gl.TEXTURE_WRAP_T,noise?gl.REPEAT:gl.CLAMP_TO_EDGE)
    gl.texParameteri(k,gl.TEXTURE_WRAP_R,noise?gl.REPEAT:gl.CLAMP_TO_EDGE)
    gl.texParameteri(k,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
    gl.texParameteri(k,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
    gl.uniform1i(gl.getUniformLocation(prog,name),index)
  }
  const noise=new Uint8Array(64**3*4);for(let i=0;i<noise.length;i++)noise[i]=rng()*256
  tex3D(1,'noiseTex',64,64,64,noise,true)
  const R=5,nx=360*R,ny=46*R,nz=28*R,field=new Uint8Array(nx*ny*nz)
  function puff(x,y,z,w,h,r,sm=.32){
    x=(x+180)*R-.5;y=(y+1)*R-.5;z=(z+14)*R-.5
    w*=R;h*=R;r*=R;
    const scale=Math.min(w,h,r)*255/14/R,k=sm*255/14
    for(let iz=Math.max(0,Math.floor(z-r-10)); iz<=Math.min(nz-1,z+r+10);iz++)
    for(let iy=Math.max(0,Math.floor(y-h-10)); iy<=Math.min(ny-1,y+h+10);iy++){
      let dyz=((iz-z)/r)**2+((iy-y)/h)**2;
      let idx=nx*(iy+iz*ny)
      for(let ix=Math.floor(x-w-10);ix<=x+w+10;ix++){
        const d=63.75+Math.min((1-Math.sqrt(((ix-x)/w)**2+dyz))*scale,(w-Math.abs(ix-x))*3.64,(h-Math.abs(iy-y))*3.64,(r-Math.abs(iz-z))*3.64)
        const n=idx+(ix+nx)%nx,v=field[n],b=Math.max(0,k-Math.abs(v-d))
        field[n]=Math.min(255,Math.max(d,v)+b*b/(4*k)+.5)
      }
    }
  }
  function crown(x,y,z,w,h,r){
    puff(x,y,z,w,h,r,.58)
    let n=Math.floor(9+(w+h)*1.4)
    for(let i=0;i<n;i++){
      const a=rng()*6.283,b=(rng()-.4)*2.7
      let rr=Math.min(w,h)*(.22+.31*rng())
      const X=x+Math.cos(a)*Math.cos(b)*w*.87,Y=y+Math.sin(a)*Math.cos(b)*h*.87,Z=z+Math.sin(b)*r*.89
      puff(X,Y,Z,rr*1.04,rr,rr,.24)
      if(rr>.31) for(let l=0;l<5;l++){
        let t=rng()*6.283,e=rng()*2-1,q=rr*(.21+rng()*.32),c=Math.sqrt(1-e*e)
        puff(X+rr*Math.cos(t)*c*.91,Y+rr*Math.sin(t)*c*.91,Z+rr*e*.91,q,q*.97,q,.13)
      }
    }
  }
  function tower(x,y,w,h,z=0,lean=0){
    crown(x,y+.33*h,z,w*.50,h*.32,Math.min(5,w*.39))
    crown(x-w*.16+lean,y+.68*h,z-1,w*.28,h*.31,Math.min(4.3,w*.28))
    crown(x+w*.12+lean*.5,y+.52*h,z+1,w*.31,h*.25,Math.min(4.5,w*.25))
    crown(x-w*.33,y+.21*h,z+1.6,w*.35,h*.21,Math.min(4.4,w*.41))
    crown(x+w*.43,y+.18*h,z+2.1,w*.42,h*.21,Math.min(3.4,w*.31))
    crown(x-w*.06,y+.16*h,z+3.8,w*.34,h*.17,2.3)
  }
  for(let x=-180;x<182;){
    let w=2+rng()*10
    crown(x,1.4+rng()*1.5,-5,w,.35+rng()*1.3,1+rng()*1.5)
    x+=w*(.55+rng()*1.3)
  }
  for(let x=-175;x<180;){
    if(x< -95||x>-8){
      tower(x,1.2+rng()*3,8+rng()*11,5+rng()*21,-3+rng()*5,rng()*6-3)
    }
    x+=21+rng()*21
  }
  tower(-95,2,17,20,-2,-3)
  tower(-78,2,10,10,-1,2.5)
  tower(-67,3,8,5,-2,-1.6)
  crown(-54,3.3,-5,4,1.25,1.9)
  tower(-37,2.5,14,15,-4,-.9)
  tower(-25,2.2,17,24,0,4.)
  tower(-14,2.4,14,12,4,1.2)
  for(let i=0;i<85;i++){
    const x=rng()*360-180,y=rng()**2*14+2,q=rng()**2
    puff(x,y,4+rng()*3,1+q*2.2,.095+q*.4,.5+q*.4,.05)
  }
  tex3D(0,'sdf',nx,ny,nz,field)
  gl.viewport(0,0,W,H)
  gl.drawArrays(gl.TRIANGLES,0,3)
  let url=cv.toDataURL('image/webp',.98)
  console.log('err',gl.getError(),'KB',Math.floor(url.length*.00075))
  return url.split(',')[1]
}
;(async()=>{
const b=await chromium.launch({channel:'msedge',args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
let p=await b.newPage();p.on('console',m=>console.log(m.text()))
const data=await p.evaluate(bake,width)
fs.writeFileSync('art/cumulus.webp',Buffer.from(data,'base64'))
}finally{await b.close()}
})()
