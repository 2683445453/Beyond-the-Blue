import * as THREE from 'three'
import { Batch, Frame, lighthouse, house, dock, gate, stoneLantern, market, seat } from './islands-geometry.js'
import { paintGrove, Grove } from './islands-grove.js'

const tau=2*Math.PI
const clamp=x=>Math.min(1,Math.max(0,x))
function smooth(a,b,x) { const k=clamp((x-a)/(b-a)); return k*k*(3-2*k) }
function random(seed) {
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}

// Angle along the railway, distance to its centre, two radii, relief and subject.
// The broad stretches at 48, 106, 205 and 280 degrees stay open to the sea.
const islands=[
  [-11,805,43,22,9,'light'],
  [-29,928,117,73,31,'port'],
  [-43,1114,186,119,54],
  [-52,1515,334,184,78,'ridge'],
  [-29,1495,220,124,37,'ridge'],
  [-21,1090,43,26,8],
  [12,937,98,61,32,'port'],
  [21,1090,116,101,48],
  [21,1482,317,192,111,'ridge'],
  [34,865,41,26,14,'shrine'],
  [66,1140,125,76,44],
  [76,884,79,48,29,'port'],
  [80,1518,339,181,109,'ridge'],
  [94,990,58,29,16],
  [130,948,121,76,43],
  [142,876,59,42,23],
  [150,1462,389,191,123,'ridge'],
  [177,1060,143,84,45,'port'],
  [181,863,34,20,9],
  [191,1493,371,177,128,'ridge'],
  [232,993,119,86,51,'port'],
  [249,856,56,32,16],
  [252,1250,174,108,68],
  [261,1550,352,186,158,'ridge'],
  [293,1047,128,81,46],
  [301,837,46,26,11,'shrine'],
  [10,450,133,105,39,'port'],
  [51,562,78,56,32],
  [85,477,139,108,56],
  [105,580,59,43,16,'shrine'],
  [143,435,148,123,51,'port'],
  [163,587,56,38,17],
  [202,521,105,70,55],
  [224,334,95,93,47],
  [247,586,67,44,26,'port'],
  [297,498,117,86,46],
  [321,590,60,43,17],
  [0,0,207,161,92],
  [-48,1826,337,175,97,'ridge']
]

const distanceWash=/* glsl */`
vec3 summerAir(vec3 ink,vec3 p) {
  float d=length(p-cameraPosition);
  vec3 haze=mix(vec3(.224,.634,.784),vec3(.505,.727,.849),smoothstep(140.,1080.,d));
  float f=1.-exp(-.00000345*d*d);
  vec3 color=mix(ink,haze,f*.945);
  vec3 pale=vec3(.745,.906,.954);
  float mist=(1.-smoothstep(0.,105.,p.y))*smoothstep(340.,1350.,d)*.57;
  color=mix(color,pale,mist);
  return mix(color,pale,smoothstep(1120.,1990.,d));
}`

