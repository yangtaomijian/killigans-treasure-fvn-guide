'use strict';
// Run against an assembled site. Browser binaries may be supplied by the host.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const base=(process.env.KT_BASE_URL||'http://127.0.0.1:8783').replace(/\/$/,'');
const equipment=async(page)=>{const out=[];const ok=(n,v)=>{out.push({name:n,pass:v});if(!v)throw Error(n)};await page.context().route('**/*',r=>r.request().url().startsWith((base+'/'))||r.request().url().startsWith('data:')?r.continue():r.abort());
for(const lang of ['zh','en']){const url=(base+'/')+(lang==='en'?'en/':'')+'collectibles/equipment.html';await page.goto(url);await page.locator('#equipment-finder').waitFor();const visible=()=>page.locator('.kt-equipment-completion tbody tr:visible').count();ok(lang+' all35',await visible()===35);ok(lang+' automatic11',await page.locator('#equipment-automatic [id^="equipment-item-"]').count()===11);
await page.locator('#eq-region').selectOption('spiceport');await page.locator('#eq-part').selectOption('Belt');ok(lang+' belts2',await visible()===2);await page.locator('#eq-reset').click();await page.locator('#eq-way').selectOption('backroom');ok(lang+' backroom5',await visible()===5);ok(lang+' Day6 preserved',(await page.locator('.kt-equipment-completion tbody tr:not(.eq-filter-hidden)').first().innerText()).includes('Day 6'));
await page.locator('#eq-reset').click();await page.locator('#eq-name').fill('Hand-me-down');await page.locator('#eq-way').selectOption('shop');ok(lang+' handmedown shop',await visible()===1);await page.locator('#eq-way').selectOption('gift');ok(lang+' handmedown gift',await visible()===1);await page.locator('.kt-equipment-completion tbody tr:not(.eq-filter-hidden) a').click();ok(lang+' details clears filter',await visible()===35);ok(lang+' correct detail hash',new URL(page.url()).hash==='#aris-day2-garments');
await page.waitForTimeout(300);await page.locator('#eq-name').fill('no-such-name');ok(lang+' empty',await visible()===0&&await page.locator('#eq-empty').isVisible());await page.locator('#eq-reset').focus();await page.keyboard.press('Enter');ok(lang+' keyboard reset',await visible()===35);
for(const width of [1280,390,320])for(const scheme of ['light','dark']){await page.setViewportSize({width,height:900});await page.emulateMedia({colorScheme:scheme});await page.reload();await page.locator('#equipment-finder').waitFor();await page.locator('#eq-way').selectOption('backroom');await page.locator('#equipment-finder').scrollIntoViewIfNeeded();ok(lang+' actually visible backroom5 '+width+scheme,await visible()===5);ok(lang+' no overflow '+width+scheme,await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
await page.goto(url+'#equipment-item-prime-attire');ok(lang+' original item anchor',await page.locator('#equipment-item-prime-attire').isVisible());ok(lang+' all35 after deep link',await visible()===35);
}return out;};
const codex=async(page)=>{let out=[];const ok=(n,v)=>{out.push({name:n,pass:v});if(!v)throw Error(n)};await page.context().route('**/*',r=>r.request().url().startsWith((base+'/'))||r.request().url().startsWith('data:')?r.continue():r.abort());for(const lang of ['zh','en']){const url=(base+'/')+(lang==='en'?'en/':'')+'collectibles/codex.html';await page.goto(url);await page.locator('#codex-finder').waitFor();const rows=()=>page.locator('.kt-codex-responsive-table tbody tr:visible');ok(lang+'56names',await page.locator('.kt-codex-entry').count()===56);await page.locator('#cx-category').selectOption('People');ok(lang+'people16',await page.locator('.kt-codex-entry:visible').count()===16);await page.locator('#cx-query').fill('Cute Things');ok(lang+'cute1row',await rows().count()===1);ok(lang+'cuteMacsen',(await rows().innerText()).includes('Macsen'));await rows().locator('a').first().click();await page.waitForTimeout(250);ok(lang+'cute deep link',new URL(page.url()).hash==='#codex-macsen-cute-things');ok(lang+'anchor clears',await page.locator('#cx-query').inputValue()==='');
await page.locator('#cx-query').fill('Balls Research');ok(lang+'balls4rows',await rows().count()===4);
const researchNames=['Killigan','Cabotte','Zhokhar','Cookie'];
const matches=()=>rows().locator('.kt-codex-entry').evaluateAll(nodes=>nodes.map(n=>n.textContent.trim()));
assert.deepEqual(await matches(),researchNames,lang+' research entries');
const researchLinks=rows().locator('a[href$="#codex-balls-research"]');
ok(lang+' research link in each row',await rows().evaluateAll(rs=>rs.every(row=>
  [...row.querySelectorAll('a')].some(a=>a.origin===location.origin&&a.pathname===location.pathname&&a.hash==='#codex-balls-research'))));
if(lang==='zh'){
  await page.locator('#cx-query').fill('Balls Research (by Mac)');
  assert.deepEqual(await matches(),researchNames,'zh full research title');
  await page.locator('#cx-query').fill('Day 13 补领');
  assert.deepEqual(await matches(),researchNames,'zh recovery wording');
}
await page.locator('#cx-query').fill('Balls');
assert.deepEqual(await matches(),researchNames,lang+' partial research title');
await page.locator('#cx-query').fill('  bALLs rESEARCH  ');
await page.locator('#cx-category').selectOption('World');
ok(lang+' research excluded from World',await rows().count()===0&&await page.locator('#cx-empty').isVisible());
await page.locator('#cx-category').selectOption('People');
assert.deepEqual(await matches(),researchNames,lang+' research case and whitespace');
await researchLinks.first().click();
await page.waitForURL(url=>url.hash==='#codex-balls-research');
ok(lang+' research clears both filters',await page.locator('#cx-query').inputValue()===''&&await page.locator('#cx-category').inputValue()==='');
ok(lang+' research restores all entries',await page.locator('.kt-codex-entry:visible').count()===56);
await page.locator('#cx-reset').click();await page.locator('#cx-category').selectOption('World');ok(lang+'world8',await page.locator('.kt-codex-entry:visible').count()===8);await page.locator('#cx-query').fill('nothing-matches');ok(lang+'empty',await rows().count()===0&&await page.locator('#cx-empty').isVisible());await page.locator('#cx-reset').focus();await page.keyboard.press('Enter');ok(lang+'keyboard reset',await page.locator('.kt-codex-entry:visible').count()===56);
for(const width of [1280,390,320])for(const colorScheme of ['light','dark']){await page.setViewportSize({width,height:900});await page.emulateMedia({colorScheme});await page.goto(url);await page.locator('#cx-query').fill('Cute Things');await page.locator('#codex-finder').scrollIntoViewIfNeeded();ok(lang+'actual1 '+width+colorScheme,await rows().count()===1);ok(lang+'overflow '+width+colorScheme,await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
await page.goto(url+'#codex-people-5');ok(lang+'original entry anchor',await page.locator('#codex-people-5').isVisible());}return out;};

const historyCheck=async(p)=>{await p.setViewportSize({width:1280,height:900});for(let i=0;i<3;i++){await p.goto(base+'/en/');await p.locator('#kt-search-launcher').click();await p.locator('#kt-search-input').fill('People Macsen');await p.locator('a.kt-search-result[href*="codex-people-5"]').click();await p.waitForURL(/codex\.html.*codex-people-5/);await p.locator('#codex-finder').waitFor();assert(await p.locator('#codex-people-5 mark.kt-search-mark').count()>0);await p.keyboard.press('Escape');await p.waitForURL(base+'/en/collectibles/codex.html#codex-people-5');await p.goBack();await p.waitForURL(base+'/en/');await p.goForward();await p.waitForURL(base+'/en/collectibles/codex.html#codex-people-5');await p.locator('#codex-finder').waitFor();await p.waitForTimeout(300);assert(await p.locator('#codex-people-5').isVisible());assert(await p.locator('.kt-codex-entry:visible').count()===56);console.log('Edge search/back/forward '+(i+1)+' PASS');}};
(async()=>{for(const [name,type,options] of [['Edge',chromium,{executablePath:process.env.KT_EDGE_PATH||'/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'}],['WebKit',webkit,process.env.KT_WEBKIT_PATH?{executablePath:process.env.KT_WEBKIT_PATH}:{}]]){const browser=await type.launch({headless:true,...options});try{for(const [task,run] of [['equipment',equipment],['codex',codex]]){const context=await browser.newContext();const page=await context.newPage();const results=await run(page);console.log(name+' '+task+' PASS '+results.length+' checks');if(name==='Edge'&&task==='codex')await historyCheck(page);await context.close();}}finally{await browser.close();}}})().catch(e=>{console.error(e);process.exitCode=1});
