import * as T from 'three'
export const R=730, LENGTH=Math.PI*2*R, SPAN=LENGTH/288
export function point(s,y,d=0,v=new T.Vector3()){
  return v.set(Math.sin(s/R)*(R-d),y,R-Math.cos(s/R)*(R-d))
}
export function local(p){
  return [R*Math.atan2(p.x,R-p.z),R-Math.hypot(p.x,p.z-R)]
}
export function seedRandom(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}
export function smooth(a,b,t){const f=T.MathUtils.clamp((t-a)/(b-a),0,1);return f*f*(3-2*f)}
export function moveTrain(train,s,t){
  for(let i=0;i<2;i++){
    const car=train.cars[i],u=s+(i?-1:1)*8.275
    point(u,6.8+.006*Math.cos(u*.93),.023,car.position)
    car.rotation.order='YXZ'
    car.rotation.set(.005*Math.sin(t*2.45+i)+.0015*Math.sin(u*.85),-u/R,.00084*Math.cos(t*4+i))
    car.updateMatrixWorld()
  }
}