function landPaint(wisp,clock) {
  return new THREE.ShaderMaterial({
    side:THREE.DoubleSide,
    uniforms:{brush:wisp,clock},
    vertexShader:/* glsl */`
      attribute vec4 pigment;
      varying vec4 paint;
      varying vec3 pos, nrm;
      void main() {
        paint=vec4(pigment.rgb/255.,pigment.a);
        pos=position;
        nrm=normal;
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
        if(pigment.a==4.)gl_Position.z-=.00000028*gl_Position.w;
      }`,
    fragmentShader:/* glsl */`
      varying vec4 paint;
      varying vec3 pos, nrm;
      uniform sampler2D brush;
      uniform float clock;
      ${distanceWash}
      vec3 textureStone(vec3 p,vec3 weight) {
        return texture2D(brush,p.yz).rgb*weight.x+
               texture2D(brush,p.zx).rgb*weight.y+
               texture2D(brush,p.xy).rgb*weight.z-.5;
      }
      void main() {
        vec3 n=normalize(nrm)*(gl_FrontFacing?1.:-1.);
        float sun=dot(n,vec3(.521,.791,.340));
        vec3 c=paint.rgb;
        if (paint.a>1.5&&paint.a<3.5) {
          vec3 weight=pow(abs(n),vec3(3.));
          weight/=max(.001,weight.x+weight.y+weight.z);
          vec3 broad=textureStone(pos*vec3(.013,.018,.013),weight);
          vec3 fleck=textureStone(pos*vec3(.095,.172,.095)+broad.gbr*.087,weight);
          float grain=texture2D(brush,pos.xz*.048+vec2(fleck.r,pos.y*.397+broad.b*.21)).r;
          float lit=smoothstep(-.12,.62,sun+broad.x*.66+fleck.x*.51);
          float edge=clamp(lit*.76+sun*.24,0.,1.);
          vec3 stone=mix(vec3(.233,.313,.371),vec3(.706,.659,.569),edge);
          stone+=broad.z*.25+fleck.g*.243+(grain-.5)*.17;
          stone+=.074*step(.08,fleck.z-.43*broad.x);
          stone*=mix(vec3(.55,.722,.783),vec3(1.),smoothstep(.18,.89,pos.y+fleck.x*.45));
          if (paint.a>2.5) {
            c=stone*paint.r;
          } else {
            float cloudShade=texture2D(brush,pos.xz*.0021+vec2(-.0028,-.001)*clock).g;
            float lawn=paint.b;
            float relief=clamp(.5+broad.g*.71+fleck.x*.32+.15*paint.g,0.,1.);
            vec3 leaves=mix(vec3(.081,.307,.296),vec3(.446,.657,.214),relief);
            leaves=mix(leaves,vec3(.746,.792,.311),lawn*.51+smoothstep(.65,.85,relief)*.29);
            leaves*=mix(vec3(.388,.667,.808),vec3(1.),edge);
            leaves*=mix(vec3(.652,.786,.839),vec3(1.),smoothstep(.24,.563,cloudShade));
            leaves+=.046*step(.11,fleck.b+fleck.r*.4)+fleck.g*.15;
            float cliff=1.-smoothstep(.584,.821,n.y+broad.r*.61+fleck.x*.51);
            float beach=1.-smoothstep(.96,2.39,pos.y+broad.g*1.33+fleck.y*.8);
            c=mix(leaves,stone,max(cliff,beach));
            c*=mix(vec3(.362,.576,.733),vec3(1.),paint.r);
          }
        } else if(paint.a<.5||paint.a>3.5) {
          c*=mix(vec3(.595,.708,.801),vec3(1.064,1.032,.99),smoothstep(.063,.61,sun));
          c*=mix(.827,1.,smoothstep(.28,2.3,pos.y));
          if(paint.a>3.5) {
            c+=.091*(texture2D(brush,pos.xz*.133).r-.5);
            if(paint.a>4.5) {
              float tile=dot(pos.xz,normalize(vec2(n.z,-n.x)))*3.1;
              float visible=1.-smoothstep(.15,.81,fwidth(tile));
              c*=1.-.17*visible*smoothstep(.72,.95,fract(tile));
            }
          }
        }
        gl_FragColor=vec4(summerAir(c,pos),1.);
      }`
  })
}

function leafPaint(atlas,clock) {
  return new THREE.ShaderMaterial({
    uniforms:{atlas:{value:atlas},clock},
    side:THREE.DoubleSide,
    vertexShader:/* glsl */`
      attribute vec3 corner;
      uniform float clock;
      varying vec2 st;
      varying vec3 pos;
      varying float light;
      void main() {
        vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
        vec3 up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
        float wind=.013*sin(clock*1.74-position.z*.19+position.x*.42);
        pos=position+right*(corner.x+wind*corner.y)+mix(up,vec3(0.,1.,0.),.65)*corner.y;
        light=corner.z;
        st=uv;
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }`,
    fragmentShader:/* glsl */`
      varying vec2 st;
      varying float light;
      varying vec3 pos;
      uniform sampler2D atlas;
      ${distanceWash}
      void main() {
        vec4 leaf=texture2D(atlas,st);
        if (leaf.a<.41) discard;
        gl_FragColor=vec4(summerAir(leaf.rgb*light/leaf.a,pos),1.);
      }`
  })
}

