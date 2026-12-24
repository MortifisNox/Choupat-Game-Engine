const HOME=83,YEL=77,LAP=68,NP=8,TIP=75,GATE=71;
// GATE: the last green square before a colour's own middle lane. Until its side has captured a piece (R.gate), a piece
// cannot go past it into the middle lane; it waits there.
// TIP: the outermost square of a colour's own middle lane on the way home. A piece captured there sends every piece
// of its colour still on the board back to the centre (pieces already home stay home).
const cid=(a,c,r)=>(((a%4)+4)%4)*24+(c+1)*8+r;
const PATH=[];
for(let a=0;a<4;a++){const p=[];
  for(let r=0;r<8;r++)p.push(cid(a,0,r));
  for(let r=7;r>=0;r--)p.push(cid(a,1,r));
  for(let j=1;j<4;j++){for(let r=0;r<8;r++)p.push(cid(a+j,-1,r));p.push(cid(a+j,0,7));for(let r=7;r>=0;r--)p.push(cid(a+j,1,r));}
  for(let r=0;r<8;r++)p.push(cid(a,-1,r));
  for(let r=7;r>=0;r--)p.push(cid(a,0,r));
  PATH.push(p);}
const IDX=PATH.map(p=>{const m=new Int16Array(192).fill(-1);p.forEach((cell,i)=>{if(m[cell*2]<0)m[cell*2]=i;else m[cell*2+1]=i});return m});
const SAFE=new Uint8Array(96),YELC=new Uint8Array(96);
for(let a=0;a<4;a++){SAFE[cid(a,-1,4)]=1;SAFE[cid(a,1,4)]=1;YELC[cid(a,0,5)]=1}
function rng(seed){let s=seed%2147483647;if(s<=0)s+=2147483646;return()=>(s=s*16807%2147483647)/2147483647}
function drawThrow(D,r){const x=r();for(let k=0;k<D.cum.length;k++)if(x<D.cum[k])return k;return D.cum.length-1}
function poolOf(R,seq){const keep=seq.map(()=>true);let last=-1,run=0;
  seq.forEach((k,i)=>{if(R.again[k]){if(k===last)run++;else{last=k;run=1}if(run===3){keep[i]=keep[i-1]=keep[i-2]=false;last=-1;run=0}}else{last=-1;run=0}});
  const units=[];seq.forEach((k,i)=>{if(!keep[i])return;const v=R.vals[k];if(v>0)units.push(v);if(R.plus[k])units.push(1)});units.sort((a,b)=>b-a);
  return{units,keep,done:seq.length>0&&!R.again[seq[seq.length-1]]}}
function turnUnits(R,D,r){const seq=[];for(let g=0;g<60;g++){const k=drawThrow(D,r);seq.push(k);if(!R.again[k])break}return poolOf(R,seq).units}
function sums(units,out){out.fill(0);out[0]=1;for(const u of units)for(let d=out.length-1-u;d>=0;d--)if(out[d])out[d+u]=1}
const DCACHE=new Map();
// throw odds and reach tables depend only on the cowrie rules, so cache them
// entry rule (R.entry, on unless 0): the +1 (which only 11, 25 and 30 bring) is the pass that brings a piece out of the
// centre: it puts the piece on the first square of its middle lane (index 0) and is used up doing so; the 11, 25 or 30
// stays in hand for any piece. 7 and 14 carry no +1, so they cannot bring a piece out. (Rule off: any number brings a
// piece out, counting on from the first square.)
function isHigh(R,u){return R.entry===0||u===1}
function plusOf(R,u){if(u<=1)return false;for(let k=0;k<R.vals.length;k++)if(R.plus[k]&&R.vals[k]===u)return true;return false}
function hasPlus(R,u){return false}// coming out no longer gives up a +1 (the +1 itself brings the piece out)
// crazy rule (R.crazy1, on unless 0): a piece sent round another lap by 11, 25 or 30 loses that throw's +1 as well
const crazyPlus=(R,u)=>R.crazy1!==0&&plusOf(R,u);
// the numbers left after playing sub s (its number, and the +1 it gives up when it brings a piece out)
function spend(units,s){const us=units.slice();us.splice(us.indexOf(s.u),1);if(s.lose){const j=us.lastIndexOf(1);if(j>=0)us.splice(j,1)}return us}
const canSpend=(units,s)=>!s.lose||units.indexOf(1)>=0;
function derive(R){const key=JSON.stringify([R.vals,R.plus,R.again,R.pUp,R.entry!==0,R.cap1!==0,R.crazy1!==0,R.green1!==0,R.force!==0]);if(DCACHE.has(key))return DCACHE.get(key);const n=R.vals.length-1,P=[];const C=(n,k)=>{let x=1;for(let i=1;i<=k;i++)x=x*(n-k+i)/i;return x};
  for(let k=0;k<=n;k++)P.push(C(n,k)*R.pUp**k*(1-R.pUp)**(n-k));
  const cum=[];let s=0;P.forEach(p=>{s+=p;cum.push(s)});const D={P,cum};
  // HI[u]: u can bring a piece out of the centre; PL[u]: doing so gives up a +1
  const HI=new Uint8Array(128),PL=new Uint8Array(128),PLC=new Uint8Array(128);for(let u=1;u<128;u++){HI[u]=isHigh(R,u)?1:0;PL[u]=hasPlus(R,u)?1:0;PLC[u]=crazyPlus(R,u)?1:0}D.HI=HI;D.PL=PL;D.PLC=PLC;D.entry=R.entry!==0;D.cap1=R.cap1!==0;D.green1=R.green1!==0;D.force=D.entry&&R.force!==0;
  // REACH[d]: chance one turn's numbers can carry a piece on the board exactly d squares;
  // REACHC[d]: the same for a piece in the centre (its +1 puts it on the first square, index 0, and the other numbers count on d)
  // REACH1 / REACHC1: the same when the last step must be the +1 (only the +1 captures)
  const REACH=new Float32Array(128),REACHC=new Float32Array(128),REACH1=new Float32Array(128),REACHC1=new Float32Array(128),t=new Uint8Array(128),tc=new Uint8Array(128),tc1=new Uint8Array(128),r=rng(12345),NS=8000;
  for(let i=0;i<NS;i++){const u=turnUnits(R,D,r);sums(u,t);for(let d=1;d<128;d++)if(t[d])REACH[d]+=1/NS;
    const k1=u.lastIndexOf(1);if(k1>=0){const r1=u.slice();r1.splice(k1,1);sums(r1,t);for(let d=0;d+1<128;d++)if(t[d])REACH1[d+1]+=1/NS}
    tc.fill(0);tc1.fill(0);
    if(D.entry){const j1=u.lastIndexOf(1);if(j1>=0){const rest=u.slice();rest.splice(j1,1);sums(rest,t);for(let d=1;d<128;d++)if(t[d])tc[d]=1;
      const j2=rest.lastIndexOf(1);if(j2>=0){rest.splice(j2,1);sums(rest,t);for(let d=0;d+1<128;d++)if(t[d])tc1[d+1]=1}}}
    else for(let j=0;j<u.length;j++){const h=u[j];if(!HI[h]||(j&&u[j-1]===h))continue;const s={u:h,lose:PL[h]};if(!canSpend(u,s))continue;
      const rest=spend(u,s);sums(rest,t);for(let d=0;d+h<128;d++)if(t[d])tc[d+h]=1;
      const j1=rest.lastIndexOf(1);if(j1>=0){rest.splice(j1,1);sums(rest,t);for(let d=0;d+h+1<128;d++)if(t[d])tc1[d+h+1]=1}}
    for(let d=1;d<128;d++){if(tc[d])REACHC[d]+=1/NS;if(tc1[d])REACHC1[d]+=1/NS}}
  // RH / RHC: the tables hit odds use (a hit needs the +1 as its last step when that rule is on)
  D.REACH=REACH;D.REACHC=REACHC;D.RH=D.cap1?REACH1:REACH;D.RHC=D.cap1?REACHC1:REACHC;DCACHE.set(key,D);return D}
