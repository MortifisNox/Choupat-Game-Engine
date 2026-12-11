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
  let s=st();ok(s.S.pos.every(p=>p===-1)&&s.S.turn===1,'fresh board, Green to throw first');
  ok(!d.getElementById('sheet').classList.contains('open'),'sheet closes after start');

  // Green throws 25+1 then 3: an opponent turn
  throwK(5);throwK(3);await wait(50);
  ok(d.getElementById('throwCard').hidden&&!d.getElementById('moveArea').hidden,'throw pad swaps for the move controls');
  ok(d.getElementById('movesCard').hidden&&d.getElementById('playBtn').hidden,'no engine advice on an opponent turn');
  ok([...d.querySelectorAll('#units button')].map(x=>x.textContent).join()==='25,3,1','numbers to play listed: 25,3,1');

  // piece first: tap a Green piece in the centre; rings show every square the numbers reach, alone or added up
  const rings=()=>[...d.querySelectorAll('#board [data-act=dest]')].map(g=>g.textContent).sort();
  click(piece(8));ok(!d.querySelector('#hand .mv'),'no option list to read: just tap the board');
  ok(rings().join()==='1,25,25+1,25+3,25+3+1,3,3+1','any number brings a piece out: rings for 1, 3, 3+1, 25, 25+1, 25+3, 25+3+1: '+rings().join(' | '));
  click([...d.querySelectorAll('#board [data-act=dest]')].find(g=>g.textContent==='1'));await wait(30);
  s=st();ok(s.S.pos[8]===0&&s.S.used.join()==='1','Green piece brought out with the 1');
  ok(rings().length===3,'piece stays picked: rings for 3, 25 and 25+3 next');
  // tapping a number while a piece is picked plays it on that piece
  click(unit(25));await wait(30);s=st();ok(s.S.pos[8]===25,'tap 25 moves the picked piece on');

  // End turn early needs a second tap because the 3 can still be played
  const end=d.getElementById('endTurn');click(end);ok(st().S.turn===1&&end.dataset.armed==='1','first tap on End turn asks to confirm');
  click(end);await wait(30);s=st();ok(s.S.turn===2&&s.S.seq.length===0&&s.S.used.length===0,'turn passes to Yellow with a clean slate');

  // Undo brings back the half-played turn; number first then piece finishes it and the turn ends by itself
  click(d.getElementById('undo'));await wait(30);s=st();ok(s.S.turn===1&&s.S.pos[8]===25&&s.S.used.join()==='1,25','undo restores the half-played turn');
  click(unit(3));ok(unit(3).getAttribute('aria-pressed')==='true','tapping a number arms it');
  ok(d.querySelectorAll('#board [data-act=dest]').length>=1,'armed number shows landing rings for every piece that can use it');
  click(piece(8));await wait(30);s=st();
  ok(s.S.turn===2&&s.S.pos[8]===28,'number then piece plays it, and the turn ends by itself with nothing left');
  ok(/Yellow's turn/.test(toast()),'toast says whose turn it is: '+toast());
  click(d.getElementById('undo'));await wait(30);s=st();ok(s.S.turn===1&&s.S.used.length===3,'undo after the auto end comes back to the finished turn');
  ok(/All numbers played/.test(d.getElementById('hand').textContent)&&d.getElementById('endTurn').className==='go','it shows all numbers played and a main End turn button');
  click(d.getElementById('endTurn'));await wait(30);ok(st().S.turn===2,'End turn moves on');

  // a throw with no possible move ends the turn by itself: Yellow has seven pieces home and one on 81, so a 3 overshoots
  click(d.getElementById('edit'));
  for(let k=16;k<23;k++){click(piece(k));click(d.querySelector('#editBox [data-home]'))}
  click(piece(23));click(d.querySelector(`#board [data-act=cell][data-cell="${E.PATH[2][81]}"]`));
  if(st().S.pos[23]!==81)click(d.querySelector('#editBox [data-dir="in"]'));
  click(d.getElementById('editDone'));
  ok(st().S.pos.slice(16,24).join()==='83,83,83,83,83,83,83,81','edit board: Yellow seven home, one on 81');
  throwK(3);await wait(30);
  ok(st().S.turn===3&&/No move with 3/.test(toast()),'Yellow cannot use a 3 that overshoots home: turn passes to Black');

  // capture by hand: Red piece lands on a lone Green piece (on a plain, non-safe square)
  const P=E.PATH;let gi=30;while(E.SAFE[P[1][gi]])gi++;
  const redIdx=P[0].indexOf(P[1][gi]);ok(redIdx>4,'Green square '+gi+' sits on Red\'s route at '+redIdx);
  click(d.getElementById('edit'));ok(!d.getElementById('editBox').hidden,'edit board shows in the dock');
  click(piece(8));click(d.querySelector(`#board [data-act=cell][data-cell="${P[1][gi]}"]`));
  click(piece(0));click(d.querySelector(`#board [data-act=cell][data-cell="${P[0][redIdx-4]}"]`));
  click(d.getElementById('editDone'));
  ok(st().S.pos[8]===gi&&st().S.pos[0]===redIdx-4,'edit board placed both pieces');
  click(d.querySelector('#who2 button[data-c="0"]'));throwK(4);await wait(30);
  ok(/Red/.test(d.getElementById('turnName').textContent),'on Red\'s turn');
  click(piece(0));
  const cap=[...d.querySelectorAll('#board [data-act=dest]')].find(g=>g.textContent==='4');ok(cap&&/ff6b5b/.test(cap.innerHTML),'ring for 4 is red: it captures');
  click(cap);await wait(30);s=st();ok(s.S.pos[8]===-1&&s.S.turn===0&&s.S.capUsed===true,'Green sent back, turn ends by itself, Red gets the bonus throw');
  ok(/Captured 1 Green/.test(toast()),'toast reports the capture: '+toast());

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

  // keyboard entry of throws
  d.body.dispatchEvent(new w.KeyboardEvent('keydown',{key:'2',bubbles:true}));ok(st().S.seq.join()==='2','key 2 enters a throw');
  click(d.getElementById('undo'));ok(st().S.seq.length===0,'undo removes it');

  // auto end can be switched off
  const au=d.getElementById('auto');au.checked=false;au.dispatchEvent(new w.Event('change',{bubbles:true}));
  click(d.querySelector('#who2 button[data-c="2"]'));throwK(3);await wait(30);ok(st().S.turn===2&&/None of these numbers/.test(d.getElementById('hand').textContent),'with auto end off, a no-move turn waits for End turn');

  ok(!errs,'no script errors');process.exit()
})();
