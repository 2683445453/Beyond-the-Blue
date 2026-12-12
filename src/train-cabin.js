import * as THREE from 'three';
import {Batch, X, Y, Z, mul, plane, tint} from './train-shapes.js';

const sides = [-1,1];
const IVORY = 0xffefcd, WALL = 0xedd9b4, WARM = 0xcda483;
const AMBER = 0xc48859, WALNUT = 0x774639, DARK = 0x3d3434;
const METAL = 0x98a7a8, EDGE = 0xe1e1cd, SLATE = 0x485665, GASKET = 0x1e2c3d;
const FABRIC = 0x176679, MARINE = 0x114052, AQUA = 0x3d8e92, FOAM = 0xfcf1d5;

function windows(b, art, rects) {
  b.box(0,1.037,0,12.75,.107,2.647,0x4d4647,0x9a7354);
  b.box(0,3.358,0,12.75,.127,2.647,WALL);
  for(let j=-7;j<=7;j++) b.box(0,1.093,j*.173,12.41,.004,.006,WALNUT);
  for(const s of sides) {
    const z=s*1.308, n=mul(Z,-s);
    b.box(0,1.466,z,12.73,.78,.062,0x80604d,WARM);
    b.box(0,1.187,s*1.265,12.73,.188,.023,SLATE,0x807060);
    b.box(0,1.732,s*1.263,9.99,.094,.031,WALNUT,AMBER);
    b.box(0,1.822,s*1.246,9.99,.086,.118,WALNUT,AMBER);
    b.box(0,1.859,s*1.241,9.99,.017,.131,0xe0ae76,0xffe39f);
    b.box(0,3.228,z,12.74,.266,.063,WALL);
    b.box(0,3.133,s*1.262,12.73,.066,.095,AMBER,WALNUT);

    for(let i=-2;i<=2;i++) {
      const x=i*1.98, f=plane([x,2.475,z],n);
      let a=[1.98,1.25,0,.001];
      for(const [w,h,r,d,c] of [
        [1.865,1.213,.101,.022,IVORY], [1.85,1.198,.092,.025,0xfff7d6],
        [1.817,1.17,.087,.017,AMBER], [1.789,1.142,.076,.011,WALNUT],
        [1.776,1.13,.067,.008,EDGE], [1.755,1.106,.063,-.038,METAL],
        [1.736,1.075,.057,-.044,SLATE], [1.729,1.069,.052,-.093,GASKET],
        [1.748,1.083,.061,-.1,METAL]
      ]) {
        const q=[w,h,r,d];
        b.rim(f,a,q,c);
        a=q;
      }
      const blind = i === 0 ? .039 : i===1 ? .127 : .085;
      b.box(x,3.018-blind*.5,s*1.293,1.744,blind,.025,IVORY,WARM);
      b.box(x,3.014-blind,s*1.285,1.739,.015,.036,WALNUT,AMBER);
      b.box(x,3.022-blind,s*1.265,.147,.02,.025,EDGE);
      b.box(x,3.084,s*1.247,1.913,.084,.098,0xbda287,IVORY);
      b.box(x,3.041,s*1.244,1.889,.023,.11,WALNUT,0xc9955d);
      b.box(x,1.891,s*1.291,1.799,.027,.059,METAL,EDGE);
      for(const d of sides) {
        const px=x+.961*d;
        b.box(px,2.474,s*1.274,.058,1.199,.055,WARM,IVORY);
        b.box(px-.024*d,2.474,s*1.241,.011,1.188,.019,0xa0856e,AMBER);
        b.box(x+d*.954,1.932,s*1.219,.039,.073,.068,SLATE,EDGE);
        b.box(x+d*.955,1.965,s*1.201,.048,.021,.061,SLATE,EDGE);
      }
    }
    for(const d of sides) {
      const x=d*5.645;
      const f=plane([x,2.475,z],n);
      b.rim(f,[1.39,1.25,0,0],[.845,1.043,.083,.05],WALL);
      b.rim(f,[.845,1.043,.083,.05],[.772,.993,.057,.026],SLATE);
      b.rim(f,[.772,.993,.057,.026],[.77,.993,.054,-.11],GASKET);
      b.box(x,1.473,s*1.262,1.18,.744,.049,WARM,WALL);
      art.cap(plane([x,1.769,s*1.228],n),.202,.095,0,0,0xffffff,rects.notice);
      art.cap(plane([x,3.205,s*1.222],n),1.15,.148,0,0,0xffffff,rects.map);
      for(const e of sides) {
        b.box(x+e*.617,2.112,s*1.265,.042,2.09,.071,SLATE);
        b.box(x+e*.587,2.112,s*1.246,.02,2.09,.113,EDGE);
        b.tube([x+e*.677,1.124,s*.96],[x+e*.677,3.231,s*.96],.029,METAL);
      }
    }
    // A softly lit vestibule at either end of the coach.
    const endX = 6.297*s;
    b.box(endX,2.192,0,.101,2.291,2.694,WARM,IVORY);
    b.box(endX-s*.066,2.123,0,.046,2.067,.972,SLATE,EDGE);
    b.box(endX-s*.096,2.109,0,.036,2.058,.865,AMBER,WARM);
    const front=plane([endX-.12*s,2.495,0],mul(X,-s));
    b.panel(front,.734,1.03,.098,.019,GASKET,.022,EDGE);
    b.cap(front,.679,.97,.069,.021,0x426675);
    b.box(endX-s*.154,1.869,-.299,.063,.039,.141,SLATE,EDGE);
    art.cap(plane([endX-.066*s,2.38,s*.843],mul(X,-s)),.59,.408,0,0,0xffffff,rects.postcard);
    b.box(0,3.28,s*.41,12.36,.087,.176,0xbaa683);
    for(let i=-2;i<=2;i++) b.box(i*2.379,3.224,s*.41,2.18,.043,.137,0xfffbe0);
    b.box(0,3.264,s*1.211,12.52,.117,.19,WARM,IVORY);
    for(let i=-2;i<=2;i++) b.box(i*2.379,3.208,s*1.2,2.18,.018,.116,0xffebaf);
  }
}

