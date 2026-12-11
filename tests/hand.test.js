// Moving pieces by hand during a turn (yours or an opponent's), with jsdom: node tests/hand.test.js
const {JSDOM}=require('jsdom');const fs=require('fs');
const E=require('../src/engine.js');
const html=fs.readFileSync(__dirname+'/../chopaat.html','utf8');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));

(async()=>{
  const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://example.test/'});
  const w=dom.window,d=w.document;let errs=0;w.addEventListener('error',e=>{errs++;console.log('ERR',e.message)});
  const click=el=>el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
  const st=()=>JSON.parse(w.localStorage.getItem('chopaat10'));
  const throwK=k=>click(d.querySelector(`#throws button[data-k="${k}"]`));
  const unit=u=>d.querySelector(`#units button[data-u="${u}"]`);
  const piece=k=>d.querySelector(`#board [data-act=piece][data-k="${k}"]`);
  const toast=()=>d.getElementById('toast').textContent;
  await wait(200);

  // New game through the setup sheet: Red (bottom) is me, Green (right) throws first
  click(d.getElementById('newg'));ok(!d.getElementById('setupBox').hidden&&d.getElementById('sheet').classList.contains('open'),'new game opens the setup sheet');
  const first=d.querySelector('#setupBox [data-sfirst]');first.value='1';first.dispatchEvent(new w.Event('change',{bubbles:true}));
  click(d.querySelector('#setupBox [data-start]'));
  let s=st();ok(s.S.pos.every((p,k)=>k%8<4?p===-1:p===83)&&s.S.np===4&&s.S.turn===1,'fresh 4-player board: 4 pieces each in the centre, Green to throw first');
  ok(!d.getElementById('sheet').classList.contains('open'),'sheet closes after start');
  // these checks bring pieces out by hand; the automatic compulsory bring-out is tested at the end
  const ao=d.getElementById('autoOut'),setAO=v=>{ao.checked=v;ao.dispatchEvent(new w.Event('change',{bubbles:true}))};setAO(false);

  // Green throws 25+1 then 3: an opponent turn
  throwK(5);throwK(3);await wait(50);
  ok(d.getElementById('throwCard').hidden&&!d.getElementById('moveArea').hidden,'throw pad swaps for the move controls');
  ok(d.getElementById('movesCard').hidden&&d.getElementById('playBtn').hidden,'no engine advice on an opponent turn');
  ok([...d.querySelectorAll('#units button')].map(x=>x.textContent).join()==='25,3,1','numbers to play listed: 25,3,1');

  // piece first: tap a Green piece in the centre; only the high 25 brings it out (its +1 is lost), then the 3 can carry it on
  const rings=()=>[...d.querySelectorAll('#board [data-act=dest]')].map(g=>g.textContent).sort();
  click(piece(8));ok(!d.querySelector('#hand .mv'),'no option list to read: just tap the board');
  ok(rings().join()==='25,25+3','only a high number brings a piece out: rings for 25 and 25+3: '+rings().join(' | '));
  click([...d.querySelectorAll('#board [data-act=dest]')].find(g=>g.textContent==='25'));await wait(30);
  s=st();ok(s.S.pos[8]===25&&s.S.used.join()==='25,1','Green piece brought out with the 25, its +1 lost');
  ok(/\+1 is lost/.test(toast()),'toast says the +1 is lost: '+toast());
  ok(rings().join()==='3','piece stays picked: ring for the 3 next');

  // End turn early needs a second tap because the 3 can still be played
  const end=d.getElementById('endTurn');click(end);ok(st().S.turn===1&&end.dataset.armed==='1','first tap on End turn asks to confirm');
  click(end);await wait(30);s=st();ok(s.S.turn===2&&s.S.seq.length===0&&s.S.used.length===0,'turn passes to Yellow with a clean slate');

  // Undo brings back the half-played turn; number first then piece finishes it and the turn ends by itself
  click(d.getElementById('undo'));await wait(30);s=st();ok(s.S.turn===1&&s.S.pos[8]===25&&s.S.used.join()==='25,1','undo restores the half-played turn');
  click(unit(3));ok(unit(3).getAttribute('aria-pressed')==='true','tapping a number arms it');
  ok(d.querySelectorAll('#board [data-act=dest]').length>=1,'armed number shows landing rings for every piece that can use it');
  click(piece(8));await wait(30);s=st();
  ok(s.S.turn===2&&s.S.pos[8]===28,'number then piece plays it, and the turn ends by itself with nothing left');
  ok(/Yellow's turn/.test(toast()),'toast says whose turn it is: '+toast());
  click(d.getElementById('undo'));await wait(30);s=st();ok(s.S.turn===1&&s.S.used.length===3,'undo after the auto end comes back to the finished turn');
  ok(/All numbers played/.test(d.getElementById('hand').textContent)&&d.getElementById('endTurn').className==='go','it shows all numbers played and a main End turn button');
  click(d.getElementById('endTurn'));await wait(30);ok(st().S.turn===2,'End turn moves on');

  // a throw with no possible move ends the turn by itself: Yellow has three pieces home and one on 81, so a 3 overshoots
  click(d.getElementById('edit'));
  for(let k=16;k<19;k++){click(piece(k));click(d.querySelector('#editBox [data-home]'))}
  click(piece(19));click(d.querySelector(`#board [data-act=cell][data-cell="${E.PATH[2][81]}"]`));
  if(st().S.pos[19]!==81)click(d.querySelector('#editBox [data-dir="in"]'));
  click(d.getElementById('editDone'));
  ok(st().S.pos.slice(16,24).join()==='83,83,83,81,83,83,83,83','edit board: Yellow three home, one on 81');
  throwK(3);await wait(30);
  ok(st().S.turn===3&&/No move with 3/.test(toast()),'Yellow cannot use a 3 that overshoots home: turn passes to Black');

  // capture by hand: Red piece lands on a lone Green piece (on a plain, non-safe square)
  const P=E.PATH;let gi=30;while(E.SAFE[P[1][gi]])gi++;
  const redIdx=P[0].indexOf(P[1][gi]);ok(redIdx>4,'Green square '+gi+' sits on Red\'s route at '+redIdx);
  click(d.getElementById('edit'));ok(!d.getElementById('editBox').hidden,'edit board shows in the dock');
  click(piece(8));click(d.querySelector(`#board [data-act=cell][data-cell="${P[1][gi]}"]`));
  click(piece(0));click(d.querySelector(`#board [data-act=cell][data-cell="${P[0][redIdx-1]}"]`));
  click(d.getElementById('editDone'));
  ok(st().S.pos[8]===gi&&st().S.pos[0]===redIdx-1,'edit board placed both pieces');
  const fc=d.getElementById('force'),setF=v=>{fc.checked=v;fc.dispatchEvent(new w.Event('change',{bubbles:true}))};
  setF(false);// Red still has pieces in the centre; with the rule on, the +1 would have to bring one out
  click(d.querySelector('#who2 button[data-c="0"]'));throwK(1);throwK(3);await wait(30);
  ok(/Red/.test(d.getElementById('turnName').textContent),'on Red\'s turn');
  click(piece(0));
  const cap=[...d.querySelectorAll('#board [data-act=dest]')].find(g=>g.textContent==='1');ok(cap&&/ff6b5b/.test(cap.innerHTML),'ring for the +1 is red: it captures');
  click(cap);await wait(30);s=st();ok(s.S.pos[8]===-1&&s.S.pos[0]===redIdx,'the +1 sends Green back');
  ok(/Captured 1 Green/.test(toast()),'toast reports the capture: '+toast());
  click(d.getElementById('endTurn'));click(d.getElementById('endTurn'));await wait(30);s=st();ok(s.S.turn===0&&s.S.capUsed===true&&!s.S.seq.length,'ending the turn gives Red the bonus throw');
  ok(s.S.cap&1,'the capture opens the middle lane for Red');
  // +1 must bring a piece out: with the rule back on, the +1 cannot move a board piece while Red has pieces in the centre
  setF(true);throwK(5);throwK(3);await wait(30);click(unit(1));click(piece(0));await wait(30);
  ok(st().S.pos[0]===redIdx&&/must bring it out/.test(toast()),'the +1 must bring a piece out: '+toast());
  click(d.getElementById('undo'));click(d.getElementById('undo'));await wait(30);ok(!st().S.seq.length&&st().S.turn===0,'undo back to the bonus throw');

  // free will: a square no number reaches still takes the piece there, using no number
  throwK(2);await wait(30);click(piece(0));
  const target=P[0][st().S.pos[0]+9];click(d.querySelector(`#board [data-act=cell][data-cell="${target}"]`));await wait(30);
  s=st();ok(s.S.pos[0]===redIdx+9&&s.S.used.length===0,'free move: piece placed 9 on, no number used ('+toast()+')');
  ok(/no number used/.test(toast()),'toast says no number was used');
  // tapping a square the numbers add up to uses them
  click(d.getElementById('undo'));await wait(30);click(piece(0));
  click(d.querySelector(`#board [data-act=cell][data-cell="${P[0][st().S.pos[0]+2]}"]`));await wait(30);
  ok(st().S.turn!==0||st().S.used.join()==='2','the 2 is used for a square 2 away');
  click(d.getElementById('undo'));await wait(30);click(d.getElementById('undo'));await wait(30);

  // my turn still gets the engine
  ok(st().S.turn===0,'back on Red\'s turn');

  // moving a centre piece by hand: the numbers used must include a high one, and its +1 goes too
  while(st().S.seq.length)click(d.getElementById('undo'));await wait(30);
  ok(st().S.np===4,'still 4 pieces each after turns have passed');
  const pieces0=st().S.pos.slice(0,4);const cen=pieces0.findIndex(p=>p<0);ok(cen>=0,'Red has a piece in the centre');
  throwK(5);throwK(3);await wait(30);click(piece(cen));
  click(d.querySelector(`#board [data-act=cell][data-cell="${P[0][28]}"]`));await wait(30);
  s=st();
  ok(s.S.pos[cen]===28||s.S.turn!==0,'centre piece counted 25 + 3 from the first square: lands on the green square');
  const u1=(s.S.turn===0?s.S.used:JSON.parse(s.hist[s.hist.length-1]).used).slice().sort((x,y)=>x-y).join();
  ok(u1==='1,3,25','25 and 3 are used and the +1 is lost: '+u1);
  while(st().S.used.length||st().S.turn!==0)click(d.getElementById('undo'));await wait(30);
  click(piece(cen));click(d.querySelector(`#board [data-act=cell][data-cell="${P[0][2]}"]`));await wait(30);
  ok(st().S.pos[cen]===2&&st().S.used.length===0&&/no number used/.test(toast()),'a 3 cannot bring a piece out: placed by hand with no number used');
  while(st().S.seq.length)click(d.getElementById('undo'));await wait(30);

  // keyboard entry of throws
  d.body.dispatchEvent(new w.KeyboardEvent('keydown',{key:'2',bubbles:true}));ok(st().S.seq.join()==='2','key 2 enters a throw');
  click(d.getElementById('undo'));ok(st().S.seq.length===0,'undo removes it');

  // auto end can be switched off
  const au=d.getElementById('auto');au.checked=false;au.dispatchEvent(new w.Event('change',{bubbles:true}));
  click(d.querySelector('#who2 button[data-c="2"]'));throwK(3);await wait(30);ok(st().S.turn===2&&/None of these numbers/.test(d.getElementById('hand').textContent),'with auto end off, a no-move turn waits for End turn');

  // compulsory +1, automatic: Black throws 25+1 then 3 with pieces in the centre; a piece comes out with the 25 by itself
  setAO(true);const sb=st().S;click(d.querySelector('#who2 button[data-c="3"]'));await wait(30);
  const blackCen=st().S.pos.slice(24,28).filter(p=>p<0).length;throwK(5);throwK(3);await wait(50);s=st().S;
  const out=s.pos.slice(24,28).filter(p=>p===25);
  ok(blackCen>0&&out.length===1&&s.used.slice().sort((x,y)=>x-y).join()==='1,25','the piece comes out with the 25 by itself, and the 25 and its +1 are used: '+s.used.join());
  ok(/Compulsory \+1/.test(toast()),'toast says why: '+toast());
  click(d.getElementById('undo'));await wait(30);s=st().S;ok(s.pos.slice(24,28).filter(p=>p<0).length===blackCen&&s.seq.length===2&&!s.used.length,'one Undo takes the automatic move back, keeping the throws');
  ok(!errs,'no script errors');process.exit()
})();
