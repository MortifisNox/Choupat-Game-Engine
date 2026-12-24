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
// Odd number of enemy pieces on a square: all are captured (not on green). Even number: the square is blocked, green or not.
{const P=E.PATH,ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
 const tgt=P[0][18],g=P[1].indexOf(tgt),b=Int8Array.from(Array(32).fill(-1));b[0]=15;b[8]=g;
 ok(!E.options(R,b,0,3).some(s=>s.to===18),'one enemy on the square: a 3 cannot land on it (only the +1 captures)');
 b[0]=17;ok(E.options(R,b,0,1).some(s=>s.to===18&&s.caps.length===1),'one enemy on the square: the +1 lands on it and captures');
 ok(E.options(Object.assign({},R,{cap1:0}),b,0,1).some(s=>s.to===18)&&(b[0]=15,E.options(Object.assign({},R,{cap1:0}),b,0,3).some(s=>s.to===18&&s.caps.length===1)),'with that rule off, any number captures');b[0]=17;
 b[9]=g;ok(!E.options(R,b,0,3).some(s=>s.to===18),'two enemies on the square: landing is blocked');
 ok(E.options(R,b,0,2).some(s=>s.to===19),'moving past the blocked square is still allowed');
 b[10]=g;ok(E.options(R,b,0,1).some(s=>s.to===18&&s.caps.length===3),'three enemies on the square: the +1 captures all three');
 b[11]=g;ok(!E.options(R,b,0,1).some(s=>s.to===18),'four enemies on the square: landing is blocked, even for the +1');
 {const b5=Int8Array.from(Array(32).fill(-1));b5[0]=15;for(let i=1;i<8;i++)b5[i]=83;b5[8]=g;ok(E.plansPool(R,D,b5,0,[2,1]).some(p=>p.caps===1&&p.subs[p.subs.length-1].u===1),'2 then the +1 onto a lone enemy: the +1 makes the capturing step')}
 const sp=P[0].findIndex((x,i)=>i>8&&E.SAFE[x]),sg=P[1].indexOf(P[0][sp]),b2=Int8Array.from(Array(32).fill(-1));b2[0]=sp-3;b2[8]=b2[9]=sg;
 ok(!E.options(R,b2,0,3).some(s=>s.to===sp),'two enemies on a green square: landing is blocked');
 b2[10]=b2[11]=sg;ok(!E.options(R,b2,0,3).some(s=>s.to===sp),'four enemies on a green square: landing is blocked');b2[10]=b2[11]=-1;
 b2[9]=-1;ok(!E.options(R,b2,0,3).some(s=>s.to===sp),'one enemy on a green square: opposing sides never share it, so landing is blocked');
 b2[9]=b2[10]=sg;ok(!E.options(R,b2,0,3).some(s=>s.to===sp),'three enemies on a green square: blocked too');
 {const RG=Object.assign({},R,{green1:0});ok(E.options(RG,b2,0,3).some(s=>s.to===sp&&!s.caps.length),'with that rule off, an odd enemy stack on a green square can be shared, no capture')}
 b2[9]=b2[10]=-1;{const g2=b2.slice();g2[8]=-1;g2[16]=E.PATH[2].indexOf(P[0][sp]);g2[16]=g2[16]<0?-1:g2[16];if(g2[16]>=0){const RT2=Object.assign({},R,{teams:true});ok(E.options(RT2,g2,0,3).some(s=>s.to===sp),'a partner on a green square does not block it')}}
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
 // only a high number brings a piece out (n from the centre lands n squares along the route); the +1 of 11, 25, 30 is lost with it
 const c0=Int8Array.from(Array(32).fill(-1));
 ok(E.options(R,c0,0,1).some(s=>s.to===0&&!s.lose),'the +1 brings a piece out onto the first square of its middle lane');
 ok(!E.options(R,c0,0,7).length&&!E.options(R,c0,0,14).length,'7 and 14 carry no +1, so they cannot bring a piece out');
 ok(![2,3,4,11,25,30].some(u=>E.options(R,c0,0,u).length),'no other number brings a piece out, not even 11, 25 or 30 themselves');
 ok(E.plansPool(R,D,c0,0,[25,3,1]).every(p=>p.subs[0].u===1&&p.subs[0].to===0),'the +1 brings it out first; the 25 stays in hand');
 const R0=Object.assign({},R,{entry:0});ok(E.options(R0,c0,0,3).some(s=>s.to===3)&&E.options(R0,c0,0,1).some(s=>s.to===1)&&!E.options(R0,c0,0,25)[0].lose,'with the entry rule off, any number brings a piece out and nothing is lost');
 const allC=E.plansPool(R,D,c0,0,[25,3,1]);ok(allC.length>0&&allC.every(p=>p.units.length===0&&p.subs.length===3&&p.subs[0].u===1&&p.pos.slice(0,8).includes(28)),'all in the centre with 25+1, 3: the +1 brings a piece out, then 25 and 3 move it to the green square ('+allC.length+' plans)');
 ok(!E.plansPool(R,D,c0,0,[3]).length,'all in the centre with only a 3: no move');
 ok(E.plansPool(R,D,c0,0,[25,11,1,1]).every(p=>p.subs.filter(s=>s.from<0).length===2&&!p.units.length),'25+1 and 11+1: each +1 brings a piece out');
 const pc=c0.slice();E.policyTurn(R,D,pc,0,[3,2],E.rng(1),false);ok(pc.slice(0,8).every(p=>p===-1),'rollout policy cannot bring a piece out with 3 and 2');
 const pd=c0.slice();E.policyTurn(R,D,pd,0,[25,3,1],E.rng(1),false);ok(pd.slice(0,8).filter(p=>p>=0).length===1&&pd.slice(0,8).includes(28),'rollout policy brings a piece out with the +1 and plays 25 and 3 on it: '+Array.from(pd.slice(0,8)));
 ok(D.REACHC[25]>0&&D.REACHC[25]<D.REACH[25]&&D.REACHC[3]>0,'hit odds from the centre need a +1 to come out first');
 // past the yellow square a high number is lost, the +1 can still be played
 const y=Int8Array.from(Array(32).fill(83));y[0]=80;ok(!E.options(R,y,0,25).length&&E.options(R,y,0,1).some(s=>s.to===81),'past the yellow square: 25 cannot be played, the +1 can');
 // three 25s in a row: all cancelled with their +1s
 ok(E.poolOf(R,[5,5,5,2]).units.join()==='2','three 25s in a row cancel, +1s included');
 // crazy lap and exact finish
 const z=Int8Array.from(Array(32).fill(-1));z[0]=70;ok(E.options(R,z,0,25).some(s=>s.to===27),'overshoot from before the yellow square runs another lap');
 z[0]=80;ok(!E.options(R,z,0,4).some(s=>s.k===0)&&E.options(R,z,0,3).some(s=>s.to===E.HOME),'past the yellow square only an exact number finishes');
 z[0]=77;ok(E.options(R,z,0,82).every(s=>s.to>=0&&s.to<E.HOME),'a huge custom number still lands on the board after a crazy lap');
 // going crazy with 11, 25 or 30 loses that throw's +1; 7 and 14 have none to lose
 {const y=Int8Array.from(Array(32).fill(83));y[0]=70;const s25=E.options(R,y,0,25).find(s=>s.k===0);ok(s25&&s25.to===27&&s25.lose,'crazy with 25: another lap, and the +1 goes with it');
  ok(!E.options(R,y,0,25,[25,3]).length,'crazy with 25 needs its +1 still in hand to give up');
  const pc=E.plansPool(R,D,y,0,[25,1]);ok(pc.length&&pc.every(p=>!p.units.length&&p.pos[0]===27),'25+1 on a piece at 70: crazy to 27, the +1 lost');
  const y7=y.slice();y7[0]=77;ok(E.options(R,y7,0,7).some(s=>s.to===16&&!s.lose),'crazy with 7: nothing to lose');
  ok(!E.options(Object.assign({},R,{crazy1:0}),y,0,25)[0].lose,'with the rule off, nothing is lost')}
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
 const m1=b.slice();E.policyTurn(RM,D,m1,0,[30,11,3,1,1],E.rng(1),false);ok(m1[6]===82&&m1[7]===16,'policy plays every number when it can: 1 then 30, 3, 11 sends the long piece crazy, and its 11 gives up the other +1 (counts as used): '+m1[6]+','+m1[7]);
 const m0=b.slice();E.policyTurn(Object.assign({},R,{must:0}),D,m0,0,[30,11,3,1,1],E.rng(1),false);ok(m0[6]===83&&m0[7]===83,'without the rule the policy just finishes both');
 // Red at 10, a lone Green piece 36 squares ahead (not safe), throws 25 11: only both numbers on one piece reach it
 const c=Int8Array.from(Array(32).fill(-1));c[0]=10;for(let i=1;i<8;i++)c[i]=83;// nothing left in the centre, so the +1 is free to capture
const tq=E.PATH[0][47];c[8]=E.PATH[1].indexOf(tq);
 ok(!E.SAFE[tq],'capture square is not safe');
 const cc=c.slice(),caps=E.policyTurn(R,D,cc,0,[25,11,1],E.rng(2),false);ok(caps===1&&cc[0]===47&&cc[8]===-1,'policy captures with 25 + 11 then the +1 on one piece');
 const cn=c.slice();cn[0]=11;ok(E.policyTurn(R,D,cn,0,[25,11],E.rng(2),false)===0&&cn[8]>=0,'without a +1, 25 + 11 cannot capture');
 // straight out of the centre with 25 then 3 onto a lone Green piece (the +1 is given up)
 {const cc2=Int8Array.from(Array(32).fill(-1));let qi=26;ok(E.SAFE[E.PATH[0][28]]&&E.plansPool(R,D,Int8Array.from(Array(32).fill(-1)),0,[25,3,1]).some(p=>p.pos[0]===28||p.pos.slice(0,8).includes(28)),'counting from the first square: out with the +1, then 25 and 3 land on the green square');const tq2=E.PATH[0][qi];ok(!E.SAFE[tq2],'square 26 of Red is not safe');cc2[8]=E.PATH[1].indexOf(tq2);
  const RF=Object.assign({},R,{force:0}),w2=Object.assign({},E.W,{cmb:2,nz:0}),cp2=E.policyTurn(RF,E.derive(RF),cc2,0,[25,1,1],E.rng(3),false,w2);ok(cp2===1&&cc2.slice(0,8).includes(26)&&cc2[8]===-1,'policy captures straight out of the centre: the +1 out, 25, then the other +1 (rule that every +1 must bring one out switched off): '+Array.from(cc2.slice(0,8)))}
 // a piece caught on its TIP square (end of its middle lane, going home) takes every piece of its colour on the board with it
 {const t=Int8Array.from(Array(32).fill(-1));const cell=E.PATH[1][E.TIP],ri=E.PATH[0].indexOf(cell);t[8]=E.TIP;t[9]=30;t[10]=50;t[11]=E.HOME;t[0]=ri-1;
  const sb=E.options(R,t,0,1).find(s=>s.to===ri);ok(sb&&[8,9,10].every(k=>sb.caps.includes(k))&&!sb.caps.includes(11),'caught on its TIP square: all of Green on the board go back, the one home stays');
  const t2=t.slice();t2[8]=7;const sb2=E.options(R,t2,0,1).find(s=>s.to===ri);ok(sb2&&sb2.caps.length===1,'on the same square going out: only that piece is captured');
  const t3=t.slice();for(let i=1;i<8;i++)t3[i]=E.HOME;const n=E.policyTurn(R,D,t3,0,[1],E.rng(4),false);ok(n===3&&t3[8]===-1&&t3[9]===-1&&t3[10]===-1&&t3[11]===E.HOME,'rollout play sends them all back too')}
 // plan scoring: the capture bonus counts only while it is still to be won
 const pb=E.plansPool(R,D,c,0,[25,11,1],true)[0],pn=E.plansPool(R,D,c,0,[25,11,1],false)[0];ok(pb.caps===1&&pb.h>pn.h,'capture plans score the bonus turn only when it is still available');}
