// Runs the built page in headless Chrome at phone size: the background worker, forgiving taps, no sideways scroll.
// Needs Chrome and playwright-core: npm i --no-save playwright-core@1.48.2, then node tests/phone.test.js
// Set CHROME=/path/to/chrome if it is not at /usr/bin/google-chrome.
const {chromium}=require('playwright-core');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox']});
  const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  const p=await ctx.newPage();const errs=[];let workers=0;
  p.on('pageerror',e=>errs.push(e.message));p.on('worker',()=>workers++);
  await p.goto('file://'+__dirname+'/../chopaat.html');
  const t0=Date.now();
  await p.waitForFunction(()=>/simulations per option/.test(document.getElementById('moveHint').textContent),null,{timeout:60000});
  ok(workers>0,'simulations run in a background worker');
  console.log('  advice ready in '+(Date.now()-t0)+' ms');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth)<=390,'no sideways scroll at 390px');
  // a tap a little off a Red piece still picks it
  const box=await p.locator('#board [data-act=piece][data-k="1"]').boundingBox();
  await p.touchscreen.tap(box.x+box.width/2+6,box.y+box.height/2+6);await p.waitForTimeout(200);
  ok((await p.locator('#board [data-act=dest]').count())>0,'near-miss tap picks the piece and rings where it can go');
  // tap a destination ring on the board
  const n0=await p.evaluate(()=>(JSON.parse(localStorage.getItem('chopaat10')||'null')?.S.used.length??0));
  const dest=await p.locator('#board [data-act=dest]').first().boundingBox();
  await p.touchscreen.tap(dest.x+dest.width/2,dest.y+dest.height/2);await p.waitForTimeout(200);
  ok(await p.evaluate(()=>(JSON.parse(localStorage.getItem('chopaat10')||'null')?.S.used.length??0))===n0+1,'tapping a destination ring plays that number');
  // everything fits on one screen at common phone sizes: no page scroll, board and controls all visible
  for(const [w,h] of [[390,844],[360,640],[412,915]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(150);
    const m=await p.evaluate(()=>{const r=id=>document.getElementById(id).getBoundingClientRect();return{sh:document.documentElement.scrollHeight,ih:innerHeight,dock:r('dock').bottom,board:r('board').height,end:r('endTurn').bottom}});
    ok(m.sh<=m.ih&&m.dock<=m.ih+1&&m.end<=m.ih&&m.board>=200,`one screen at ${w}x${h}: board ${Math.round(m.board)}px, controls end at ${Math.round(m.dock)} of ${m.ih}`)}
  // menu opens as a sheet and closes again
  await p.tap('#menu');ok(await p.locator('#sheet').isVisible(),'menu sheet opens');await p.tap('#closeSheet');ok(!(await p.locator('#sheet').isVisible()),'menu sheet closes');
  await p.setViewportSize({width:390,height:844});
  ok(!errs.length,'no script errors '+errs.join('; '));
  await b.close();
})();
