'use strict';
/* ---------- unhinged content ---------- */
const LINES={
  capture:[
    'VIOLENCE! The {piece} is gone forever.',
    'RIP {piece}. It had a family.',
    'That {piece} just got evicted.',
    'BRUTAL. Somewhere, a {piece} funeral is happening.',
    'The {piece} has been deleted from existence.',
    "That's one less {piece} in the world. How does that make you feel?"
  ],
  check:[
    'CHECK! The king is having a bad day.',
    'The king would like to speak to your manager.',
    'CHECK. Somebody call an ambulance.',
    "The king is sweating. Look at him.",
    "CHECK! He's not okay."
  ],
  castle:[
    'CASTLING! The king runs away like a coward.',
    'The king hid behind a tower. Classic.',
    'Castled! That is technically legal and emotionally questionable.'
  ],
  promotion:[
    'PROMOTION! The pawn went to the gym and came back a QUEEN.',
    'That pawn is now a queen. Character development.',
    'A pawn just got promoted. It will not forget this.'
  ],
  ep:[
    'EN PASSANT! The most illegal-looking legal move in history.',
    "EN PASSANT! Google it. I'll wait."
  ],
  mate:[
    'CHECKMATE! The king has been eliminated. His reign was mid.',
    'CHECKMATE! Somebody get this king a therapist.',
    "CHECKMATE! That's it. Game over. Go touch grass."
  ],
  stale:[
    'STALEMATE. Nobody wins. Everybody is disappointed.',
    'Stalemate. The most awkward way to end a fight.'
  ],
  move:[
    'A bold move. Probably.',
    "Interesting. I have no idea if that's good.",
    "The plot thickens. Or maybe it's just the mold.",
    "I've seen better. I've seen worse. Mostly worse.",
    "That's chess, baby!",
    'Somewhere, a grandmaster just felt a chill.',
    'The board is judging you.'
  ]
};
const TAUNTS={
  p:["I am small but I have dreams.","One day I'll be a queen. You'll see.","I'm just a little guy. Leave me alone."],
  n:["NEIGH. I mean... hi.","The horse is feeling violent today.","I move in an L. I don't make the rules. I do make the rules.","Clip clop. Fear me."],
  b:["Forgive me, for I am about to sin.","I only walk diagonally. Like a weirdo.","Blessed be this little tower with a hat."],
  r:["I am a tower. I have opinions.","CASTLE TIME. Rawr.","I go in straight lines. No detours."],
  q:["Bow before me.","I can move anywhere. Literally anywhere.","I am the main character."],
  k:["I am the king. I do not run. (I am running.)","Don't talk to me. I'm busy being important.","I'm surrounded by idiots."]
};
const EVENTS=[
  {line:'UNHINGED EVENT: The board is having a tantrum.',fn:()=>shake()},
  {line:"UNHINGED EVENT: It's raining nonsense!",fn:()=>rain()},
  {line:"UNHINGED EVENT: Colors?? Who needs 'em.",fn:()=>invert()},
  {line:'UNHINGED EVENT: Board goes brrrrr.',fn:()=>spin()},
  {line:'UNHINGED EVENT: DUCK PARADE!',fn:()=>duckParade()}
];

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
let state,mode='ai',humanColor='w',flip=false;
let history=[],meter=0,gameOver=false,selected=null,legal=[],allLegal=[],lastMove=null,pendingPromo=null,aiThinking=false,gameId=0,soundOn=true;
let audioCtx=null;

/* ---------- sound ---------- */
function sfx(kind){
  if(!soundOn)return;
  try{
    audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();
    const t=audioCtx.currentTime;
    const mk=(freq,start,dur,type,vol)=>{
      const o=audioCtx.createOscillator(),g=audioCtx.createGain();
      o.type=type;o.frequency.setValueAtTime(freq,t+start);
      g.gain.setValueAtTime(vol,t+start);g.gain.exponentialRampToValueAtTime(0.0001,t+start+dur);
      o.connect(g);g.connect(audioCtx.destination);o.start(t+start);o.stop(t+start+dur+0.02);
    };
    if(kind==='select')mk(660,0,0.05,'sine',0.04);
    else if(kind==='move')mk(330,0,0.08,'triangle',0.06);
    else if(kind==='capture'){mk(200,0,0.12,'sawtooth',0.08);mk(120,0.06,0.15,'sawtooth',0.08);}
    else if(kind==='check'){mk(880,0,0.1,'square',0.05);mk(880,0.14,0.1,'square',0.05);}
    else if(kind==='win')[523,659,784,1047].forEach((f,i)=>mk(f,i*0.1,0.18,'triangle',0.07));
    else if(kind==='quack'){mk(420,0,0.09,'sawtooth',0.07);mk(300,0.1,0.12,'sawtooth',0.07);}
  }catch(e){}
}