function seats(b,art,rects) {
  for(const s of sides) {
    const z=.843*s;
    for(let i=-2;i<=2;i++) {
      const center=1.98*i;
      for(const d of sides) {
        const x=center+.89*d;
        const back=plane([x,1.864,z],mul(X,-d));
        const base=plane([x-d*.27,1.452,z],Y);
        b.box(x-d*.211,1.251,z,.466,.33,.785,0x2c333d,SLATE);
        b.box(x-d*.216,1.367,z,.501,.083,.859,MARINE);
        b.panel(base,.522,.865,.046,.079,FABRIC,.127,MARINE,2);
        b.rim(base,[.522,.865,.046,.069],[.489,.828,.034,.088],AQUA,2);
        b.cap(base,.493,.83,.037,.089,FABRIC);
        b.panel(back,.881,.799,.095,.042,0x143146,.099,MARINE);
        b.rim(back,[.875,.792,.093,.042],[.847,.769,.078,.073],AQUA);
        b.rim(back,[.847,.769,.078,.073],[.83,.735,.06,.091],0x276e7a);
        b.cap(back,.83,.735,.06,.092,FABRIC);
        b.cap(back,.014,.702,.005,.094,MARINE);
        b.cap(back,.007,.694,.002,.095,AQUA);
        for(const k of sides) {
          const head=plane([x-.098*d,2.151,z+.2*k],mul(X,-d));
          b.panel(head,.352,.183,.023,.011,FOAM,.014,0xe6d4ac,2);
          b.box(x-.041*d,2.249,z+.2*k,.135,.019,.338,FOAM);
          b.box(x-.111*d,2.09,z+.2*k,.005,.006,.339,0xc3ccb8);
          art.cap(plane([x-.112*d,2.164,z+.2*k],mul(X,-d)),.131,.052,0,0,0xffffff,rects.crest);
          const armZ=z+k*.436;
          b.box(x-d*.225,1.585,armZ,.161,.269,.032,SLATE,METAL);
          b.box(x-d*.257,1.697,armZ,.393,.052,.068,WALNUT,AMBER);
          b.box(x-d*.257,1.717,armZ,.378,.015,.07,0xe6b774);
        }
        b.rail([[x,2.191,z-.377*s],[x,2.303,z-.377*s],[x,2.332,z-.366*s],[x,2.346,z-.336*s],
          [x,2.346,z-.232*s],[x,2.332,z-.206*s],[x,2.303,z-.197*s],[x,2.176,z-.197*s]],.019,METAL,8);
      }
      // Small timber shelf between facing seats.
      const desk = plane([center,1.85,s*1.141],Y);
      b.panel(desk,.992,.302,.034,.015,0xe0aa6b,.044,WALNUT);
      b.rim(desk,[.99,.301,.034,.014],[.966,.277,.024,.017],0xffcf89);
      b.cap(desk,.967,.278,.023,.018,0xf3c789);
      b.box(center,1.802,1.183*s,.616,.05,.154,SLATE);
      for(const d of sides) b.tube([center+.379*d,1.816,s*1.035],[center+.378*d,1.481,s*1.244],.018,SLATE);
    }
  }
}