function relief(rx,rz,height,subject,sign,rand) {
  const p=rand()*tau,r=rand()*tau,s=rand()*tau
  const peak=rand()*.62-.31,shoulder=rand()*.49+.39
  function edge(a) {
    return 1+.071*Math.sin(3*a+s)+.046*Math.sin(5*a+p)+.037*Math.sin(8*a+r)
            +.028*Math.sin(13*a+s)+.016*Math.sin(23*a+p)+.008*Math.sin(36*a+r)
  }
  function altitude(x,z,q) {
    const u=x/rx,v=z/rz
    if(q>=1) return (1-q)*37
    const a=Math.sin(7*u+3*v+s),b=Math.sin(5*v-2*u+p)
    const flats=subject==='light'
    const rugged=Math.sin(27*u+8*v+r)*Math.sin(17*v-5*u+s)*.043+
                  Math.sin(46*u+22*v+p)*Math.sin(43*v+6*u+r)*.026
    const top=.7*Math.exp(-((u-peak)**2*4.83+(v+.19*sign)**2*2.54))+
              .39*Math.exp(-((u+shoulder)**2*9+(v-.1)**2*4.7))
    const cliff=smooth((flats?.672:.578)+.125*a+.049*b,1,q)
    let h=height*(.22+top+.099*a-.073*b+rugged)
    if(flats) h=height*(1+(.064*a+.058*b+rugged)*smooth(.58,.82,q))
    if(subject==='port') {
      const terrace=1.84+Math.max(0,.68-v*sign)*14.7+b*.33
      h+=(terrace-h)*smooth(-.141,.229,v*sign)*(1-smooth(.515,.848,Math.abs(u)))
    }
    return Math.max(.17,h)*(1-cliff)+.72*cliff*(1-smooth(.79,1,q))
  }
  return {edge,altitude}
}

// Evaluate the same pair of triangles used by the rendered terrain. A height
// function by itself would put trunks above the surface on steep slopes.
function terraceGrid(rx,rz,detail,rings,edge,altitude,batch) {
  const directions=[],coast=[],heights=[],scale=[0]
  const centre=altitude(0,0,0)
  for(let j=0;j<detail;j++) {
    const a=j*tau/detail,k=edge(a)
    const x=rx*Math.cos(a)*k,z=rz*Math.sin(a)*k
    directions.push([x,z])
    coast.push(batch.map(x,z))
  }
  for(let k=1;k<=rings+1;k++) {
    const q=k>rings?1.061:1-(1-k/rings)**1.27
    scale.push(q)
    for(const [x,z] of directions) heights.push(altitude(x*q,z*q,q))
  }
  function sample(x,z) {
    const i=(Math.floor(Math.atan2(z/rz,x/rx)*detail/tau)+detail)%detail
    const j=(i+1)%detail
    const [ax,az]=directions[i],[bx,bz]=directions[j]
    const det=ax*bz-az*bx
    const v=(ax*z-az*x)/det
    const q=v+(x*bz-z*bx)/det
    if(q>=1) return (1-q)*37
    let k=1
    while(scale[k]<q) ++k
    const u=(q-scale[k-1])/(scale[k]-scale[k-1]),row=(k-1)*detail
    const h0=k>1?heights[row-detail+i]:centre
    const h1=heights[row+i],h2=heights[row+j]
    if(v<=u*scale[k]||k===1) return h0+(h1-h0)*u+(h2-h1)*v/scale[k]
    return h0+(h2-h0)*u+(heights[row-detail+j]-h0)*(v-u*scale[k])/scale[k-1]
  }
  return {coast,directions,scale,heights,centre,sample}
}

function beachRock(batch,x,z,r,h,rand) {
  const bottom=[],middle=[],top=[]
  const offset=rand()*tau,lean=(rand()-.5)*r*.5
  const amount=Math.floor(175+rand()*80)
  for(let j=0;j<6;j++) {
    const a=j*tau/6+offset,w=r*(.82+rand()*.32),dx=Math.cos(a)*w,dz=Math.sin(a)*w*.8
    bottom.push([x+dx,-.75,z+dz])
    middle.push([x+dx*.87,h*(.32+rand()*.26),z+dz*.85])
    top.push([x+dx*.58+lean,h*(.74+rand()*.25),z+dz*.56])
  }
  const ink=amount<<16
  for(let k=0;k<6;k++) {
    const l=(k+1)%6
    batch.face([bottom[k],middle[k],middle[l],bottom[l]],ink,3)
    batch.face([middle[k],top[k],top[l],middle[l]],ink,3)
  }
  batch.face(top.reverse(),ink,3)
}

