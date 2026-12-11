const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(__dirname+'/../chopaat.html','utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://example.test/'});
const w=dom.window;let errs=0;w.addEventListener('error',e=>{errs++;console.log('ERR',e.message)});const d=w.document;
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const click=el=>el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
const piece=k=>d.querySelector(`#board [data-act=piece][data-k="${k}"]`);
const cell=c=>d.querySelector(`#board [data-act=cell][data-cell="${c}"]`);
const pos=()=>JSON.parse(w.localStorage.getItem('chopaat10')).S.pos;
setTimeout(()=>{
  click(d.getElementById('edit'));ok(!d.getElementById('editBox').hidden,'edit panel shows');
  ok(!d.querySelector('#board [data-act=move]'),'no move markers while editing');
  // stacking: red piece 1 (pos 15) onto red piece 0 (pos 3)
  click(piece(1));click(piece(0));ok(pos()[1]===3,'red piece stacked onto red piece: '+pos()[1]);
  ok(/stack of 2/.test(d.getElementById('pieceBox').textContent),'panel shows stack of 2');
  // stack onto opponent: green piece 8 (pos 9) onto red stack
  click(piece(8));click(piece(0));ok(/not on Green/.test(d.getElementById('editHint').textContent),'off-route square refused');
  click(piece(2));const P=(()=>{const m={exports:{}};new Function('module',require('fs').readFileSync(__dirname+'/../src/engine.js','utf8')+';module.exports.PATH=PATH')(m);return m.exports.PATH})();ok(P[1][pos()[8]]===P[0][pos()[2]],'green stacked onto red piece on the outside track');
  const nG=pos().slice(8,16).filter(x=>x===pos()[8]).length;click(piece(8));click(d.querySelector('#pieceBox [data-add]'));ok(pos().slice(8,16).filter(x=>x===pos()[8]).length===nG+1,'add one from centre grows stack');
  click(d.querySelector('#pieceBox [data-rem]'));ok(pos().slice(8,16).filter(x=>x===pos()[8]).length===nG,'send one to centre shrinks stack');
  // add from centre
  // direction: red piece 2 to own middle lane cell (arm0,col0,r3) = 8+3=11
  click(piece(3));click(cell(11));ok(pos()[3]===3||pos()[3]===79,'placed in lane: '+pos()[3]);
  const before=pos()[3];click(d.querySelector('#pieceBox [data-dir=in]'));ok(pos()[3]===79,'direction toggled to coming home: '+before+'->'+pos()[3]);
  click(d.querySelector('#pieceBox [data-dir=out]'));ok(pos()[3]===3,'toggled back to going out');
  click(d.querySelector('#pieceBox [data-dir=in]'));ok(d.querySelectorAll('#board circle[r="'+(.17*.95)+'"]').length>=1,'direction badge drawn');
  // seats: bottom -> Yellow
  const s0=d.querySelector('#seats select[data-seat="0"]');s0.value='2';s0.dispatchEvent(new w.Event('change',{bubbles:true}));
  const R=JSON.parse(w.localStorage.getItem('chopaat10')).R;ok(R.col.join()==='2,1,0,3','seats swapped: '+R.col);
  ok(d.getElementById('teamsLbl').textContent.startsWith('Yellow + Red'),'partner label: '+d.getElementById('teamsLbl').textContent);
  ok(d.getElementById('turnName').textContent.startsWith('Yellow'),'turn shows seat colour: '+d.getElementById('turnName').textContent);
  // undo + leave edit and engine still runs
  click(d.getElementById('edit'));
  setTimeout(()=>{ok(d.querySelectorAll('#moves .steps li').length>0&&d.querySelectorAll('.opt').length>0,'engine shows best move and options after edit: '+d.querySelectorAll('.opt').length);ok(!errs,'no script errors');process.exit()},1500)
},300);
