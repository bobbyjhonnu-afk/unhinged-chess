'use strict';
/* ---------- free move mode: move black or white pieces anywhere ---------- */
function applyFree(s0,from,to){
  const s=cloneState(s0);
  const b=s.board;
  const p=b[from[0]][from[1]];
  if(!p)return null;
  if(from[0]===to[0]&&from[1]===to[1])return null;
  const orig=p.t,color=p.c;
  const cap=b[to[0]][to[1]];
  b[from[0]][from[1]]=null;
  b[to[0]][to[1]]=p;
  let promo=false;
  if(orig==='p'&&(to[0]===0||to[0]===7)){p.t='q';promo=true;}
  if(orig==='k'){s.castling[color+'K']=false;s.castling[color+'Q']=false;}
  const touch=(r,c)=>{
    if(r===7&&c===0)s.castling.wQ=false;
    if(r===7&&c===7)s.castling.wK=false;
    if(r===0&&c===0)s.castling.bQ=false;
    if(r===0&&c===7)s.castling.bK=false;
  };
  if(orig==='r')touch(from[0],from[1]);
  touch(to[0],to[1]);
  s.ep=null;
  if(orig==='p'||cap)s.halfmove=0;else s.halfmove++;
  if(color==='b')s.fullmove++;
  s.turn=color==='w'?'b':'w';
  return {state:s,cap:cap||null,promo,kingCaptured:!!(cap&&cap.t==='k')};
}

/* ---------- BRILLIANT / BLUNDER judge ---------- */
function judgeMove(prev,m,next,ended,freeOn){
  if(ended)return null;
  if(freeOn)return {label:pick(FREE_LABELS),cls:'chaos',gain:6,sfx:'move',line:null};
  // compare the played move with the best other move (both 2 plies deep, mover's view)
  const actual=-search(next,2);
  let best=-Infinity;
  for(const x of legalMoves(prev)){
    const same=x.from[0]===m.from[0]&&x.from[1]===m.from[1]&&x.to[0]===m.to[0]&&x.to[1]===m.to[1]&&(x.promo||null)===(m.promo||null);
    if(same)continue;
    const sc=-search(applyMove(prev,x),2);
    if(sc>best)best=sc;
  }
  if(best===-Infinity)return null;
  const delta=actual-best;
  let kind=null;
  if(actual>=90000)kind='brilliant';
  else if(delta<=-150)kind='blunder';
  else if(delta<=-60)kind='inaccuracy';
  else if(delta>=200)kind='brilliant';
  else if(delta>=80)kind='nice';
  if(!kind)return null;
  const v=VERDICTS[kind];
  return {label:v.label,cls:v.cls,gain:v.gain,sfx:v.sfx,line:pick(v.lines)};
}
function showVerdict(label,cls){
  const el=document.getElementById('verdict');
  if(!el)return;
  el.textContent=label;
  el.className='verdict '+cls;
  void el.offsetWidth;
  el.classList.add('show');
  clearTimeout(showVerdict.t);
  showVerdict.t=setTimeout(()=>{el.classList.remove('show');},1700);
}

/* ---------- LABSODSID ---------- */
function labsodsid(){
  const old=document.getElementById('labsodsid');
  if(old)old.remove();
  const el=document.createElement('div');
  el.id='labsodsid';
  el.innerHTML='<div class="lab-eye">\u{1F441}\uFE0F</div><div class="lab-name">LABSODSID</div><div class="lab-sub">LABSODSID EXISTS</div>';
  document.body.appendChild(el);
  sfx('quack');
  say(pick(LAB_LINES),'unhinged');
  burst('\u{1F441}\uFE0F');
  setTimeout(()=>{el.classList.add('out');},4600);
  setTimeout(()=>{el.remove();},5400);
}
