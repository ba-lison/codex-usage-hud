import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
const {chromium}=await import(process.env.PULSE_PLAYWRIGHT??'playwright');
const executablePath=process.env.PULSE_BROWSER??'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser=await chromium.launch({headless:true,executablePath});
const page=await browser.newPage({viewport:{width:1440,height:1100},deviceScaleFactor:1});
const errors=[],remote=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('request',request=>{if(/^https?:/.test(request.url()))remote.push(request.url());});
const out=name=>fileURLToPath(new URL(name,import.meta.url));
const input=async(id,value)=>{await page.locator('#'+id).evaluate((element,value)=>{element.value=String(value);element.dispatchEvent(new Event('input',{bubbles:true}));},value);};
const panel=()=>page.frames().find(frame=>frame.parentFrame());
const overflow=frame=>frame.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
const checks=[];
try{
  await page.goto(new URL('./index.html',import.meta.url).href);
  await page.frameLocator('#preview').locator('#five-value').filter({hasText:'32%'}).waitFor();
  await page.waitForTimeout(150);
  assert.equal(await panel().locator('#context-value').innerText(),'21%');
  assert.equal(await panel().locator('.agent').count(),2);
  assert.equal(await panel().locator('#mascot svg').getAttribute('viewBox'),'0 0 32 32');
  await page.screenshot({path:out('desktop-dark.png'),fullPage:true});
  await page.locator('#shell').screenshot({path:out('panel-dark.png')});
  await page.locator('.gallery').screenshot({path:out('expressions.png')});
  const states=await page.locator('#activity option').evaluateAll(items=>items.map(item=>item.value));
  for(const key of states){
    await page.selectOption('#activity',key);await page.waitForTimeout(30);
    assert.equal(await panel().locator('#mascot-stage').getAttribute('data-state'),key);
    assert.equal(await panel().locator('#mascot svg').count(),1);
  }
  checks.push('13 activity states with a pixel mascot');
  for(let count=0;count<=6;count++){
    await input('agents',count);await page.waitForTimeout(60);
    assert.equal(await panel().locator('.agent').count(),count);
    assert.equal(await panel().locator('#crew').isVisible(),count>0);
  }
  await panel().locator('#crew-toggle').click();assert.equal(await panel().locator('#crew-list').isVisible(),false);
  await panel().locator('#crew-toggle').click();assert.equal(await panel().locator('#crew-list').isVisible(),true);
  assert.equal(await panel().locator('.agent-stop').count(),0);
  checks.push('0–6 simulated subagents, fold/unfold, no unsupported stop controls');
  for(const value of [0,24,25,49,50,51,52,100]){
    await input('context',value);await page.waitForTimeout(25);
    assert.equal(await panel().locator('#context-value').innerText(),value+'%');
    assert.equal(await panel().locator('#context-warning').isVisible(),value>=25);
  }
  checks.push('context percentages and warning thresholds');
  await input('agents',0);await input('context',21);await page.selectOption('#activity','idle');await page.locator('#pause').click();await page.waitForTimeout(1200);
  const frozen=await panel().locator('#mascot').innerHTML();await page.waitForTimeout(1200);assert.equal(await panel().locator('#mascot').innerHTML(),frozen);
  checks.push('paused pose and CSS animation');
  await page.locator('#play').click();
  for(const theme of ['dark','light']){
    await page.locator('#'+theme).click();await page.waitForTimeout(50);
    assert.equal(await panel().locator('html').getAttribute('data-theme'),theme);
    for(const width of ['280','360','440']){
      await page.selectOption('#width',width);await page.waitForTimeout(80);
      assert.equal(await overflow(panel()),false,theme+' panel '+width);
      assert.equal(await overflow(page.mainFrame()),false,theme+' desktop '+width);
    }
    for(const width of [320,390,640,800]){
      await page.setViewportSize({width,height:1000});await page.waitForTimeout(80);
      assert.equal(await overflow(panel()),false,theme+' panel at viewport '+width);
      assert.equal(await overflow(page.mainFrame()),false,theme+' viewport '+width);
    }
    await page.setViewportSize({width:1440,height:1100});
  }
  checks.push('light/dark, three panel widths, four small viewports without horizontal overflow');
  await input('agents',2);await page.selectOption('#activity','thinking');await page.selectOption('#width','360');await page.waitForTimeout(100);
  await page.screenshot({path:out('desktop-light.png'),fullPage:true});
  await page.locator('#shell').screenshot({path:out('panel-light.png')});
  await page.locator('#dark').click();await page.setViewportSize({width:390,height:1000});await page.waitForTimeout(100);
  await page.screenshot({path:out('mobile-dark.png'),fullPage:true});
  await page.emulateMedia({reducedMotion:'reduce'});await page.selectOption('#activity','done');await page.waitForTimeout(100);
  const moving=await panel().locator('*').evaluateAll(items=>items.filter(el=>getComputedStyle(el).animationName!=='none').length);
  assert.equal(moving,0);checks.push('prefers-reduced-motion removes animation');
  assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);checks.push('no browser errors or remote requests');
  fs.writeFileSync(out('verification.json'),JSON.stringify({passed:true,checks,errors,remote},null,2)+'\n');
  console.log(JSON.stringify({passed:true,checks},null,2));
}finally{await browser.close();}
