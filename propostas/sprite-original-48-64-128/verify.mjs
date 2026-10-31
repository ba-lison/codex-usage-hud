import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import sharp from 'sharp';
import {fileURLToPath} from 'node:url';
const here=name=>new URL(name,import.meta.url),out=name=>fileURLToPath(here(name));
const manifest=JSON.parse(fs.readFileSync(here('source-manifest.json'),'utf8'));
const source=fs.readFileSync(new URL('../../plugins/usage-panel/ui/codex.webp',import.meta.url));
assert.equal(crypto.createHash('sha256').update(source).digest('hex'),manifest.sha256);
let verifiedFrames=0;
for(const variant of manifest.variants.filter(item=>item.id!=='original')){
  const sheet=fs.readFileSync(here('sprite-'+variant.id+'.png'));
  for(let row=0;row<11;row++)for(let column=0;column<8;column++){
    const expected=await sharp(source).extract({left:column*192,top:row*208,width:192,height:208}).resize(variant.width,variant.height,{kernel:'nearest'}).raw().toBuffer();
    const actual=await sharp(sheet).extract({left:column*variant.width,top:row*variant.height,width:variant.width,height:variant.height}).raw().toBuffer();
    assert.deepEqual(actual,expected,'Exact source RGBA samples: '+variant.id+' row '+row+' column '+column);verifiedFrames++;
  }
}
const {chromium}=await import(process.env.PULSE_PLAYWRIGHT??'playwright');
const browser=await chromium.launch({headless:true,executablePath:process.env.PULSE_BROWSER??'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:1440,height:1100}}),errors=[],remote=[],checks=[];
page.on('pageerror',error=>errors.push(error.message));page.on('request',request=>{if(/^https?:/.test(request.url()))remote.push(request.url());});
const panel=()=>page.frames().find(frame=>frame.parentFrame());
const positions=()=>page.locator('#compare .sprite').evaluateAll(items=>items.map(el=>el.style.backgroundPosition));
try{
  await page.goto(here('index.html').href);await page.frameLocator('#panel').locator('#five-value').filter({hasText:'32%'}).waitFor();await page.waitForTimeout(100);
  await page.locator('#pause').click();
  assert.equal(await page.locator('#compare .sprite').count(),4);
  for(const sequence of manifest.sequences){
    await page.selectOption('#sequence',String(sequence.row));
    assert.equal(await page.locator('#play').isEnabled(),sequence.animated);
    for(let column=0;column<sequence.count;column++){
      await page.locator('#frame').evaluate((el,value)=>{el.value=value;el.dispatchEvent(new Event('input'));},column);
      const selected=await page.locator('#compare .sprite').evaluateAll(items=>items.map(el=>[el.dataset.row,el.dataset.column]));
      assert.deepEqual(selected,Array.from({length:4},()=>[String(sequence.row),String(column)]));
      const p=await positions();assert.ok(p.every(value=>value===p[0]));
    }
  }
  checks.push('All 74 occupied source cells selectable; four columns use the same row and frame');
  await page.selectOption('#sequence','7');await page.locator('#play').click();const initial=await positions();await page.waitForTimeout(450);assert.notDeepEqual(await positions(),initial);await page.locator('#pause').click();const paused=await positions();await page.waitForTimeout(450);assert.deepEqual(await positions(),paused);
  checks.push('Existing frame order, counts and timing; playback and pause; no interpolated motion');
  await page.selectOption('#panel-state','reading');await page.waitForTimeout(60);
  assert.equal(await panel().locator('#mascot-stage').getAttribute('data-state'),'reading');
  assert.equal(await panel().locator('#activity-prop').isVisible(),false);
  assert.equal(await panel().locator('#mascot').evaluate(el=>getComputedStyle(el).animationName),'none');
  assert.equal(await panel().locator('#mascot').evaluate(el=>el.style.backgroundPosition.split(' ')[1]),'70%');
  for(const id of ['48','64','128','original']){await page.selectOption('#panel-resolution',id);await page.waitForTimeout(30);assert.match(await panel().locator('#mascot').evaluate(el=>el.style.backgroundImage),/^url\("?data:image\//);}
  await page.selectOption('#panel-resolution','64');await page.locator('#crown').uncheck();assert.equal(await panel().locator('#principal-crown').isVisible(),false);await page.locator('#crown').check();assert.equal(await panel().locator('#principal-crown').isVisible(),true);
  checks.push('Reading uses original notebook row; CSS body motion and accessory bubbles hidden; existing crown optional');
  await page.selectOption('#sequence','7');await page.locator('#frame').evaluate(el=>{el.value=0;el.dispatchEvent(new Event('input'));});
  await page.screenshot({path:out('desktop-dark.png'),fullPage:true});await page.locator('#compare').screenshot({path:out('comparison-dark.png')});
  for(const theme of ['dark','light']){
    await page.locator('#'+theme).click();await page.waitForTimeout(50);
    for(const width of [1440,1024,800,640,390,320]){
      await page.setViewportSize({width,height:1100});await page.waitForTimeout(70);
      for(const frame of [page.mainFrame(),panel()])assert.equal(await frame.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,theme+' width '+width);
    }
  }
  checks.push('Two themes and six widths (320–1440 px), no horizontal overflow');
  await page.setViewportSize({width:1440,height:1100});await page.screenshot({path:out('desktop-light.png'),fullPage:true});await page.locator('#compare').screenshot({path:out('comparison-light.png')});
  await page.locator('#dark').click();await page.setViewportSize({width:390,height:1100});await page.screenshot({path:out('mobile-dark.png'),fullPage:true});
  await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>document.getElementById('play').disabled);const reduced=await positions();await page.waitForTimeout(450);assert.deepEqual(await positions(),reduced);checks.push('Reduced motion freezes source playback');
  assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);checks.push('No page errors or remote requests');
  fs.writeFileSync(here('verification.json'),JSON.stringify({passed:true,sourceSha256:manifest.sha256,verifiedFrames,checks,errors,remote},null,2)+'\n');console.log(JSON.stringify({passed:true,verifiedFrames,checks},null,2));
}finally{await browser.close();}
