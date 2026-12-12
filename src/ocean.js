import * as THREE from 'three';

const TAU = 2 * Math.PI;
const SHORE_SIZE = 2560;

function randomSequence(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// Periodic wind waves. Each term has an integer wave vector, so all mip levels
// wrap seamlessly. R,G are slopes, B is height, A a broad isotropic modulation.
function makeSpectrum() {
  const n = 256, mask = n - 1;
  const rand = randomSequence(6341);
  const samples = new Float32Array(4*n*n);
  const phase = Float32Array.from({ length:n }, (_,i) => Math.sin(TAU*i/n));
  const variance = [0,0,0,0];
  for (let j=0; j<90; j++) {
    const wind = j<70;
    const k = wind ? 4+24*rand()**1.45 : 1+rand()*6;
    const a = wind ? 1.15*(rand()+rand()-1) : TAU*rand();
    const kx = Math.round(k*Math.sin(a)), kz = Math.round(k*Math.cos(a));
    const amp = (.55+.9*rand())*(wind ? 4/Math.hypot(kx,kz) : 1);
    const dx = wind ? amp*kx : 0, dz = wind ? amp*kz : 0;
    const dh = wind ? amp : 0, dn = wind ? 0 : amp;
    variance[0] += .5*dx*dx; variance[1] += .5*dz*dz;
    variance[2] += .5*dh*dh; variance[3] += .5*dn*dn;
    let offset = (n*rand())|0;
    for (let y=0, i=0; y<n; y++, offset+=kz) {
      let p=offset;
      for (let x=0; x<n; ++x,p+=kx,i+=4) {
        const s=phase[p&mask], c=phase[(p+n/4)&mask];
        samples[i]   += c*dx;
        samples[i+1] += c*dz;
        samples[i+2] += s*dh;
        samples[i+3] += s*dn;
      }
    }
  }
  const gain=variance.map(v=>43/Math.sqrt(v));
  const data = new Uint8ClampedArray(samples.length);
  for(let i=0;i<data.length;++i) data[i]=127.5+samples[i]*gain[i%4];
  const texture = new THREE.DataTexture(new Uint8Array(data.buffer), n, n);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.anisotropy = 4;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

// One metre per texel, quarter-metre distance steps. The two-pass distance
// transform lets each island use its real shoreline without a per-pixel loop.
function makeShoreline(coasts, bankHeight, radius) {
  const n=SHORE_SIZE, map=new Uint8Array(n*n);
  map.fill(255);
  function mark(x,z) {
    x+=n*.5-.5;
    z+=n*.5-radius-.5;
    const u=Math.floor(x), v=Math.floor(z);
    if (u<1 || u>=n-1 || v<1 || v>=n-1) return;
    for(let j=v; j<=v+1; j++) for(let i=u;i<=u+1;i++) {
      const k=j*n+i;
      map[k]=Math.min(map[k],Math.round(4*Math.sqrt((i-x)**2+(j-z)**2)));
    }
  }
  for (const path of coasts) {
    if(path.length<3) continue;
    let [x0,z0]=path[path.length-1];
    for(const [x,z] of path) {
      const count=Math.max(1,Math.ceil(2.5*Math.hypot(x-x0,z-z0)));
      for(let i=0;i<count;i++) mark(x0+(x-x0)*i/count,z0+(z-z0)*i/count);
      x0=x; z0=z;
    }
  }
  if(bankHeight) {
    const last=new Float32Array(65);
    const count=Math.ceil(TAU*radius);
    for(let i=0;i<=count;i++) {
      const a=TAU*i/count, sx=Math.sin(a), cz=Math.cos(a);
      let prev=NaN;
      for(let d=0;d<=64;d++) {
        const h=bankHeight(a*radius,d);
        if ((h>=0)!==(prev>=0) && d>0) {
          const r=radius-d+(Number.isFinite(h-prev)?h/(h-prev):.5);
          mark(sx*r,radius-cz*r);
        }
        if ((h>=0)!==(last[d]>=0) && i>0) {
          const b=a-(Number.isFinite(h-last[d])?h/(h-last[d]):.5)*TAU/count;
          mark(Math.sin(b)*(radius-d),radius-Math.cos(b)*(radius-d));
        }
        last[d]=prev=h;
      }
    }
  }
  for(let i=n+1;i<map.length-1;i++) {
    map[i]=Math.min(map[i],4+map[i-1],4+map[i-n],6+Math.min(map[i-n-1],map[i-n+1]));
  }
  for(let i=map.length-n-2;i>0;i--) {
    map[i]=Math.min(map[i],4+map[i+1],4+map[i+n],6+Math.min(map[i+n-1],map[i+n+1]));
  }
  const texture=new THREE.DataTexture(map,n,n,THREE.RedFormat);
  texture.magFilter=texture.minFilter=THREE.LinearFilter;
  texture.needsUpdate=true;
  return texture;
}

// Cluster vertices close to the eye; let the outermost strip reach the horizon.
function oceanGrid() {
  const n=144, geometry=new THREE.PlaneGeometry(2,2,n,n);
  const pos=geometry.attributes.position;
  const spread=x=>23*Math.tan(Math.min(.9999,Math.max(-.9999,x))*Math.PI/2);
  for(let i=0;i<pos.count;i++) pos.setXYZ(i,spread(pos.getX(i)),0,-spread(pos.getY(i)));
  return geometry;
}

const swellShader = /* glsl */`
  uniform float seaTime;
  vec3 seaSwell(vec2 p) {
    vec3 kx=vec3(.24, -.65, .84), kz=vec3(.49, .36, 1.12);
    vec3 phase=p.x*kx+p.y*kz-seaTime*vec3(1.47,1.71,2.45);
    vec3 amp=vec3(.091,.054,.024);
    vec3 diag=amp*cos(phase);
    return vec3(dot(amp,sin(phase)),dot(kx,diag),dot(kz,diag));
  }
`;

const oceanVertex = /* glsl */`
  ${swellShader}
  varying vec3 seaP;
  varying vec2 seaSlope;
  #include <common>
  #include <logdepthbuf_pars_vertex>
  void main() {
    seaP=position+vec3(cameraPosition.x,0.,cameraPosition.z);
    vec3 swell=seaSwell(seaP.xz)*(1.-smoothstep(41.,96.,length(position)));
    seaP.y=swell.x;
    seaSlope=swell.yz;
    gl_Position=projectionMatrix*viewMatrix*vec4(seaP,1.);
    gl_Position.z=min(gl_Position.z,gl_Position.w*.99999994);
    #include <logdepthbuf_vertex>
  }
`;

const oceanFragment = /* glsl */`
  varying vec3 seaP;
  varying vec2 seaSlope;
  uniform float seaTime;
  uniform sampler2D seaWaves;
  uniform sampler2D seaShore;
  uniform vec3 seaRoute;
  uniform vec3 seaTrain;
  uniform vec3 seaMist;
  #include <logdepthbuf_pars_fragment>

  float seaBox(vec2 q) {
    vec2 d=abs(q)-vec2(.75,1.96);
    return length(max(d,vec2(0.)))+min(0.,max(d.x,d.y))-.2;
  }
  vec4 seaField(vec2 p) {
    return (texture2D(seaWaves,p)-.5)*2.;
  }
  float seaTrainDist(vec2 p) {
    vec2 d=p-seaTrain.xy;
    return abs(dot(d,seaTrain.yx*vec2(-1.,1.)))/seaRoute.x;
  }
  void main() {
    #include <logdepthbuf_fragment>
    vec3 delta=cameraPosition-seaP;
    float dist=length(delta);
    vec3 v=delta/dist;
    vec2 p=seaP.xz;
    float t=seaTime;
    float nearView=1.-smoothstep(30.,300.,dist);
    vec2 q=p-vec2(0.,seaRoute.x);
    float radial=length(q)-seaRoute.x;
    vec2 shoreUV=q/${SHORE_SIZE.toFixed(1)}+.5;
    float shore=texture2D(seaShore,shoreUV).r*63.75;

    // Cross seas: a longer swell, wind-driven ripples and fine capillary waves.
    mat2 turn=mat2(.874,.486,-.486,.874);
    vec4 wind=seaField(turn*p*.0085-vec2(.001,.005)*t);
    vec4 swell=seaField(p*.025-vec2(-.009,.022)*t+wind.rg*.012);
    vec2 bends=wind.rg*.024+swell.rg*.013;
    vec4 a=seaField(p*.065-vec2(.004,.041)*t+bends);
    vec4 b=seaField(turn*p*.098-vec2(.008,.052)*t-bends*.7);
    vec4 c=seaField(p*.216-vec2(-.008,.074)*t+bends*2.);
    vec4 d=seaField(turn*p*.482-vec2(.023,.106)*t+b.rg*.046);
    vec2 slope=seaSlope+wind.rg*.088+swell.rg*.125+a.rg*.142+
        b.rg*.110+c.rg*.083+d.rg*.052;
    slope.x*=.73;
    float height=swell.b*.38+a.b*.49+b.b*.26+c.b*.15+seaP.y;
    float facing=dot(v.xz,slope);
    vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
    vec3 refl=reflect(-v,N);
    float skyAngle=max(.013,refl.y);
    vec3 sky=skySimple(normalize(vec3(refl.x,skyAngle,refl.z)));

    // Sand bars and the moving penumbra of distant clouds.
    vec4 shelf=seaField(p*.0031);
    vec4 rollers=seaField(p*vec2(.0037,.0062)+vec2(-.002,.004)*t+shelf.rg*.008);
    float offshore=smoothstep(43.,219.,dist);
    float bars=.5*shelf.a+.21*shelf.b+.15*wind.a+.13*swell.a;
    float shallows=1.-smoothstep(.3,44.,shore+bars*19.);
    float reef=1.-smoothstep(2.,95.,abs(radial)+bars*62.);
    float depth=clamp(.75*shallows+.24*reef-.38*bars,0.,1.);
    float eye=clamp(v.y,0.,1.);
    float reach=1.-smoothstep(23.,190.,dist);
    float green=clamp(-.09+depth*.74+eye*.54+reach*.34+bars*.13,0.,1.);
    vec2 horizonRay=normalize(-v.xz+vec2(.0001));
    float sun=dot(horizonRay,vec2(.837,.547));
    float cloudShade=smoothstep(.11,.56,shelf.r+wind.a*.26+rollers.a*.18);
    vec3 clr=mix(vec3(.023,.266,.684),vec3(.012,.751,.851),green);
    clr=mix(clr,vec3(.255,.907,.789),depth*(.33+.52*reach));
    clr=mix(clr,vec3(.512,.943,.816),.56*(1.-smoothstep(.5,9.,shore)));
    clr*=vec3(1.)-cloudShade*vec3(.24,.21,.072);

    // Small, moving shafts of light refracted on the sand.
    float lens=abs(a.b+.34*b.b+.11*c.b);
    float sparkle=(1.-smoothstep(.015,.11,lens))*.79+
                  (1.-smoothstep(.02,.09,abs(b.b-.19*a.b)))*.44;
    float illuminate=(depth*.56+.39)*(1.-smoothstep(0.,85.,dist));
    clr+=vec3(.081,.096,.074)*sparkle*illuminate;
    clr+=vec3(.09,.17,.127)*(height*.67-slope.y*.94+wind.a*.21);
    clr+=vec3(.035,.16,.123)*offshore*(rollers.b*.52+wind.a*.42+rollers.g*.23);

    // The facets catch separate bands of the sky and bright cumulus edges.
    float fresnel=.074+.29*pow(1.-clamp(dot(v,N),0.,1.),3.);
    float bright=smoothstep(-.042,.073,facing+.03*height);
    float white=smoothstep(.056,.222,facing+.056*height);
    vec3 reflection=sky*vec3(.58,.89,1.);
    clr+=vec3(.023,.063,.099)*(bright-.57);
    clr=mix(clr,reflection,fresnel*(.34+.75*bright)+.19*white);
    clr+=vec3(.33,.35,.27)*white*white*.51;
    clr+=vec3(.11,.12,.085)*smoothstep(.67,.98,sky.r)*smoothstep(.08,.25,skyAngle);

    // Silhouette of the island at the contact line, fractured by the swell.
    float towardLand=texture2D(seaShore,shoreUV+(horizonRay-slope)*min(24.,shore)/${SHORE_SIZE.toFixed(1)}).r*63.75;
    float coastImage=(1.-smoothstep(.3,18.,shore))*(1.-smoothstep(1.,8.,towardLand));
    clr=mix(clr,vec3(.044,.355,.409),coastImage*(.59-.32*eye));

    // Shadow and rippled image of the viaduct. The deck follows a circular
    // track, so reflected rays can hit it directly with no extra render pass.
    float pier=99., shade=0., reflected=0.;
    const vec2 sunRay=vec2(.658,.430);
    if(abs(radial)<145.) {
      vec2 normal=q/(seaRoute.x+radial);
      vec2 tangent=vec2(-normal.y,normal.x);
      float arc=atan(q.x,-q.y)*seaRoute.x;
      float along=mod(arc-seaRoute.z+.5*seaRoute.y,seaRoute.y)-.5*seaRoute.y;
      vec2 local=vec2(along,radial);
      pier=seaBox(local);
      vec2 castDir=vec2(dot(sunRay,tangent),dot(sunRay,normal));
      vec2 wide=castDir*vec2(2.4,1.);
      float py=clamp(-dot(local*vec2(2.4,1.),wide)/max(dot(wide,wide),.0001),0.,5.4);
      float pillar=seaBox(local+castDir*py);
      float edge=abs(length(q+sunRay*5.97)-seaRoute.x)-2.58;
      float shadowDist=min(edge,pillar)+.16*height+.28*slope.x;
      shade=(1.-smoothstep(-.27,.32,shadowDist))*.72;
      vec2 trainRay=q+sunRay*8.8;
      float train=1.-smoothstep(15.85,17.25,seaTrainDist(trainRay));
      train*=1.-smoothstep(16.,60.,length(trainRay-seaTrain.xy));
      train*=1.-smoothstep(1.82,2.68,abs(length(trainRay)-seaRoute.x));
      shade=max(shade,train*seaTrain.z*.72);
      float ao=(1.-smoothstep(0.,2.3,pier))*.48+
               (1.-smoothstep(0.,5.,abs(radial)))*.31;
      clr*=1.-(vec3(.69,.51,.29)*shade+vec3(.5,.36,.18)*ao);

      vec2 ray=(-v.xz-slope*.52)/max(.055,eye-facing*.53);
      vec2 deck=q+ray*5.96;
      float thickness=abs(dot(ray,normal))*.61;
      float strip=abs(length(deck)-seaRoute.x)-2.3-thickness;
      float blur=.22+.019*length(ray);
      float deckMask=1.-smoothstep(-blur,blur,strip);
      vec2 car=q+ray*8.78;
      float carMask=(1.-smoothstep(16.-blur,16.5+blur,seaTrainDist(car)))*
        (1.-smoothstep(16.,40.,length(car-seaTrain.xy)))*
        (1.-smoothstep(1.4-blur+2.6*thickness,1.4+blur+2.6*thickness,abs(length(car)-seaRoute.x)))*seaTrain.z;
      vec2 mirrorDir=vec2(dot(ray,tangent),dot(ray,normal));
      float h=clamp(-radial*mirrorDir.y/(mirrorDir.y*mirrorDir.y+.0001),0.,5.4);
      vec2 post=local+mirrorDir*h;
      post.x=mod(post.x+.5*seaRoute.y,seaRoute.y)-.5*seaRoute.y;
      vec2 swept=mirrorDir*vec2(2.29,1.);
      float ph=clamp(h-dot(post*vec2(2.29,1.),swept)/max(.0001,dot(swept,swept)),0.,5.4);
      post+=mirrorDir*(ph-h);
      float postMask=1.-smoothstep(-.18,.28,seaBox(post));
      float visibility=(1.-smoothstep(10.,42.,length(ray)))*(.46+.54*nearView);
      reflected=max(deckMask,postMask)*visibility;
      vec3 shadowColor=mix(vec3(.036,.154,.314),vec3(.093,.298,.46),height+.47);
      clr=mix(clr,vec3(.754,.253,.269),carMask*visibility*.51);
      clr=mix(clr,shadowColor,reflected*.53);
    }

    // A narrow bright swash followed by travelling patches of broken foam.
    float bank=min(shore-.24,pier);
    float tide=bank+.19*a.b+.29*swell.b-.18*wind.r+.16*sin(t*1.7+swell.g);
    float swash=1.-smoothstep(.17,.58,tide);
    float lace=1.-smoothstep(.08,.37,abs(sin(tide*2.86+t*2.02+.34*b.a)));
    float gaps=smoothstep(-.31,.32,a.a+.45*c.r+.47*swell.b);
    float foam=max(swash*.9,lace*gaps*(1.-smoothstep(.4,4.3,bank)));
    float spume=smoothstep(.31,.73,c.a+a.b*.47)*(1.-smoothstep(.1,2.6,tide));
    foam=max(foam,spume);
    clr=mix(clr,vec3(.895,1.,.995)-shade*vec3(.34,.22,.13),foam);

    // A soft broad sun path carries a few sharp chips of light even downwind.
    float glow=pow(max(0.,sun),12.);
    float backlight=pow(max(0.,dot(horizonRay,vec2(-.954,-.30))),14.);
    float spec=dot(refl,normalize(vec3(.52,.79,.34)));
    float halo=pow(max(0.,spec),32.);
    vec3 flashColor=vec3(1.,.995,.894);
    float path=max(glow,backlight*.87);
    float glare=(.049*path+.44*halo)*(1.-cloudShade*.54);
    float patchy=wind.a*.56+rollers.r*.28+swell.r*.23;
    float peaks=height*.43+facing*.75+b.a*.121+c.b*.218+.17*c.a+.21*d.b;
    float gate=.362-.106*path-.099*halo+.076*patchy;
    float chips=smoothstep(gate,gate+.095,peaks);
    float streaks=smoothstep(.211,.387,facing+.093*height+.116*b.r+.11*c.g);
    float farCrests=wind.b*.37+rollers.b*.18+wind.g*.24+shelf.a*.12+swell.g*.29;
    float brokenLight=smoothstep(.38-.094*path,.46-.094*path,farCrests)*offshore;
    float shine=chips*.992+streaks*.51+glare+brokenLight*.87;
    clr+=flashColor*shine*(1.-max(shade,reflected)*.98)*(1.-cloudShade*.51);

    // Aerial perspective; retain a visible, cool horizon line.
    float haze=1.-exp(-dist*.0021);
    clr=mix(clr,vec3(.325,.688,.943),haze*.71);
    vec3 mist=mix(vec3(.471,.764,.948),seaMist,.29*smoothstep(.002,.027,eye));
    clr=mix(clr,mist,smoothstep(400.,1270.,dist));
    gl_FragColor=sRGBTransferEOTF(vec4(clr,1.));
    #include <colorspace_fragment>
  }
`;

function makeSunFlashes(uniforms) {
  const count=4190, span=390;
  const coords=new Float32Array(count*3);
  const rand=randomSequence(5619);
  for(let i=0;i<coords.length;i++) coords[i]=rand()*span;
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(coords,3));
  const material=new THREE.ShaderMaterial({
    uniforms,
    transparent:true,
    depthWrite:false,
    blending:THREE.AdditiveBlending,
    vertexShader:/* glsl */`
      ${swellShader}
      varying float seaGlow;
      uniform vec3 seaRoute;
      uniform float seaPixels;
      uniform sampler2D seaShore;
      #include <common>
      #include <logdepthbuf_pars_vertex>
      void main() {
        float seed=position.y;
        vec2 p=mod(position.xz-cameraPosition.xz+195.,390.)-195.;
        float d=length(p);
        vec2 water=p+cameraPosition.xz;
        float y=seaSwell(water).x*(1.-smoothstep(41.,96.,d))+.048;
        gl_Position=projectionMatrix*viewMatrix*vec4(water.x,y,water.y,1.);
        #include <logdepthbuf_vertex>
        float pulse=pow(max(0.,sin(seed*30.+seaTime*(3.1+fract(seed)*5.))),19.);
        vec2 q=water-vec2(0.,seaRoute.x);
        float openSea=smoothstep(2.6,6.,abs(length(q)-seaRoute.x));
        openSea*=smoothstep(1.3,7.,texture2D(seaShore,q/${SHORE_SIZE.toFixed(1)}+.5).r*63.75);
        float sun=max(0.,dot(normalize(p+vec2(.0001)),vec2(.837,.547)));
        seaGlow=pulse*(1.-smoothstep(112.,189.,d))*
          smoothstep(3.,10.,d)*openSea*(.91+.29*sun);
        gl_PointSize=clamp((14.+27.*fract(seed*3.))*seaPixels/850.*
          sqrt(41./max(d,7.))*(.47+.69*seaGlow),2.,57.);
        // Move the sprite's depth to the near tip of its light halo. Otherwise
        // the water clips the lower half of each star at grazing angles.
        float radius=gl_PointSize*gl_Position.w/(seaPixels*projectionMatrix[1][1]);
        gl_Position.z+=projectionMatrix[3][2]*min(.37,(radius+.04)/max(1.,cameraPosition.y));
        if(seaGlow<.01) gl_Position=vec4(2.,2.,2.,1.);
      }`,
    fragmentShader:/* glsl */`
      varying float seaGlow;
      #include <logdepthbuf_pars_fragment>
      void main() {
        #include <logdepthbuf_fragment>
        vec2 xy=abs(gl_PointCoord-.5)*2.;
        vec2 uv=mat2(.989,.148,-.148,.989)*(gl_PointCoord-.5)*2.;
        float r=length(xy);
        float core=exp(-62.*r*r);
        float halo=.24*exp(-5.4*r*r);
        float star=pow(max(0.,1.-r),1.7)*exp(-86.*abs(uv.x*uv.y));
        gl_FragColor=vec4(1.,.99,.895,seaGlow*(1.41*core+halo+star*1.18));
        #include <colorspace_fragment>
      }`
  });
  const flashes=new THREE.Points(geometry,material);
  flashes.name='Sea · sunlight';
  flashes.frustumCulled=false;
  return flashes;
}

export function createOcean({
  skyGLSL, skyUniforms, scene, radius=730, pierCount=288, pierOffset=0,
  coasts=[], bankHeight
}) {
  const uniforms={
    ...skyUniforms,
    seaTime:{value:0},
    seaShore:{value:makeShoreline(coasts,bankHeight,radius)},
    seaWaves:{value:makeSpectrum()},
    seaRoute:{value:new THREE.Vector3(radius,TAU*radius/pierCount,pierOffset)},
    seaTrain:{value:new THREE.Vector3(0,-radius,0)},
    seaMist:{value:(scene?.fog?.color.clone() || new THREE.Color(0xb9e3ef)).convertLinearToSRGB()},
    seaPixels:{value:900}
  };
  const material=new THREE.ShaderMaterial({
    name:'A summer sea',
    uniforms,
    vertexShader:oceanVertex,
    fragmentShader:skyGLSL+'\n'+oceanFragment,
    side:THREE.FrontSide,
  });
  const mesh=new THREE.Mesh(oceanGrid(),material);
  mesh.name='Sea · wind and tides';
  mesh.frustumCulled=false;
  mesh.renderOrder=2;
  mesh.add(makeSunFlashes(uniforms));
  function update(t,camera,renderer,arcDistance) {
    uniforms.seaTime.value=t;
    if(renderer) uniforms.seaPixels.value=renderer.domElement.height;
    const a=(arcDistance||0)/radius;
    uniforms.seaTrain.value.set(Math.sin(a)*radius,-Math.cos(a)*radius,Number.isFinite(arcDistance)?1:0);
  }
  return {mesh, update};
}
