import * as THREE from 'three';

// All printed artwork shares one offline canvas atlas, including the small
// paper things on the window ledge.
export function trainPaint() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048; canvas.height = 1024;
  const c = canvas.getContext('2d');
  const cream = '#fff6d8', ink = '#182e43', red = '#d83f2c', teal = '#136375';
  const rects = {};
  function cell(name, x, y, w, h, draw) {
    const m = 3;
    rects[name] = [(x + m)/2048, 1-(y+h-m)/1024, (w-m*2)/2048, (h-m*2)/1024];
    c.save();
    c.translate(x,y);
    c.beginPath(); c.rect(0,0,w,h); c.clip();
    draw(w,h);
    c.restore();
  }
  function rect(x,y,w,h,color) {
    c.fillStyle = color;
    c.fillRect(x,y,w,h);
  }
  function label(text,x,y,height,color,weight=700,family='Arial, "Yu Gothic", "Microsoft YaHei", sans-serif') {
    c.font = weight + ' ' + height + 'px ' + family;
    c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillStyle = color;
    c.fillText(text,x,y);
  }
  function line(points,color,width=2) {
    c.beginPath();
    c.moveTo(...points[0]);
    for (let i=1; i<points.length; i++) c.lineTo(...points[i]);
    c.lineWidth=width; c.strokeStyle=color; c.stroke();
  }
  function dot(x,y,r,color) {
    c.fillStyle = color;
    c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill();
  }
  function gull(x,y,k,color) {
    c.save(); c.translate(x,y); c.scale(k,k); c.fillStyle = color;
    c.beginPath(); c.moveTo(-103,-28);
    c.bezierCurveTo(-50,-28,-8,-19,0,-4);
    c.bezierCurveTo(9,-19,51,-28,103,-28);
    c.bezierCurveTo(36,-14,14,0,0,25);
    c.bezierCurveTo(-14,0,-36,-14,-103,-28); c.fill();
    c.restore();
  }
  function fish(x,y,k,angle) {
    c.save(); c.translate(x,y); c.scale(k,k); c.rotate(angle);
    c.fillStyle='#f15437';
    c.beginPath(); c.moveTo(-20,0);
    c.quadraticCurveTo(-3,-24,24,-2);
    c.bezierCurveTo(41,-20,50,-16,60,-11);
    c.bezierCurveTo(47,-14,44,3,26,1);
    c.bezierCurveTo(49,1,52,18,56,26);
    c.quadraticCurveTo(35,22,21,4);
    c.quadraticCurveTo(-13,22,-20,0);
    c.fill();
    dot(-9,-3,3,'#742a2a');
    c.restore();
  }
  for (let i=0; i<2; i++) {
    cell('dest'+i, i*536, 0, 520, 172,(w,h)=>{
      rect(0,0,w,h,'#132231');
      rect(10,10,w-20,h-20,'#253846');
      rect(20,24,128,124,'#23797a');
      label('普 通',84,68,43,cream);
      label('LOCAL',84,115,24,cream);
      label(i?'青  海':'海  風',329,73,94,cream);
      label(i?'A  O  M  I':'U M I K A Z E',329,133,22,cream);
    });
    cell('number'+i, i*536, 190, 520, 100,(w,h)=>{
      label('キハ  28 - '+(108+i),w*.5,h*.54,76,cream);
    });
  }
  cell('logo',1080,0,420,220,(w,h)=>{
    dot(210,75,62,cream);
    gull(210,78,.69,red);
    line([[165,104],[198,104],[217,96],[254,96]],red,7);
    label('U M I K A Z E',w*.5,177,50,cream);
  });
  cell('notice',1518,0,252,128,(w,h)=>{
    rect(0,0,w,h,cream); rect(0,0,72,h,red);
    label('!',36,66,90,cream);
    label('ドア注意',160,45,38,red);
    label('CAUTION',160,90,28,ink);
  });
  cell('fleet',1786,0,244,132,(w,h)=>{
    rect(0,0,w,h,'#115255');
    label('ワンマン',w*.5,h*.52,50,cream);
  });
  cell('ticket',0,308,478,254,(w,h)=>{
    rect(0,0,w,h,'#ffecd4');
    for(let i=0;i<15;i++) for(let j=0;j<5;j++) gull(i*36,j*60+26,.13,'#edd8cb');
    label('海 風 鉄 道　•　乗 車 券',w*.5,35,26,ink);
    label('青 海   →   夏 岬',w*.5,96,54,ink);
    line([[22,143],[456,143]],ink,2);
    label('当日限り有効',119,178,28,ink);
    label('8.  2',368,180,48,red);
    label('A 0 0 3 2 8 - 0 4',118,218,21,ink);
  });
  cell('postcard',494,308,540,370,(w,h)=>{
    rect(0,0,w,h,'#fff4dc');
    const gradient = c.createLinearGradient(0,0,0,220);
    gradient.addColorStop(0,'#166a96'); gradient.addColorStop(1,'#a0ebeb');
    rect(15,15,510,245,gradient);
    dot(433,88,40,'#ffdf9e');
    for(const [x,y,r] of [[80,154,40],[147,120,68],[227,141,40],[266,180,55],[120,178,83],[55,177,66],[181,188,80]]) {
      dot(x,y,r,'#fcf4de');
    }
    rect(15,205,510,120,'#1d83a7');
    for(let i=0;i<25;i++) rect(390+Math.sin(i*2.2)*49,205+i*4.7,32+22*Math.sin(i),2,'#fdfbcb');
    gull(302,104,.29,'#20576f'); gull(351,134,.16,'#20576f');
    label('S U M M E R     •     S E A S I D E',w*.5,347,18,ink);
  });
  cell('drink',1050,308,326,270,(w,h)=>{
    rect(0,0,w,h,'#f4f1ce');
    rect(0,10,w,27,teal); rect(0,230,w,26,teal);
    dot(252,103,43,'#ffc652'); dot(252,103,36,'#fff4b3');
    label('ラムネ',144,111,74,'#17689a');
    label('S O D A',w*.5,193,38,'#167992');
  });
  cell('tag',1390,309,143,494,(w,h)=>{
    rect(0,0,w,h,'#fff6df');
    rect(0,0,w,10,'#2c8ba9');
    for(let i=0;i<7;i++) {
      const x=72+39*Math.sin(i*8), y=290+34*i;
      dot(x,y,41,'#5db8c4'); dot(x,y,38,'#b7ece9');
      dot(x,y,30,'#fff5d6'); dot(x,y,27,'#b7ece9');
    }
    dot(71,29,8,ink);
    label('涼',w*.5,126,96,'#19507e',500,'serif');
    fish(56,246,1.32,.67);
    fish(92,357,.91,2.17);
    dot(31,208,4,'#1880a1');
    dot(43,192,6,'#47b9d1');
  });
  cell('crest',1550,310,385,153,(w,h)=>{
    gull(192,56,.81,'#437681');
    label('U M I K A Z E',192,112,29,'#437681');
  });
  cell('goldfish',1550,486,365,204,(w,h)=>{
    fish(102,91,3.92,.029);
  });
  cell('map',0,818,1520,198,(w,h)=>{
    rect(0,0,w,h,'#fff7e5'); rect(0,0,226,h,'#347d87');
    label('海 風 線',113,83,50,cream);
    label('UMIKAZE  LINE',113,138,23,cream);
    rect(275,106,1187,16,'#297f92');
    const stops = ['青 海','花 島','古 灯 台','瀬 戸 浜','大 島','波 音','海 風','夏 岬'];
    stops.forEach((stop,i)=>{
      const x=275+i*169.5;
      dot(x,114,21,i===3?red:teal); dot(x,114,12,cream);
      label(stop,x,58,36,i===3?red:ink);
      label('U 0'+(i+1),x,163,22,ink);
    });
  });
  const atlas = new THREE.CanvasTexture(canvas);
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.anisotropy = 4;
  return { rects, atlas };
}