/* ---------- effects ---------- */
function say(text,cls){
  tickerEl.textContent=text;
  tickerEl.className='ticker'+(cls?' '+cls:'');
  tickerEl.style.animation='none';void tickerEl.offsetWidth;tickerEl.style.animation='';
}
function shake(){
  if(!boardEl.classList.contains('shake')){
    boardEl.classList.add('shake');
    setTimeout(()=>boardEl.classList.remove('shake'),440);
  }
}
function spin(){
  if(!boardEl.classList.contains('spin')){
    boardEl.classList.add('spin');
    setTimeout(()=>boardEl.classList.remove('spin'),920);
  }
}
function invert(){
  document.body.classList.add('invert');
  setTimeout(()=>document.body.classList.remove('invert'),900);
}
function rain(){
  const emo=['\u265F','\u{1F986}','\u{1F635}','\u{1F4A5}','\u{1F9E0}','\u{1F434}','\u{1F451}','\u{1FAE0}','\u{1F525}'];
  for(let i=0;i<28;i++){
    const s=document.createElement('span');
    s.className='fall';
    s.textContent=pick(emo);
    s.style.left=(Math.random()*100)+'vw';
    s.style.animationDelay=(Math.random()*0.8)+'s';
    s.style.animationDuration=(1.8+Math.random()*1.5)+'s';
    s.style.fontSize=(18+Math.random()*30)+'px';
    fx.appendChild(s);
    setTimeout(()=>s.remove(),4300);
  }
}
function burst(emoji){
  const rect=boardEl.getBoundingClientRect();
  for(let i=0;i<10;i++){
    const s=document.createElement('span');
    s.className='burst';
    s.textContent=emoji;
    s.style.left=(rect.left+rect.width/2)+'px';
    s.style.top=(rect.top+rect.height/2)+'px';
    const ang=Math.random()*Math.PI*2,d=60+Math.random()*140;
    s.style.setProperty('--dx',(Math.cos(ang)*d)+'px');
    s.style.setProperty('--dy',(Math.sin(ang)*d)+'px');
    s.style.fontSize=(18+Math.random()*18)+'px';
    fx.appendChild(s);
    setTimeout(()=>s.remove(),900);
  }
}
function duckParade(){
  for(let i=0;i<7;i++){
    const s=document.createElement('span');
    s.className='duck';
    s.textContent='\u{1F986}';
    s.style.animationDelay=(i*0.22)+'s';
    s.style.bottom=(4+Math.random()*22)+'%';
    s.style.fontSize=(32+Math.random()*22)+'px';
    fx.appendChild(s);
    setTimeout(()=>s.remove(),4200+i*220);
  }
}
function triggerChaos(){
  const e=pick(EVENTS);
  e.fn();
  say(e.line,'unhinged');
  sfx('check');
}

/* ---------- rendering ---------- */
function render(){
  const b=state.board;
  let chkSq=null;
  if(!gameOver&&inCheck(state,state.turn))chkSq=findKing(b,state.turn);
  const targets=new Set(legal.map(m=>m.to[0]*8+m.to[1]));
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
function updateStatusUI(){
  if(gameOver)return;
  const chk=inCheck(state,state.turn);
  turnDot.className='dot '+state.turn;
  let txt;
  if(mode==='ai')txt=state.turn===humanColor?'Your move.':'Computer is scheming\u2026';
  else txt=state.turn==='w'?"White's move.":"Black's move.";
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
  flip=(mode==='ai'&&humanColor==='b');
  state=initState();
  history=[];meter=0;gameOver=false;selected=null;legal=[];lastMove=null;pendingPromo=null;aiThinking=false;
  allLegal=legalMoves(state);
  hideOverlays();
  updateMeter();updateStatusUI();render();
  say('New game. Same chaos.');
  if(mode==='ai'&&state.turn!==humanColor)aiTurn();
}
function refreshLegal(){
  allLegal=legalMoves(state);
}
function onCell(r,c){
  if(gameOver||pendingPromo||aiThinking)return;
  if(mode==='ai'&&state.turn!==humanColor)return;
  const p=state.board[r][c];
  if(selected){
    const ms=legal.filter(m=>m.to[0]===r&&m.to[1]===c);
    if(ms.length){
      if(ms.some(m=>m.promo)){
        pendingPromo=ms;
        promo.classList.remove('hidden');
        return;
      }
      doMove(ms[0]);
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
function doMove(m){
  const b=state.board;
  const moving=b[m.from[0]][m.from[1]];
  const origType=moving.t;
  const cap=m.ep?b[m.from[0]][m.to[1]]:b[m.to[0]][m.to[1]];
  history.push({state,lastMove,meter});
  state=applyMove(state,m);
  lastMove=m;selected=null;legal=[];pendingPromo=null;
  refreshLegal();
  const chk=inCheck(state,state.turn);
  let line='',gain=2,ended=false;

  if(allLegal.length===0&&chk){
    gameOver=true;ended=true;
    const winner=state.turn==='w'?'Black':'White';
    line=pick(LINES.mate);
    showOverlay('CHECKMATE!',winner+' wins. '+line);
    say(line);sfx('win');shake();burst('\u{1F451}');
  }else if(allLegal.length===0){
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
    if(m.promo){gain+=12;line=pick(LINES.promotion);sfx('move');burst('\u{1F451}');}
    else if(m.ep){gain+=18;line=pick(LINES.ep);sfx('capture');shake();burst('\u{1FAE0}');}
    else if(cap){gain+=14;line=pick(LINES.capture).replace('{piece}',NAMES[cap.t]);sfx('capture');shake();burst('\u{1F4A5}');}
    else if(m.castle){gain+=8;line=pick(LINES.castle);sfx('move');}
    else{line=Math.random()<0.28?pick(LINES.move):'';sfx('move');}
    if(chk){gain+=8;if(!m.promo)line=pick(LINES.check);sfx('check');}
  }

  if(!ended){
    meter+=gain;
    if(meter>=100){meter=0;triggerChaos();}
    else if(line)say(line);
    updateMeter();
  }
  render();updateStatusUI();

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
  say('Undo! That move never happened. Probably.');
  if(mode==='ai'&&state.turn!==humanColor)aiTurn();
}

/* ---------- wiring ---------- */
document.getElementById('btnWhite').addEventListener('click',()=>startGame('ai','w'));
document.getElementById('btnBlack').addEventListener('click',()=>startGame('ai','b'));
document.getElementById('btn2p').addEventListener('click',()=>startGame('2p','w'));
document.getElementById('btnUndo').addEventListener('click',undo);
document.getElementById('ovBtn').addEventListener('click',()=>startGame(mode,humanColor));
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
    if(m)doMove(m);
  });
});

startGame('ai','w');
