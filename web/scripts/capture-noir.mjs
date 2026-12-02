import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
const out='../outputs/noir-20261202';
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const records=[], errors=[];
try {
  for (const [width,height] of [[1440,900],[1280,801],[1920,1080],[768,1024],[390,844],[320,740]]) {
    const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('http://127.0.0.1:8790/**',r=>r.abort());
    await page.goto('http://127.0.0.1:5173/');
    await page.waitForFunction(()=>!!window.__ORION_GAME__);
    await page.screenshot({path:`${out}/title-${width}.png`,fullPage:true});
    await page.locator('[data-hotspot-id="hs_start"]').click();
    while (await page.locator('.dialogue-next').count()) await page.locator('.dialogue-next').click();
    await page.waitForSelector('[data-page-id="page_office"]');
    await page.waitForTimeout(150);
    await page.screenshot({path:`${out}/office-${width}.png`,fullPage:true});
    records.push(await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,stage:document.querySelector('.page-stage').getBoundingClientRect().toJSON(),header:document.querySelector('.investigation-bar').getBoundingClientRect().toJSON(),hud:document.querySelector('.hud-mount').getBoundingClientRect().toJSON()})));
    if(width===1440) for(const stage of ['guard','archive','hacker','door']) {
      await page.evaluate(stage=>{const g=window.__ORION_GAME__;g.save.stage=stage;g.save.pageId=`page_${stage}`;g.notify();},stage);
      await page.screenshot({path:`${out}/${stage}-${width}.png`,fullPage:true});
    }
    await page.evaluate(()=>{const g=window.__ORION_GAME__;g.save.flags.phone_101=true;g.phone.forceOffline('Capture');g.openPhone();});
    await page.locator('.phone-speed').filter({hasText:'101'}).click();
    await page.waitForTimeout(500);
    await page.screenshot({path:`${out}/phone-${width}.png`,fullPage:true});
    await page.locator('.phone-x').click();
    await page.evaluate(()=>window.__ORION_GAME__.applySettingsPatch({fontScale:1.4}));
    await page.waitForTimeout(150);
    await page.screenshot({path:`${out}/large-${width}.png`,fullPage:true});
    await page.close();
  }
  writeFileSync(`${out}/layout.json`,JSON.stringify({records,errors},null,2));
  console.log(JSON.stringify({records,errors},null,2));
} finally {await browser.close();}
