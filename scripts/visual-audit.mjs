import {chromium} from 'playwright';
import fs from 'node:fs';
const out=process.cwd()+'/artifacts/ui-audit';fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true});
const page=await browser.newPage(); const errors=[]; page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://127.0.0.1:3000/',{waitUntil:'networkidle'});
const sections=['Customer details','Deployment','Professional services','Commercial terms','Sales order']; const results=[];
for(const width of [390,768,1280,1440,1920]) {
 await page.setViewportSize({width,height:1000});
 for(const name of sections){await page.getByRole('button',{name,exact:true}).filter({visible:true}).click(); await page.waitForTimeout(100);
 const result=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,overflow:[...document.querySelectorAll('main input, main select, main textarea, main button, main h1, main h2, main h3')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.left < -1||r.right>innerWidth+1)&&!e.closest('nav');}).map(e=>({tag:e.tagName,label:e.getAttribute('aria-label')||e.textContent?.slice(0,60)}))}));results.push({name,...result});
 await page.screenshot({path:`${out}/${width}-${name.replaceAll(' ','-')}.png`,fullPage:true}); }
}
await page.setViewportSize({width:1440,height:1000});
for(const name of ['Watermark Config','Templates & History']){await page.getByRole('button',{name,exact:true}).click();await page.screenshot({path:`${out}/${name.replaceAll(' ','-')}.png`,fullPage:true});await page.locator('.fixed.inset-0').getByRole('button').first().click();}
for(const type of ['quote','order']){await page.getByRole('button',{name:type==='quote'?'Proposal preview':'Preview & download order PDF',exact:true}).filter({visible:true}).click();for(const spacing of ['compact','balanced','roomy']){await page.getByLabel('PDF spacing').selectOption(spacing);await page.getByText(/Ready to download/).waitFor();const [d]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download PDF',exact:true}).click()]);await d.saveAs(`${out}/${type}-${spacing}.pdf`);}await page.getByRole('button',{name:'Close PDF preview'}).click();}
fs.writeFileSync(`${out}/audit.json`,JSON.stringify({results,errors},null,2));console.log(JSON.stringify({results,errors},null,2));await browser.close();if(errors.length || results.some(r=>r.scroll>r.width || r.hiddenAmounts || r.overflow?.length))throw new Error('Visual layout audit failed; see artifacts/ui-audit.');
