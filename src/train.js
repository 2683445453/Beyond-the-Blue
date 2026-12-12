import * as THREE from 'three';
import { Batch, plane, X, Y, Z, mul } from './train-shapes.js';
import { trainPaint, glassMaterial, enamelMaterial } from './train-paint.js';
import { buildCabin } from './train-cabin.js';

const RED = 0xf2442d, SHADE = 0x9f241d, TOMATO = 0xff603b;
const IVORY = 0xfff0c8, WARM = 0xf6e1b8, BRASS = 0xe0bb78;
const RUBBER = 0x172332, STEEL = 0x637483, LIGHT = 0xd2dbda, INK = 0x253448;
const sides = [-1, 1];

// The constant-radius corners carry each stripe continuously around the cab.
function belt(batch, y0, y1, color, top = color, grow = 0, end = grow, skipSides = false) {
  const points = [];
  for(let corner=0;corner<4;corner++) {
    const x = corner === 0 || corner === 3 ? 7.7 : -7.7;
    const z = corner < 2 ? -1.1 : 1.1;
    for(let j=0;j<=5;j++) {
      const a = (corner+j/5)*Math.PI/2;
      const nx = Math.cos(a), nz = -Math.sin(a);
      const at = (y,d) => [x+nx*(.3+d),y,z+nz*(.3+d)];
      points.push([at(y0,grow), at(y1,end), [nx,0,nz]]);
    }
  }
  for(let i=0; i<points.length; i++) {
    if (skipSides && (i===5 || i===17)) continue;
    const a = points[i], b = points[(i+1)%points.length];
    batch.quad(a[0],b[0],b[1],a[1],color,top,a[2],b[2]);
  }
}

function windowPane(shell, glass, f, w, h, z=0, corner=.087, opening) {
  const p = [w,h,corner,z];
  if (opening) shell.rim(f,[opening,1.25,0,0],p,IVORY);
  const a = [w-.033,h-.033,corner-.015,z+.02];
  const b = [w-.068,h-.068,corner-.031,z+.034];
  const c = [w-.104,h-.104,corner-.046,z+.016];
  shell.rim(f,p,a,RUBBER);
  shell.rim(f,a,b,LIGHT);
  shell.rim(f,b,c,INK);
  glass.cap(f,...c,0xffffff);
}