function racks(b) {
  // The wind bell hangs from a small brass bridge across the luggage rails.
  b.box(.542,3.042,-1.171,.034,.017,.142,0xb98a50,0xffd77b);
  for(const s of sides) {
    for(let j=0; j<6; j++) {
      const z=s*(.717+j*.102);
      b.tube([-4.958,3.059,z],[4.958,3.059,z],j===0?.027:.013,METAL,8);
    }
    b.tube([-4.963,3.113,.604*s],[4.963,3.113,.604*s],.024,EDGE);
    for(let i=-3;i<3;i++) {
      const x=i*1.98+.99;
      b.box(x,3.053,.956*s,.043,.049,.582,SLATE,METAL);
      b.tube([x,3.055,.711*s],[x,3.274,.711*s],.019,SLATE);
      b.tube([x,3.055,.711*s],[x,3.113,.604*s],.021,EDGE);
    }
    for(const k of [-1,0,1]) {
      const x=3.39*k+.326*s;
      const shade=k===0?WALNUT:SLATE;
      b.box(x,3.174,s*.944,.666,.191,.385,shade,tint(shade,1.35));
      for(const d of sides) {
        b.box(x+d*.2,3.174,s*.944,.042,.199,.391,k===0?AMBER:WARM);
        b.box(x+d*.2,3.181,s*.739,.052,.039,.015,0xd3ae66);
      }
      b.box(x,3.194,s*.721,.144,.019,.058,DARK);
    }
  }
}

function straps(b) {
  for(let k=-4;k<=4;k++) {
    for(const d of sides) {
      const x=k*.99+d*.271;
      if(Math.abs(x)<.476) continue;
      b.tube([x-.035,.001,0],[x+.035,.001,0],.032,SLATE,8);
      b.box(x,-.139,0,.033,.269,.016,0x93523a,0xd49b68);
      b.box(x,-.029,0,.051,.047,.037,0x624632);
      b.disc([x,-.06,.009],Z,.007,.003,EDGE,8);
      b.box(x,-.278,0,.047,.065,.028,0xf0d9ad);
      const ring=[];
      for(let j=0;j<=16;j++) {
        const a=j*Math.PI/8;
        ring.push([x+.077*Math.cos(a),-.368+.077*Math.sin(a),0]);
      }
      b.rail(ring,.013,0xfff6d6,6);
    }
  }
}

