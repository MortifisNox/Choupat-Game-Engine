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
// Odd number of enemy pieces on a square: all are captured. Even number: the square is blocked, safe or not.
{const P=E.PATH,ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
 const tgt=P[0][18],g=P[1].indexOf(tgt),b=Int8Array.from(Array(32).fill(-1));b[0]=15;b[8]=g;
 ok(E.options(R,b,0,3).some(s=>s.to===18&&s.caps.length===1),'one enemy on the square: landing captures it');
 b[9]=g;ok(!E.options(R,b,0,3).some(s=>s.to===18),'two enemies on the square: landing is blocked');
 ok(E.options(R,b,0,4).some(s=>s.to===19),'moving past the blocked square is still allowed');
 b[10]=g;ok(E.options(R,b,0,3).some(s=>s.to===18&&s.caps.length===3),'three enemies on the square: all three are captured');
 b[11]=g;ok(!E.options(R,b,0,3).some(s=>s.to===18),'four enemies on the square: landing is blocked');
 const sp=P[0].findIndex((x,i)=>i>8&&E.SAFE[x]),sg=P[1].indexOf(P[0][sp]),b2=Int8Array.from(Array(32).fill(-1));b2[0]=sp-3;b2[8]=b2[9]=sg;
 ok(!E.options(R,b2,0,3).some(s=>s.to===sp),'two enemies on a safe square: landing is blocked');
 b2[9]=-1;ok(E.options(R,b2,0,3).some(s=>s.to===sp&&!s.caps.length),'one enemy on a safe square: shares it, no capture');
 b2[9]=b2[10]=sg;ok(E.options(R,b2,0,3).some(s=>s.to===sp&&!s.caps.length),'three enemies on a safe square: shares it, no capture');
 const RT=Object.assign({},R,{teams:true}),b3=Int8Array.from(Array(32).fill(-1));b3[0]=15;b3[16]=b3[17]=P[2].indexOf(tgt);
 ok(E.options(RT,b3,0,3).some(s=>s.to===18),'two partner pieces on the square: landing is fine');
 const b4=Int8Array.from(Array(32).fill(-1));b4[0]=15;b4[8]=g;b4[24]=P[3].indexOf(tgt);
 ok(E.options(RT,b4,0,3).every(s=>s.to!==18)&&E.options(R,b4,0,3).every(s=>s.to!==18),'one Green + one Black on the square count as two: blocked');
 const one=Int8Array.from(Array(32).fill(-1));one[0]=30;const two=one.slice();two[1]=30;const cell=P[0][30];
 ok(E.risk(E.hitMap(R,D,one,0),0,30,E.teamAt(R,one,0,cell))>0&&E.risk(E.hitMap(R,D,two,0),0,30,E.teamAt(R,two,0,cell))===0,'a lone piece can be hit, a pair cannot');
 let bad=0;for(const p of E.plansPool(R,D,pos,0,[25,11,3,1,1]))for(const s of p.subs)if(s.caps.length%2===0&&s.caps.length)bad++;ok(!bad,'no plan lands on an even number of enemies');}