const teamOf=(R,c)=>R.teams?c%2:c;
const enemy=(R,a,b)=>teamOf(R,a)!==teamOf(R,b);
// f (optional, default 3): bit 1 the side has captured, so the middle lane is open; bit 2 the thrower's account is open
// (two throwers per side: a thrower cannot move pieces on the board until they have brought one out themselves)
function single(R,pos,c,i,u,f){const p=pos[c*NP+i];if(p===HOME)return null;let np,lose=0;if(f===undefined)f=3;
  if(p<0){if(!isHigh(R,u))return null;np=R.entry===0?Math.min(u,HOME-1):0;if(!(f&1)&&np>GATE)return null}
  else{if(!(f&2))return null;np=p+u;if(!(f&1)&&p<=GATE&&np>GATE)return null;if(np>HOME){if(p>YEL)return null;while(np>HOME)np-=LAP;if(crazyPlus(R,u))lose=1}}
  let caps=[];
  if(np<HOME){const cell=PATH[c][np];for(let q=0;q<4;q++){if(!R.active[q]||!enemy(R,c,q))continue;
    for(let j=0;j<NP;j++){const qp=pos[q*NP+j];if(qp>=0&&qp<HOME&&PATH[q][qp]===cell)caps.push(q*NP+j)}}
    if(caps.length%2===0&&caps.length)return null;if(SAFE[cell]){if(caps.length&&R.green1!==0)return null;caps=[]}else if(caps.length&&R.cap1!==0&&u!==1)return null;if(caps.length)caps=wipe(pos,caps)}
  return{k:c*NP+i,from:p,to:np,caps,u,lose}}
// every distinct move of colour c with number u (units: the numbers in hand, to check a +1 is there to give up)
function options(R,pos,c,u,units,f){const out=[],seen=[],m=units?entriesLeft(R,pos,c,units):0;
  for(let i=0;i<NP;i++){const p=pos[c*NP+i];if(seen.includes(p))continue;seen.push(p);const s=single(R,pos,c,i,u,f);if(s&&(!units||allowed(R,pos,c,units,s,m)))out.push(s)}return out}
// +1 must bring a piece out (R.force): while colour c has pieces in the centre, every +1 has to pay for bringing one out
// whenever it can. entriesLeft: how many can still come out with the numbers in hand (one per +1)
function entriesLeft(R,pos,c,units){if(R.entry===0||R.force===0)return 0;let cen=0,ci=-1;for(let i=0;i<NP;i++)if(pos[c*NP+i]<0){cen++;ci=i}if(!cen)return 0;
  let ones=0;for(const u of units)if(u===1)ones++;return ones&&single(R,pos,c,ci,1)?Math.min(cen,ones):0}
// may sub s be played with these numbers? (a +1 to give up is there, and it does not spend a +1 or high number a piece must come out with)
function allowed(R,pos,c,units,s,m){if(!canSpend(units,s))return false;if(s.from<0)return true;if(m===undefined)m=entriesLeft(R,pos,c,units);if(!m)return true;
  const p=Array.from(pos);applySub(p,s);return entriesLeft(R,p,c,spend(units,s))>=m}
// the flags single() takes, for the side to move in state st (st.cap: sides that have captured, by team; st.acc: open accounts, bit c*2+throw)
function flagsOf(R,st){const c=st.c;let f=0;if(R.gate===0||(st.cap>>teamOf(R,c)&1))f|=1;if(R.acct===0||R.tpt!==2||(st.acc>>(c*2+(st.chance|0))&1))f|=2;return f}
const flagsAfter=(f,s)=>f|(s.caps.length?1:0)|(s.from<0?2:0);
// barrier rule: at the end of a throw, while the side has not captured, a number left over that fits nowhere only because
// the pieces cannot pass the last green square sends every piece of that colour on the board back to the centre.
// (A number stopped for any other reason, like an opponent's stack, is just wasted.) left: the numbers not played
function doomed(R,pos,c,left,f){if(f&1||R.gate===0||!left.length)return false;let on=false;for(let i=0;i<NP;i++){const p=pos[c*NP+i];if(p>=0&&p<HOME)on=true}if(!on)return false;
  for(const u of uniq(left)){if(options(R,pos,c,u,left,f).length)continue;if(options(R,pos,c,u,left,f|1).length)return true}return false}
function doom(pos,c){let n=0;for(let i=0;i<NP;i++){const k=c*NP+i;if(pos[k]>=0&&pos[k]<HOME){pos[k]=-1;n++}}return n}
// after a throw: a capture opens the middle lane for the side, bringing a piece out opens the thrower's account
function markTurn(R,st,caps,entered){if(caps)st.cap=(st.cap|0)|1<<teamOf(R,st.c);if(entered)st.acc=(st.acc|0)|1<<(st.c*2+(st.chance|0))}
// a colour with no pieces left on the board (all back in the centre; pieces home do not count) has to open its accounts
// again, and a side with none on the board has to capture again before its middle lane opens
function resetEmpty(R,st){const pos=st.pos;let on=0;
  for(let q=0;q<4;q++){if(!R.active[q])continue;let any=false;for(let j=q*NP;j<q*NP+NP;j++){const p=pos[j];if(p>=0&&p<HOME){any=true;break}}
    if(any)on|=1<<teamOf(R,q);else st.acc=(st.acc|0)&~(3<<(q*2))}
  for(let q=0;q<4;q++)if(R.active[q]&&!(on>>teamOf(R,q)&1))st.cap=(st.cap|0)&~(1<<teamOf(R,q))}