function body(shell, glass) {
  belt(shell,.855,.93,INK,STEEL,-.08,-.028);
  belt(shell,.93,.983,SHADE,RED,-.028,.006);
  belt(shell,.983,1.012,0xb42b20,0xf65235,.008,.008);
  belt(shell,1.012,1.622,0xd63222,RED);
  belt(shell,1.622,1.673,IVORY,0xfff6df);
  belt(shell,1.673,1.79,RED,TOMATO);
  belt(shell,1.79,1.85,WARM,IVORY);
  belt(shell,1.85,3.10,IVORY,IVORY,0,0,true);
  belt(shell,3.10,3.24,IVORY,IVORY);
  belt(shell,3.24,3.325,RED,RED);
  belt(shell,3.325,3.355,0xb32d20,0x85281e,.009,.009);
  belt(shell,3.355,3.39,STEEL,LIGHT,.032,.032);
  shell.box(0,.96,0,15.73,.124,2.67,INK);
  for(const s of sides) {
    const n = mul(Z,s);
    const face = (x,y,d=0) => plane([x,y,s*(1.4+d)],n);
    for(let k=-2;k<=2;k++) {
      const x = k*1.98;
      windowPane(shell,glass,face(x,2.475),1.85,1.185,0,.105,1.98);
      shell.box(x,1.87,1.419*s,1.85,.021,.044,0x91998c,LIGHT);
    }
    for(const d of sides) {
      const x = d*5.645;
      const f = face(x,2.475);
      // The doors sit just inside their metal reveals. Only the upper part
      // needs a cutout; the lower halves overlap the enamel belt.
      windowPane(shell,glass,f,.875,1.10,.005,.10,1.39);
      for(const e of sides) {
        shell.box(x+e*.576,2.084,s*1.404,.03,2.244,.021,INK);
        shell.box(x+e*.546,2.084,s*1.411,.021,2.215,.032,STEEL,LIGHT);
        shell.box(x+e*.642,1.743,s*1.426,.036,.56,.044,LIGHT);
        shell.rail([f(e*.643,-.99,.024),f(e*.643,-.949,.093),f(e*.643,-.387,.093),f(e*.643,-.338,.024)],.018,0xe9e6d7);
      }
      shell.box(x,3.215,1.426*s,1.244,.052,.09,INK,STEEL);
      shell.box(x,3.171,1.418*s,1.144,.023,.042,INK);
      shell.box(x,1.054,1.412*s,1.104,.113,.036,0x78858c,LIGHT);
      shell.box(x,.927,1.36*s,1.2,.092,.2,INK,0x869398);
      shell.box(x,.865,1.36*s,1.07,.036,.192,BRASS);
      shell.box(x,.703,1.303*s,1.054,.077,.22,RUBBER,STEEL);
      for(const e of sides) shell.box(x+e*.469,.792,1.34*s,.042,.19,.075,STEEL);
      shell.panel(face(x-.417*d,1.45),.095,.192,.024,.017,RUBBER);
      shell.box(x-.417*d,1.45,s*1.426,.023,.143,.036,LIGHT);
      windowPane(shell,glass,face(d*7.02,2.475),.956,1.138,0,.096,1.36);
      shell.box(d*7.020,2.786,s*1.433,.897,.025,.021,LIGHT);
      shell.box(d*7.605,2.148,s*1.407,.015,2.029,.012,0x8b725a);
      shell.box(d*6.44,2.148,s*1.407,.013,2.029,.012,0x8b725a);
      shell.box(d*6.561,1.589,s*1.441,.027,.267,.042,LIGHT);
      shell.box(d*7.02,1.055,s*1.43,.91,.042,.048,STEEL);
      for(let j=0;j<4;j++) shell.box(d*7.02,1.22+j*.055,s*1.416,.638,.024,.034,SHADE,TOMATO);
    }
    shell.box(0,3.353,1.435*s,15.47,.028,.055,INK,0xabb6b4);
    shell.box(0,1.833,1.411*s,9.88,.021,.022,WARM,LIGHT);
  }
}