// ---- +1 must bring a piece out, the middle lane opens only after a capture, opening accounts with two throwers ----
{const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1},H=E.HOME,G=E.GATE;
 const base=()=>{const b=Int8Array.from(Array(32).fill(H));for(let q=0;q<4;q++)b[q*8+7]=-1;return b};// one piece of each colour still in the centre
 // +1 must bring a piece out while any are in the centre
 {const b=base();b[0]=10;const o1=E.options(R,b,0,1,[25,1]),o25=E.options(R,b,0,25,[25,1]);
  ok(o1.length===1&&o1[0].from<0,'with a piece in the centre and 25+1 in hand, the +1 must bring it out (it cannot move a board piece)');
  ok(o25.some(s=>s.from===10)&&!o25.some(s=>s.from<0),'and the 25 stays free for the board piece');
  ok(E.options(R,b,0,3,[25,3,1]).some(s=>s.from===10),'other numbers still move board pieces freely');
  const pl=E.plansPool(R,D,b,0,[25,3,1]);ok(pl.length&&pl.every(p=>p.subs.some(s=>s.from<0&&s.u===1)),'every plan brings the piece out with the +1');
  ok(E.options(R,b,0,1,[25,25,1,1]).some(s=>s.from===10)&&E.options(R,b,0,25,[25,25,1,1]).some(s=>s.from===10),'25+1 twice with one piece in the centre: only one +1 is owed, so the other 25 and +1 may move board pieces');
  ok(E.plansPool(R,D,b,0,[25,25,1,1]).every(p=>p.ent),'but every plan still brings that piece out');
  const b2=b.slice();b2[7]=H;ok(E.options(R,b2,0,1,[25,1]).some(s=>s.from===10),'once the centre is empty the +1 is free');
  const RF=Object.assign({},R,{force:0});ok(E.options(RF,b,0,1,[25,1]).some(s=>s.from===10),'with the rule off the +1 can move a board piece');
  // the landing square is blocked: the +1 is free
  ok(E.entriesLeft(R,b,0,[25,1])===1&&E.entriesLeft(R,b,0,[25])===0,'one piece is owed per +1 (its own first square can never be blocked)');
  const m=b.slice();E.policyTurn(R,D,m,0,[25,3,1],E.rng(5),false);ok(m[7]>=0,'rollout play brings the piece out too: '+Array.from(m.slice(0,8)))}
 // middle lane shut until the side captures: pieces stop at the last green square
 {const b=base();b[0]=G-3;b[7]=H;
  ok(E.SAFE[E.PATH[0][G]]&&E.single(R,b,0,0,3,2)&&E.single(R,b,0,0,3,2).to===G,'with no capture yet a piece can reach the last green square before its middle lane');
  ok(!E.single(R,b,0,0,4,2),'but cannot go past it into the middle lane');
  ok(E.single(R,b,0,0,4,3).to===G+1,'once its side has captured it can');
  const s2=b.slice();s2[0]=G;ok(!E.options(R,s2,0,2,[2],2).length,'a piece on that green square waits there');
  const st={pos:b.slice(),c:0,chance:0,capUsed:false,cap:0,acc:0};ok(E.flagsOf(R,st)===2,'flags: no capture yet');st.cap=1;ok(E.flagsOf(R,st)===3,'flags: captured');
  ok(E.flagsOf(Object.assign({},R,{gate:0}),{c:0,cap:0,acc:0})&1,'with the rule off the middle lane is always open');
  const RT=Object.assign({},R,{teams:true});ok(E.flagsOf(RT,{c:2,cap:1,acc:0})&1,'with partners, either partner capturing opens it for both');
  const p=b.slice();E.policyTurn(R,D,p,0,[2],E.rng(1),false,undefined,2);ok(p[0]===G-1,'rollout play moves up to the gate');const p4=b.slice();E.policyTurn(R,D,p4,0,[4],E.rng(1),false,undefined,2);ok(p4[0]===-1,'and a 4 that cannot pass it fits nowhere, so the barrier sends the piece back');
  // a capture this throw opens it straight away
  const c=b.slice();c[0]=G-6;const tgt=E.PATH[0][G-2];c[8]=E.PATH[1].indexOf(tgt);
  if(c[8]>=0&&!E.SAFE[tgt]){const pl=E.plansPool(R,D,c,0,[3,1,4],true,2);ok(pl.some(x=>x.caps&&x.pos[0]>G),'after capturing with the +1, the rest of the throw can enter the middle lane')}
  ok(c[8]>=0&&!E.SAFE[tgt],'capture test square is usable');const pl2=E.plansPool(R,D,c,0,[3,1,4],true,2);ok(pl2.every(x=>x.caps||x.pos[0]<=G),'without a capture no plan goes past the gate')}
 // opening accounts: two throwers per side, each must bring a piece out before moving board pieces
 {const R2=Object.assign({},R,{tpt:2}),b=base();b[0]=20;b[1]=-1;
  ok((E.flagsOf(R2,{c:0,chance:1,cap:1,acc:1})&2)===0,'thrower 2 has not opened yet even though thrower 1 has');
  ok(E.flagsOf(R2,{c:0,chance:0,cap:1,acc:1})&2,'thrower 1 has');ok(E.flagsOf(R,{c:0,chance:1,cap:1,acc:0})&2,'with one thrower there is no account to open');
  ok(!E.options(R2,b,0,3,[3],1).length,'account not open: a 3 cannot move a piece on the board');
  const pl=E.plansPool(R2,D,b,0,[25,3,1],true,1);ok(pl.length&&pl.some(x=>x.pos[0]===23||x.subs.some(s=>s.from===25&&s.u===3)),'bringing a piece out opens it at once: the 3 can then move a board piece');
  ok(pl.every(x=>x.ent),'every plan brings a piece out');
  const st={pos:b.slice(),c:0,chance:1,capUsed:false,cap:1,acc:1};const a=E.afterPlan(R2,{pos:b,turn:0,chance:1,capUsed:false,cap:1,acc:1,hcaps:0},pl[0]);
  ok(a.st.acc&2,'after that throw thrower 2 of the side has an open account');
  const m=b.slice();E.policyTurn(R2,D,m,0,[3],E.rng(2),false,undefined,1);ok(m[0]===20,'rollout play cannot move board pieces either')}
 // the barrier: a number left over that fits nowhere only because of the barrier sends the side's board pieces back
 {const b=Int8Array.from(Array(32).fill(H));b[0]=50;b[1]=G;b[2]=-1;b[8]=30;const b3=b.slice();b3[0]=G-2;
  ok(E.doomed(R,b,0,[30],2),'no capture, a 30 with no +1 and both pieces too close to the green square: the barrier rule applies');
  ok(!E.doomed(R,b,0,[30],3),'once the side has captured it does not');
  ok(E.plansPool(R,D,b,0,[30,1],true,2).every(x=>!x.doom&&x.ent),'30 with its +1: the +1 brings the centre piece out and the 30 moves it, nothing left over, no barrier');
  ok(E.doomed(R,b3,0,[3],2)===true&&!E.doomed(R,b3,0,[2],2),'a 3 fits nowhere (barrier), a 2 fits on the first piece');
  const b2=b.slice();b2[0]=G-10;const bl=E.PATH[1].indexOf(E.PATH[0][G-10+7]);b2[8]=b2[9]=bl;b2[1]=H;
  ok(bl>=0&&!E.doomed(R,b2,0,[7],2),'a 7 stopped only by an opponent pair is just lost, nobody goes back');
  const pl=E.plansPool(R,D,b3,0,[14,2],true,2);ok(pl.length&&pl.every(x=>x.doom&&x.pos[0]===-1&&x.pos[1]===-1&&x.pos[2]===-1),'plans: after the 2, the 14 fits nowhere, so every plan ends with the board pieces back in the centre');
  const m=b3.slice();E.policyTurn(R,D,m,0,[14,2],E.rng(3),false,undefined,2);ok(m[0]===-1&&m[1]===-1,'rollout play applies it too: '+Array.from(m.slice(0,3)));
  const m2=b3.slice();E.policyTurn(R,D,m2,0,[14,2],E.rng(3),false,undefined,3);ok(m2[0]>=0,'and not once the side has captured')}
 // starting over: a colour with no pieces on the board loses its capture and its accounts
 {const R2=Object.assign({},R,{tpt:2}),b=Int8Array.from(Array(32).fill(H));b[0]=30;b[1]=H;b[8]=-1;b[9]=H;b[16]=40;b[24]=-1;
  const st={pos:b,c:0,chance:0,cap:15,acc:255};E.resetEmpty(R2,st);
  ok((st.cap&1)&&(st.cap&4)&&!(st.cap&2)&&!(st.cap&8),'Green and Black have nothing on the board (pieces home do not count): their captures reset, Red and Yellow keep theirs');
  ok((st.acc&3)===3&&(st.acc>>2&3)===0&&(st.acc>>4&3)===3&&(st.acc>>6&3)===0,'and their accounts close');
  const RT=Object.assign({},R2,{teams:true}),b2=b.slice();b2[24]=50;const st2={pos:b2,c:0,chance:0,cap:3,acc:255};E.resetEmpty(RT,st2);ok(st2.cap===3,'with partners the side keeps its capture while either partner has a piece on the board');
  // after a plan that captures Green's last piece on the board
  const c=Int8Array.from(Array(32).fill(H));c[0]=12;const tq=E.PATH[0][13];c[8]=E.PATH[1].indexOf(tq);c[9]=-1;
  ok(c[8]>=0&&!E.SAFE[tq],'reset test square is a plain square on both routes');{const pl=E.plansPool(R,D,c,0,[1],true,3)[0];const a=E.afterPlan(R,{pos:c,turn:0,chance:0,capUsed:false,cap:3,acc:255,hcaps:0},pl);
   ok(pl.caps===1&&!(a.st.cap&2)&&(a.st.cap&1),'capturing Green\'s only piece on the board takes away Green\'s capture')}}
 // whole games still finish with all the rules on
 {let n=0;for(let i=0;i<40;i++){const st={pos:Int8Array.from(Array(32).fill(-1)),c:0,chance:0,capUsed:false,cap:0,acc:0};const w=E.rollout(Object.assign({},R,{tpt:i%2+1}),D,st,E.rng(i+1));if(w>=0&&st.cap)n++}ok(n===40,'40 rollout games from the start finish, with captures recorded: '+n)}
}
