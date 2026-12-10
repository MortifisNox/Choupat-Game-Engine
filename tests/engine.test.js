const E=require('../src/engine.js');
const R={vals:[7,11,2,3,4,25,30,14],plus:[0,1,0,0,0,1,1,0],again:[1,1,0,0,0,1,1,1],pUp:.5,teams:false,active:[1,1,1,1],tpt:1};
let t=Date.now();const D=E.derive(R);console.log('derive',Date.now()-t,'ms');
console.log(E.poolOf(R,[5,5,5,1,3]),E.poolOf(R,[5,5,3]));
t=Date.now();const wins=[0,0,0,0];const r=E.rng(3);
for(let i=0;i<200;i++){const st={pos:new Int8Array(32).fill(-1),c:0,chance:0,capUsed:false};wins[E.rollout(R,D,st,r)]++}
console.log(wins,(Date.now()-t)/200,'ms/game');
const pos=Int8Array.from([3,15,36,-1,-1,-1,-1,-1, 9,44,58,-1,-1,-1,-1,-1, 20,27,-1,-1,-1,-1,-1,-1, 62,30,12,79,-1,-1,-1,-1]);
t=Date.now();const pl=E.plansPool(R,D,pos,0,[25,11,3,1,1]);console.log(pl.length,'plans',Date.now()-t,'ms');
pl.slice(0,5).forEach(p=>console.log(p.h.toFixed(1),p.subs.map(s=>s.u+':'+s.from+'>'+s.to+(s.caps.length?'x':'')).join(' ')));
