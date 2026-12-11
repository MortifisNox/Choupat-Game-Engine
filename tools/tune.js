// Tunes the fast playing style's weights (W in src/engine.js) by self-play: one seat plays a changed weight set,
// the others play the current one, on the same throws. A change is kept when it wins clearly more than its share.
//   node tools/tune.js [mode=duo|ffa|team] [games=40000] [rounds=2] [keys=vc,a] [W='{"a":.35,...}']  (starts from the engine's weights for that mode)
const {Worker,isMainThread,parentPort,workerData}=require('worker_threads');
const os=require('os'),path=require('path');
if(isMainThread){
  const a={mode:'duo',games:40000,rounds:2,engine:'src/engine.js'};
  for(const s of process.argv.slice(2)){const i=s.indexOf('=');const k=s.slice(0,i),v=s.slice(i+1);a[k]=isNaN(+v)?(v[0]==='{'?JSON.parse(v):v):+v}
  const E=require(path.resolve(a.engine)),{baseR}=require('./arena.js');let base=Object.assign({cz:0},E.wOf(baseR(a.mode)),a.W||{});
  const share=a.mode==='duo'||a.mode==='team'?.5:a.mode==='three'?1/3:.25;
  const run=(wv)=>new Promise(res=>{const nw=os.cpus().length;let wins=0,n=0,fin=0;
    for(let w=0;w<nw;w++){const wk=new Worker(__filename,{workerData:{...a,w,nw,base,wv,engine:path.resolve(a.engine)}});
      wk.on('message',m=>{wins+=m.wins;n+=m.n});wk.on('exit',()=>{if(++fin===nw)res(wins/n)})}});
  (async()=>{
    // step per weight: multiplicative for scales, additive for values that can be zero
    const steps={a:['*',1.25],vc:['+',3],vh:['*',1.3],t:['*',1.4],rk:['*',1.4],cb:['*',1.4],cw:['*',1.3],nz:['*',0.5],cmb:['+',1],cz:['+',.5]};
    const se=Math.sqrt(share*(1-share)/a.games);
    for(let round=0;round<a.rounds;round++)for(const k of Object.keys(steps).filter(k=>!a.keys||a.keys.split(',').includes(k))){const [op,st]=steps[k];
      for(const dir of [1,-1]){const wv=Object.assign({},base);
        wv[k]=op==='*'?base[k]*(dir>0?st:1/st):base[k]+dir*st;
        const p=await run(wv),gain=p-share;
        console.log(`${a.mode} ${k}: ${base[k].toFixed(3)} -> ${wv[k].toFixed(3)}  wins ${(p*100).toFixed(2)}% (share ${(share*100).toFixed(1)}, ±${(se*100).toFixed(2)})${gain>2.5*se?'  KEEP':''}`);
        if(gain>2.5*se){base=wv;break}}}
    console.log('W='+JSON.stringify(Object.fromEntries(Object.entries(base).map(([k,v])=>[k,+(+v).toFixed(3)]))))})();
}else{
  const E=require(workerData.engine),{MODES,baseR}=require('./arena.js'),R=baseR(workerData.mode),D=E.derive(R),np=MODES[workerData.mode].np;
  const act=[0,1,2,3].filter(q=>R.active[q]);let wins=0,n=0;
  for(let g=workerData.w;g<workerData.games;g+=workerData.nw){const me=act[g%act.length];
    const pos=new Int8Array(32);for(let k=0;k<32;k++)pos[k]=(!R.active[k>>3]||k%8>=np)?E.HOME:-1;
    const st={pos,c:act[((g/act.length)|0)%act.length],chance:0,capUsed:false,cap:0,acc:0},ws=[0,1,2,3].map(q=>q===me?workerData.wv:workerData.base);
    const win=E.rollout(R,D,st,E.rng(1000003*g+17),ws,E.rng(7777*g+5));if(win===E.teamOf(R,me))wins++;n++}
  parentPort.postMessage({wins,n});
}
