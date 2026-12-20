'use strict';
/* ---------- DOM / state ---------- */
const boardEl=document.getElementById('board');
const overlay=document.getElementById('overlay');
const ovTitle=document.getElementById('ovTitle');
const ovText=document.getElementById('ovText');
const promo=document.getElementById('promo');
const tickerEl=document.getElementById('ticker');
const statusEl=document.getElementById('status');
const turnDot=document.getElementById('turnDot');
const meterFill=document.getElementById('meterFill');
const fx=document.getElementById('fx');
const cells=[];
for(let i=0;i<64;i++){
  const cell=document.createElement('div');
  cell.className='cell';
  cell.addEventListener('click',()=>onCell(+cell.dataset.r,+cell.dataset.c));
  boardEl.appendChild(cell);
  cells.push(cell);
}
let state,mode='ai',humanColor='w',flip=false,freeOn=false;
let history=[],meter=0,gameOver=false,selected=null,legal=[],allLegal=[],lastMove=null,pendingPromo=null,aiThinking=false,gameId=0,soundOn=true;
let audioCtx=null;

/* ---------- rendering ---------- */
function render(){
  const b=state.board;
  let chkSq=null;
  if(!gameOver&&inCheck(state,state.turn))chkSq=findKing(b,state.turn);
  const targets=new Set();
  if(freeOn&&selected){
    for(let i=0;i<64;i++){
      const r=Math.floor(i/8),c=i%8;
      if(!(r===selected[0]&&c===selected[1]))targets.add(r*8+c);
    }
  }else{
    for(const m of legal)targets.add(m.to[0]*8+m.to[1]);
  }
  for(let i=0;i<64;i++){
    const dr=Math.floor(i/8),dc=i%8;
    const r=flip?7-dr:dr,c=flip?7-dc:dc;
    const cell=cells[i];
    cell.className='cell '+(((r+c)%2)?'dark':'light');
    cell.dataset.r=r;cell.dataset.c=c;
    const p=b[r][c];
    cell.innerHTML=p?'<span class="piece '+p.c+'">'+GLYPHS[p.t]+'</span>':'';
    if(selected&&selected[0]===r&&selected[1]===c)cell.classList.add('sel');
    if(targets.has(r*8+c))cell.classList.add(p?'capture':'target');
    if(lastMove&&((lastMove.from[0]===r&&lastMove.from[1]===c)||(lastMove.to[0]===r&&lastMove.to[1]===c)))cell.classList.add('last');
    if(chkSq&&chkSq[0]===r&&chkSq[1]===c)cell.classList.add('check');
  }
}
function updateMeter(){
  meterFill.style.width=meter+'%';
}
function updateFreeUI(){
  const btn=document.getElementById('btnFree');
  if(!btn)return;
  btn.textContent='Free Move: '+(freeOn?'ON':'OFF');
  btn.classList.toggle('on',freeOn);
}
function updateStatusUI(){
  if(gameOver)return;
  const chk=inCheck(state,state.turn);
  turnDot.className='dot '+state.turn;
  let txt;
  if(mode==='ai')txt=state.turn===humanColor?'Your move.':'Computer is scheming\u2026';
  else if(mode==='online'){
    if(!mp.connected)txt='Waiting for opponent\u2026';
    else txt=state.turn===mp.myColor?'Your move.':"Opponent's move.";
  }
  else txt=state.turn==='w'?"White's move.":"Black's move.";
  if(freeOn)txt='FREE MODE: move any piece anywhere.';
  if(chk)txt+=' CHECK!';
  statusEl.textContent=txt;
}
function showOverlay(title,text){
  ovTitle.textContent=title;
  ovText.textContent=text;
  overlay.classList.remove('hidden');
}
function hideOverlays(){
  overlay.classList.add('hidden');
  promo.classList.add('hidden');
}