// The glass is one-sided. From a passenger seat the same windows open onto
// the sea, with no screen-space compositing or second scene rendering.
export function glassMaterial(sky) {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      ...sky?.skyUniforms,
      clock:{value:0}
    },
    fog: true,
    vertexShader: `
      #include <common>
      #include <fog_pars_vertex>
      #include <logdepthbuf_pars_vertex>
      varying vec3 vWorld, vNormal, vLocal;
      varying vec2 vUv;
      varying float vWidth;
      void main() {
        vWorld = (modelMatrix * vec4(position, 1.)).xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vLocal = position;
        vWidth = dot(position,vec3(normal.z,0.,-normal.x));
        vUv = uv;
        vec4 mvPosition = modelViewMatrix * vec4(position,1.);
        gl_Position = projectionMatrix * mvPosition;
        #include <logdepthbuf_vertex>
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <common>
      #include <fog_pars_fragment>
      #include <logdepthbuf_pars_fragment>
      varying vec3 vWorld, vNormal, vLocal;
      varying vec2 vUv;
      varying float vWidth;
      uniform float clock;
      ${sky?.skyGLSL || 'vec3 skySimple(vec3 d) {return mix(vec3(.85,.96,.99),vec3(.08,.6,.95),smoothstep(0.,.6,d.y));}'}
      void main() {
        #include <logdepthbuf_fragment>
        vec3 dir = normalize(vWorld - cameraPosition);
        vec3 r = reflect(dir, vNormal);
        float edge = 1. - abs(dot(dir,vNormal));
        float sheen = clamp(.77 - vUv.y + r.y * .29, 0., 1.);
        vec3 base = mix(vec3(.005,.022,.065), vec3(.029,.222,.26), sheen);
        // A slightly bowed, tinted reflection keeps cloud contours readable
        // even when the observer is above the roof, looking down.
        float yaw = .13*sin(.13*clock) - .035*(vUv.x-.5) - .055*vWidth;
        vec2 horizon = mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*r.xz;
        float curvature = 2.*vUv.x-1.;
        float h = r.y*.26 + vUv.y*.473 - .096 + .010*curvature*curvature;
        vec3 skyDir = normalize(vec3(horizon.x,h,horizon.y));
        vec3 clouds = skySimple(skyDir);
        float high = smoothstep(-.06,.08,h);
        base = mix(base,clouds*clouds*vec3(.69,.91,1.),high*(.165+.27*edge));
        base += vec3(.012,.077,.117) * (1. - smoothstep(.01,.036,abs(h+.043)));
        // Reflected dark frames and the seats just inside the window.
        float seatX = abs(vUv.x-.5);
        float seats = smoothstep(.328,.347,seatX) * (1.-smoothstep(.18,.20,vUv.y+max(0.,.389-seatX)));
        base *= 1. - seats*.31;
        float pane = vLocal.x*.14 + vLocal.z*.32 - vLocal.y*.085;
        float strip = fract(pane + r.x*.13 + clock*.015);
        float beams = smoothstep(.89,.90,strip) - smoothstep(.958,.965,strip);
        beams += .62*(smoothstep(.970,.976,strip) - smoothstep(.988,.995,strip));
        float sky = .5 + .5 * sin(7. * r.x + r.z * 4. + clock*.12);
        vec3 clear = vec3(.28,.57,.74) * (.64 + sky * .36);
        base = mix(base, clear, .105 * edge + .14 * beams);
        base += (.012+.024*edge)*smoothstep(.40,.415,vUv.y + r.y*.42)*vec3(.49,.94,1.);
        base *= 1. - .39*smoothstep(.90,1.,vUv.y);
        gl_FragColor=vec4(base,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  });
}

export function enamelMaterial(clock) {
  const metal = new THREE.MeshPhongMaterial({vertexColors:true, shininess:34, specular:0x312f28});
  metal.onBeforeCompile = shader => {
    shader.uniforms.enamelTime = clock;
    shader.vertexShader = 'varying vec3 coach;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n coach=position;'
    );
    shader.fragmentShader = 'varying vec3 coach;\nuniform float enamelTime;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
        float y = coach.y;
        float grazing = 1. - abs(dot(normal,normalize(vViewPosition)));
        float edge = smoothstep(.18,.94,grazing);
        float s = coach.x + 2.094*coach.z;
        float ripple = sin(s*.47 + enamelTime*.77)*.5+sin(s*.72-enamelTime*.21)*.25;
        if (y>1.0 && y<3.35 && diffuseColor.r > .42) {
          // Curved lacquer catches a narrow reflection beneath the ivory band.
          float red = 1. - smoothstep(.17,.41,diffuseColor.g);
          float ridge = y+.041*edge+.016*ripple;
          float light = smoothstep(1.434,1.488,ridge) - smoothstep(1.518,1.575,ridge);
          float gloss = pow(max(0.,cos(2.*s*.16 + 2.4*edge + enamelTime*.14)),10.);
          float redShade = .73 + .56*smoothstep(1.01,1.57,y) + .08*ripple;
          float ivoryShade = 1.065 - .23*smoothstep(2.971,3.28,y);
          outgoingLight *= mix(ivoryShade,redShade,red);
          outgoingLight += red * vec3(.095,.026,.012)*light*(.51+edge);
          outgoingLight += vec3(.083,.052,.035)*gloss*(.37+edge*.66);
          outgoingLight += vec3(.089,.072,.049)*edge*edge;
        }
        if (y>3.38) {
          outgoingLight *= vec3(1.03,1.033,1.06) * (1.01-.18*smoothstep(1.02,1.435,abs(coach.z)));
        }
        #include <opaque_fragment>`
    );
  };
  return metal;
}