// A height query for free flight. Include the peaks of buildings, rock outcrops
// and treetops. Sampling a small raster avoids raycasting all those triangles.
function flightFloor(rx,rz,terrain,b,trees) {
  const {x,z,c,s}=b
  const halfX=Math.ceil(.635*rx+11),halfZ=Math.ceil(.635*rz+11)
  const stride=halfX*2+1,rows=halfZ*2+1
  const heights=trees.anchors.length?new Float32Array(stride*rows):null
  if(heights) {
    const points=b.points,indices=b.indices
    // Coordinates in the same local 2 m grid used for lookups below.
    const px=new Float32Array(points.length/3),pz=new Float32Array(px.length)
    for(let i=0;i<px.length;i++) {
      const u=points[i*3]-x,v=points[i*3+2]-z
      px[i]=halfX+(u*c+v*s)*.5
      pz[i]=halfZ+(-u*s+v*c)*.5
    }
    function cover(x0,x1,z0,z1,h) {
      const lo=Math.max(0,Math.floor(x0)),hi=Math.min(stride-1,Math.ceil(x1))
      const row0=Math.max(0,Math.floor(z0)),row1=Math.min(rows-1,Math.ceil(z1))
      for(let j=row0;j<=row1;j++) for(let i=lo;i<=hi;i++) {
        const k=i+j*stride
        if(heights[k]<h) heights[k]=h
      }
    }
    for(let i=0;i<indices.length;i+=3) {
      const a=indices[i],v=indices[i+1],w=indices[i+2]
      const type=b.paints[a*4+3]
      if(type===2||type===4) continue
      cover(Math.min(px[a],px[v],px[w]),Math.max(px[a],px[v],px[w]),
            Math.min(pz[a],pz[v],pz[w]),Math.max(pz[a],pz[v],pz[w]),
            Math.max(points[a*3+1],points[v*3+1],points[w*3+1]))
    }
    for(let i=0;i<trees.anchors.length;i+=12) {
      const u=trees.anchors[i]-x,v=trees.anchors[i+2]-z
      const X=halfX+(u*c+v*s)*.5,Z=halfZ+(-u*s+v*c)*.5
      const radius=Math.abs(trees.corners[i])*.48
      cover(X-radius,X+radius,Z-radius,Z+radius,trees.anchors[i+1]+trees.corners[i+7])
    }
    for(let j=1;j<rows-1;j++) for(let i=1;i<stride-1;i++) {
      const k=i+j*stride
      heights[k]=Math.max(heights[k],.81*Math.max(heights[k-1],heights[k-stride])-.83)
    }
    for(let j=rows-2;j>0;j--) for(let i=stride-2;i>0;i--) {
      const k=i+j*stride
      heights[k]=Math.max(heights[k],.81*Math.max(heights[k+1],heights[k+stride])-.83)
    }
  }
  return function floorAt(X,Z) {
    const dx=X-x,dz=Z-z
    const u=dx*c+dz*s,v=-dx*s+dz*c
    if(Math.abs(u)>=halfX*2||Math.abs(v)>=halfZ*2) return -1
    const ground=terrain(u,v)
    if(!heights) return ground
    const gx=halfX+u*.5,gz=halfZ+v*.5,i=Math.floor(gx),j=Math.floor(gz)
    const k=i+j*stride,f=gx-i,g=gz-j
    const obstacle=(heights[k]*(1-f)+heights[k+1]*f)*(1-g)
                  +(heights[k+stride]*(1-f)+heights[k+stride+1]*f)*g
    return obstacle>0?Math.max(ground,obstacle):ground
  }
}

