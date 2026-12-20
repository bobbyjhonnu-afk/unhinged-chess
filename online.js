'use strict';
/* ---------- real online multiplayer (PeerJS, no account needed) ---------- */
const MP_PREFIX='uch-';
const mp={peer:null,conn:null,isHost:false,code:null,myColor:'w',connected:false};
function makeCode(){
  const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s='';
  for(let i=0;i<4;i++)s+=A[Math.floor(Math.random()*A.length)];
  return s;
}
function mpUI(text){
  const el=document.getElementById('mpStatus');
  if(el)el.textContent=text;
}
function mpClose(){
  try{if(mp.conn)mp.conn.close();}catch(e){}
  try{if(mp.peer)mp.peer.destroy();}catch(e){}
  mp.peer=null;mp.conn=null;mp.isHost=false;mp.code=null;mp.connected=false;mp.myColor='w';
  mpUI('Play with a friend far away. Share a room code.');
}
function mpSend(obj){
  if(mp.conn&&mp.connected){try{mp.conn.send(obj);}catch(e){}}
}
function onlineSync(extra){
  if(!(mode==='online'&&mp.isHost&&mp.connected))return;
  mpSend({
    t:'state',state:state,lastMove:lastMove,meter:meter,freeOn:freeOn,gameOver:gameOver,
    over:gameOver?{title:ovTitle.textContent,text:ovText.textContent}:null,
    line:(extra&&extra.line)||null,unhinged:!!(extra&&extra.unhinged),evt:(extra&&extra.evt)||null
  });
}
function wireConn(c){
  mp.conn=c;
  c.on('open',()=>{
    mp.connected=true;
    if(mp.isHost){
      mpUI('Room '+mp.code+'. Opponent connected. You are White.');
      const msg='An opponent has entered the chaos. They are Black.';
      say(msg,'unhinged');
      onlineSync({line:msg,unhinged:true});
    }else{
      mpUI('Connected to room '+mp.code+'. You are Black.');
    }
  });
  c.on('data',onMpData);
  c.on('close',()=>{
    mp.connected=false;
    mpUI(mp.isHost?'Opponent left. Room '+mp.code+' is still open.':'Connection closed. Rejoin with the code.');
    updateStatusUI();
  });
  c.on('error',()=>{});
}
function updateMpInput(){
  const el=document.getElementById('mpCode');
  if(el)el.textContent=mp.code||'----';
}
function startOnline(tries){
  if(typeof Peer==='undefined'){mpUI('Could not load the online library. Check your internet and try again.');return;}
  tries=tries||0;
  mpClose();
  mode='online';mp.isHost=true;mp.myColor='w';humanColor='w';mp.code=makeCode();
  startGame('online','w');
  updateMpInput();
  mpUI('Opening room '+mp.code+'...');
  const peer=new Peer(MP_PREFIX+mp.code,{debug:1});
  mp.peer=peer;
  peer.on('open',()=>{
    if(mp.peer!==peer)return;
    mpUI('Room '+mp.code+' is open. Share this code. Waiting for opponent...');
  });
  peer.on('connection',c=>{
    if(mp.conn&&mp.connected){c.close();return;}
    wireConn(c);
  });
  peer.on('error',err=>{
    if(mp.peer!==peer)return;
    if(err&&err.type==='unavailable-id'&&tries<4){startOnline(tries+1);return;}
    mpUI('Online error: '+((err&&err.type)||'unknown')+'. Try again.');
  });
}
function joinOnline(){
  if(typeof Peer==='undefined'){mpUI('Could not load the online library. Check your internet and try again.');return;}
  const inp=document.getElementById('roomInput');
  const code=((inp&&inp.value)||'').trim().toUpperCase();
  if(!/^[A-Z0-9]{4,6}$/.test(code)){mpUI('Type a room code first. Example: AB3D.');return;}
  mpClose();
  mode='online';mp.isHost=false;mp.myColor='b';humanColor='b';mp.code=code;
  startGame('online','b');
  updateMpInput();
  mpUI('Joining room '+code+'...');
  const peer=new Peer({debug:1});
  mp.peer=peer;
  peer.on('open',()=>{
    if(mp.peer!==peer)return;
    const c=peer.connect(MP_PREFIX+code,{reliable:true});
    wireConn(c);
  });
  peer.on('error',err=>{
    if(mp.peer!==peer)return;
    const t=err&&err.type;
    if(t==='peer-unavailable')mpUI('Room '+code+' not found. Check the code and try again.');
    else mpUI('Online error: '+(t||'unknown')+'. Try again.');
    updateStatusUI();
  });
  setTimeout(()=>{
    if(mp.peer===peer&&!mp.connected)mpUI('Still not connected to room '+code+'. Is the host online?');
  },7000);
}
function onMpData(msg){
  if(!msg||typeof msg!=='object')return;
  if(mp.isHost){
    if(msg.t==='move')hostTakeMove(msg.move);
    else if(msg.t==='rematch'&&gameOver)startGame('online','w');
  }else if(msg.t==='state'){
    applyRemoteState(msg);
  }
}
function hostTakeMove(m){
  if(gameOver||!m||!Array.isArray(m.from)||!Array.isArray(m.to))return;
  const f=m.from,t=m.to;
  if(!inB(f[0],f[1])||!inB(t[0],t[1]))return;
  if(freeOn){
    if(!state.board[f[0]][f[1]])return;
    doMove({from:[f[0],f[1]],to:[t[0],t[1]],free:true});
    return;
  }
  if(state.turn!=='b')return;
  let hit=null;
  for(const x of allLegal){
    if(x.from[0]===f[0]&&x.from[1]===f[1]&&x.to[0]===t[0]&&x.to[1]===t[1]){
      if(x.promo){if(m.promo===x.promo){hit=x;break;}}
      else if(!m.promo){hit=x;break;}
    }
  }
  if(hit)doMove(hit);
}
function applyRemoteState(msg){
  if(!msg.state||!msg.state.board)return;
  state=msg.state;
  lastMove=msg.lastMove||null;
  meter=typeof msg.meter==='number'?msg.meter:0;
  freeOn=!!msg.freeOn;
  gameOver=!!msg.gameOver;
  aiThinking=false;selected=null;legal=[];pendingPromo=null;
  flip=true;
  refreshLegal();
  if(gameOver){if(msg.over)showOverlay(msg.over.title,msg.over.text);}
  else hideOverlays();
  updateMeter();updateStatusUI();render();updateFreeUI();
  if(msg.line)say(msg.line,msg.unhinged?'unhinged':'');
  if(msg.evt)runChaosFx(msg.evt);
}