function souvenirs(b, art, rects) {
  const y=1.868;
  const paper=(x,z,angle,height,w,h,uv)=>{
    const f=plane([x,y+height,z],Y,[Math.cos(angle),0,Math.sin(angle)]);
    b.cap(f,w+.007,h+.007,.003,-.001,0xad7746);
    art.cap(f,w,h,.002,0,0xffffff,uv);
  };
  paper(-.185,-1.148,.065,.002,.224,.152,rects.postcard);
  paper(-.045,-1.094,-.16,.004,.123,.067,rects.ticket);

  // A pale, sea-glass ramune bottle on the sill.
  const x=.352,z=-1.17;
  const bottle = [[0,.033,0x2b6561],[.007,.038,0x285c61],[.018,.038,0x82caba],
    [.112,.038,0x3db7bc],[.13,.037,0x91f4eb],[.144,.027,0x318c9b],
    [.153,.024,0x3ba8b3],[.168,.028,0xb1e9d4],[.181,.031,0x57bbc9],
    [.199,.026,0x67cdd3],[.209,.019,0xa6eeea],[.216,.019,0x17768a],
    [.217,.025,0x1d6d93],[.237,.025,0x338dd5],[.241,.022,0x9ddddb]];
  b.disc([x,y+.001,z],Y,.044,.002,0x9d754c,22);
  for(let i=1;i<bottle.length;i++) {
    const [y0,r,c] = bottle[i-1], [y1,r1,c1] = bottle[i];
    b.tube([x,y+y0,z],[x,y+y1,z],r,c,20,i===bottle.length-1,r1,c1);
  }
  b.tube([x,y+.039,z],[x,y+.104,z],.039,0xf7efca,20,false);
  b.tube([x,y+.105,z],[x,y+.11,z],.039,0x187778,20,false);
  b.tube([x,y+.036,z],[x,y+.04,z],.039,0x187778,20,false);
  const [u0,v0,du,dv]=rects.drink;
  for(let i=0; i<=16;i++) {
    const u=i/16, theta=-.498+(u-.5)*2.112;
    const n=[Math.sin(theta),0,Math.cos(theta)];
    const px=x+n[0]*.0395,pz=z+n[2]*.0395;
    const base=art.vertex([px,y+.039,pz],n,0xffffff,[u0+du*u,v0]);
    art.vertex([px,y+.105,pz],n,0xffffff,[u0+du*u,v0+dv]);
    if (i) art.index.push(base-2,base,base+1,base-2,base+1,base-1);
  }
  b.rail([[x-.034,y+.016,z+.019],[x-.034,y+.033,z+.019]],.0026,0xb6fff8);
  b.rail([[x-.034,y+.108,z+.019],[x-.034,y+.129,z+.019],[x-.022,y+.152,z+.014]],.0024,0xe1fff6);
  b.rail([[x-.021,y+.163,z+.018],[x-.024,y+.18,z+.019],[x-.02,y+.198,z+.017]],.002,0xfcffef);
  for(let i=0;i<9;i++) b.disc([x-.018+.006*Math.sin(i*5),y+.009+.006*i,z+.032],Z,.0016,.002,0xc7fffc,5);
}