function cab(shell, glass, light, tail) {
  const face = (y,z,d=0) => plane([8+d,y,z],X);
  for(const s of sides) {
    // Driver's windshields and individual blades.
    const z = s*.805;
    windowPane(shell,glass,face(2.458,z),.795,1.159,.004,.088);
    shell.rail([[8.066,1.875,z+.26],[8.071,2.208,z-.038],[8.071,2.233,z-.08]],.013,INK);
    shell.rail([[8.087,2.02,z+.048],[8.086,2.56,z-.228]],.018,RUBBER);
    shell.disc([8.01,1.87,z+.26],X,.041,.064,LIGHT,8);
    // Headlamps with a cast metal lip, gasket, reflector and lit core.
    const lamp = (y,r,x,d,c) => shell.disc([x,y,s*.898],X,r,d,c,24);
    lamp(3.213,.166,7.969,.101,0x344052);
    lamp(3.213,.152,8.068,.039,LIGHT);
    lamp(3.213,.131,8.106,.009,INK);
    lamp(3.213,.116,8.114,.009,BRASS);
    light.disc([8.122,3.213,s*.898],X,.106,.012,0xffedbe,24);
    light.disc([8.134,3.22,s*.898],X,.079,.003,0xfffdf0,20);
    tail.disc([8.122,3.213,s*.898],X,.106,.012,0x60747c,24);
    tail.disc([8.134,3.22,s*.898],X,.079,.003,0xa0a8a4,20);
    lamp(1.415,.116,7.999,.054,SHADE);
    lamp(1.415,.104,8.052,.037,0xc4cbcb);
    lamp(1.415,.088,8.088,.012,INK);
    lamp(1.415,.073,8.099,.011,0xa32225);
    light.disc([8.11,1.43,s*.907],X,.032,.004,0xff6e4f,10);
    tail.disc([8.11,1.415,s*.898],X,.073,.007,0xff361d,16);
    tail.disc([8.117,1.42,s*.898],X,.048,.002,0xff896b,12);
    // Front door jambs, steps, and grab handles.
    shell.box(8.013,2.077,s*.361,.032,2.219,.036,0x3d3633);
    shell.box(8.034,2.077,s*.338,.023,2.213,.022,0xe8cfab);
    shell.rail([[8.012,1.156,s*.484],[8.117,1.221,s*.484],[8.117,1.666,s*.484],[8.016,1.704,s*.484]],.021,LIGHT);
    shell.rail([[8.008,1.821,s*.572],[8.082,1.825,s*.617],[8.082,1.825,s*1.083],[8.008,1.821,s*1.128]],.015,0xd4d2bc);
    shell.box(8.015,1.167,s*.369,.075,.092,.065,STEEL);
    shell.rail([[8.115,.741,s*.44],[8.268,.627,s*.4],[8.294,.336,s*.557],[8.198,.252,s*.624],[8.163,.443,s*.723]],.039,RUBBER);
    shell.disc([8.132,.434,s*.721],X,.066,.112,0x8b6c44,10);
    shell.box(7.882,.554,s*.816,.235,.536,.899,STEEL,0x9aa4a1);
    shell.box(8.01,.505,s*.838,.036,.368,.636,0x6a7882,0xb8bdb6);
    for(let j=0;j<3;j++) shell.box(8.033,.407+j*.088,s*.838,.021,.024,.38,INK);
  }
  windowPane(shell,glass,face(2.458,0),.604,1.159,.018,.09);
  shell.panel(face(3.243,0),.983,.286,.071,.05,INK,.071,STEEL);
  shell.panel(face(3.243,0),.909,.25,.031,.061,0x1c2d36);
  shell.box(8.082,1.57,-.213,.047,.032,.115,0xc6d3d6);
  shell.box(8.056,1.574,-.253,.052,.093,.057,STEEL);
  shell.box(8.088,1.002,0,.196,.058,.717,STEEL,LIGHT);
  shell.box(7.916,.827,0,.271,.137,2.437,INK);
  shell.box(8.087,.642,0,.509,.213,.352,RUBBER,STEEL);
  shell.box(8.305,.629,0,.182,.217,.297,INK,0x5e625c);
  shell.box(8.383,.688,-.086,.08,.191,.122,0x414452);
  shell.box(8.377,.586,.082,.098,.157,.112,0x5c554c);
  // Corrugated inter-car bellows, inset into the gangway.
  shell.box(-8.147,2.002,0,.324,2.288,1.227,RUBBER);
  for(let j=0;j<3;j++) shell.box(-8.032-j*.095,2.002,0,.04,2.358,1.372,INK,0x455262);
  shell.box(-8.154,.681,0,.508,.181,.319,INK);
}

function decals(batch, uv, index) {
  const front = (y,z,d) => plane([8+d,y,z],X);
  batch.cap(front(3.243,0,.065),.862,.248,.016,0,0xffffff,uv['dest'+index]);
  batch.cap(front(2.062,-.816,.043),.43,.171,.008,0,0xffffff,uv.fleet);
  batch.cap(front(1.299,0,.022),.524,.103,0,0,0xffffff,uv['number'+index]);
  for (const s of sides) {
    const face = (x,y,d) => plane([x,y,s*(1.4+d)],mul(Z,s));
    batch.cap(face(0,1.328,.009),.856,.453,0,0,0xffffff,uv.logo);
    batch.cap(face(3.921,1.287,.009),1.036,.199,0,0,0xffffff,uv['number'+index]);
    batch.cap(face(-3.95,3.17,.015),.534,.145,0,0,0xffffff,uv['dest'+index]);
    for (const d of sides) batch.cap(face(d*5.645,1.916,.037),.167,.08,0,0,0xffffff,uv.notice);
  }
}

