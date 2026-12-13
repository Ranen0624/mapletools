const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs/promises');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 const p=await browser.newPage({reducedMotion:'reduce'}),base=process.argv[2]||'http://127.0.0.1:8778/',checks=[];
 try{
  for(const [width,height] of [[320,740],[390,844],[1100,700],[1200,740],[1536,930]]){
   await p.setViewportSize({width,height});await p.goto(base+'demo.html');
   assert.equal(await p.locator('.trial-tile').count(),4);
   assert.equal(await p.locator('.home-character').count(),0);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
   await p.click('#lighting');
   const time=await p.locator('html').getAttribute('data-time');
   let reference;
   await p.goto(base+'demo.html?app=union&embedded=1');await p.locator('#app-shell').waitFor();
   reference=await p.locator('.trial-top').evaluate(e=>e.getBoundingClientRect().width);
   await p.goto(base+'coordi.html?embedded=1');await p.locator('#coordi-example').click();
   assert.equal(await p.locator('.trial-top').evaluate(e=>e.getBoundingClientRect().width),reference);
   assert.equal(await p.locator('#module-nav button').count(),5);
   const titleY=(await p.locator('.pc-titlebar').boundingBox()).y;
   await p.locator('.coordi-conditions').evaluate(e=>e.scrollTop=10000);
   assert.equal((await p.locator('.pc-titlebar').boundingBox()).y,titleY);
   if(width>900){assert.equal(await p.locator('html').getAttribute('data-time'),time);assert.equal(await p.locator('.coordi-art').count(),0);assert.equal(await p.evaluate(()=>document.documentElement.scrollHeight-innerHeight),0);}
   await p.click('#coordi-search');assert.equal(await p.locator('#coordi-rows tr').count(),3);
   for(const page of ['settings','help','logs','results','search']){await p.click(`#module-nav [data-page=${page}]`);assert.equal(await p.locator(`#module-nav [data-page=${page}]`).getAttribute('aria-current'),'page');}
   assert.equal(await p.inputValue('#coordi-query'),'밤의 엘로디, 메르헨 판타지, 엘로디 헤어');
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
   checks.push({width,height,barWidth:reference,fourTools:true,fixedHeader:true,allNavigation:true});
  }
  await fs.writeFile('tests/evidence/coordi-layout-report.json',JSON.stringify(checks,null,2)+'\n');console.log(JSON.stringify(checks));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