function chime(group, material, signs, rects) {
  const bell=new THREE.Group();
  bell.position.set(.542,2.964,-1.171);
  group.add(bell);
  const b=new Batch({baked:true});
  b.tube([0,.071,0],[0,-.245,0],.0022,0xa83824,5);
  b.tube([0,.069,0],[0,.088,0],.0081,0xeeba72,9);
  b.tube([0,-.163,0],[0,-.222,0],.008,0xe3b96f,10);
  b.tube([0,-.043,0],[0,-.06,0],.008,0xf9d17c,10);
  const ring=[];
  for(let j=0;j<=24;j++){
    const a=j*Math.PI/12;
    ring.push([.058*Math.cos(a),-.161,.058*Math.sin(a)]);
  }
  b.rail(ring,.003,0x1d9aae);
  for(let i=0;i<12;i++) {
    const angle=i*2.335, r=.066;
    const c=[r*Math.cos(angle),-.114+Math.sin(i*1.13)*.022,r*Math.sin(angle)];
    const n=[Math.cos(angle),0,Math.sin(angle)];
    b.disc(c,n,i%2?.002:.004,.001,i%2?0xffffff:0x0c91d0,10);
  }
  b.rail([[-.039,-.085,.04],[-.05,-.097,.042],[-.055,-.11,.042]],.004,0xfaffed);
  b.rail([[.018,-.059,.019],[.034,-.064,.024]],.0025,0xffffff);
  bell.add(new THREE.Mesh(b.geometry(),material));
  const shell=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 v;
      varying vec3 n;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        v=-mv.xyz;
        n=normalize(normalMatrix*normal);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec3 v;
      varying vec3 n;
      void main(){
        vec3 m=normalize(n);
        float edge=1.-max(0.,dot(normalize(v),m));
        float bright=smoothstep(.455,.56,m.y)-smoothstep(.625,.69,m.y);
        vec3 cyan=mix(vec3(.012,.54,.79),vec3(.49,1.,1.),smoothstep(-.24,.59,m.y));
        cyan=mix(cyan,vec3(.955,1.,1.),bright*.74+.26*smoothstep(.75,.902,edge));
        gl_FragColor=vec4(cyan,.19+.77*edge+.31*bright);
        #include <colorspace_fragment>
      }`
  });
  const dome=new THREE.Mesh(new THREE.SphereGeometry(.069,32,18,0,Math.PI*2,0,Math.PI*.68),shell);
  dome.position.y=-.124;
  bell.add(dome);
  const tag = new Batch({textured:true});
  tag.cap(plane([0,-.086,0],Z),.056,.187,.003,0,0xffffff,rects.tag);
  const paper=new THREE.Mesh(tag.geometry(),signs);
  paper.position.y=-.239;
  bell.add(paper);
  const fish=new Batch({textured:true});
  fish.cap(plane([-.026,-.132,.065],[-.38,0,.925]),.069,.039,.001,0,0xffffff,rects.goldfish);
  fish.cap(plane([-.038,-.097,-.054],[-.575,0,-.818]),.042,.023,.001,0,0xffffff,rects.goldfish);
  bell.add(new THREE.Mesh(fish.geometry(),signs));
  return (t,travel)=>{
    bell.rotation.z = .033*travel*Math.sin(t*1.58)+.012*Math.sin(t*3.25);
    bell.rotation.x = -.03+.022*Math.sin(t*2.52);
    paper.rotation.y = -.38+.31*Math.sin(t*1.78);
    paper.rotation.z = .1*Math.cos(t*2.03)+.04*Math.sin(t*3.21);
    paper.rotation.x = -.082+.053*Math.cos(t*1.29);
  };
}

function cabinPaint(time, sun) {
  const material = new THREE.MeshBasicMaterial({vertexColors:true});
  material.onBeforeCompile=shader=>{
    shader.uniforms.coachTime=time;
    shader.uniforms.coachSun=sun;
    shader.vertexShader='varying vec3 coachPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n coachPoint=position;');
    shader.fragmentShader='uniform float coachTime; uniform vec3 coachSun; varying vec3 coachPoint;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        vec3 p=coachPoint;
        float d=1.358-abs(p.z);
        float x=mod(p.x+.99+d*.342,1.98)-.99;
        float y=p.y+d*1.13;
        float light=(1.-smoothstep(.77,.916,abs(x)))*smoothstep(1.81,1.977,y)*(1.-smoothstep(2.936,3.12,y));
        // Project the actual window openings onto the fittings. Their sunlit
        // patches travel from one row to the other as the train rounds a bay.
        float distanceToGlass=1.36-sign(coachSun.z)*p.z;
        vec2 opening=p.xy+distanceToGlass*coachSun.xy/max(.075,abs(coachSun.z));
        float crossWindow=abs(mod(opening.x+.99,1.98)-.99);
        float sunbeam=(1.-smoothstep(.815,.897,crossWindow))*
          smoothstep(1.892,1.975,opening.y)*(1.-smoothstep(2.912,2.983,opening.y))*
          smoothstep(.035,.253,abs(coachSun.z))*(1.-smoothstep(4.69,5.,abs(opening.x)));
        float wave=cos(.68*p.x+coachTime*.45)*.5+.5;
        float ao=mix(.65,1.,smoothstep(1.16,1.982,p.y));
        ao*=1.-.18*smoothstep(2.81,3.052,p.y);
        ao*=1.-.21*(1.-smoothstep(.00,.087,abs(p.y-1.791)))*smoothstep(.88,1.284,abs(p.z));
        if(p.y<1.345) {
          float floorOcclusion=smoothstep(.168,.515,abs(p.z))*smoothstep(.146,.449,abs(mod(p.x+.99,1.98)-.99));
          ao*=1.-floorOcclusion*.44;
        }
        // Fine herringbone on the blue seat covers.
        if(abs(p.x)<4.96 && p.y>1.409 && p.y<2.245 && diffuseColor.r<.05 && diffuseColor.b>.045) {
          float z=abs(p.z)*23.;
          float twill=sin(39.*p.y+abs(fract(z)-.5)*2.2);
          float seam=smoothstep(.418,.476,abs(fract(z*.5)-.5));
          float edge=smoothstep(.024,.101,abs(p.y-2.053))*smoothstep(.02,.17,abs(p.y-1.538));
          outgoingLight*=(.847+.153*edge)*(.947+.062*twill);
          outgoingLight+=vec3(.002,.019,.022)*seam;
        }
        // Draw the soft anisotropic shadow of the bottle on the varnish.
        if(abs(p.y-1.868)<.004 && abs(p.x)<.51 && p.z<-.985) {
          vec2 q=p.xz-vec2(.352,-1.17);
          float a=clamp(dot(q,vec2(-.085,.031))/.008186,0.,1.);
          float r=length(q-vec2(-.085,.031)*a);
          ao*=1.-.52*(1.-smoothstep(.021,.052,r));
          float grain=sin(179.*p.z+sin(p.x*15.)*.267);
          ao*=.99+.022*grain;
        }
        outgoingLight*=ao*mix(vec3(.64,.78,.91),vec3(.90,.963,1.05),smoothstep(.44,1.33,abs(p.z)));
        outgoingLight+=light*vec3(.34,.239,.088)*(.46+.32*wave)*(.21+outgoingLight);
        outgoingLight+=sunbeam*vec3(.35,.235,.12)*(.135+outgoingLight);
        #include <opaque_fragment>`
    );
  };
  return material;
}

