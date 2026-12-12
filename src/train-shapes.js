// Train parts are painted into contiguous buffers. A carriage only needs a
// handful of materials, even when every hinge and hose is in the frame.
import * as THREE from 'three';

export const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]
];
const norm = a => mul(a, 1 / (Math.hypot(...a) || 1));
const palette = new Map();
function rgb(hex) {
  if (Array.isArray(hex)) return hex;
  if (!palette.has(hex)) palette.set(hex, new THREE.Color(hex).toArray());
  return palette.get(hex);
}
export const tint = (hex, v) => mul(rgb(hex), v);

// A right-handed frame, with z along the front of a panel.
export function plane(o, n, u = Math.abs(n[1]) > .99 ? X : norm(cross(Y, n))) {
  const v = cross(n, u);
  const point = (x, y, z = 0) => [
    o[0] + u[0] * x + v[0] * y + n[0] * z,
    o[1] + u[1] * x + v[1] * y + n[1] * z,
    o[2] + u[2] * x + v[2] * y + n[2] * z
  ];
  point.n = n;
  return point;
}

function outline(w, h, r, seg) {
  const points = [];
  for (let k = 0; k < 4; k++) {
    const cx = (k === 0 || k === 3 ? 1 : -1) * (w * .5 - r);
    const cy = (k < 2 ? 1 : -1) * (h * .5 - r);
    for (let j = 0; j <= seg; j++) {
      const a = (k + j / seg) * Math.PI * .5;
      points.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
  }
  return points;
}

export class Batch {
  constructor({ baked = false, textured = false } = {}) {
    this.baked = baked;
    this.textured = textured;
    this.p = []; this.n = []; this.c = []; this.uv = []; this.index = [];
  }
  vertex(p, n, c, uv) {
    const i = this.p.length / 3;
    this.p.push(...p);
    this.n.push(...n);
    if (this.baked) {
      const s = .88 + .24 * n[1] - .03 * n[0] - .025 * n[2];
      this.c.push(...tint(c, s));
    } else this.c.push(...rgb(c));
    if (this.textured) this.uv.push(...(uv || [0, 0]));
    return i;
  }
  quad(a, b, c, d, color, top = color, na, nb) {
    const n = na || norm(cross(sub(b, a), sub(d, a)));
    const m = nb || n;
    const i = this.vertex(a, n, color);
    this.vertex(b, m, color);
    this.vertex(c, m, top);
    this.vertex(d, n, top);
    this.index.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  box(x, y, z, w, h, d, color, upper = color) {
    const l = x - w * .5, r = x + w * .5, b = y - h * .5, t = y + h * .5, a = z - d * .5, f = z + d * .5;
    const p = [l,b,a], q = [r,b,a], s = [r,t,a], u = [l,t,a];
    const v = [l,b,f], e = [r,b,f], g = [r,t,f], i = [l,t,f];
    this.quad(v,e,g,i,color,upper,Z);
    this.quad(q,p,u,s,color,upper,[0,0,-1]);
    this.quad(e,q,s,g,color,upper,X);
    this.quad(p,v,i,u,color,upper,[-1,0,0]);
    this.quad(i,g,s,u,upper,upper,Y);
    this.quad(p,q,e,v,color,color,[0,-1,0]);
  }
  cap(f, w, h, r, z, color, uvRect, segments = 3) {
    const a = r > 0 ? outline(w,h,r,segments) : [[w/2,h/2],[-w/2,h/2],[-w/2,-h/2],[w/2,-h/2]];
    const [u,v,uw,vh] = uvRect || [0,0,1,1];
    const i = this.p.length / 3;
    for (const [x, y] of a) {
      this.vertex(f(x,y,z), f.n, color, [u + uw * (.5 + x / w), v + vh * (.5 + y / h)]);
    }
    for (let j = 1; j < a.length - 1; j++) this.index.push(i, i + j, i + j + 1);
  }
  // The profile is a sequence of [width, height, corner radius, depth].
  rim(f, a, b, color, segments = 3) {
    const ring = ([w,h,r,z]) => outline(w,h,r,segments).map(([x,y]) => f(x,y,z));
    const u = ring(a), v = ring(b);
    for (let i = 0; i < u.length; i++) {
      const j = (i + 1) % u.length;
      if (!a[2] && j % (segments + 1)) {
        const n = f.n, k = this.vertex(v[j], n, color);
        this.vertex(v[i], n, color); this.vertex(u[i], n, color);
        this.index.push(k,k+1,k+2);
      } else this.quad(u[i],u[j],v[j],v[i],color);
    }
  }
  panel(f, w, h, r, z, color, depth = .02, side = color, segments = 3) {
    this.rim(f,[w,h,r,z-depth],[w,h,r,z],side,segments);
    this.cap(f,w,h,r,z,color,null,segments);
  }
  tube(a, b, r, color, steps = 8, caps = true, r2 = r, top = color) {
    const n = norm(sub(b, a));
    const u = norm(cross(Math.abs(n[1]) < .96 ? Y : X, n)), v = cross(n,u);
    const da = [], db = [], side = [];
    for (let j = 0; j < steps; j++) {
      const t = j * Math.PI * 2 / steps, normal = add(mul(u,Math.cos(t)), mul(v,Math.sin(t)));
      const p = add(a, mul(normal,r)), q = add(b, mul(normal,r2));
      side.push(this.vertex(p, normal, color), this.vertex(q, normal, top));
      if (caps) {
        da.push(this.vertex(p, mul(n,-1),color));
        db.push(this.vertex(q, n, top));
      }
    }
    for (let i = 0; i < steps; i++) {
      const j = (i + 1) % steps;
      const k = side[i*2], l = side[j*2];
      this.index.push(k,l,l+1,k,l+1,k+1);
      if (caps && i > 0 && j) this.index.push(da[0],da[j],da[i],db[0],db[i],db[j]);
    }
  }
  rail(points, r, color, steps = 6) {
    // Parallel-transport a continuous cross section. Adjacent pieces share
    // the ring at a bend, including on the hanging passenger grips.
    const closed=Math.hypot(...sub(points[0],points.at(-1)))<1e-5;
    const count=points.length-(closed?1:0);
    const start=this.p.length/3;
    let u;
    for(let i=0;i<count;i++) {
      const p=points[i];
      const prev=points[i===0 && closed?count-1:i-1] || p;
      const next=points[(i+1===count && closed)?0:i+1] || p;
      const t=norm(add(norm(sub(p,prev)),norm(sub(next,p))));
      if(!u) u=norm(cross(Math.abs(t[1])<.96?Y:X,t));
      const v=norm(cross(t,u));
      u=cross(v,t);
      for(let j=0;j<steps;j++) {
        const a=j*2*Math.PI/steps;
        const n=add(mul(u,Math.cos(a)),mul(v,Math.sin(a)));
        this.vertex(add(p,mul(n,r)),n,color);
        if (i===count-1&&!closed) continue;
        const k=start+i*steps, l=start+((i+1)%count)*steps;
        const h=(j+1)%steps;
        this.index.push(k+j,k+h,l+h,k+j,l+h,l+j);
      }
    }
  }
  disc(o, n, r, d, color, steps = 16) {
    this.tube(o, add(o,mul(n,d)), r, color, steps);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p,3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n,3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c,3));
    if (this.textured) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv,2));
    g.setIndex(this.index);
    return g;
  }
}