function roof(shell) {
  const roofLine = [[-8,.085,1.136],[-7.976,.146,1.226],[-7.88,.235,1.356],[-7.7,.313,1.427],
    [-7.48,.344,1.427],[7.48,.344,1.427],[7.7,.313,1.427],[7.88,.235,1.356],[7.976,.146,1.226],[8,.085,1.136]];
  const arch = ([x,r,w], i) => {
    const a = (i/16-.5)*Math.PI;
    return [x,3.388+r*Math.cos(a),w*Math.sin(a)];
  };
  for(let j=0;j<roofLine.length-1;j++) {
    for(let i=0;i<16;i++) {
      const a=roofLine[j], b=roofLine[j+1];
      const color = i===0 || i===15 ? 0x565d63 : i===1 || i===14 ? 0x7b8080 : 0xb8b9b3;
      shell.quad(arch(a,i),arch(a,i+1),arch(b,i+1),arch(b,i),color);
    }
  }
  for(const d of sides) {
    const e = d>0 ? roofLine.at(-1) : roofLine[0];
    for(let i=0; i<16; i++) {
      const a=arch(e,i), b=arch(e,i+1);
      const lo = [a[0],3.38,a[2]], hi=[b[0],3.38,b[2]];
      if(d===1) shell.quad(hi,lo,a,b,0x727980);
      else shell.quad(lo,hi,b,a,0x727980);
    }
    shell.box(.002,3.678,d*.723,14.7,.028,.051,STEEL,LIGHT);
    for (const x of [-6.02,-2.43,2.43,6.02]) {
      shell.box(x,3.682,d*.722,.069,.038,.114,STEEL);
    }
  }
  // Three low-profile roof coolers with recessed fans and ventilation grilles.
  for(const x of [-4.41,0,4.41]) {
    const f=plane([x,3.76,0],Y);
    shell.panel(f,2.014,1.689,.109,-.008,STEEL,.117,0x575e6a);
    shell.panel(f,1.937,1.627,.083,.116,0xc6cac4,.129,0xa3ada9);
    shell.panel(f,1.959,1.644,.091,.141,0xe5ded0,.034,0x778787);
    for(const s of sides) {
      const cx=x+s*.455;
      shell.disc([cx,3.902,0],Y,.397,.032,0x83908e,20);
      shell.disc([cx,3.934,0],Y,.329,.006,INK,20);
      for(let j=-3;j<=3;j++) {
        const z=j*.083;
        shell.box(cx,3.946,z,Math.sqrt(.106-z*z)*2,.012,.026,0xa1aaa6);
      }
      shell.box(cx,3.948,0,.029,.016,.677,LIGHT);
      shell.disc([cx,3.957,0],Y,.077,.014,0x8f9a98,12);
      shell.box(x,3.815,s*.814,1.52,.113,.022,0x596572);
      for(let j=-5;j<=5;j++) shell.box(x+.135*j,3.815,s*.833,.024,.111,.023,LIGHT);
      shell.box(x,3.909,s*.619,1.65,.012,.155,0x929b98);
    }
  }
  for(const x of [-6.651, -2.22, 2.22, 6.651]) {
    const f = plane([x,3.742,0],Y);
    shell.panel(f,.717,1.005,.124,.016,0x677381,.078,0x606971,2);
    shell.panel(f,.564,.885,.104,.127,0xbac0bb,.111,0x7a8282,2);
    shell.panel(f,.635,.966,.104,.144,0xe4ddcd,.028,0xb7bab3,2);
  }
  shell.box(7.297,3.761,.347,.309,.072,.115,0x646c6d);
  shell.tube([7.297,3.786,.347],[7.297,4.061,.347],.022,0x52585d);
}