// captured pieces k: if one of them was on its TIP square, all its colour's pieces on the board go too
function wipe(pos,caps){const out=caps.slice();for(const k of caps){if(pos[k]!==TIP)continue;const q=(k/NP)|0;
  for(let j=q*NP;j<q*NP+NP;j++)if(pos[j]>=0&&pos[j]<HOME&&!out.includes(j))out.push(j)}return out}
function applySub(pos,s){pos[s.k]=s.to;for(const k of s.caps)pos[k]=-1}
// chance each square gets hit on the next enemy turns, worked out lazily per square (only squares a move looks at);
// each enemy piece that could reach the square is an independent chance: 1-(1-p1)(1-p2)...
function hitMap(R,D,pos,c){return{R,D,pos,c,v:new Float32Array(96).fill(-1)}}
function hget(H,cell){let x=H.v[cell];if(x>=0)return x;x=0;
  if(!SAFE[cell]){const{R,D,pos,c}=H;
    for(let q=0;q<4;q++){if(!R.active[q]||!enemy(R,c,q))continue;const a=IDX[q][cell*2],b=IDX[q][cell*2+1];if(a<0)continue;let centre=false;
      for(let j=0;j<NP;j++){const qp=pos[q*NP+j];if(qp===HOME)continue;if(qp<0){centre=true;continue}
        if(a>qp){const pr=D.RH[a-qp];if(pr>.002)x+=pr-x*pr}if(b>qp){const pr=D.RH[b-qp];if(pr>.002)x+=pr-x*pr}}
      if(centre){if(a>=1){const pr=D.RHC[a];if(pr>.002)x+=pr-x*pr}if(b>=1){const pr=D.RHC[b];if(pr>.002)x+=pr-x*pr}}}}
  return H.v[cell]=x}
// pieces of c's side on a cell; an even stack (2, 4, ...) cannot be landed on, so it cannot be hit
function teamAt(R,pos,c,cell){let n=0;for(let q=0;q<4;q++){if(!R.active[q]||enemy(R,c,q))continue;
  for(let j=0;j<NP;j++){const qp=pos[q*NP+j];if(qp>=0&&qp<HOME&&PATH[q][qp]===cell)n++}}return n}
function risk(hm,c,p,n){if(p<7||p>75||p>=HOME)return 0;if(n>0&&n%2===0)return 0;return hget(hm,PATH[c][p])}
// plan scoring uses the same tuned weights as the rollout policy (W, below)
let PW;// the weights for the kind of game being planned (set by plansPool)
const worth=p=>p*PW.a+PW.t;
const worthAt=(pos,c,p)=>{if(p!==TIP)return worth(p);let v=0;for(let j=c*NP;j<c*NP+NP;j++){const x=pos[j];if(x>=0&&x<HOME)v+=worth(x)}return Math.max(v,worth(p))};
function pv(hm,c,p,n){if(p<0)return PW.vc;if(p===HOME)return PW.vh;return p*PW.a-risk(hm,c,p,n)*PW.rk*worthAt(hm.pos,c,p)}
// bonus: the capture bonus turn is still to be won this turn
function scoreSub(R,hm,c,s,pos,bonus,shut){const on=p=>p>=0&&p<HOME,nf=on(s.from)?teamAt(R,pos,c,PATH[c][s.from]):0,nt=on(s.to)?teamAt(R,pos,c,PATH[c][s.to])+1:0;
  let v=pv(hm,c,s.to,nt)-pv(hm,c,s.from,nf);
  if(nf>1)v+=(nf-1)*(risk(hm,c,s.from,nf)-risk(hm,c,s.from,nf-1))*PW.rk*worth(s.from);
  if(nt>1)v+=(nt-1)*(risk(hm,c,s.to,nt-1)-risk(hm,c,s.to,nt))*PW.rk*worth(s.to);
  if(s.caps.length){for(const k of s.caps)v+=worth(pos[k])*PW.cw;if(bonus)v+=PW.cb;if(shut)v+=PW.cg||0}return v}
const uniq=a=>a.filter((x,i)=>a.indexOf(x)===i);
// ---- fast rollout core: square occupancy is kept per colour, so no move scans all 32 pieces ----
// policy weights (tuned by self-play): a per square of progress, vc a piece in the centre, vh a piece home,
// t extra cost of losing a piece, rk risk scale, cb the capture bonus turn, cw capture scale, nz noise,
// cg extra for a first capture while the middle lane is still shut (it opens the way home),
// cmb look for captures that need two or more numbers on one piece (2: also straight out of the centre), cz weight on hits from crazy laps
// one set per kind of game (2 players, 3-4 each for themselves, partners)
const WM={duo:{a:.28,vc:-6,vh:47,t:10,rk:.286,cb:20,cw:1,nz:.3,cmb:2,cz:.5,cg:20},ffa:{a:.35,vc:-3,vh:47,t:10,rk:.4,cb:20,cw:1,nz:.3,cmb:2,cg:20},team:{a:.35,vc:-6,vh:47,t:10,rk:.4,cb:20,cw:1,nz:.3,cmb:2,cg:20}};
const W=WM.duo,wOf=R=>WM[evalMode(R)]||W;
const HV=new Float32Array(96),HS=new Int32Array(96);let HST=0,TOT=0,LEFT=0;
let gD,gPos,gOcc,gC,gW,gEns,gTms,gP,gCU,gHI,gPL,gPLC,gC1,gG1,gF;// the turn being played
// gGate: the middle lane is open (the side has captured, maybe this turn); gL0: the thrower's account was shut at the start; gEnt: a piece came out this turn
let gGate=true,gL0=false,gEnt=false,LEFTUS=null;// LEFTUS: numbers left unplayed by the turn just played
// a centre piece coming out with u must give up a +1: is one left? (us is sorted high to low)
// does moving p by u give up a +1? (coming out of the centre, or going crazy, with 11, 25 or 30)
const loses=(p,u)=>p>=0&&p+u>HOME&&gPLC[u];
const noOne=(p,u,us,n)=>loses(p,u)&&(n<2||us[n-1]!==1);
let CZ=0;// weight on hits from an enemy piece running a crazy lap (it gives up a lap to do it)
function hitF(cell){if(HS[cell]===HST)return HV[cell];let x=0;
  if(!SAFE[cell]){const pos=gPos,RE=gD.RH,RC=gD.RHC;
    for(let e=0;e<gEns.length;e++){const q=gEns[e],a=IDX[q][cell*2],b=IDX[q][cell*2+1];if(a<0)continue;let centre=false;
      for(let j=q*NP,J=j+NP;j<J;j++){const qp=pos[j];if(qp===HOME)continue;if(qp<0){centre=true;continue}
        if(a>qp){const pr=RE[a-qp];if(pr>.002)x+=pr-x*pr}if(b>qp){const pr=RE[b-qp];if(pr>.002)x+=pr-x*pr}
        if(CZ&&qp<=YEL&&a>15){const dd=a+LAP-qp;if(dd<128&&qp+dd>HOME){const pr=RE[dd]*CZ;if(pr>.002)x+=pr-x*pr}}}
      if(centre){if(a>=1){const pr=RC[a];if(pr>.002)x+=pr-x*pr}if(b>=1){const pr=RC[b];if(pr>.002)x+=pr-x*pr}}}}
  HS[cell]=HST;HV[cell]=x;return x}