// Every number must be used if it can be: Red pieces 1 and 2 from home (both past the yellow square), the rest home, throws 2 and 1.
// Playing the 1 on the far piece leaves the 2 stuck; the 1 on the near piece and the 2 on the far one uses both.
{const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
 const b=Int8Array.from(Array(32).fill(-1));for(let i=0;i<8;i++)b[i]=83;b[0]=81;b[1]=82;
 const must=E.plansPool(R,D,b,0,[2,1]),free=E.plansPool(Object.assign({},R,{must:0}),D,b,0,[2,1]);
 ok(must.length>0&&must.every(p=>p.units.length===0),'must-use: every plan plays both numbers ('+must.length+' plans)');
 ok(free.some(p=>p.units.length===1&&p.units[0]===2),'without the rule, a plan that strands the 2 is allowed');
 ok(must.every(p=>p.caps===p.subs.reduce((a,s)=>a+s.caps.length,0)),'plans carry their capture count');
 // any number brings a piece out: n from the centre lands on the n-th square of the middle lane
 const c0=Int8Array.from(Array(32).fill(-1));ok(E.options(R,c0,0,25).some(s=>s.to===24)&&E.options(R,c0,0,1).some(s=>s.to===0)&&E.options(R,c0,0,3).some(s=>s.to===2),'any number brings a piece out of the centre');
 // past the yellow square a high number is lost, the +1 can still be played
 const y=Int8Array.from(Array(32).fill(83));y[0]=80;ok(!E.options(R,y,0,25).length&&E.options(R,y,0,1).some(s=>s.to===81),'past the yellow square: 25 cannot be played, the +1 can');
 // three 25s in a row: all cancelled with their +1s
 ok(E.poolOf(R,[5,5,5,2]).units.join()==='2','three 25s in a row cancel, +1s included');
 // crazy lap and exact finish
 const z=Int8Array.from(Array(32).fill(-1));z[0]=70;ok(E.options(R,z,0,25).some(s=>s.to===27),'overshoot from before the yellow square runs another lap');
 z[0]=80;ok(!E.options(R,z,0,4).some(s=>s.k===0)&&E.options(R,z,0,3).some(s=>s.to===E.HOME),'past the yellow square only an exact number finishes');
 // capture bonus: one extra turn, once
 const st={pos:Int8Array.from(z),c:0,chance:0,capUsed:false};E.endTurn(R,st,1);ok(st.c===0&&st.capUsed,'capture gives a bonus turn');
 E.endTurn(R,st,1);ok(st.c===1&&!st.capUsed,'a second capture in the bonus turn does not give another');
 // simulator: finishes, results line up with plans, clearly worse options may stop early
 const pls=E.plansPool(R,D,pos,0,[25,11,3,1,1]).slice(0,6);const x=E.simInit(R,{pos:Array.from(pos),turn:0,chance:0,capUsed:false,hcaps:0},pls,120);
 let guard=0;while(!x.fin&&guard++<1000)E.simRun(x,50);ok(x.fin&&x.res.length===6&&x.res.every(r=>r.n>=40&&r.w<=r.n),'simulation finishes: '+x.res.map(r=>r.n+(r.out?'x':'')).join(' '));
 // a finished side wins at once
 const fin=Int8Array.from(Array(32).fill(-1));for(let i=0;i<8;i++)fin[i]=83;fin[7]=81;
 const a=E.afterPlan(R,{pos:fin,turn:0,chance:0,capUsed:false},{pos:Array.from(fin).map((p,i)=>i===7?83:p),caps:0});ok(a.done,'last piece home ends the game');}
// rollout policy: follows the must-use rule, finds captures that need two numbers, reports captures for the bonus turn
{const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};const RM=Object.assign({},R,{must:1});
 // Red: six home, one past the yellow square at 82, one at 39; throws 30 11 3 1 1. Finishing both leaves a 1 unplayed,
 // so the rule forces the long piece round a crazy lap to use all five numbers.
 const b=Int8Array.from(Array(32).fill(-1));for(let i=0;i<6;i++)b[i]=83;b[6]=82;b[7]=39;
 const m1=b.slice();E.policyTurn(RM,D,m1,0,[30,11,3,1,1],E.rng(1),false);ok(m1[6]===83&&m1[7]>=0&&m1[7]<39,'policy plays every number when it can (forced crazy lap): '+m1[6]+','+m1[7]);
 const m0=b.slice();E.policyTurn(Object.assign({},R,{must:0}),D,m0,0,[30,11,3,1,1],E.rng(1),false);ok(m0[6]===83&&m0[7]===83,'without the rule the policy just finishes both');
 // Red at 10, a lone Green piece 36 squares ahead (not safe), throws 25 11: only both numbers on one piece reach it
 const c=Int8Array.from(Array(32).fill(-1));c[0]=10;const tq=E.PATH[0][46];c[8]=E.PATH[1].indexOf(tq);
 ok(!E.SAFE[tq],'capture square is not safe');
 const cc=c.slice(),caps=E.policyTurn(R,D,cc,0,[25,11],E.rng(2),false);ok(caps===1&&cc[0]===46&&cc[8]===-1,'policy captures with 25 + 11 on one piece');
 // plan scoring: the capture bonus counts only while it is still to be won
 const pb=E.plansPool(R,D,c,0,[25,11],true)[0],pn=E.plansPool(R,D,c,0,[25,11],false)[0];ok(pb.caps===1&&pb.h>pn.h,'capture plans score the bonus turn only when it is still available');}
