// Fits the position evaluation (EVW in src/engine.js) on self-play positions of the fast playing style.
//   node tools/fit.js [mode=duo|ffa|team] [games=40000] [engine=src/engine.js]
// Prints held-out log-loss for the current weights and for the refitted ones, and the new weight row.
const path=require('path');
const a={mode:'duo',games:40000,engine:'src/engine.js',every:3};
for(const s of process.argv.slice(2)){const i=s.indexOf('=');const k=s.slice(0,i),v=s.slice(i+1);a[k]=isNaN(+v)?v:+v}
const E=require(path.resolve(a.engine)),{MODES,baseR}=require('./arena.js');
const R=baseR(a.mode),D=E.derive(R),np=MODES[a.mode].np;
const feats=E.evalX||((R,D,pos,c)=>{throw new Error('engine has no evalX')});
// self-play: record each side's feature row at random turns, then the winning side
const data=[];const r=E.rng(424242),rp=E.rng(99),pick=E.rng(7);
for(let g=0;g<a.games;g++){const pos=new Int8Array(32);for(let k=0;k<32;k++)pos[k]=(!R.active[k>>3]||k%8>=np)?E.HOME:-1;
  const act=[0,1,2,3].filter(q=>R.active[q]),st={pos,c:act[g%act.length],chance:0,capUsed:false,cap:0,acc:0},rec=[];let win=-1;
  for(let t=0;t<4000;t++){if(pick()<1/a.every)rec.push(feats(R,D,st.pos,st.c,st.cap));
    const c=st.c,u=E.turnUnits(R,D,r),caps=E.playTurn?E.playTurn(R,D,st,u,rp):E.policyTurn(R,D,st.pos,c,u,rp,st.capUsed);if(E.teamDone(R,st.pos,c)){win=E.teamOf(R,c);break}E.endTurn(R,st,caps)}
  for(const x of rec)data.push({x,win})}
const split=Math.floor(data.length*.8),tr=data.slice(0,split),te=data.slice(split),nf=data[0].x.find(Boolean).length;
// multinomial logit over sides: P(side t wins) = exp(w.x_t) / sum exp(w.x_s)
function loss(w,set){let L=0;for(const {x,win} of set){let z=0,m=0;x.forEach((v,t)=>{if(!v)return;const u=Math.exp(dot(w,v));z+=u;if(t===win)m=u});L-=Math.log(m/z)}return L/set.length}
const dot=(w,v)=>{let s=0;for(let i=0;i<v.length;i++)s+=w[i]*v[i];return s};
function newton(w,set,it=30){w=w.slice();for(let k=0;k<it;k++){const g=new Float64Array(nf),H=Array.from({length:nf},()=>new Float64Array(nf));
  for(const {x,win} of set){const us=[],xs=[];x.forEach((v,t)=>{if(v){us.push(Math.exp(dot(w,v)));xs.push([v,t])}});const z=us.reduce((p,q)=>p+q,0),m=new Float64Array(nf);
    xs.forEach(([v,t],j)=>{const p=us[j]/z;for(let i=0;i<nf;i++){m[i]+=p*v[i];if(t===win)g[i]+=v[i]}for(let i=0;i<nf;i++)for(let l=0;l<nf;l++)H[i][l]+=p*v[i]*v[l]});
    for(let i=0;i<nf;i++){g[i]-=m[i];for(let l=0;l<nf;l++)H[i][l]-=m[i]*m[l]}}
  for(let i=0;i<nf;i++)H[i][i]+=1e-3*set.length/1e4;
  const d=solve(H,Array.from(g));let st=0;for(let i=0;i<nf;i++){w[i]+=d[i];st+=Math.abs(d[i])}if(st<1e-7)break}return w}
function solve(A,b){const n=b.length,M=A.map((r,i)=>[...r,b[i]]);for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;[M[c],M[p]]=[M[p],M[c]];
  for(let r=0;r<n;r++){if(r===c)continue;const f=M[r][c]/M[c][c];for(let k=c;k<=n;k++)M[r][k]-=f*M[c][k]}}return M.map((r,i)=>r[n]/r[i])}
const mode=R.teams?'team':R.active.filter(Boolean).length===2?'duo':'ffa',cur=E.EVW[mode];
const base=loss(new Array(nf).fill(0),te);
console.log(`${a.mode}: ${data.length} positions from ${a.games} games, ${nf} features; uniform log-loss ${base.toFixed(4)}`);
if(cur&&cur.length===nf)console.log(`current weights: held-out log-loss ${loss(cur,te).toFixed(4)}`);
const w=newton(cur&&cur.length===nf?cur:new Array(nf).fill(0),tr);
console.log(`refitted:        held-out log-loss ${loss(w,te).toFixed(4)}   train ${loss(w,tr).toFixed(4)}`);
console.log(`${mode}:[${w.map(v=>+v.toFixed(4)).join(',')}]`);