function sides(R){const ens=[],tms=[];for(let c=0;c<4;c++){ens.push([]);tms.push([]);for(let q=0;q<4;q++)if(R.active[q])(enemy(R,c,q)?ens:tms)[c].push(q)}return{ens,tms}}
function ownAt(cell){let m=0;for(let e=0;e<gTms.length;e++)m+=gOcc[gTms[e]*96+cell];return m}
function enAt(cell){let m=0;for(let e=0;e<gEns.length;e++)m+=gOcc[gEns[e]*96+cell];return m}
function rskF(p,m){return p<7||p>75||(m>0&&!(m&1))?0:hitF(gP[p])*gW.rk}
function worF(p){return p*gW.a+gW.t}
function worTip(){let v=0;for(let j=gC*NP,J=j+NP;j<J;j++){const x=gPos[j];if(x>=0&&x<HOME)v+=worF(x)}return Math.max(v,worF(TIP))}
function pvF(p,m){return p<0?gW.vc:p===HOME?gW.vh:p*gW.a-rskF(p,m)*(p===TIP?worTip():worF(p))}
function capVal(cell){let v=0;for(let e=0;e<gEns.length;e++){const q=gEns[e];let vq=0,tip=false;for(let j=q*NP,J=j+NP;j<J;j++){const qp=gPos[j];if(qp>=0&&qp<HOME&&PATH[q][qp]===cell){vq+=worF(qp);if(qp===TIP)tip=true}}
    if(tip){vq=0;for(let j=q*NP,J=j+NP;j<J;j++){const qp=gPos[j];if(qp>=0&&qp<HOME)vq+=worF(qp)}}v+=vq}return v}
function stepTo(p,u){if(p===HOME)return-9;if(p<0){if(!gHI[u])return-9;const q=gD.entry?0:Math.min(u,HOME-1);return!gGate&&q>GATE?-9:q}if(gL0&&!gEnt)return-9;let np=p+u;if(!gGate&&p<=GATE&&np>GATE)return-9;if(np>HOME){if(p>YEL)return-9;while(np>HOME)np-=LAP}return np}
// heuristic gain of moving a piece p -> np (ec: enemies captured there, bonus: the capture bonus is still to come)
function moveVal(p,np,ec,bonus){return fromVal(p)+toVal(np,ec,bonus)}
// the part of a move's value that depends only on the square it leaves / only on the square it reaches
function fromVal(p){const nf=p>=0&&p<HOME?ownAt(gP[p]):0;let v=-pvF(p,nf);if(nf>1)v+=(nf-1)*(rskF(p,nf)-rskF(p,nf-1))*worF(p);return v}
function toVal(np,ec,bonus){const nt=np<HOME?ownAt(gP[np])+1:0;let v=pvF(np,nt);
  if(nt>1)v+=(nt-1)*(rskF(np,nt-1)-rskF(np,nt))*worF(np);
  if(ec)v+=capVal(gP[np])*gW.cw+(bonus?gW.cb:0)+(gGate?0:gW.cg||0);return v}
// legal landing with number u: returns enemies captured (0 if none or safe), or -1 if blocked by an even enemy stack
// (green squares block too, but never capture) or, when only the +1 captures, by an odd stack the number u is not the +1 for
function landing(np,u){if(np>=HOME)return 0;const cell=gP[np],e=enAt(cell);if(e&&!(e&1))return-1;if(SAFE[cell])return e&&gG1?-1:0;if(e&&gC1&&u!==1)return-1;return e}
function doMove(k,np){const p=gPos[k],c=gC;let caps=0;if(p>=0&&p<HOME)gOcc[c*96+gP[p]]--;else if(p<0)gEnt=true;gPos[k]=np;
  if(np<HOME){const cell=gP[np];gOcc[c*96+cell]++;if(!SAFE[cell]&&enAt(cell)&1)
    for(let e=0;e<gEns.length;e++){const q=gEns[e];let tip=false;for(let j=q*NP,J=j+NP;j<J;j++){const qp=gPos[j];if(qp>=0&&qp<HOME&&PATH[q][qp]===cell){if(qp===TIP)tip=true;gPos[j]=-1;gOcc[q*96+cell]--;caps++}}
      // caught on its TIP square: every other piece of that colour on the board goes back too
      if(tip)for(let j=q*NP,J=j+NP;j<J;j++){const qp=gPos[j];if(qp>=0&&qp<HOME){gOcc[q*96+PATH[q][qp]]--;gPos[j]=-1;caps++}}}}
  if(caps)gGate=true;return caps}
// +1 must bring a piece out, in rollouts: packed counts for the numbers us (bits 0-7 pieces that must still come out,
// 8-15 +1s, 24-31 pieces in the centre); 0 when nothing is owed
function fState(us){if(!gF)return 0;let cen=0;for(let j=gC*NP,J=j+NP;j<J;j++)if(gPos[j]<0)cen++;if(!cen)return 0;let o=0;
  for(let i=0;i<us.length;i++)if(us[i]===1)o++;const m=Math.min(cen,o);return m?m|o<<8|cen<<24:0}
