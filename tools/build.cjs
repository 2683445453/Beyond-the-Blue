const fs=require('node:fs')
const esbuild=require('esbuild')
const review=process.argv.includes('--review')
if(review)fs.mkdirSync('review',{recursive:true})
const js=esbuild.buildSync({entryPoints:['src/app.js'],platform:'browser',bundle:true,write:false,
  define:{__REVIEW__:String(review)},minify:true,legalComments:'none',target:'es2021',loader:{'.webp':'dataurl'}})
const license=fs.readFileSync('node_modules/three/LICENSE','utf8')
const app='/*! Three.js\n'+license+'*/\n'+js.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const html=fs.readFileSync('src/index.html','utf8')
  .replace('/*APP*/',()=>app).replace('/*CSS*/',()=>fs.readFileSync('src/style.css','utf8'))
  .replace(/\r\n/g,'\n').replace(/[ \t]+$/gm,'')
const dest=review?'review/inspect.html':'index.html'
fs.writeFileSync(dest,html)
console.log(dest,(Buffer.byteLength(html)/1024/1024).toFixed(2)+' MiB')
