const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs')
async function render(){
  const browser=await chromium.launch({channel:'msedge',args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
  try{
    const page=await browser.newPage({viewport:{width:1600,height:900},offline:true})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.goto(pathToFileURL('review/inspect.html').href)
    await page.waitForFunction(()=>window.ready)
    await page.evaluate(()=>document.body.classList.add('quiet'))
    await page.waitForTimeout(850)
    for(const [view,file] of [['follow_2','summer'],['cabin_42','window']]){
      await page.evaluate(name=>window.inspectView(name),view)
      await page.screenshot({path:'art/'+file+'.jpg',quality:93,type:'jpeg'})
      console.log(file,fs.statSync('art/'+file+'.jpg').size,'bytes')
    }
    if(errors.length)throw Error(errors.join('\n'))
  }finally{await browser.close()}
}
render().catch(e=>{console.error(e);process.exitCode=1})