// would moving a board piece p by u leave fewer pieces able to come out than are owed?
function forbid(F,p,u){if(!F||p<0)return false;const o=(F>>8&255)-(u===1?1:0)-(loses(p,u)?1:0);return Math.min(F>>>24,o)<(F&255)}
function greedyCore(us,r,caps){let n=us.length,tot=0;const base=gC*NP,pos=gPos,nz=gW.nz;
  for(;;){let bs=-1e9,bv=0,bk=-1,bnp=0,bui=0;const bonus=!caps&&!gCU,F=fState(us);
    for(let k=base;k<base+NP;k++){const p=pos[k];if(p===HOME)continue;let dup=false;for(let j=base;j<k;j++)if(pos[j]===p){dup=true;break}if(dup)continue;
      let fv=0,fs=false;
      for(let ui=0;ui<n;ui++){const u=us[ui];if(ui&&us[ui-1]===u)continue;
        const np=stepTo(p,u);if(np<0||noOne(p,u,us,n)||forbid(F,p,u))continue;const ec=landing(np,u);if(ec<0)continue;if(!fs){fv=fromVal(p);fs=true}
        const v=fv+toVal(np,ec,bonus),x=v+r()*nz;if(x>bs){bs=x;bv=v;bk=k;bnp=np;bui=ui}}}
    if(bk<0)break;const lose=loses(pos[bk],us[bui]);caps+=doMove(bk,bnp);tot+=bv;us.splice(bui,1);n--;if(lose){us.pop();n--}}
  TOT=tot;LEFT=n;LEFTUS=us;return caps}
// best capture that needs two or more numbers on one piece (no crazy laps); every stop on the way must be legal.
// MS[d]: a set of 2+ numbers adding to d (a centre piece counts from the first square, index 0)
const MS=new Int16Array(512),MSUM=new Int16Array(128),MBITS=new Int8Array(128);
function findCombo(us){const n=Math.min(us.length,7),base=gC*NP;let tot=0;for(let b=0;b<n;b++)tot+=us[b];
  MS.fill(0,0,tot+1);
  for(let m=1;m<(1<<n);m++){const lb=31-Math.clz32(m&-m),pm=m&(m-1);MSUM[m]=MSUM[pm]+us[lb];MBITS[m]=MBITS[pm]+1;if(MBITS[m]<2)continue;if(gC1&&us[31-Math.clz32(m)]!==1)continue;const d=MSUM[m];
    if(!MS[d]||MBITS[m]<MBITS[MS[d]])MS[d]=m}
  let best=0,bk=-1,bm=0,bl=null;
  for(let k=base;k<base+NP;k++){const p=gPos[k];if(p===HOME)continue;let dup=false;for(let j=base;j<k;j++)if(gPos[j]===p){dup=true;break}if(dup)continue;
    if(p<0&&gD.entry){if(gW.cmb<2)continue;const c=comboOut(us,n);if(c&&c.v>best){best=c.v;bk=k;bm=c.m;bl=c}continue}
    if(p>=0&&gL0&&!gEnt)continue;
    const p0=p<0?0:p,lo=p<0?7:p+1,hi=Math.min(p0+tot,!gGate&&p<=GATE?GATE:82);
    for(let q=lo;q<=hi;q++){const cell=gP[q];if(SAFE[cell])continue;const e=enAt(cell);if(!(e&1))continue;const m=MS[q-p0];if(!m)continue;
      const v=capVal(cell);if(v>best&&pathOk(p,m,us)){best=v;bk=k;bm=m;bl=null}}}
  return bk<0?null:bl?{k:bk,order:bl.order,lose:bl.lose}:{k:bk,order:comboOrder(bm,us)}}
// a capture right out of the centre with 2+ numbers: the +1 brings the piece out onto the first square, the rest count on
function comboOut(us,n){let best=null;const lose=false;
  for(let m=1;m<(1<<n);m++){if(MBITS[m]<2)continue;let f=-1,ones=0;for(let b=0;b<n;b++)if(m>>b&1&&us[b]===1){ones++;if(f<0)f=b}if(f<0)continue;
    const q=MSUM[m]-1;if(q<1||q>82)continue;const cell=gP[q];if(SAFE[cell]||(!gGate&&q>GATE))continue;const e=enAt(cell);if(!(e&1))continue;
    const order=[1];for(let b=0;b<n;b++)if(m>>b&1&&us[b]!==1)order.push(us[b]);for(let i=1;i<ones;i++)order.push(1);
    let p=-1,ok=true;if(gC1&&order[order.length-1]!==1)continue;for(let t=0;t<order.length-1;t++){p=stepTo(p,order[t]);if(p<0||landing(p,order[t])<0){ok=false;break}}if(!ok)continue;
    const v=capVal(cell);if(!best||v>best.v)best={v,m,order,lose}}
  return best}
function comboOrder(m,us){const o=[];for(let b=0;b<7;b++)if(m>>b&1)o.push(us[b]);return o}
function pathOk(p,m,us){const o=comboOrder(m,us);let q=p;for(let t=0;t<o.length-1;t++){q=stepTo(q,o[t]);if(q<0||landing(q,o[t])<0)return false}return true}
// must-use rule in rollouts: when greedy leaves numbers unplayed, search (within a budget) for a way to play more of them,
// keeping the best-scoring plan among those that use the most numbers
const P0=new Int8Array(32),O0=new Int8Array(384),SB=[],OB=[],SEQK=new Int8Array(16),SEQN=new Int8Array(16),BK=new Int8Array(16),BN=new Int8Array(16);let BU=-1,BV=0,BL=0,NODES=0,U0=0,BUS=null;// BU: most numbers used up (a +1 given up counts as used)
for(let d=0;d<16;d++){SB.push(new Int8Array(32));OB.push(new Int8Array(384))}
function dfsUse(us,d,v,caps){if(++NODES>600||d>14)return;const base=gC*NP,pos=gPos,F=fState(us),g0=gGate,e0=gEnt;let any=false;
  for(let ui=0;ui<us.length;ui++){const u=us[ui];if(ui&&us[ui-1]===u)continue;
    for(let k=base;k<base+NP;k++){const p=pos[k];if(p===HOME)continue;let dup=false;for(let j=base;j<k;j++)if(pos[j]===p){dup=true;break}if(dup)continue;
      const np=stepTo(p,u);if(np<0||noOne(p,u,us,us.length)||forbid(F,p,u))continue;const ec=landing(np,u);if(ec<0)continue;any=true;
      const mv=moveVal(p,np,ec,!caps&&!gCU),lose=loses(p,u);SB[d].set(pos);OB[d].set(gOcc);const cp=doMove(k,np);SEQK[d]=k;SEQN[d]=np;
      const rest=us.slice();rest.splice(ui,1);if(lose)rest.pop();dfsUse(rest,d+1,v+mv,caps+cp);pos.set(SB[d]);gOcc.set(OB[d]);gGate=g0;gEnt=e0;if(NODES>600)return}}
  if(!any){const n=U0-us.length;if(n>BU||(n===BU&&v>BV)){BU=n;BV=v;BL=d;BUS=us.slice();BK.set(SEQK.subarray(0,d));BN.set(SEQN.subarray(0,d))}}}
