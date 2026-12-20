'use strict';
/* ---------- constants ---------- */
const GLYPHS={k:'\u265A',q:'\u265B',r:'\u265C',b:'\u265D',n:'\u265E',p:'\u265F'};
const NAMES={p:'pawn',n:'knight (horse)',b:'bishop',r:'rook (tower)',q:'queen',k:'king'};
const KN=[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
const KD=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
const BISH=[[-1,-1],[-1,1],[1,-1],[1,1]];
const ROOK=[[-1,0],[1,0],[0,-1],[0,1]];

/* ---------- chess engine ---------- */
function inB(r,c){return r>=0&&r<8&&c>=0&&c<8;}
function pick(a){return a[Math.floor(Math.random()*a.length)];}
function cloneState(s){
  return {board:s.board.map(row=>row.map(p=>p?{t:p.t,c:p.c}:null)),turn:s.turn,castling:{...s.castling},ep:s.ep?[s.ep[0],s.ep[1]]:null,halfmove:s.halfmove,fullmove:s.fullmove};
}
function initState(){
  const back=['r','n','b','q','k','b','n','r'];
  const board=Array.from({length:8},()=>Array(8).fill(null));
  for(let c=0;c<8;c++){
    board[0][c]={t:back[c],c:'b'};
    board[1][c]={t:'p',c:'b'};
    board[6][c]={t:'p',c:'w'};
    board[7][c]={t:back[c],c:'w'};
  }
  return {board,turn:'w',castling:{wK:true,wQ:true,bK:true,bQ:true},ep:null,halfmove:0,fullmove:1};
}
function isAttacked(b,r,c,by){
  const pd=by==='w'?1:-1;
  for(const dc of [-1,1]){const pr=r+pd,pc=c+dc;if(inB(pr,pc)){const p=b[pr][pc];if(p&&p.c===by&&p.t==='p')return true;}}
  for(const [dr,dc] of KN){const tr=r+dr,tc=c+dc;if(inB(tr,tc)){const p=b[tr][tc];if(p&&p.c===by&&p.t==='n')return true;}}
  for(const [dr,dc] of KD){const tr=r+dr,tc=c+dc;if(inB(tr,tc)){const p=b[tr][tc];if(p&&p.c===by&&p.t==='k')return true;}}
  for(const [dr,dc] of ROOK){let tr=r+dr,tc=c+dc;while(inB(tr,tc)){const p=b[tr][tc];if(p){if(p.c===by&&(p.t==='r'||p.t==='q'))return true;break;}tr+=dr;tc+=dc;}}
  for(const [dr,dc] of BISH){let tr=r+dr,tc=c+dc;while(inB(tr,tc)){const p=b[tr][tc];if(p){if(p.c===by&&(p.t==='b'||p.t==='q'))return true;break;}tr+=dr;tc+=dc;}}
  return false;
}
function findKing(b,color){
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){const p=b[r][c];if(p&&p.c===color&&p.t==='k')return [r,c];}
  return null;
}
function inCheck(s,color){
  const k=findKing(s.board,color);
  if(!k)return false;
  return isAttacked(s.board,k[0],k[1],color==='w'?'b':'w');
}
function genPseudo(s,color){
  const b=s.board,out=[];
  const add=(fr,fc,tr,tc)=>{if(!inB(tr,tc))return;const t=b[tr][tc];if(t&&t.c===color)return;out.push({from:[fr,fc],to:[tr,tc]});};
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
    const p=b[r][c];if(!p||p.c!==color)continue;
    if(p.t==='p'){
      const dir=color==='w'?-1:1,start=color==='w'?6:1,promoR=color==='w'?0:7;
      const one=r+dir;
      const pushPawn=(tr,tc)=>{if(tr===promoR){for(const q of ['q','r','b','n'])out.push({from:[r,c],to:[tr,tc],promo:q});}else out.push({from:[r,c],to:[tr,tc]});};
      if(inB(one,c)&&!b[one][c]){
        pushPawn(one,c);
        const two=r+2*dir;
        if(r===start&&!b[two][c])out.push({from:[r,c],to:[two,c]});
      }
      for(const dc of [-1,1]){
        const tc=c+dc;
        if(!inB(one,tc))continue;
        if(b[one][tc]&&b[one][tc].c!==color)pushPawn(one,tc);
        else if(s.ep&&s.ep[0]===one&&s.ep[1]===tc)out.push({from:[r,c],to:[one,tc],ep:true});
      }
    }else if(p.t==='n'){
      for(const [dr,dc] of KN)add(r,c,r+dr,c+dc);
    }else if(p.t==='k'){
      for(const [dr,dc] of KD)add(r,c,r+dr,c+dc);
      const opp=color==='w'?'b':'w';
      const row=color==='w'?7:0;
      if(r===row&&c===4&&!isAttacked(b,row,4,opp)){
        const rk=b[row][7],rq=b[row][0];
        if(s.castling[color+'K']&&!b[row][5]&&!b[row][6]&&rk&&rk.t==='r'&&rk.c===color&&!isAttacked(b,row,5,opp)&&!isAttacked(b,row,6,opp))out.push({from:[r,c],to:[row,6],castle:'K'});
        if(s.castling[color+'Q']&&!b[row][1]&&!b[row][2]&&!b[row][3]&&rq&&rq.t==='r'&&rq.c===color&&!isAttacked(b,row,3,opp)&&!isAttacked(b,row,2,opp))out.push({from:[r,c],to:[row,2],castle:'Q'});
      }
    }else{
      const dirs=p.t==='b'?BISH:p.t==='r'?ROOK:BISH.concat(ROOK);
      for(const [dr,dc] of dirs){
        let tr=r+dr,tc=c+dc;
        while(inB(tr,tc)){
          const t=b[tr][tc];
          if(t){if(t.c!==color)out.push({from:[r,c],to:[tr,tc]});break;}
          out.push({from:[r,c],to:[tr,tc]});
          tr+=dr;tc+=dc;
        }
      }
    }
  }
  return out;
}
function applyMove(s0,m){
  const s=cloneState(s0);
  const b=s.board;
  const p=b[m.from[0]][m.from[1]];
  const color=p.c;
  const origType=p.t;
  const cap=m.ep?b[m.from[0]][m.to[1]]:b[m.to[0]][m.to[1]];
  b[m.from[0]][m.from[1]]=null;
  if(m.ep)b[m.from[0]][m.to[1]]=null;
  b[m.to[0]][m.to[1]]=p;
  if(m.promo)p.t=m.promo;
  if(m.castle){
    const row=color==='w'?7:0;
    if(m.castle==='K'){b[row][5]=b[row][7];b[row][7]=null;}
    else{b[row][3]=b[row][0];b[row][0]=null;}
  }
  if(origType==='k'){s.castling[color+'K']=false;s.castling[color+'Q']=false;}
  const touch=(r,c)=>{
    if(r===7&&c===0)s.castling.wQ=false;
    if(r===7&&c===7)s.castling.wK=false;
    if(r===0&&c===0)s.castling.bQ=false;
    if(r===0&&c===7)s.castling.bK=false;
  };
  if(origType==='r')touch(m.from[0],m.from[1]);
  touch(m.to[0],m.to[1]);
  s.ep=null;
  if(origType==='p'&&Math.abs(m.to[0]-m.from[0])===2)s.ep=[(m.to[0]+m.from[0])/2,m.to[1]];
  if(origType==='p'||cap)s.halfmove=0;else s.halfmove++;
  if(color==='b')s.fullmove++;
  s.turn=color==='w'?'b':'w';
  return s;
}
function legalMoves(s,color=s.turn){
  const res=[];
  for(const m of genPseudo(s,color)){
    const ns=applyMove(s,m);
    if(!inCheck(ns,color))res.push(m);
  }
  return res;
}
