// ---- Video dialog ----
const dlg=document.getElementById('vid'),frame=document.getElementById('vframe');
if(dlg){
document.querySelectorAll('.play').forEach(b=>b.addEventListener('click',()=>{
  const id=b.dataset.video;
  document.getElementById('vtitle').textContent=b.dataset.title;
  document.getElementById('vlink').href='https://youtu.be/'+id;
  frame.src='https://www.youtube-nocookie.com/embed/'+id+'?rel=0';
  dlg.showModal();
}));
function closeVid(){frame.src='';dlg.close()}
document.getElementById('vclose').addEventListener('click',closeVid);
dlg.addEventListener('close',()=>{frame.src=''});
dlg.addEventListener('click',e=>{if(e.target===dlg)closeVid()});
}

// ---- Logic Lab: name the mystery gate ----
(function(){
  if(!document.getElementById('swA'))return;
  const GATES={
    'NOT':{f:a=>+!a,n:1},
    'AND':{f:(a,b)=>a&b,n:2},
    'OR':{f:(a,b)=>a|b,n:2},
    'XOR':{f:(a,b)=>a^b,n:2},
    'NAND':{f:(a,b)=>+!(a&b),n:2},
    'NOR':{f:(a,b)=>+!(a|b),n:2},
    'XNOR':{f:(a,b)=>+!(a^b),n:2},
    'A AND NOT B':{f:(a,b)=>a&+!b,n:2}
  };
  const LEVELS=[['NOT','AND','OR'],['NOT','AND','OR','XOR','NAND','NOR'],Object.keys(GATES)];
  const ROUNDS=8,TIME=25;
  const levelOf=r=>r<=3?0:r<=6?1:2;

  // gate symbols (SVG)
  const S='stroke="#f2c48d" stroke-width="3" fill="none" stroke-linejoin="round" stroke-linecap="round"';
  const AND='M18 8H44A22 22 0 0 1 44 52H18Z',OR='M16 8Q42 8 66 30Q42 52 16 52Q30 30 16 8Z';
  const ln=(x1,y1,x2,y2)=>`<path d="M${x1} ${y1}H${x2}" ${S} transform="translate(0 ${y2-y1})"/>`;
  const SYM={
    'NOT':`<path d="M20 10L62 30L20 50Z" ${S}/><circle cx="66" cy="30" r="4" ${S}/>${ln(4,30,20,30)}${ln(70,30,96,30)}`,
    'AND':`<path d="${AND}" ${S}/>${ln(4,20,18,20)}${ln(4,40,18,40)}${ln(66,30,96,30)}`,
    'OR':`<path d="${OR}" ${S}/>${ln(4,20,22,20)}${ln(4,40,22,40)}${ln(66,30,96,30)}`,
    'XOR':`<path d="${OR}" ${S}/><path d="M8 8Q22 30 8 52" ${S}/>${ln(2,20,18,20)}${ln(2,40,18,40)}${ln(66,30,96,30)}`,
    'NAND':`<path d="${AND}" ${S}/><circle cx="70" cy="30" r="4" ${S}/>${ln(4,20,18,20)}${ln(4,40,18,40)}${ln(74,30,96,30)}`,
    'NOR':`<path d="${OR}" ${S}/><circle cx="70" cy="30" r="4" ${S}/>${ln(4,20,22,20)}${ln(4,40,22,40)}${ln(74,30,96,30)}`,
    'XNOR':`<path d="${OR}" ${S}/><path d="M8 8Q22 30 8 52" ${S}/><circle cx="70" cy="30" r="4" ${S}/>${ln(2,20,18,20)}${ln(2,40,18,40)}${ln(74,30,96,30)}`,
    'A AND NOT B':`<path d="${AND}" ${S}/><circle cx="12" cy="40" r="4" ${S}/>${ln(2,20,18,20)}${ln(2,40,8,40)}${ln(66,30,96,30)}`
  };
  const svg=n=>`<svg viewBox="0 0 100 60" role="img" aria-label="${n} gate symbol">${SYM[n]}</svg>`;

  const $=id=>document.getElementById(id);
  const swA=$('swA'),swB=$('swB'),led=$('led'),outv=$('outv'),tt=$('tt'),msg=$('msg'),gatesEl=$('gates'),nextBtn=$('next'),chip=$('chipbox'),tbar=$('tbar');
  let round,score,streak,gate,prev,A,B,tested,done,left,timer,best=0;
  try{best=+localStorage.getItem('logicLabBest')||0}catch(e){}

  function showBest(){$('best').textContent=best?`Best score on this device: ${best}`:''}

  function buildButtons(){
    gatesEl.innerHTML='';
    LEVELS[levelOf(round)].forEach(n=>{
      const b=document.createElement('button');b.textContent=n;b.addEventListener('click',()=>guess(n,b));gatesEl.appendChild(b);
    });
  }
  function newRound(){
    clearInterval(timer);
    const pool=LEVELS[levelOf(round)].filter(n=>n!==prev);
    gate=pool[Math.floor(Math.random()*pool.length)];prev=gate;
    A=0;B=0;tested=new Map();done=false;left=TIME;
    chip.innerHTML='?';chip.className='chip-box mono';
    buildButtons();nextBtn.hidden=true;
    msg.textContent='Try the switches, then pick a gate.';
    $('round').textContent=round;$('level').textContent=levelOf(round)+1;$('streak').textContent=streak;
    render();tick();
    timer=setInterval(()=>{left-=0.1;tick();if(left<=0)timeUp()},100);
  }
  function tick(){
    const p=Math.max(0,left/TIME*100);
    tbar.style.width=p+'%';tbar.classList.toggle('low',left<8);
  }
  function render(){
    const g=GATES[gate],one=g.n===1;
    swB.disabled=one||done;swA.disabled=done;
    swA.textContent='A: '+A;swB.textContent=one?'B: -':'B: '+B;
    swA.setAttribute('aria-pressed',!!A);swB.setAttribute('aria-pressed',!!B&&!one);
    const y=g.f(A,B);
    led.classList.toggle('on',!!y);outv.textContent='Y: '+y;
    $('wA').classList.toggle('hot',!!A);$('wB').classList.toggle('hot',!!B&&!one);$('wY').classList.toggle('hot',!!y);
    if(!done)tested.set(one?String(A):A+''+B,y);
    tt.innerHTML=[...tested].sort().map(([k,v])=>`<tr><td>${k[0]}</td><td>${k[1]||'-'}</td><td>${v}</td></tr>`).join('');
  }
  function flip(w){if(done)return;if(w==='A')A^=1;else if(GATES[gate].n===2)B^=1;render()}
  swA.addEventListener('click',()=>flip('A'));
  swB.addEventListener('click',()=>flip('B'));
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||(dlg&&dlg.open))return;
    if(e.key==='a'||e.key==='A')flip('A');
    if(e.key==='b'||e.key==='B')flip('B');
  });

  function reveal(win){
    done=true;clearInterval(timer);render();
    chip.innerHTML=svg(gate);chip.classList.add(win?'win':'lose');
    gatesEl.querySelectorAll('button').forEach(b=>{b.disabled=true;if(b.textContent===gate)b.classList.add('right')});
  }
  function finishRound(){
    $('score').textContent=score;$('streak').textContent=streak;
    if(round<ROUNDS){nextBtn.textContent='Next round'}
    else{
      const rank=score>=45?'Logic Master':score>=28?'Circuit Builder':score>=14?'Breadboard Beginner':'Transistor Rookie';
      if(score>best){best=score;try{localStorage.setItem('logicLabBest',best)}catch(e){}}
      msg.textContent+=` Game over: ${score} points. Rank: ${rank}.`;nextBtn.textContent='Play again';
    }
    nextBtn.hidden=false;showBest();
  }
  function timeUp(){
    reveal(false);streak=0;
    msg.textContent=`Time's up. It was ${gate}.`;finishRound();
  }
  function guess(n,btn){
    if(done)return;
    const ok=n===gate,tries=tested.size,t=left;
    reveal(ok);
    if(ok){
      streak++;
      const base=Math.max(1,5-tries),bonus=t>=15?2:t>=8?1:0,sb=Math.min(streak-1,3);
      score+=base+bonus+sb;
      msg.textContent=`Correct, it was ${gate}. ${tries} test${tries>1?'s':''} (+${base}), speed (+${bonus}), streak (+${sb}).`;
    }else{
      streak=0;btn.classList.add('wrong');
      msg.textContent=`Not quite. It was ${gate}. Streak reset.`;
    }
    finishRound();
  }
  nextBtn.addEventListener('click',()=>{
    if(round>=ROUNDS){round=1;score=0;streak=0;prev=null;$('score').textContent=0}else round++;
    newRound();
  });
  round=1;score=0;streak=0;showBest();newRound();
})();