// is there any way to use up `need` or more numbers? (cheap: stops at the first one found)
function dfsMore(us,d,need){if(U0-us.length>=need)return true;if(++NODES>4000||d>14)return false;const base=gC*NP,pos=gPos,F=fState(us),g0=gGate,e0=gEnt;
  for(let ui=0;ui<us.length;ui++){const u=us[ui];if(ui&&us[ui-1]===u)continue;
    for(let k=base;k<base+NP;k++){const p=pos[k];if(p===HOME)continue;let dup=false;for(let j=base;j<k;j++)if(pos[j]===p){dup=true;break}if(dup)continue;
      const np=stepTo(p,u);if(np<0||noOne(p,u,us,us.length)||forbid(F,p,u)||landing(np,u)<0)continue;const lose=loses(p,u);SB[d].set(pos);OB[d].set(gOcc);doMove(k,np);
      const rest=us.slice();rest.splice(ui,1);if(lose)rest.pop();const ok=dfsMore(rest,d+1,need);pos.set(SB[d]);gOcc.set(OB[d]);gGate=g0;gEnt=e0;if(ok)return true;if(NODES>4000)return false}}
  return false}
function mustFix(us0,pos0,occ0,used,caps,g0){if(used>=us0.length)return caps;
  const pos=gPos,occ=gOcc,posG=pos.slice(),occG=occ.slice(),gG=gGate,eG=gEnt,back=()=>{pos.set(posG);occ.set(occG);gGate=gG;gEnt=eG;return caps};
  pos.set(pos0);occ.set(occ0);gGate=g0;gEnt=false;NODES=0;U0=us0.length;
  if(!dfsMore(us0,0,used+1))return back();
  BU=-1;BV=-1e9;NODES=0;dfsUse(us0,0,0,0);
  if(BU<=used)return back();
  let c2=0;for(let t=0;t<BL;t++)c2+=doMove(BK[t],BN[t]);LEFTUS=BUS;return c2}
// one turn of the rollout policy; when a multi-number capture exists, both ways of playing the turn are scored and the better kept
// f: the flags single() takes (default 3, all open). Afterwards gEnt tells whether a piece came out.
function greedyFast(R,D,pos,occ,c,us,r,w,ens,tms,capUsed,f){HST++;gD=D;gPos=pos;gOcc=occ;gC=c;gW=w;gEns=ens;gTms=tms;gP=PATH[c];gCU=capUsed;gHI=D.HI;gPL=D.PL;gPLC=D.PLC;gC1=D.cap1;gG1=D.green1;gF=D.force;CZ=w.cz||0;
  if(f===undefined)f=3;gGate=!!(f&1);gL0=!(f&2);gEnt=false;
  let caps;
  if(R.must!==0&&us.length>1){const us0=us.slice(),n0=us.length,g0=gGate;P0.set(pos);O0.set(occ);caps=greedyTurn(us,r,capUsed);
    if(LEFT)caps=mustFix(us0,P0,O0,n0-LEFT,caps,g0)}
  else caps=greedyTurn(us,r,capUsed);
  if(!gGate&&R.gate!==0)doomF();return caps}
// the barrier rule in rollouts (see doomed): a number left over that some board piece could play if the middle lane were open
function doomF(){const us=LEFTUS;if(!us||!us.length)return;const base=gC*NP;let on=false;for(let k=base;k<base+NP;k++){const p=gPos[k];if(p>=0&&p<HOME){on=true;break}}if(!on)return;
  let hit=false;gGate=true;const F=fState(us);
  for(let ui=0;ui<us.length&&!hit;ui++){const u=us[ui];if(ui&&us[ui-1]===u)continue;
    for(let k=base;k<base+NP;k++){const p=gPos[k];if(p<0||p>=HOME||p>GATE||p+u<=GATE)continue;const np=stepTo(p,u);if(np<0||noOne(p,u,us,us.length)||forbid(F,p,u)||landing(np,u)<0)continue;hit=true;break}}
  gGate=false;if(!hit)return;
  for(let k=base;k<base+NP;k++){const p=gPos[k];if(p>=0&&p<HOME){gOcc[gC*96+gP[p]]--;gPos[k]=-1}}}
function greedyTurn(us,r,capUsed){const pos=gPos,occ=gOcc,w=gW;
  const cb=w.cmb&&us.length>1&&!fState(us)?findCombo(us):null;if(!cb)return greedyCore(us,r,0);
  const pos0=pos.slice(),occ0=occ.slice(),us0=us.slice(),g0=gGate,e0=gEnt;let tB=0,capsB=0;
  for(const u of cb.order){const p=pos[cb.k],np=stepTo(p,u),ec=landing(np,u);tB+=moveVal(p,np,ec,!capsB&&!capUsed);capsB+=doMove(cb.k,np);us.splice(us.indexOf(u),1)}
  if(cb.lose)us.splice(us.lastIndexOf(1),1);
  capsB=greedyCore(us,r,capsB);tB+=TOT;const leftB=LEFT,usB=LEFTUS,posB=pos.slice(),occB=occ.slice(),gB=gGate,eB=gEnt;
  pos.set(pos0);occ.set(occ0);gGate=g0;gEnt=e0;const capsA=greedyCore(us0,r,0);if(TOT>=tB)return capsA;
  pos.set(posB);occ.set(occB);gGate=gB;gEnt=eB;LEFT=leftB;LEFTUS=usB;return capsB}
function nextTurn(R,c){for(let i=1;i<=4;i++){const q=(c+i)%4;if(R.active[q])return q}return c}
function endTurn(R,st,caps){if(caps&&!st.capUsed){st.capUsed=true;return}st.capUsed=false;if(R.tpt===2&&!st.chance){st.chance=1;return}st.chance=0;st.c=nextTurn(R,st.c)}
function teamDone(R,pos,c){for(let q=0;q<4;q++){if(!R.active[q]||teamOf(R,q)!==teamOf(R,c))continue;for(let j=0;j<NP;j++)if(pos[q*NP+j]!==HOME)return false}return true}
// one turn of the rollout policy on pos (used by tests and tuning)
function policyTurn(R,D,pos,c,units,r,capUsed,w,f){const occ=new Int8Array(384),{ens,tms}=sides(R);
  for(let k=0;k<32;k++){const p=pos[k];if(p>=0&&p<HOME)occ[(k>>3)*96+PATH[k>>3][p]]++}
  return greedyFast(R,D,pos,occ,c,units.slice().sort((x,y)=>y-x),r,w||wOf(R),ens[c],tms[c],capUsed,f)}
