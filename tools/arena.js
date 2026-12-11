// Strength arena: the advisor (plan search + simulation, as on the page) plays whole games against the fast
// playing style, on every core. Seeds are fixed, so two engine versions can be compared on the same throws.
//   node tools/arena.js [mode=duo|ffa|team] [games=400] [N=300] [K=10] [engine=src/engine.js] [json overrides...]
// e.g. node tools/arena.js mode=ffa games=800 N=300 T=48 out=ffa48.txt   (out: one 0/1 per game, for paired comparisons with tools/paired.js)
const {Worker,isMainThread,parentPort,workerData}=require('worker_threads');
const os=require('os'),path=require('path');
const MODES={duo:{active:[1,0,1,0],teams:false,np:8},ffa:{active:[1,1,1,1],teams:false,np:4},team:{active:[1,1,1,1],teams:true,np:4},
  three:{active:[1,1,1,0],teams:false,np:4}};
const baseR=m=>({vals:[7,11,2,3,4,25,30,14],plus:[0,1,0,0,0,1,1,0],again:[1,1,0,0,0,1,1,1],pUp:.5,tpt:1,must:1,...MODES[m]});

// one advisor decision, exactly as the page makes it (opts: N sims per option, K options, any simInit overrides)
function advise(E,R,D,st,units,opts){
  const S={pos:Array.from(st.pos),turn:st.c,chance:st.chance,capUsed:st.capUsed,hcaps:0,cap:st.cap|0,acc:st.acc|0},f=E.flagsOf?E.flagsOf(R,st):3;
  if(E.advise)return E.advise(R,S,units,opts);
  let pls=E.plansPool(R,D,Int8Array.from(st.pos),st.c,units,!st.capUsed,f);if(!pls.length)return null;if(pls.length===1)return pls[0];
  pls=pls.slice(0,opts.K||10);const x=E.simInit(R,S,pls,opts.N||300);if(opts.T)x.T=opts.T;while(!x.fin)E.simRun(x,1e9);
  let b=0,bv=-1;x.res.forEach((r,i)=>{if(r.out)return;const v=r.w/r.n;if(v>bv){bv=v;b=i}});return pls[b]}

function play(E,R,g,opts){const D=E.derive(R),act=[0,1,2,3].filter(q=>R.active[q]);
  const me=act[g%act.length],first=act[((g/act.length)|0)%act.length];
  const pos=new Int8Array(32);for(let k=0;k<32;k++)pos[k]=(!R.active[k>>3]||k%8>=MODES[opts.mode].np)?E.HOME:-1;
  const st={pos,c:first,chance:0,capUsed:false,cap:0,acc:0},r=E.rng(1000003*g+17),rp=E.rng(7777*g+5),RM=Object.assign({},R,{me:[0,1,2,3].map(q=>q===me?1:0)});
  for(let t=0;t<4000;t++){const c=st.c,units=E.turnUnits(R,D,r);let caps=0;
    if(E.teamOf(R,c)===E.teamOf(R,me)&&(c===me||opts.both)){const pl=advise(E,RM,D,st,units,opts);
      if(pl){st.pos.set(pl.pos);caps=pl.caps;if(E.markTurn)E.markTurn(R,st,caps,pl.ent)}
      else if(E.doomed&&E.doomed(R,st.pos,c,units,E.flagsOf(R,st)))E.doom(st.pos,c)}// nothing playable: the barrier rule may still apply
    else caps=E.playTurn?E.playTurn(R,D,st,units,rp):E.policyTurn(R,D,st.pos,c,units,rp,st.capUsed);
    if(E.teamDone(R,st.pos,c))return E.teamOf(R,c)===E.teamOf(R,me)?1:0;
    E.endTurn(R,st,caps)}
  return 0}

if(isMainThread&&require.main===module){
  const a={mode:'duo',games:400,N:300,K:10,engine:'src/engine.js',both:0};
  for(const s of process.argv.slice(2)){const i=s.indexOf('=');const k=s.slice(0,i),v=s.slice(i+1);a[k]=isNaN(+v)?(v[0]==='{'?JSON.parse(v):v):+v}
  const nw=Math.min(a.workers||os.cpus().length,a.games),t0=Date.now(),res=[];let done=0,wins=0,fin=0;
  for(let w=0;w<nw;w++){const wk=new Worker(__filename,{workerData:{...a,kind:'arena',w,nw,engine:path.resolve(a.engine)}});
    wk.on('message',m=>{done++;wins+=m.win;res[m.g]=m.win});wk.on('exit',()=>{if(++fin===nw){const p=wins/done,se=Math.sqrt(p*(1-p)/done);
      console.log(`${a.mode} ${JSON.stringify(Object.fromEntries(Object.entries(a).filter(([k])=>!['mode','games','engine','workers'].includes(k))))} engine=${path.basename(a.engine)}: ${wins}/${done} = ${(p*100).toFixed(1)}% ± ${(se*100).toFixed(1)}  (${((Date.now()-t0)/1000).toFixed(0)}s)`);if(a.out)require('fs').writeFileSync(a.out,res.join(''))}})}
}else if(!isMainThread&&workerData&&workerData.kind==='arena'){
  const E=require(workerData.engine),R=baseR(workerData.mode);if(workerData.R)Object.assign(R,workerData.R);
  for(let g=workerData.w;g<workerData.games;g+=workerData.nw)parentPort.postMessage({g,win:play(E,R,g,workerData)});
}
module.exports={advise,play,MODES,baseR};
