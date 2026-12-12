import * as THREE from 'three'

// The atlas is drawn at load time. Its first two rows are broadleaf crowns,
// the third is wind-swept pines and the fourth is tall coastal evergreens.
export function paintGrove(rand) {
  const page=document.createElement('canvas')
  page.width=page.height=768
  const ctx=page.getContext('2d',{alpha:true})
  const circle=(x,y,rx,ry,ink)=>{
    ctx.fillStyle=ink
    ctx.beginPath()
    ctx.ellipse(x,y,rx,ry,0,0,2*Math.PI)
    ctx.fill()
  }
  const limb=(x,y,X,Y,w)=>{
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.quadraticCurveTo(x*.55+X*.45,y*.68+Y*.32,X,Y)
    ctx.strokeStyle='#3a4640'
    ctx.lineWidth=w
    ctx.stroke()
  }
  const palettes=[
    ['#19524b','#236951','#3b8147','#69983e','#a3c043'],
    ['#154e4b','#226553','#35844c','#548f42','#8ab844'],
    ['#1f5c53','#2e7759','#4e9344','#78af44','#bdce51'],
    ['#123d42','#265948','#357947','#58913c','#92ac46']
  ]
  // Broken contours and small patches of warm light keep the silhouette airy.
  const tuft=(x,y,w,h,ink)=>{
    ctx.fillStyle=ink
    ctx.beginPath()
    for(let j=0;j<21;j++) {
      const a=j*Math.PI*2/21,k=.76+rand()*.52
      ctx.lineTo(x+Math.cos(a)*w*k,y+Math.sin(a)*h*k)
    }
    ctx.fill()
  }
  for(let i=0;i<16;i++) {
    const pal=palettes[(i>7?3:i%4)]
    const lobe=(x,y,w,h)=>{
      const light=Math.min(1,Math.max(0,(155-y)/99+rand()*.4))
      tuft(x,y,.88*w,.85*h,pal[0])
      for(let j=0;j<28;j++) {
        const a=(j*2.4)%6.28,dr=.97-Math.pow(j/28,1.6)
        const dx=Math.cos(a)*dr,dy=Math.sin(a)*dr
        const xx=x+w*dx,yy=y+h*dy
        const f=.26+rand()*.19
        const shade=Math.max(0,Math.min(3,Math.floor(1+light+dx*.53-dy*.8+rand()*.86)))
        tuft(xx,yy,w*f,h*f,pal[Math.max(0,shade-1)])
        tuft(xx+w*f*.11,yy-h*f*.34,w*f*.88,h*f*.68,pal[shade])
        for(let k=0;k<5;k++) {
          const ox=(rand()-.5)*w*f*2,oy=-(rand()*.97+.16)*h*f
          circle(xx+ox,yy+oy,.65+rand()*1.81,.56+rand()*1.7,pal[shade+(rand()>.38?1:0)])
        }
      }
    }
    ctx.save()
    ctx.translate(i%4*192,Math.floor(i/4)*192)
    ctx.beginPath(); ctx.rect(4,4,184,184);ctx.clip()
    const stem=85+rand()*22, crown=84+rand()*24
    limb(stem,188,crown,30,7)
    if(i<8) {
      for(let k=0;k<7;k++) limb(stem,164,40+rand()*110,86+rand()*39,3)
      for(let row=0;row<3;row++) {
        const n=[3,4,2][row]
        for(let j=0;j<n;j++) {
          const x=crown+(j-(n-1)/2)*(23+rand()*9)+(rand()-.5)*13
          lobe(x,133-row*37+rand()*14,23+rand()*15,18+rand()*16)
        }
      }
      lobe(crown+(rand()-.5)*51,45,31,26)
    } else if(i<12) {
      const wind=rand()<.5?-1:1
      const clusters=[]
      for(let j=0;j<7;j++) {
        const x=crown+wind*((j%2?-1:1)*(43-j*4)-j*3)
        const y=133-j*14+rand()*10
        limb(stem,169-j*13,x,y,4)
        clusters.push([x,y,24+rand()*11,9+rand()*9])
      }
      for(let c of clusters) lobe(...c)
      lobe(crown-wind*27,34,39,18)
    } else {
      for(let j=0;j<9;j++) {
        lobe(crown+(j%2?-1:1)*(20-j*1.36),147-j*14,51-j*4.3,17+rand()*12)
      }
      lobe(crown,27,15,18)
    }
    ctx.restore()
  }
  const atlas=new THREE.CanvasTexture(page)
  atlas.premultiplyAlpha=true
  atlas.generateMipmaps=true
  atlas.minFilter=THREE.LinearMipmapLinearFilter
  return atlas
}

export class Grove {
  constructor(batch) {
    this.batch=batch;this.anchors=[];this.corners=[];this.tex=[];this.indices=[]
  }
  add(x,y,z,w,h,index,shade) {
    const [X,Z]=this.batch.map(x,z), i=this.anchors.length/3
    const s=index%4*.25,t=.75-Math.floor(index/4)*.25
    for (const [u,v] of [[0,0],[1,0],[1,1],[0,1]]) {
      this.anchors.push(X,y,Z)
      this.corners.push((u-.5)*w,v*h,shade)
      this.tex.push(s+.003+u*.244,t+.003+v*.244)
    }
    this.indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  finish(material) {
    const g=new THREE.BufferGeometry()
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.anchors,3))
    g.setAttribute('corner',new THREE.Float32BufferAttribute(this.corners,3))
    g.setAttribute('uv',new THREE.Float32BufferAttribute(this.tex,2))
    g.setIndex(this.indices)
    g.computeBoundingSphere()
    g.boundingSphere.radius+=13
    return new THREE.Mesh(g,material)
  }
}