export function buildCabin(rects,signs) {
  const group = new THREE.Group();
  group.name='窓辺';
  const b=new Batch({baked:true});
  const art=new Batch({textured:true});
  windows(b,art,rects);
  seats(b,art,rects);
  racks(b);
  souvenirs(b,art,rects);
  const sun={value:new THREE.Vector3()}, inverse=new THREE.Quaternion();
  const time={value:0}, mat=cabinPaint(time,sun);
  const unlit=new THREE.MeshBasicMaterial({vertexColors:true});
  group.add(new THREE.Mesh(b.geometry(),mat),new THREE.Mesh(art.geometry(),signs));
  const handles=new Batch({baked:true});
  straps(handles);
  const strapGeo=handles.geometry();
  const rows=sides.map(s=>{
    const row=new THREE.Mesh(strapGeo,unlit);
    row.position.set(0,3.113,s*.604);
    group.add(row);
    return row;
  });
  const swing=chime(group,unlit,signs,rects);
  return {group, animate(t,speed){
    const travel=Math.min(1,Math.max(0,(speed??8)/8));
    time.value=t;
    sun.value.set(.521,.791,.34).applyQuaternion(inverse.copy(group.parent.quaternion).invert());
    for(const [i,row] of rows.entries()) row.rotation.x=travel*(.028*Math.sin(t*1.84+.3*i)+.011*Math.cos(t*3.39));
    swing(t,travel);
  }};
}