function chassis(shell) {
  shell.box(0,.827,0,15.53,.181,2.295,RUBBER,INK);
  shell.box(0,.595,0,9.093,.427,1.818,0x1d2739);
  for (const s of sides) {
    shell.box(.002,.732,s*1.036,14.84,.116,.227,0x222b3b,0x475263);
    for (const [x,w,h] of [[-3.6,1.082,.498],[-2.149,1.53,.392],[-.358,1.598,.546],[1.422,1.434,.394],[3.474,1.96,.55]]) {
      shell.box(x,.767-h*.5,s*.974,w,h,.418,0x293445,0x3a4856);
      shell.box(x,.766-h*.5,s*1.194,w-.112,h-.113,.048,0x172535,0x394658);
      for(let j=0;j<3;j++) shell.box(x,.634-j*.071,s*1.225,w-.197,.021,.035,0x536175);
      for(const d of sides) shell.box(x+d*(w*.5-.077),.767-h*.5,s*1.226,.039,h,.046,0x526071);
    }
    shell.tube([-4.23,.274,s*.768],[4.268,.274,s*.768],.047,0x172332,6);
  }
  for(const d of sides) {
    const x=d*5.566;
    shell.box(x,.526,0,1.733,.387,1.674,0x192434);
    for(const s of sides) {
      shell.box(x,.563,.927*s,2.96,.246,.23,INK,0x363f4c);
      shell.box(x,.44,.924*s,2.701,.113,.326,0x192638,0x586371);
      for(const e of sides) {
        const cx = x+e*1.023, n=mul(Z,s);
        shell.disc([cx,.39,.488*s],n,.39,.178,0x192334,20);
        shell.disc([cx,.39,.66*s],n,.388,.043,0x778083,20);
        shell.disc([cx,.39,.702*s],n,.344,.066,INK,20);
        shell.disc([cx,.39,.768*s],n,.183,.123,0x4d5561,12);
        shell.box(cx,.44,1.055*s,.379,.376,.196,0x263344,0x55606d);
        shell.disc([cx,.41,1.138*s],n,.138,.071,0x233245,12);
        shell.disc([cx,.41,1.211*s],n,.073,.025,0x6a757c,10);
        shell.box(x+e*.376,.556,1.023*s,.207,.39,.143,0x1d2734);
        for(let j=0;j<4;j++) shell.box(x+e*.376,.404+j*.079,s*1.103,.241,.042,.127,0x4b5661);
      }
      shell.box(x,.357,s*1.052,.789,.097,.252,0x192634,0x606773);
      shell.box(x,.566,s*1.063,.317,.296,.212,INK);
    }
    for(const e of sides) shell.tube([x+e*1.023,.39,-.519],[x+e*1.023,.39,.519],.109,INK,8);
  }
}

export function createTrain(sky) {
  const {rects,atlas} = trainPaint();
  const shell = new Batch(), glass = new Batch({textured:true}), light = new Batch(), tail = new Batch();
  body(shell,glass);
  roof(shell);
  cab(shell,glass,light,tail);
  chassis(shell);
  const glazing = glassMaterial(sky);
  const metal = enamelMaterial(glazing.uniforms.clock);
  const signs = new THREE.MeshBasicMaterial({map:atlas, vertexColors:true, alphaTest:.37});
  const bulbs = new THREE.MeshBasicMaterial({vertexColors:true});
  const carShell = new THREE.Mesh(shell.geometry(),metal);
  carShell.castShadow = carShell.receiveShadow = true;
  const windows = new THREE.Mesh(glass.geometry(),glazing);
  const cars = [0,1].map(i => {
    const car = new THREE.Group();
    car.name = '海風 28-' + (108+i);
    const local = new THREE.Group();
    if (i) local.rotation.y = Math.PI;
    const graphics = new Batch({textured:true});
    decals(graphics,rects,i);
    local.add(carShell.clone(), windows.clone(), new THREE.Mesh((i?tail:light).geometry(),bulbs), new THREE.Mesh(graphics.geometry(),signs));
    car.add(local);
    return car;
  });
  const inside = buildCabin(rects, signs);
  cars[0].add(inside.group);
  const cabin = {car:0, eye:new THREE.Vector3(-.16,2.404,-.078), target:new THREE.Vector3(.021,2.399,-1.40)};
  function update(t, speed, cabinMode) {
    glazing.uniforms.clock.value = t;
    inside.group.visible = !!cabinMode;
    if (cabinMode) inside.animate(t,speed);
  }
  update(0,0,false);
  return {cars, cabin, update};
}