// one policy turn for the side to move in st, keeping st.cap / st.acc up to date (then call endTurn)
function playTurn(R,D,st,units,r,w){const caps=policyTurn(R,D,st.pos,st.c,units,r,st.capUsed,w,flagsOf(R,st));markTurn(R,st,caps,gEnt);resetEmpty(R,st);return caps}
// play a game out from st with every side using the fast greedy policy (ws: optional weights per colour).
// r draws the throws and rp the policy's tie-breaking noise: kept apart so every plan sees exactly the same throws
function rollout(R,D,st,r,ws,rp){rp=rp||r;const pos=st.pos,occ=new Int8Array(384),{ens,tms}=sides(R);
  for(let k=0;k<32;k++){const p=pos[k];if(p>=0&&p<HOME)occ[(k>>3)*96+PATH[k>>3][p]]++}
  for(let t=0;t<8000;t++){const c=st.c;const caps=greedyFast(R,D,pos,occ,c,turnUnits(R,D,r),rp,ws?ws[c]:wOf(R),ens[c],tms[c],st.capUsed,flagsOf(R,st));markTurn(R,st,caps,gEnt);resetEmpty(R,st);if(teamDone(R,pos,c))return teamOf(R,c);endTurn(R,st,caps)}
  let bt=-1,bp=-1e9;for(let q=0;q<4;q++){if(!R.active[q])continue;let s=0;for(let j=0;j<NP;j++)s+=pos[q*NP+j];if(s>bp){bp=s;bt=teamOf(R,q)}}return bt}
// ---- position evaluation: chance each side wins, from features learned by self-play ----
// per colour: [distance still to run (centre = 84), pieces home, pieces in the centre, expected squares lost to hits,
// turns until it moves (0 = next), the longest single run left]
function evalFeats(R,D,pos,c){const out=[];for(let q=0;q<4;q++){if(!R.active[q]){out.push(null);continue}const H=hitMap(R,D,pos,q);let dist=0,home=0,cen=0,rk=0,maxd=0;
  for(let j=0;j<NP;j++){const p=pos[q*NP+j];if(p===HOME){home++;continue}if(p<0){cen++;dist+=84;maxd=84;continue}const d=HOME-p;dist+=d;if(d>maxd)maxd=d;
    if(p>=7&&p<=75){let w=p+1;if(p===TIP)for(let i=0;i<NP;i++){const x=pos[q*NP+i];if(x>=0&&x<HOME&&i!==j)w+=x+1}rk+=risk(H,q,p,teamAt(R,pos,q,PATH[q][p]))*w}}
  let ord=0;for(let x=c;x!==q;x=(x+1)%4)if(R.active[x])ord++;out.push([dist,home,cen,rk,ord,maxd])}return out}
// weights per kind of game (fitted by softmax regression on self-play positions: node tools/fit.js mode=duo|ffa|team)
const EVW={duo:[0.217,-0.2081,0.0167,-0.0167,-0.174,0.2313,0.1044,-0.5522,-0.0439,0.2366,0,-1.0264,-0.0803],
  ffa:[-0.0049,-0.1332,0.0817,0.0519,-0.4024,0.4929,-0.1423,-0.4313,0.4827,0.452,0,-0.4942,-0.1981],
  team:[0.1713,-0.1733,0.0147,-0.0147,-0.1531,0.1294,0.0723,-0.5106,0.0147,0.1446,0,-0.5499,-0.1027]};
function evalMode(R){const n=R.active.reduce((a,b)=>a+(b?1:0),0);return R.teams?'team':n===2?'duo':'ffa'}
// chance that the side of colour `me` wins; teams add their colours' features (turn order: the sooner partner)
// the model's inputs, one row per side (indexed by team): each side's strength is exp(w . row)
// cap (optional): sides that have captured, by team (the middle-lane rule); adds two inputs per side that has not:
// a flag, and how many of its pieces are already near or at the last green square, where they have to wait
function evalX(R,D,pos,c,cap){const f=evalFeats(R,D,pos,c),S=[];
  for(let q=0;q<4;q++){const x=f[q];if(!x)continue;const t=teamOf(R,q);
    S[t]=S[t]?[S[t][0]+x[0],S[t][1]+x[1],S[t][2]+x[2],S[t][3]+x[3],Math.min(S[t][4],x[4]),Math.max(S[t][5],x[5])]:x.slice()}
  let T=0;for(const s of S)if(s)T+=s[0];const k=1/Math.sqrt(T+40);
  // extras: spread of the runs left (sum of squared distances), pieces past the yellow square (need small numbers), pieces in the start lane
  const X2=[];for(let q=0;q<4;q++){if(!R.active[q])continue;const t=teamOf(R,q);X2[t]=X2[t]||[0,0,0];
    for(let j=0;j<NP;j++){const p=pos[q*NP+j];if(p===HOME)continue;const d=p<0?84:HOME-p;X2[t][0]+=d*d/7056;if(p>YEL)X2[t][1]++;if(p>=0&&p<8)X2[t][2]++}}
  const shut=t=>R.gate!==0&&cap!=null&&!(cap>>t&1),near=t=>{let n=0;for(let q=0;q<4;q++)if(R.active[q]&&teamOf(R,q)===t)for(let j=0;j<NP;j++){const p=pos[q*NP+j];if(p>=55&&p<=GATE)n++}return n};
  return S.map((s,t)=>s&&[s[0]*k,s[3]*k,s[4]===0?1:0,s[4]===1?1:0,s[2],s[1],s[5]*k,s[0]*k*k*10,X2[t][0],X2[t][1],X2[t][2],shut(t)?1:0,shut(t)?near(t):0])}
function evalWin(R,D,pos,c,me,w,cap){w=w||EVW[evalMode(R)]||EVW.duo;const X=evalX(R,D,pos,c,cap),tm=teamOf(R,me);let z=0,mine=0;
  X.forEach((x,t)=>{if(!x)return;let s=0;for(let i=0;i<w.length;i++)s+=w[i]*x[i];const v=Math.exp(s);z+=v;if(t===tm)mine=v});
  return mine/z}
