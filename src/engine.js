const HOME=83,YEL=77,LAP=68,NP=8;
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
function derive(R){const n=R.vals.length-1,P=[];const C=(n,k)=>{let x=1;for(let i=1;i<=k;i++)x=x*(n-k+i)/i;return x};
  for(let k=0;k<=n;k++)P.push(C(n,k)*R.pUp**k*(1-R.pUp)**(n-k));
  const cum=[];let s=0;P.forEach(p=>{s+=p;cum.push(s)});const D={P,cum};
  const REACH=new Float32Array(128),REACH0=new Float32Array(128),t=new Uint8Array(128),r=rng(12345),NS=6000;
  for(let i=0;i<NS;i++){const u=turnUnits(R,D,r);sums(u,t);for(let d=1;d<128;d++)if(t[d])REACH[d]+=1/NS;
    const j=u.indexOf(1);if(j>=0){const rest=u.slice();rest.splice(j,1);sums(rest,t);for(let d=0;d<128;d++)if(t[d])REACH0[d]+=1/NS}}
  D.REACH=REACH;D.REACH0=REACH0;return D}
const teamOf=(R,c)=>R.teams?c%2:c;
const enemy=(R,a,b)=>teamOf(R,a)!==teamOf(R,b);
function single(R,pos,c,i,u){const p=pos[c*NP+i];if(p===HOME)return null;let np;
  if(p<0){if(u!==1)return null;np=0}else{np=p+u;if(np>HOME){if(p>YEL)return null;np-=LAP}}
  const caps=[];
  if(np<HOME){const cell=PATH[c][np];if(!SAFE[cell])for(let q=0;q<4;q++){if(!R.active[q]||!enemy(R,c,q))continue;
    for(let j=0;j<NP;j++){const qp=pos[q*NP+j];if(qp>=0&&qp<HOME&&PATH[q][qp]===cell)caps.push(q*NP+j)}}}
  return{k:c*NP+i,from:p,to:np,caps,u}}
function options(R,pos,c,u){const out=[],seen=[];for(let i=0;i<NP;i++){const p=pos[c*NP+i];if(seen.includes(p))continue;seen.push(p);const s=single(R,pos,c,i,u);if(s)out.push(s)}return out}
function applySub(pos,s){pos[s.k]=s.to;for(const k of s.caps)pos[k]=-1}
function hitMap(R,D,pos,c){const hm=new Float32Array(96);
  for(let q=0;q<4;q++){if(!R.active[q]||!enemy(R,c,q))continue;const P=PATH[q];let centre=false;
    for(let j=0;j<NP;j++){const qp=pos[q*NP+j];if(qp===HOME)continue;if(qp<0){centre=true;continue}
      for(let d=1;qp+d<=82;d++){const pr=D.REACH[d];if(pr>.002)hm[P[qp+d]]+=pr}}
    if(centre)for(let d=8;d<=82;d++){const pr=D.REACH0[d];if(pr>.002)hm[P[d]]+=pr}}
  for(let i=0;i<96;i++){if(SAFE[i])hm[i]=0;else if(hm[i]>1)hm[i]=1}return hm}
function risk(hm,c,p){if(p<7||p>75||p>=HOME)return 0;return hm[PATH[c][p]]}
function pv(hm,c,p){if(p<0)return-10;if(p===HOME)return 47;return p*.35-risk(hm,c,p)*(p*.35+14)}
function scoreSub(hm,c,s,pos){let v=pv(hm,c,s.to)-pv(hm,c,s.from);for(const k of s.caps)v+=pos[k]*.35+14;return v}
const uniq=a=>a.filter((x,i)=>a.indexOf(x)===i);
function greedyPlay(R,D,pos,c,units,r){const hm=hitMap(R,D,pos,c);units=units.slice();let caps=0;
  for(;;){let best=null,bs=-1e9,cand=[];
    for(const u of uniq(units))for(const s of options(R,pos,c,u)){cand.push(s);const x=scoreSub(hm,c,s,pos)+r()*.3;if(x>bs){bs=x;best=s}}
    if(!best)break;if(r()<.04)best=cand[(r()*cand.length)|0];
    caps+=best.caps.length;applySub(pos,best);units.splice(units.indexOf(best.u),1)}
  return caps}
function nextTurn(R,c){for(let i=1;i<=4;i++){const q=(c+i)%4;if(R.active[q])return q}return c}
function endTurn(R,st,caps){if(caps&&!st.capUsed){st.capUsed=true;return}st.capUsed=false;if(R.tpt===2&&!st.chance){st.chance=1;return}st.chance=0;st.c=nextTurn(R,st.c)}
function teamDone(R,pos,c){for(let q=0;q<4;q++){if(!R.active[q]||teamOf(R,q)!==teamOf(R,c))continue;for(let j=0;j<NP;j++)if(pos[q*NP+j]!==HOME)return false}return true}
function rollout(R,D,st,r){const pos=st.pos;
  for(let t=0;t<8000;t++){const c=st.c;const caps=greedyPlay(R,D,pos,c,turnUnits(R,D,r),r);if(teamDone(R,pos,c))return teamOf(R,c);endTurn(R,st,caps)}
  let bt=-1,bp=-1e9;for(let q=0;q<4;q++){if(!R.active[q])continue;let s=0;for(let j=0;j<NP;j++)s+=pos[q*NP+j];if(s>bp){bp=s;bt=teamOf(R,q)}}return bt}
function plansPool(R,D,pos,c,units){const hm=hitMap(R,D,pos,c);let front=[{pos,units:units.slice(),subs:[],h:0}];const term=new Map();
  while(front.length){const nx=new Map();
    for(const st of front){let any=false;
      for(const u of uniq(st.units))for(const s of options(R,st.pos,c,u)){any=true;const p=st.pos.slice();const h=st.h+scoreSub(hm,c,s,st.pos);applySub(p,s);
        const us=st.units.slice();us.splice(us.indexOf(u),1);const key=p.join()+'|'+us.join();const o=nx.get(key);if(!o||o.h<h)nx.set(key,{pos:p,units:us,subs:[...st.subs,s],h})}
      if(!any&&st.subs.length){const key=st.pos.join();const o=term.get(key);if(!o||o.h<st.h)term.set(key,st)}}
    front=[...nx.values()].sort((a,b)=>b.h-a.h).slice(0,250)}
  return[...term.values()].sort((a,b)=>b.h-a.h)}
function afterPlan(R,S,pl){const st={pos:Int8Array.from(pl?pl.pos:S.pos),c:S.turn,chance:S.chance|0,capUsed:!!S.capUsed};
  const caps=pl?pl.subs.reduce((a,s)=>a+s.caps.length,0):0;const done=!!pl&&teamDone(R,st.pos,S.turn);
  endTurn(R,st,caps);return{st,done}}
if(typeof module!=='undefined')module.exports={HOME,NP,derive,poolOf,plansPool,rollout,afterPlan,rng,teamOf};
