import { spawn } from 'node:child_process'
import { copyFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { setTimeout as wait } from 'node:timers/promises'

const live=process.env.REVIEW_URL
const font='node_modules/@fontsource-variable/inter/'
copyFileSync(font+'files/inter-latin-wght-normal.woff2','public/inter.woff2')
copyFileSync(font+'LICENSE','public/inter-LICENSE.txt')
mkdirSync('docs/screenshots',{recursive:true})
const server=live?null:spawn('python3',['-m','http.server','8020','--bind','127.0.0.1','-d','public'])
let browser,privateServer
try{
 if(process.env.VERCEL)process.env.AWS_EXECUTION_ENV='AWS_Lambda_nodejs20.x'
 const {default:binary}=await import('@sparticuz/chromium')
 browser=await chromium.launch({args:binary.args,executablePath:await binary.executablePath()})
 const p=await browser.newPage({viewport:{width:1440,height:960}})
 const errors=[]
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error') console.log(m.text())})
 p.setDefaultTimeout(15000)
 await wait(300)
 const url=live||'http://127.0.0.1:8020/'
 await p.goto(url)
 await p.waitForSelector('#plot svg')
 const d=await p.evaluate(()=>fetch('data.json').then(r=>r.json()))
 const expected=d.deals.reduce((s,x)=>s+(x.status==='won'?x.amount:x.status==='open'?x.expected:0),0)
 assert.equal(expected,d.forecast)
 const click=action=>p.locator('[data-do="'+action+'"]').first().click()
 const snap=async name=>{
  await p.evaluate(()=>document.fonts.ready)
  assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
  // Shared build workers can take several seconds to rasterize a full dashboard.
  await p.screenshot({timeout:30000,path:'docs/screenshots/'+name+'.png'})
  console.log('PASS '+name)
 }
 await snap('overview')
 await click('compare')
 assert(await p.locator('.comparing').isVisible())
 await click('compare')
 await p.locator('.stages>button').first().click()
 assert.equal(await p.locator('#filter').inputValue(),'Discovery')
 await click('filter:Open')
 await p.locator('tbody button').first().press('Enter')
 await p.locator('dialog .blue').click()
 await p.reload()
 await click('go:Actions')
 await p.locator('.task .outline').click()
 assert.match(await p.innerText('.task'),/Completed/)
 await click('export')
 const download=p.waitForEvent('download')
 await p.locator('a.download').first().click()
 assert.match((await download).suggestedFilename(),/txt$/)
 await p.keyboard.press('Escape')
 await click('go:Forecast')
 await p.locator('td .outline').first().click()
 const biggest=Math.max(...d.deals.filter(x=>x.status==='open').map(x=>x.expected))
 assert.equal(await p.innerText('.scenario h1'),'$'+(expected-biggest).toLocaleString('en-US'))
 await click('clear')
 await click('bulk')
 await snap('scenario')
 for(const page of ['Marketing','Product','Team']){
  await click('go:'+page)
  await p.waitForSelector('tbody tr')
 }
 await click('search')
 await p.fill('#find',d.deals[0].account)
 await p.locator('.match').first().click()
 await p.keyboard.press('Escape')
 await click('go:Overview')
 await p.setViewportSize({width:390,height:844})
 await snap('mobile')
 await p.locator('button.mobile').click()
 await click('go:Pipeline')
 await p.locator('tbody button').first().click()
 await p.waitForSelector('dialog textarea')
 if(!live){
  privateServer=spawn('python3',['-u','-m','connectors','csv','connectors/example.csv','--as-of','2026-11-18','--target','200000','--serve'],{stdio:['ignore','pipe','inherit']})
  const address=await Promise.race([new Promise(resolve=>{
   privateServer.stdout.on('data',data=>{
    const url=String(data).match(/http:\/\/127\.0\.0\.1:\d+\//)
    if(url)resolve(url[0])
   })
  }),wait(3000).then(()=>null)])
  assert(address)
  await p.goto(address)
  await p.waitForSelector('#plot svg')
  assert.match(await p.innerText('.heading'),/Private snapshot/)
  assert.equal(await p.evaluate(()=>localStorage.length),0)
  console.log('PASS private CSV')
 }
 assert.deepEqual(errors,[])
 console.log('PASS Chromium review '+url)
}finally{
 privateServer?.kill()
 server?.kill()
 await browser?.close()
}