/* ---------- game flow ---------- */
function startGame(newMode,color){
  gameId++;
  if(newMode)mode=newMode;
  if(color)humanColor=color;
  if(newMode&&newMode!=='online')mpClose();
  flip=(mode==='ai'&&humanColor==='b')||(mode==='online'&&!mp.isHost&&mp.myColor==='b');
  state=initState();
  history=[];meter=0;gameOver=false;selected=null;legal=[];lastMove=null;pendingPromo=null;aiThinking=false;
  allLegal=legalMoves(state);
  hideOverlays();
  const v=document.getElementById('verdict');
  if(v)v.classList.remove('show');
  updateMeter();updateStatusUI();render();updateFreeUI();
  say('New game. Same chaos.');
  if(mode==='ai'&&state.turn!==humanColor)aiTurn();
  if(mode==='online'&&mp.isHost&&mp.connected)onlineSync({line:'New game. Same chaos.'});
}
function refreshLegal(){
  allLegal=legalMoves(state);
}
function toggleFree(){
  freeOn=!freeOn;
  selected=null;legal=[];pendingPromo=null;promo.classList.add('hidden');
  updateFreeUI();render();updateStatusUI();
  const msg=freeOn?'FREE MODE ON. Move black or white pieces anywhere. The rules are gone.':'Free mode off. Back to normal chess. Pretend nothing happened.';
  say(msg,'unhinged');
  if(mode==='online'&&mp.isHost&&mp.connected)onlineSync({line:msg,unhinged:true});
}
function onCell(r,c){
  if(gameOver||pendingPromo||aiThinking)return;
  if(mode==='ai'&&state.turn!==humanColor)return;
  if(mode==='online'){
    if(!mp.connected)return;
    if(!mp.isHost&&!freeOn&&state.turn!==mp.myColor)return;
  }
  const p=state.board[r][c];
  if(freeOn){
    if(selected){
      if(selected[0]===r&&selected[1]===c){selected=null;render();return;}
      requestMove({from:selected,to:[r,c],free:true});
      return;
    }
    if(p){selected=[r,c];say(pick(TAUNTS[p.t]));sfx('select');render();}
    return;
  }
  if(selected){
    const ms=legal.filter(m=>m.to[0]===r&&m.to[1]===c);
    if(ms.length){
      if(ms.some(m=>m.promo)){
        pendingPromo=ms;
        promo.classList.remove('hidden');
        return;
      }
      requestMove(ms[0]);
      return;
    }
  }
  if(p&&p.c===state.turn){
    selected=[r,c];
    legal=allLegal.filter(m=>m.from[0]===r&&m.from[1]===c);
    say(pick(TAUNTS[p.t]));
    sfx('select');
  }else{
    selected=null;legal=[];
  }
  render();
}
function requestMove(m){
  if(mode==='online'&&!mp.isHost){
    mpSend({t:'move',move:m});
    selected=null;legal=[];pendingPromo=null;promo.classList.add('hidden');
    render();
    return;
  }
  doMove(m);
}
function doMove(m){
  const prev=state;
  const b=prev.board;
  const moving=b[m.from[0]][m.from[1]];
  if(!moving)return;
  let cap,promo=false,kingCaptured=false,freeMove=false;
  if(m.free){
    const res=applyFree(prev,m.from,m.to);
    if(!res)return;
    state=res.state;cap=res.cap;promo=res.promo;kingCaptured=res.kingCaptured;freeMove=true;
  }else{
    cap=m.ep?b[m.from[0]][m.to[1]]:b[m.to[0]][m.to[1]];
    state=applyMove(prev,m);
  }
  history.push({state:prev,lastMove,meter});
  lastMove=m;selected=null;legal=[];pendingPromo=null;
  refreshLegal();
  const chk=!freeMove&&inCheck(state,state.turn);
  let line='',gain=2,ended=false,evt=null;

  if(kingCaptured){
    gameOver=true;ended=true;
    const winner=moving.c==='w'?'White':'Black';
    line=pick(LINES.king);
    showOverlay('KINGNAPPED!',winner+' wins. '+line);
    say(line);sfx('win');shake();burst('\u{1F451}');
  }else if(!freeOn&&allLegal.length===0&&chk){
    gameOver=true;ended=true;
    const winner=state.turn==='w'?'Black':'White';
    line=pick(LINES.mate);
    showOverlay('CHECKMATE!',winner+' wins. '+line);
    say(line);sfx('win');shake();burst('\u{1F451}');
  }else if(!freeOn&&allLegal.length===0){
    gameOver=true;ended=true;
    line=pick(LINES.stale);
    showOverlay('STALEMATE!','Nobody wins. Everybody is disappointed.');
    say(line);sfx('check');
  }else if(state.halfmove>=100){
    gameOver=true;ended=true;
    line='DRAW! 50 moves without a capture or pawn move. The universe is bored.';
    showOverlay('DRAW!','50 moves without a capture or pawn move. The universe is bored.');
    say(line);
  }else{
    if(promo){gain+=12;line=pick(LINES.promotion);sfx('move');burst('\u{1F451}');}
    else if(m.ep){gain+=18;line=pick(LINES.ep);sfx('capture');shake();burst('\u{1FAE0}');}
    else if(cap){gain+=14;line=pick(LINES.capture).replace('{piece}',NAMES[cap.t]);sfx('capture');shake();burst('\u{1F4A5}');}
    else if(m.castle){gain+=8;line=pick(LINES.castle);sfx('move');}
    else if(freeMove){gain+=10;line=Math.random()<0.5?pick(LINES.free):'';sfx('move');}
    else{line=Math.random()<0.28?pick(LINES.move):'';sfx('move');}
    if(chk){gain+=8;if(!promo)line=pick(LINES.check);sfx('check');}
  }

  const verdict=judgeMove(prev,m,state,ended,freeOn);
  if(verdict){
    showVerdict(verdict.label,verdict.cls);
    if(verdict.line)line=verdict.line;
    gain+=verdict.gain;
    sfx(verdict.sfx);
  }

  if(!ended){
    meter+=gain;
    if(meter>=100){meter=0;evt=triggerChaos();}
    else if(line)say(line);
    updateMeter();
  }
  render();updateStatusUI();

  if(mode==='online'&&mp.isHost&&mp.connected){
    const said=ended?line:(evt?((EVENTS.find(e=>e.name===evt)||{}).line||line):line);
    onlineSync({line:said||null,unhinged:!!evt||kingCaptured,evt});
  }
  if(ended)return;
  if(mode==='ai'&&state.turn!==humanColor)aiTurn();
}
function aiTurn(){
  if(gameOver||mode!=='ai'||state.turn===humanColor)return;
  aiThinking=true;
  updateStatusUI();
  const id=gameId;
  setTimeout(()=>{
    if(id!==gameId)return;
    aiThinking=false;
    if(gameOver||mode!=='ai'||state.turn===humanColor)return;
    const m=bestMove(state);
    if(m)doMove(m);
  },520);
}
function undo(){
  if(mode==='online'&&!mp.isHost){say('Only the host can undo. Host privilege.');return;}
  if(!history.length||aiThinking)return;
  gameId++;
  let snap;
  if(mode==='ai'){
    do{snap=history.pop();}while(history.length&&snap.state.turn!==humanColor);
  }else{
    snap=history.pop();
  }
  state=snap.state;lastMove=snap.lastMove;meter=snap.meter;
  gameOver=false;selected=null;legal=[];pendingPromo=null;
  refreshLegal();hideOverlays();
  updateMeter();updateStatusUI();render();
  const msg='Undo! That move never happened. Probably.';
  say(msg);
  if(mode==='online'&&mp.isHost&&mp.connected)onlineSync({line:msg});
  if(mode==='ai'&&state.turn!==humanColor)aiTurn();
}