function buildIsland(group,mats,coasts,description,id) {
  const [angle,rad,rx,rz,height,subject]=description
  const a=angle*Math.PI/180,rand=random(64123+id*6739)
  const b=new Batch(Math.sin(a)*rad,730-Math.cos(a)*rad,a)
  const f=new Frame(b), trees=new Grove(b)
  const sign=rad>730?1:-1, far=subject==='ridge', light=subject==='light'
  const detail=light?144:far?102:rx>75?100:74
  const {edge,altitude:profile}=relief(rx,rz,height,subject,sign,rand)
  const rings=light?28:far?19:rx>75?24:18
  const {coast,directions,scale,heights,centre,sample:altitude}=terraceGrid(rx,rz,detail,rings,edge,profile,b)
  const occupied=[]
  const shade=new Uint8Array(96*96)
  function shadow(x,z,r,strong) {
    const sx=40/rx,sz=40/rz,ox=48+x*sx,oz=48+z*sz
    const dx=r*sx,dz=r*sz
    for(let v=Math.max(0,Math.floor(oz-dz));v<=Math.min(95,oz+dz);v++) {
      for(let u=Math.max(0,Math.floor(ox-dx));u<=Math.min(95,ox+dx);u++) {
        const m=1-((v-oz)/dz)**2-((u-ox)/dx)**2
        if(m>0) shade[v*96+u]=Math.max(shade[v*96+u],255*strong*Math.min(1,1.65*m))
      }
    }
  }
  function tree(x,z,h,index,tint=1,forest=false) {
    const y=altitude(x,z)
    if (y<1.7) return
    if(forest) {
      const dx=altitude(x+1,z)-altitude(x-1,z),dz=altitude(x,z+1)-altitude(x,z-1)
      const grade=dx*dx+dz*dz
      if(grade>4.6) return
      if(grade>2.15) h*=.65
      tint*=.935-.071*(dx*b.c-dz*b.s)-.048*(dz*b.c+dx*b.s)
    }
    const w=h*(index>11?.36:index>7?1.16:forest?1.26:1.03)
    trees.add(x,y-h*(forest?.225:.09),z,w,h,index,tint)
    shadow(x-h*(.27*b.c+.18*b.s),z-h*(.18*b.c-.27*b.s),w*.75,.95)
  }
  function path(x0,z0,x1,z1,width,ink) {
    const dx=x1-x0,dz=z1-z0,len=Math.hypot(dx,dz)
    const steps=Math.ceil(len/1.16),nx=-dz*width*.5/len,nz=dx*width*.5/len
    let u,v
    for(let i=0;i<=steps;i++) {
      const x=x0+dx*i/steps,z=z0+dz*i/steps
      const p=[x+nx,altitude(x+nx,z+nz)+.097,z+nz],q=[x-nx,altitude(x-nx,z-nz)+.097,z-nz]
      if(i&&Math.min(p[1],q[1])>.61) b.face([u,p,q,v],ink,4)
      u=p; v=q
    }
  }
  if(light) {
    lighthouse(f.sub(6,9,6))
    shadow(5,5,4,1)
    for(let t=0;t<9;t++) shadow(6-t*1.19,6-t*1.17,3.2-t*.124,.96)
    house(f.sub(-11,9,6,.14),rand,9,5.7,1,true)
    shadow(-13,4,7,.93)
    house(f.sub(-17,8.92,1.54,-.12),rand,4.71,3.6,1,true)
    tree(-21,4,8.1,8); tree(-24,6,6.4,9); tree(-17,8,6.4,13)
    tree(17,1,8.2,9); tree(21,5,6.9,10); tree(24,6.5,4,5)
    tree(-1,-5,6.2,14); tree(-4,-5,7.6,13)
    path(-14.1,9.31,-8.42,10.77,1.54,0xb9ac8b)
    path(-8.42,10.77,5.53,10.06,1.57,0xb9ac8b)
    path(5.53,10.06,13.77,8.43,1.37,0xb9ac8b)
    seat(f.sub(13.71,altitude(13.71,7.45),7.45,-.21))
    const bushes=random(291)
    for(let j=0;j<31;j++) {
      const x=(j<12?-22:11)+bushes()*6.5
      const z=9.19+bushes()*2.85
      const h=.48+bushes()*.77
      trees.add(x,altitude(x,z)-.13,z,h*1.73,h,Math.floor(bushes()*8),1.12)
    }
    const iron=0x393e43
    let last
    for(let j=0;j<=21;j++) {
      const x=-20+1.79*j,z=11.14+Math.cos(j*.23-2.1)*1.76
      const y=altitude(x,z)
      f.box(x,y+.31,z,.088,1.49,.088,iron)
      const point=[x,y+1.02,z]
      if(last) f.beam(last,point,.051,iron)
      last=point
    }
  } else if(subject==='port') {
    const count=Math.max(6,Math.floor(rx/9.72))
    const lane=0xb5aa90
    for(let row=0;row<3;row++) {
      const street=(.301+row*.171)*rz*sign
      path(-rx*.473,street,-1.17,street,1.58,lane)
      path(1.17,street,rx*.473,street,1.58,lane)
      for(let i=0;i<count;i++) {
        const x=((i+.5+(rand()-.5)*.174)/count-.5)*rx*1.06
        const z=(.221+row*.171+(rand()-.5)*.031)*rz*sign
        const w=5.29+rand()*2.46,d=4.31+rand()*1.75
        const y=altitude(x,z)
        if(y<1.5||(rand()<.23&&i>0)||Math.abs(x)<4.2) continue
        const dir=(rand()-.5)*.33+(rand()<.26?Math.PI/2:0)
        house(f.sub(x,y+.35,z,dir),rand,w,d,rand()<.52?1:2)
        occupied.push([x,z,w*.696])
        shadow(x-1.44*b.c-.95*b.s,z-.95*b.c+1.44*b.s,w*.916,.982)
      }
    }
    const pier=rz*edge(sign*Math.PI/2)+5.2
    dock(f.sub(0,0,sign*pier,sign===1?0:Math.PI),rand,pier-rz*.64)
    path(0,rz*sign*.249,0,rz*sign*.792,2.65,lane)
    const front=sign*rz*.721
    const color=angle===12||angle===177?0xd65832:0x326a83
    market(f.sub(5.11,altitude(5.11,front),front,sign===1?0:Math.PI),color)
    if(rx>96) market(f.sub(10.16,altitude(10.16,front),front-.34*sign,sign===1?-.09:3.05),0x4d8a83)
    occupied.push([5.11,front,4],[10.16,front,3.3])
    let last
    for(let j=-2;j<=2;j++) {
      const x=j===0?-3.06:j*rx*.215,z=rz*.69*sign
      const y=altitude(x,z)+6.99
      f.tower(x,y-8,z,.111,.088,8,0x5f584f,6)
      f.box(x,y-.39,z,.15,.123,1.55,0x514941)
      if(last) {
        const middle=[(x+last[0])/2,(y+last[1])/2-1,z]
        f.beam(last,middle,.038,0x3d494f)
        f.beam(middle,[x,y,z],.038,0x3d494f)
      }
      last=[x,y,z]
    }
  } else if(subject==='shrine') {
    const landing=rz*edge(Math.PI*sign/2)
    gate(f.sub(0,0,sign*(landing+6),sign===1?0:Math.PI))
    for(let m=.34*rz;m<landing-1;m+=.414) {
      const y=altitude(0,sign*m)
      f.box(0,y-.334,sign*m,2.94,1.21,.441,0xbab7ab)
    }
    for(const x of [-2.19,2.19]) {
      const z=.55*rz*sign
      stoneLantern(f.sub(x,altitude(x,z),z))
      const top=.31*rz*sign
      tree(x*1.76,top,7.56,x<0?14:13)
    }
  }
  if(!far) {
    const total=light?76:Math.min(1850,Math.floor(rx*rz*.179+34))
    for(let j=0;j<total;j++) {
      const polar=rand()*tau,q=Math.sqrt(rand())*.894
      const x=Math.cos(polar)*q*rx*edge(polar), z=Math.sin(polar)*q*rz*edge(polar)
      if(light&&(q<.67||z>rz*.36)) continue
      if(subject==='shrine'&&Math.abs(x)<4.55&&z*sign>rz*.284) continue
      const nearHomes=subject==='port'&&z*sign>rz*.21&&Math.abs(x)<rx*.58
      if(nearHomes&&(rand()<.42||Math.abs(x)<5.6)) continue
      if(nearHomes&&Math.abs(x)<rx*.49&&Math.abs((z*sign/rz-.301)/.171-Math.round((z*sign/rz-.301)/.171))*rz*.171<1.18) continue
      if(occupied.some(([u,v,r])=>(x-u)**2+(z-v)**2<r*r)) continue
      const h=(light||nearHomes?1.6+rand()*3.9:2.74+rand()*5.52)*(q>.77?.71:1)
      const kind=Math.floor(rand()*(rand()<.87?8:16))
      tree(x,z,h,kind,.867+rand()*.33,true)
    }
    const pieces=Math.floor(rx/7+6)
    for(let j=0;j<pieces;j++) {
      const theta=rand()*tau
      if((subject==='port'||subject==='shrine')&&Math.abs(Math.cos(theta))<.22) continue
      const size=1.4+rand()*3.24
      const x=rx*edge(theta)*Math.cos(theta), z=rz*edge(theta)*Math.sin(theta)
      for(let k=0;k<3;k++) {
        const w=size*(1-k*.28)
        beachRock(b,x+(rand()-.5)*size*2.6,z+(rand()-.5)*size*1.97,w,w*(.62+rand()*.7),rand)
      }
    }
  }

  // Each radial strip has a vertex on the exact waterline. Pass that contour
  // to the ocean so the shoals and foam trace the visible rock faces.
  if(!far) coasts.push(coast)
  const landPoint=(x,y,z,q)=>{
    const treeShade=shade[Math.round(48+z/rz*40)*96+Math.round(48+x/rx*40)]||0
    const grass=light?211:subject==='port'&&z*sign>.2*rz?117:6
    const ink=((255-treeShade)<<16)|(Math.min(255,Math.round(q*255))<<8)|grass
    return b.point(x,y,z,ink,2)
  }
  const pole=landPoint(0,centre,0,0)
  let before
  for(let ring=1;ring<=rings+1;ring++) {
    const q=scale[ring]
    const start=b.points.length/3
    for(let i=0;i<detail;i++) {
      const [x,z]=directions[i]
      landPoint(x*q,heights[(ring-1)*detail+i],z*q,q)
    }
    for(let i=0;i<detail;i++) {
      const next=(i+1)%detail
      if(ring===1) b.indices.push(pole,start+next,start+i)
      else b.indices.push(before+i,before+next,start+next,before+i,start+next,start+i)
    }
    before=start
  }
  const rock=b.finish(mats.rocks)
  rock.name='島 · '+angle+'° '+(subject||'緑の岬')
  group.add(rock)
  if(trees.anchors.length) {
    const crowns=trees.finish(mats.forest)
    crowns.name='夏木立 · '+angle+'°'
    group.add(crowns)
  }
  return flightFloor(rx,rz,altitude,b,trees)
}

export function createIslands({skyUniforms}={}) {
  const group=new THREE.Group(),coasts=[]
  group.name='群青の島々'
  let wisp=skyUniforms?.skyWisp
  if(!wisp) {
    const flat=new THREE.DataTexture(new Uint8Array([127,127,127,255]),1,1)
    flat.needsUpdate=true
    wisp={value:flat}
  }
  const clock={value:0}
  const mats={rocks:landPaint(wisp,clock),forest:leafPaint(paintGrove(random(1171)),clock)}
  const floors=islands.map((d,i)=>buildIsland(group,mats,coasts,d,i))
  function heightAt(x,z) {
    let y=-1
    for(const sample of floors) y=Math.max(y,sample(x,z))
    return y
  }
  function update(t,camera) {
    clock.value=t
    for(const obj of group.children) {
      const {center,radius}=obj.geometry.boundingSphere
      const cutoff=obj.material===mats.forest?1000:1830
      obj.visible=center.distanceToSquared(camera.position)<(radius+cutoff)**2
    }
  }
  return {group,coasts,update,heightAt,forest:mats.forest}
}
