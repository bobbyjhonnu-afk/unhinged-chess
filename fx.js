'use strict';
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
    else if(kind==='brilliant')[784,988,1175,1568].forEach((f,i)=>mk(f,i*0.07,0.2,'triangle',0.07));
    else if(kind==='blunder'){mk(233,0,0.22,'sawtooth',0.07);mk(196,0.18,0.25,'sawtooth',0.07);mk(147,0.38,0.35,'sawtooth',0.07);}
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
  const emo=['\u265F','\u{1F986}','\u{1F635}','\u{1F4A5}','\u{1F9E0}','\u{1F434}','\u{1F451}','\u{1FAE0}','\u{1F525}','\u{1F441}\uFE0F'];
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
function runChaosFx(name){
  const e=EVENTS.find(x=>x.name===name);
  if(e)e.fn();
}
function triggerChaos(force){
  const e=force?EVENTS.find(x=>x.name===force)||pick(EVENTS):pick(EVENTS);
  e.fn();
  say(e.line,'unhinged');
  sfx('check');
  return e.name;
}
