// Page-level checks for the opening-account and barrier rules, from saved game states (jsdom): node tests/rules.test.js
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(__dirname+'/../chopaat.html','utf8');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const H=83,rules={autoOut:0,vals:[7,11,2,3,4,25,30,14],plus:[0,1,0,0,0,1,1,0],again:[1,1,0,0,0,1,1,1],pUp:.5,teams:false,active:[1,1,1,1],me:[0,0,0,0],tpt:1,strength:600,sv:3,col:[0,1,2,3],must:1,auto:1};
async function page(R,S){const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://example.test/',
    beforeParse(w){w.localStorage.setItem('chopaat10',JSON.stringify({R:Object.assign({},rules,R),S:Object.assign({np:4,turn:0,chance:0,capUsed:false,seq:[],used:[],hcaps:0},S),hist:[]}))}});
  const w=dom.window,d=w.document;let errs=0;w.addEventListener('error',e=>{errs++;console.log('ERR',e.message)});await wait(150);
  return{w,d,errs:()=>errs,st:()=>JSON.parse(w.localStorage.getItem('chopaat10')).S,throwK:k=>d.querySelector(`#throws button[data-k="${k}"]`).dispatchEvent(new w.MouseEvent('click',{bubbles:true})),toast:()=>d.getElementById('toast').textContent,
    move:(u,k)=>{const c=el=>el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));c(d.querySelector(`#units button[data-u="${u}"]`));c(d.querySelector(`#board [data-act=piece][data-k="${k}"]`))}}}
(async()=>{
  const pos=()=>{const p=Array(32).fill(H);for(let q=0;q<4;q++)for(let i=0;i<4;i++)p[q*8+i]=-1;return p};
  // two throwers: Red's 2nd thrower has not opened their account, so a 3 cannot move Red's piece on the board
  {const p=pos();p[0]=20;const g=await page({tpt:2},{pos:p,chance:1,cap:15,acc:1});
   ok(/Account not open/.test(g.d.getElementById('turnSub').textContent),'header says the account is not open');
   g.throwK(3);await wait(50);const s=g.st();ok(s.pos[0]===20&&!(s.turn===0&&s.chance===1),'the 3 cannot be played, so the turn passes; the piece stays: '+s.pos[0]);
   ok(s.pos.slice(1,4).every(x=>x===-1),'nothing is sent back (blocked by the account, not the barrier)');ok(!g.errs(),'no script errors')}
  {const p=pos();p[0]=20;const g=await page({tpt:2},{pos:p,chance:1,cap:15,acc:1});g.throwK(5);g.throwK(3);await wait(50);g.move(1,1);await wait(30);
   let s=g.st();ok(s.acc&2,'after bringing a piece out, the 2nd thrower\'s account is open');
   g.move(3,0);await wait(30);s=g.st();ok(s.pos[0]===23,'and the 3 can then move a board piece: '+s.pos.slice(0,2))}
  // barrier: no capture yet, pieces near the last green square, a 4 fits nowhere: they go back to the centre
  {const p=pos();p[0]=69;p[1]=71;p[2]=p[3]=H;const g=await page({},{pos:p,cap:0,acc:255});
   ok(/No capture yet/.test(g.d.getElementById('turnSub').textContent),'header says no capture yet');
   g.throwK(4);await wait(50);const s=g.st();ok(s.pos[0]===-1&&s.pos[1]===-1&&s.turn!==0,'a 4 fits nowhere because of the barrier: both pieces go back to the centre');
   ok(/barrier/.test(g.toast()),'toast explains it: '+g.toast());ok(!g.errs(),'no script errors')}
  // the same with a capture already made: the 4 enters the middle lane
  {const p=pos();p[0]=69;p[1]=71;p[2]=p[3]=H;const g=await page({},{pos:p,cap:1,acc:255});g.throwK(4);await wait(50);g.move(4,0);await wait(30);const s=g.st();
   ok(s.pos[0]===73||s.pos[1]===75,'after a capture the 4 goes into the middle lane: '+s.pos.slice(0,2))}
  // a number stopped by an opponent pair is just lost
  {const P=require('../src/engine.js').PATH;const p=pos();p[0]=50;p[1]=p[2]=p[3]=H;const gi=P[1].indexOf(P[0][54]);p[8]=p[9]=gi;
   const g=await page({},{pos:p,cap:0,acc:255});g.throwK(4);await wait(50);const s=g.st();ok(gi>=0&&s.pos[0]===50&&s.turn!==0,'a 4 blocked by an opponent pair is just lost, the piece stays')}
  // starting over on the page: Red captures Green's only piece on the board, so Green must capture again
  {const P=require('../src/engine.js').PATH;const p=pos();p[0]=12;p[1]=p[2]=p[3]=H;const gi=P[1].indexOf(P[0][13]);p[8]=gi;const g=await page({},{pos:p,cap:15,acc:255});
   g.throwK(1);g.throwK(2);await wait(60);g.move(1,0);await wait(40);const s=g.st();
   ok(s.pos[8]===-1&&!(s.cap&2)&&(s.cap&1),'Green\'s capture is reset once it has nothing on the board');ok(/Green.*no pieces left on the board/.test(g.toast()),'toast says so: '+g.toast())}
  // compulsory +1, automatic: 30+1 and 11+1 with two pieces in the centre: both come out by themselves
  {const p=pos();p[0]=40;p[1]=p[2]=-1;p[3]=H;const g=await page({autoOut:1},{pos:p,cap:15,acc:255});g.throwK(6);g.throwK(1);g.throwK(2);await wait(60);const s=g.st();
   ok(s.pos[1]===0&&s.pos[2]===0&&s.used.join()==='1,1','30+1 and 11+1: each +1 brings a centre piece out onto the first square by itself, 30 and 11 stay in hand: '+s.pos.slice(0,3));
   ok(['30','11','2'].every(u=>g.d.querySelector(`#units button[data-u="${u}"]`)),'30, 11 and 2 are left to play');ok(!g.errs(),'no script errors')}
  // 25+1 and 11+1 with one piece in the centre: one +1 brings it out, the other +1 is free
  {const p=pos();p[0]=40;p[1]=-1;p[2]=p[3]=H;const g=await page({autoOut:1},{pos:p,cap:15,acc:255});g.throwK(5);g.throwK(1);g.throwK(2);await wait(60);const s=g.st();
   ok(s.pos[1]===0&&s.used.join()==='1','only one +1 is used to bring it out, the other is free: '+s.used.join())}
  // an opponent's turn works the same way
  {const p=pos();p[8]=40;p[9]=-1;p[10]=p[11]=H;const g=await page({autoOut:1,me:[1,0,0,0]},{pos:p,turn:1,cap:15,acc:255});g.throwK(6);g.throwK(3);await wait(60);const s=g.st();
   ok(s.pos[9]===0&&s.used.join()==='1','Green (an opponent) brings its piece out by itself too, with its +1')}
  process.exit()})();
