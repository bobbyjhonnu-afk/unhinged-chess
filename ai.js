'use strict';
/* ---------- AI ---------- */
const VAL={p:100,n:320,b:330,r:500,q:900,k:0};
const PST={
  p:[0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
  n:[-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
  b:[-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10, -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
  r:[0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
  q:[-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
  k:[-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20]
};
function evaluate(s){
  let score=0;
  const b=s.board;
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
    const p=b[r][c];
    if(!p)continue;
    const rr=p.c==='w'?r:7-r;
    const v=VAL[p.t]+PST[p.t][rr*8+c];
    score+=p.c==='w'?v:-v;
  }
  return score;
}
function scoreMove(s,m){
  const b=s.board;
  const cap=m.ep?b[m.from[0]][m.to[1]]:b[m.to[0]][m.to[1]];
  let v=0;
  if(cap)v+=10*VAL[cap.t]-VAL[b[m.from[0]][m.from[1]].t];
  if(m.promo)v+=VAL[m.promo];
  return v;
}
function search(s,depth,alpha,beta){
  const moves=legalMoves(s);
  if(moves.length===0)return inCheck(s,s.turn)?-(100000+depth):0;
  if(depth<=0){
    const e=evaluate(s);
    return (s.turn==='w'?e:-e)+(Math.random()*4-2);
  }
  moves.sort((a,b)=>scoreMove(s,b)-scoreMove(s,a));
  let best=-Infinity;
  for(const m of moves){
    const ns=applyMove(s,m);
    const sc=-search(ns,depth-1,-beta,-alpha);
    if(sc>best)best=sc;
    if(best>alpha)alpha=best;
    if(alpha>=beta)break;
  }
  return best;
}
function bestMove(s){
  const moves=legalMoves(s);
  if(!moves.length)return null;
  const scored=moves.map(m=>{
    const ns=applyMove(s,m);
    return {m,score:-search(ns,2,-Infinity,Infinity)};
  });
  scored.sort((a,b)=>b.score-a.score);
  if(scored.length>1&&Math.random()<0.1){
    return scored[Math.floor(Math.random()*Math.min(scored.length,4))].m;
  }
  return scored[0].m;
}