// play T turns of the rollout policy from st, then score the position (a finished game scores 1 or 0)
function rolloutT(R,D,st,r,rp,T,me){const w=wOf(R),pos=st.pos,occ=new Int8Array(384),{ens,tms}=sides(R),tm=teamOf(R,me);
  for(let k=0;k<32;k++){const p=pos[k];if(p>=0&&p<HOME)occ[(k>>3)*96+PATH[k>>3][p]]++}
  for(let t=0;t<T;t++){const c=st.c;const caps=greedyFast(R,D,pos,occ,c,turnUnits(R,D,r),rp,w,ens[c],tms[c],st.capUsed,flagsOf(R,st));markTurn(R,st,caps,gEnt);resetEmpty(R,st);if(teamDone(R,pos,c))return teamOf(R,c)===tm?1:0;endTurn(R,st,caps)}
  return evalWin(R,D,pos,st.c,me,null,st.cap)}
// every distinct way to play the numbers (bonus: the capture bonus is still to be won this turn).
// Without the must-use rule, stopping early is also a plan.
// f: the flags single() takes for this throw (default 3, all open); each plan records ent (a piece came out)
function plansPool(R,D,pos,c,units,bonus=true,f=3){PW=wOf(R);const hm=hitMap(R,D,pos,c),free=R.must===0;let front=[{pos,units:units.slice(),subs:[],h:0,cp:0,f}];const term=new Map();
  while(front.length){const nx=new Map();
    for(const st of front){let any=false;
      for(const u of uniq(st.units))for(const s of options(R,st.pos,c,u,st.units,st.f)){any=true;const p=st.pos.slice();const h=st.h+scoreSub(R,hm,c,s,st.pos,bonus&&!st.cp,!(st.f&1));applySub(p,s);
        const us=spend(st.units,s),f2=flagsAfter(st.f,s);const key=p.join()+'|'+us.join()+'|'+f2;const o=nx.get(key);if(!o||o.h<h)nx.set(key,{pos:p,units:us,subs:[...st.subs,s],h,cp:st.cp+s.caps.length,f:f2})}
      if((!any||free)&&st.subs.length){const key=st.pos.join()+'|'+st.units.join()+'|'+st.f;const o=term.get(key);if(!o||o.h<st.h)term.set(key,st)}}
    front=[...nx.values()].sort((a,b)=>b.h-a.h).slice(0,250)}
  let out=[...term.values()];
  // every number must be used if it can be: keep only plans that leave the fewest numbers unplayed
  if(R.must!==0&&out.length){const m=Math.min(...out.map(t=>t.units.length));out=out.filter(t=>t.units.length===m)}
  for(const t of out){t.caps=t.subs.reduce((a,s)=>a+s.caps.length,0);t.ent=t.subs.some(s=>s.from<0);
    if(doomed(R,t.pos,c,t.units,t.f)){const p=t.pos.slice();for(let i=0;i<NP;i++){const x=p[c*NP+i];if(x>=0&&x<HOME)t.h-=pv(hm,c,x,1)-PW.vc}doom(p,c);t.pos=p;t.doom=true}}
  return out.sort((a,b)=>b.h-a.h)}
// state after a plan (or after just the hand moves when pl is null); S.hcaps counts captures already made by hand this turn
// S.cap / S.acc: as st.cap / st.acc (hand moves update them as they are made)
function afterPlan(R,S,pl){const st={pos:Int8Array.from(pl?pl.pos:S.pos),c:S.turn,chance:S.chance|0,capUsed:!!S.capUsed,cap:S.cap|0,acc:S.acc|0};
  const pc=pl?(pl.caps!=null?pl.caps:pl.subs.reduce((a,s)=>a+s.caps.length,0)):0,caps=(S.hcaps|0)+pc;const done=teamDone(R,st.pos,S.turn);
  markTurn(R,st,pc,pl&&(pl.ent!=null?pl.ent:pl.subs&&pl.subs.some(s=>s.from<0)));resetEmpty(R,st);endTurn(R,st,caps);return{st,done}}
// Monte Carlo over candidate plans: each simulation plays a few rounds ahead with the rollout policy, then the learned
// evaluation scores the position (whole games are too random to tell close plans apart). Every plan sees the same throws,
// and an option whose paired gap to the best is clearly negative stops early.
// look-ahead in turns: 16 measured as good as 32 (and better than 64) in arena games, at half the cost
const HZ={duo:16,team:16,ffa:16};
function simInit(R,S,plans,N){return{R,S,plans,N,D:derive(R),T:HZ[evalMode(R)]||48,i:0,res:plans.map(()=>({w:0,n:0,out:false,se:0,gap:0,v:new Float32Array(N)})),fin:!plans.length}}
// gaps to the current best: r.se is the standard error of the paired difference (used for pruning and "about as good")
function gaps(x){const live=x.res.filter(r=>!r.out&&r.n);if(!live.length)return null;const n=x.i;const b=live.reduce((a,r)=>r.w/r.n>a.w/a.n?r:a);b.se=0;
  for(const r of live){if(r===b)continue;let s=0,s2=0;for(let i=0;i<n;i++){const d=r.v[i]-b.v[i];s+=d;s2+=d*d}const m=s/n;r.se=Math.sqrt(Math.max(s2/n-m*m,1e-9)/n);r.gap=m}
  return b}
function prune(x){if(x.i<50||x.res.filter(r=>!r.out).length<2)return;const b=gaps(x);for(const r of x.res)if(!r.out&&r!==b&&r.gap+3*r.se<0)r.out=true}
function simRun(x,ms){const t0=Date.now();
  while(!x.fin&&Date.now()-t0<ms){for(let j=0;j<x.plans.length;j++){const r=x.res[j];if(r.out)continue;const a=afterPlan(x.R,x.S,x.plans[j]);
      const v=a.done?1:rolloutT(x.R,x.D,a.st,rng(x.i*7919+13),rng(x.i*104729+71),x.T,x.S.turn);r.v[x.i]=v;r.w+=v;r.n++}
    x.i++;if(x.i%25===0)prune(x);if(x.i>=x.N){x.fin=true;gaps(x)}}
  return x}
if(typeof module!=='undefined')module.exports={resetEmpty,doomed,doom,GATE,flagsOf,flagsAfter,markTurn,entriesLeft,allowed,playTurn,TIP,wipe,isHigh,hasPlus,spend,canSpend,evalFeats,evalX,evalWin,EVW,rolloutT,policyTurn,turnUnits,W,WM,wOf,evalMode,hget,HOME,YEL,LAP,NP,PATH,IDX,SAFE,YELC,single,options,applySub,teamAt,teamDone,risk,hitMap,derive,poolOf,plansPool,rollout,afterPlan,endTurn,simInit,simRun,rng,teamOf};