/* ---------- wiring ---------- */
document.getElementById('btnWhite').addEventListener('click',()=>startGame('ai','w'));
document.getElementById('btnBlack').addEventListener('click',()=>startGame('ai','b'));
document.getElementById('btn2p').addEventListener('click',()=>startGame('2p','w'));
document.getElementById('btnUndo').addEventListener('click',undo);
document.getElementById('btnHost').addEventListener('click',()=>startOnline());
document.getElementById('btnJoin').addEventListener('click',joinOnline);
document.getElementById('roomInput').addEventListener('keydown',e=>{if(e.key==='Enter')joinOnline();});
document.getElementById('btnFree').addEventListener('click',()=>{
  if(mode==='online'&&!mp.isHost){say('Only the host can change the rules. Host privilege.');return;}
  toggleFree();
});
document.getElementById('btnLab').addEventListener('click',()=>{
  labsodsid();
  meter+=10;
  if(meter>=100){meter=0;setTimeout(triggerChaos,400);}
  updateMeter();
});
document.getElementById('ovBtn').addEventListener('click',()=>{
  if(mode==='online'){
    if(mp.isHost)startGame('online','w');
    else if(mp.connected){mpSend({t:'rematch'});say('Rematch requested. Waiting for the host...');}
    return;
  }
  startGame(mode,humanColor);
});
document.getElementById('btnSound').addEventListener('click',function(){
  soundOn=!soundOn;
  this.textContent='Sound: '+(soundOn?'ON':'OFF');
});
document.getElementById('btnDuck').addEventListener('click',()=>{
  duckParade();sfx('quack');
  say('You released the duck. Why would you do that.','unhinged');
  meter+=5;
  if(meter>=100){meter=0;setTimeout(triggerChaos,400);}
  updateMeter();
});
promo.querySelectorAll('button').forEach(btn=>{
  btn.addEventListener('click',()=>{
    if(!pendingPromo)return;
    const val=btn.dataset.promo;
    const m=pendingPromo.find(x=>x.promo===val);
    promo.classList.add('hidden');
    pendingPromo=null;
    if(m)requestMove(m);
  });
});
let typed='';
document.addEventListener('keydown',e=>{
  if(typeof e.key!=='string'||e.key.length!==1)return;
  typed=(typed+e.key.toLowerCase()).slice(-12);
  if(typed.endsWith('labsodsid')){typed='';labsodsid();}
});

startGame('ai','w');
