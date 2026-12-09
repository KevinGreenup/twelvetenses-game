/* ================= ARCADE: Space Shooter, Maze Chase, Snake, Whack-a-Mole =================
   Four quick action games that use the normal question picker. One shared screen (#ar-game):
   a question banner on top, a canvas stage (or mole holes) in the middle, touch pad below.
   Loaded after the main scripts, so it uses their helpers ($, esc, shuffle, qMC, ngQ, qLog, sfx...). */
(function(){
const AR_COL=["#ff4d6d","#3a86ff","#ffbe0b","#06d6a0"],AR_L="ABCD";
const AR_NAMES={as:"Space Shooter",am:"Maze Chase",an:"Snake",aw:"Whack-a-Mole"};
const SPD={slow:0,normal:1,fast:2};
let AR=null,arRaf=0;
NG_QUIT.push(()=>{if(AR)AR.tok=-1;AR=null;cancelAnimationFrame(arRaf);});
NG_BG["ar-game"]="ar-bg";NG_CHIP["ar-game"]="ar-chip";

const arOpts=()=>{if(!S.arSpeed)S.arSpeed="normal";if(!S.arLives)S.arLives=3;
  return seg("Speed","Slow gives more time to read","arSpeed",[["slow","🐢 Slow"],["normal","🙂 Normal"],["fast","⚡ Fast"]])
   +seg("Lives","","arLives",[[3,"❤️ 3"],[5,"❤️ 5"]]);};
const def=(g,icon)=>({name:AR_NAMES[g],icon,aud:true,bg:"ar-bg",solo:true,opts:arOpts,start:()=>arStart(g)});
GAMES.as=def("as","🚀");GAMES.am=def("am","👾");GAMES.an=def("an","🐍");GAMES.aw=def("aw","🔨");
HOWTO.as={icon:"🚀",title:"How to play: Space Shooter",steps:[
  ["❓","Read the <b>question</b> at the top. The answers fly down as coloured ships <b>A, B, C, D</b>."],
  ["🎯","Move with <b>← →</b> (or the mouse / your finger) and fire with <b>Space</b> (or click / tap)."],
  ["💥","Shoot the <b>right answer</b>! A wrong ship costs a life, and so does letting the right one land."],
  ["🔥","Get answers right first time in a row for a <b>bigger multiplier</b>."]]};
HOWTO.am={icon:"👾",title:"How to play: Maze Chase",steps:[
  ["❓","Read the <b>question</b>. The answers are the coloured letters <b>A, B, C, D</b> in the maze."],
  ["🕹️","Move with the <b>arrow keys</b> or <b>WASD</b>. On a phone or tablet, <b>swipe</b> or use the buttons."],
  ["😋","Eat the <b>right answer</b>. A wrong letter costs a life."],
  ["👻","Keep away from the <b>ghosts</b>! If one catches you, you lose a life."]]};
HOWTO.an={icon:"🐍",title:"How to play: Snake",steps:[
  ["❓","Read the <b>question</b>. The answers are the coloured letters <b>A, B, C, D</b>."],
  ["🕹️","Steer with the <b>arrow keys</b> or <b>WASD</b>. On a phone or tablet, <b>swipe</b> or use the buttons."],
  ["🍎","Eat the <b>right answer</b> to grow longer. A wrong letter costs a life."],
  ["🧱","Don't hit the <b>walls</b> or your own <b>tail</b>!"]]};
HOWTO.aw={icon:"🔨",title:"How to play: Whack-a-Mole",steps:[
  ["❓","Read the <b>question</b>. Moles pop up holding <b>answers</b>."],
  ["🔨","<b>Click or tap</b> the mole with the <b>right answer</b> (or press its number key <b>1–9</b>)."],
  ["❤️","A wrong mole costs a life, and so does running out of time."],
  ["🔥","Fast, correct answers in a row give a <b>bigger multiplier</b>."]]};

/* ---------- shared ---------- */
const now=()=>performance.now();
const mult=()=>Math.min(4,1+Math.floor(AR.streak/3));
const later=(ms,f)=>{const t=AR&&AR.tok;setTimeout(()=>{if(AR&&AR.tok===t&&!AR.over)f();},ms);};
function arStart(g){
  NG_QUIT.forEach(f=>{try{f();}catch(e){}});
  cancelAnimationFrame(arRaf);
  AR={g,tok:Date.now(),P:qMC(),sp:SPD[S.arSpeed||"normal"]??1,lives:+S.arLives||3,max:+S.arLives||3,score:0,streak:0,best:0,right:0,done:0,wrong:[],
    q:null,lock:false,hold:0,paused:false,over:false,keys:{},last:now(),t:0,parts:[]};
  $("ar-chip").textContent=AR.P.label;$("ar-gchip").textContent=GAMES[g].icon+" "+GAMES[g].name+" · "+["🐢 Slow","🙂 Normal","⚡ Fast"][AR.sp];
  $("ar-stage").className="ar-stage ar-"+g;$("ar-tbar").style.display=g==="aw"?"block":"none";$("ar-pad").className="ar-pad pad-"+g;
  $("ar-keys").textContent={as:"Keyboard: ← → to move · Space to fire · P to pause",am:"Keyboard: arrow keys or WASD · P to pause",an:"Keyboard: arrow keys or WASD · P to pause",aw:"Keyboard: 1–9 to whack a hole · P to pause"}[g];
  show("ar-game");$("ar-msg").classList.add("hidden");$("ar-pause").textContent="⏸ Pause";
  $("ar-q").style.display="";{const u=$("tr-ui");if(u)u.classList.add("hidden");}
  $("ar-hud").innerHTML=`<span id="ar-lives"></span><span>🔥 <b id="ar-streak">0</b> <span class="ar-m" id="ar-mult">×1</span></span><span>⭐ <b id="ar-score">0</b></span>`;
  {const bw=$("ar-stage").clientWidth||600;AR.snC=bw<560?14:20;AR.snR=bw<560?14:13;}
  arSize();INIT[g]();nextQ();hud();
  arRaf=requestAnimationFrame(loop);
}
function nextQ(){
  if(!AR||AR.over)return;
  const q=ngQ(AR.P);q.gone=new Set();AR.q=q;AR.lock=false;AR.ready=true;AR.hold=now()+[1300,900,650][AR.sp];
  banner();flash("Get ready…","");SPAWN[AR.g](q);
}
function banner(reveal){
  const q=AR.q,txt=esc(q.q).replace(/_{3,}/,`<span class="ar-gap">${reveal?esc(q.o[0]):"?"}</span>`);
  const legend=AR.g==="aw"?"":`<div class="ar-legend">${q.order.map((oi,k)=>`<span class="ar-op ${q.gone.has(k)?"gone":""} ${reveal&&oi===0?"right":""}" style="--c:${AR_COL[k]}"><b>${AR_L[k]}</b>${esc(q.o[oi])}</span>`).join("")}</div>`;
  $("ar-q").innerHTML=`<div class="ar-cat">${qCatHTML(q.c)}</div><div class="ar-qt">${q.p?`<span class="ar-pic">${q.p}</span>`:""}${txt}</div>${legend}`;
}
function flash(t,cls){const f=$("ar-flash");f.textContent=t;f.className="ar-flash "+(cls||"");}
function hud(){
  $("ar-lives").textContent=Array.from({length:AR.max},(_,i)=>i<AR.lives?"❤️":"🤍").join("");
  $("ar-streak").textContent=AR.streak;$("ar-mult").textContent="×"+mult();$("ar-score").textContent=AR.score;
}
/* k = slot (A=0, B=1...) */
function pick(k){
  const q=AR.q;if(!q||AR.lock||AR.over||q.gone.has(k))return false;
  const oi=q.order[k],ok=oi===0;
  if(!q.tried){q.tried=true;AR.done++;try{qLog(q,ok,q.o[oi]);}catch(e){}}
  if(ok){
    const pts=q.miss?2:10*mult();if(!q.miss){AR.right++;AR.streak++;AR.best=Math.max(AR.best,AR.streak);}
    AR.score+=pts;sfx.correct();flash(q.miss?"✔ That's it! +2":`✔ Correct! +${pts}`,"ok");banner(true);
    AR.lock=true;AR.hold=now()+1e9;hud();later(900,nextQ);return true;
  }
  q.miss=true;q.gone.add(k);AR.streak=0;
  if(!q.wrongLogged){q.wrongLogged=true;AR.wrong.push({q:q.q,your:q.o[oi],ans:q.o[0]});}
  banner();lose(`✘ Not “${q.o[oi]}”`);return false;
}
function timeout(){ /* the right answer got away */
  const q=AR.q;if(!q||AR.lock)return;
  if(!q.tried){q.tried=true;AR.done++;try{qLog(q,false,"");}catch(e){}}
  if(!q.wrongLogged){q.wrongLogged=true;AR.wrong.push({q:q.q,your:null,ans:q.o[0]});}
  AR.streak=0;AR.lock=true;AR.hold=now()+1e9;banner(true);lose(`⏰ The answer was “${q.o[0]}”`);
  later(1700,nextQ);
}
function lose(msg){
  AR.lives--;sfx.wrong();flash(msg,"no");hud();
  const st=$("ar-stage");st.classList.remove("shake");void st.offsetWidth;st.classList.add("shake");
  if(AR.lives<=0){AR.over=true;AR.lock=true;setTimeout(arEnd,1100);}
}
function boom(x,y,col,n){for(let i=0;i<(n||18);i++){const a=Math.random()*6.283,v=60+Math.random()*180;AR.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.7,col});}}
function arEnd(){
  if(!AR)return;const a=AR,acc=a.done?Math.round(a.right/a.done*100):0;cancelAnimationFrame(arRaf);
  const best=store.get("ar-best",{}),pb=a.score>(best[a.g]||0);if(pb){best[a.g]=a.score;store.set("ar-best",best);}
  sfx.win();
  showModal(`<h3>${GAMES[a.g].icon} Game over!</h3><div class="bigwin">${a.score} points</div>${pb&&a.score?`<p>🏅 New best score!</p>`:`<p>Best: ${best[a.g]||0}</p>`}
    <p>${a.right} / ${a.done} right first time (${acc}%) · best streak ${a.best}</p>${reviewHTML(a.wrong)}
    <div class="row"><button class="btn" id="ar-menu">Menu</button><button class="btn" id="ar-set">Change settings</button><button class="btn gold" id="ar-again">Play again</button></div>`,()=>{
    $("ar-menu").onclick=()=>{hideModal();AR=null;show("home");};$("ar-set").onclick=()=>{hideModal();AR=null;openSetup(a.g);};$("ar-again").onclick=()=>{hideModal();arStart(a.g);};});
  try{pqPay(GAMES[a.g].name,[{name:"You",score:a.score,coins:a.right*5}]);}catch(e){}
}
function setPause(p){
  if(!AR||AR.over)return;AR.paused=p;$("ar-pause").textContent=p?"▶ Resume":"⏸ Pause";
  const m=$("ar-msg");m.classList.toggle("hidden",!p);m.innerHTML=p?`<b>⏸ Paused</b><button class="btn gold big" id="ar-res">▶ Resume</button>`:"";
  if(p)$("ar-res").onclick=()=>setPause(false);
}
$("ar-pause").onclick=()=>setPause(!(AR&&AR.paused));
document.addEventListener("visibilitychange",()=>{if(document.hidden&&AR&&CUR==="ar-game")setPause(true);});

/* ---------- canvas & sizing ---------- */
const cv=$("ar-cv"),cx=cv.getContext("2d");let W=600,H=400,CELL=30;
const MAZE=["###############","#......#......#","#.##.#.#.#.##.#","#....#...#....#","##.#.##.##.#.##","#..#.......#..#","#.##.##.##.##.#","#.............#","#.##.#.#.#.##.#","#....#...#....#","###############"];
function arSize(){
  if(!AR)return;const box=$("ar-stage").clientWidth||600,vh=window.innerHeight||700,maxH=Math.max(260,vh*.56);
  if(AR.g==="as"){W=box;H=Math.round(Math.min(560,Math.max(300,maxH)));}
  else if(AR.g==="am"){CELL=Math.floor(Math.min(box/15,maxH/11));W=CELL*15;H=CELL*11;}
  else if(AR.g==="an"){CELL=Math.floor(Math.min(box/AR.snC,maxH/AR.snR));W=CELL*AR.snC;H=CELL*AR.snR;}
  else return;
  const d=window.devicePixelRatio||1;cv.width=Math.round(W*d);cv.height=Math.round(H*d);cv.style.width=W+"px";cv.style.height=H+"px";cx.setTransform(d,0,0,d,0,0);
  if(AR.g==="as"&&AR.ship)AR.ship.x=Math.min(AR.ship.x,W-20);
}
window.addEventListener("resize",()=>{if(AR&&CUR==="ar-game")arSize();});
function rr(x,y,w,h,r){cx.beginPath();cx.moveTo(x+r,y);cx.arcTo(x+w,y,x+w,y+h,r);cx.arcTo(x+w,y+h,x,y+h,r);cx.arcTo(x,y+h,x,y,r);cx.arcTo(x,y,x+w,y,r);cx.closePath();}
function token(x,y,r,k){cx.fillStyle=AR_COL[k];cx.shadowColor=AR_COL[k];cx.shadowBlur=14;cx.beginPath();cx.arc(x,y,r,0,6.283);cx.fill();cx.shadowBlur=0;
  cx.fillStyle=k===2?"#2a1d00":"#fff";cx.font=`900 ${Math.round(r*1.15)}px Montserrat,sans-serif`;cx.textAlign="center";cx.textBaseline="middle";cx.fillText(AR_L[k],x,y+1);}
function drawParts(dt){AR.parts=AR.parts.filter(p=>(p.life-=dt)>0);AR.parts.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;cx.globalAlpha=Math.max(0,p.life/.7);cx.fillStyle=p.col;cx.fillRect(p.x-2,p.y-2,4,4);});cx.globalAlpha=1;}

/* ---------- SPACE SHOOTER ---------- */
const SH={
  init(){AR.ship={x:W/2,tx:null};AR.bul=[];AR.boxes=[];AR.cool=0;AR.stars=Array.from({length:60},()=>({x:Math.random(),y:Math.random(),s:Math.random()*1.6+.4}));},
  spawn(q){const n=q.order.length,bw=Math.min(180,(W-20)/n-12),gap=(W-n*bw)/(n+1);
    AR.boxes=q.order.map((_,k)=>({k,x0:gap+k*(bw+gap),x:gap+k*(bw+gap),y:-46,w:bw,h:46,alive:true,ph:Math.random()*6}));AR.bul=[];},
  update(dt){
    const s=AR.ship,K=AR.keys,v=460;
    if(K.left)s.x-=v*dt;if(K.right)s.x+=v*dt;if(s.tx!=null&&!K.left&&!K.right)s.x+=(s.tx-s.x)*Math.min(1,dt*12);
    s.x=Math.max(20,Math.min(W-20,s.x));
    AR.cool-=dt;if((K.fire||AR.ptrDown)&&AR.cool<=0){AR.bul.push({x:s.x,y:H-48});AR.cool=.26;sfx.tick();}
    AR.bul.forEach(b=>b.y-=700*dt);AR.bul=AR.bul.filter(b=>b.y>-20);
    if(now()<AR.hold)return;
    const fall=(H-120)/[26,17,11][AR.sp];
    AR.boxes.forEach(b=>{if(!b.alive)return;b.y+=fall*dt;const sway=Math.min(18,(W/AR.boxes.length-b.w)/2);b.x=b.x0+Math.sin(AR.t*1.3+b.ph)*Math.max(0,sway);});
    for(const b of AR.bul)for(const x of AR.boxes)if(x.alive&&!b.hit&&b.x>x.x&&b.x<x.x+x.w&&b.y>x.y&&b.y<x.y+x.h){
      b.hit=true;x.alive=false;boom(x.x+x.w/2,x.y+x.h/2,AR_COL[x.k],26);pick(x.k);}
    AR.bul=AR.bul.filter(b=>!b.hit);
    const right=AR.boxes.find(b=>b.alive&&AR.q.order[b.k]===0);if(right&&right.y+right.h>=H-64){right.alive=false;boom(right.x+right.w/2,H-70,"#fff",14);timeout();}
  },
  draw(dt){
    cx.fillStyle="#07081c";cx.fillRect(0,0,W,H);
    AR.stars.forEach(st=>{st.y=(st.y+dt*.03*st.s)%1;cx.fillStyle=`rgba(255,255,255,${.3+st.s/3})`;cx.fillRect(st.x*W,st.y*H,st.s,st.s);});
    cx.strokeStyle="rgba(255,77,109,.35)";cx.setLineDash([6,8]);cx.beginPath();cx.moveTo(0,H-64);cx.lineTo(W,H-64);cx.stroke();cx.setLineDash([]);
    AR.boxes.forEach(b=>{if(!b.alive)return;const c=AR_COL[b.k];cx.shadowColor=c;cx.shadowBlur=16;cx.fillStyle="rgba(10,12,40,.9)";rr(b.x,b.y,b.w,b.h,12);cx.fill();cx.shadowBlur=0;cx.lineWidth=3;cx.strokeStyle=c;cx.stroke();
      token(b.x+22,b.y+b.h/2,14,b.k);
      const txt=AR.q.o[AR.q.order[b.k]];cx.fillStyle="#fff";cx.textAlign="left";cx.textBaseline="middle";let f=16;cx.font=`800 ${f}px Montserrat,sans-serif`;
      while(f>11&&cx.measureText(txt).width>b.w-48){f--;cx.font=`800 ${f}px Montserrat,sans-serif`;}
      if(cx.measureText(txt).width<=b.w-48)cx.fillText(txt,b.x+42,b.y+b.h/2+1);});
    AR.bul.forEach(b=>{cx.fillStyle="#9ef01a";cx.shadowColor="#9ef01a";cx.shadowBlur=10;cx.fillRect(b.x-2,b.y-10,4,14);cx.shadowBlur=0;});
    const s=AR.ship,y=H-30;cx.fillStyle="#e9ecff";cx.shadowColor="#4cc9f0";cx.shadowBlur=18;cx.beginPath();cx.moveTo(s.x,y-22);cx.lineTo(s.x+20,y+12);cx.lineTo(s.x,y+4);cx.lineTo(s.x-20,y+12);cx.closePath();cx.fill();cx.shadowBlur=0;
    cx.fillStyle="#4cc9f0";cx.beginPath();cx.arc(s.x,y-4,5,0,6.283);cx.fill();
    if(AR.ptrDown||AR.keys.fire){cx.fillStyle="#ffbe0b";cx.beginPath();cx.moveTo(s.x-6,y+8);cx.lineTo(s.x,y+18+Math.random()*6);cx.lineTo(s.x+6,y+8);cx.fill();}
    drawParts(dt);
  }
};

/* ---------- grid movers (maze + snake) ---------- */
const DIRS={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
const opp=(a,b)=>DIRS[a][0]===-DIRS[b][0]&&DIRS[a][1]===-DIRS[b][1];
const wall=(x,y)=>!MAZE[y]||MAZE[y][x]!==".";
function freeCells(avoid,minD,from){const out=[];for(let y=0;y<MAZE.length;y++)for(let x=0;x<15;x++)if(!wall(x,y)&&!avoid.some(a=>a.x===x&&a.y===y)&&(!from||Math.abs(from.x-x)+Math.abs(from.y-y)>=minD))out.push({x,y});return out;}

/* ---------- MAZE CHASE ---------- */
const MZ={
  init(){AR.pl={x:7,y:7,px:7,py:7,d:"left",want:"left"};AR.gh=[{x:1,y:1,c:"#b388ff"},{x:13,y:1,c:"#ff8c42"},{x:1,y:9,c:"#ff70d0"}].slice(0,[2,2,3][AR.sp]).map(g=>Object.assign(g,{sx:g.x,sy:g.y,px:g.x,py:g.y,d:"down"}));
    AR.pacc=0;AR.gacc=0;AR.tok2=[];},
  spawn(q){const cells=shuffle(freeCells([AR.pl,...AR.gh],4,AR.pl));AR.tok2=q.order.map((_,k)=>Object.assign({k},cells[k]));},
  reset(){const p=AR.pl;p.x=p.px=7;p.y=p.py=7;p.d=p.want="left";AR.gh.forEach(g=>{g.x=g.px=g.sx;g.y=g.py=g.sy;});AR.hold=now()+1000;},
  update(dt){
    if(now()<AR.hold||AR.lock)return;
    const pStep=[.24,.19,.155][AR.sp],gStep=[.5,.36,.28][AR.sp];
    AR.pacc+=dt;AR.gacc+=dt;
    if(AR.pacc>=pStep){AR.pacc-=pStep;const p=AR.pl;p.px=p.x;p.py=p.y;
      if(!wall(p.x+DIRS[p.want][0],p.y+DIRS[p.want][1]))p.d=p.want;
      const nx=p.x+DIRS[p.d][0],ny=p.y+DIRS[p.d][1];if(!wall(nx,ny)){p.x=nx;p.y=ny;}
      const t=AR.tok2.find(t=>t.x===p.x&&t.y===p.y);
      if(t){AR.tok2=AR.tok2.filter(o=>o!==t);boom((t.x+.5)*CELL,(t.y+.5)*CELL,AR_COL[t.k],20);pick(t.k);}
      if(MZ.caught())return;}
    if(AR.gacc>=gStep){AR.gacc-=gStep;AR.gh.forEach(g=>{g.px=g.x;g.py=g.y;
        let opts=Object.keys(DIRS).filter(d=>!wall(g.x+DIRS[d][0],g.y+DIRS[d][1]));
        if(opts.length>1)opts=opts.filter(d=>!opp(d,g.d));
        const dist=d=>Math.abs(g.x+DIRS[d][0]-AR.pl.x)+Math.abs(g.y+DIRS[d][1]-AR.pl.y);
        g.d=Math.random()<[.45,.3,.2][AR.sp]?opts[rnd(opts.length)]:opts.sort((a,b)=>dist(a)-dist(b))[0];
        g.x+=DIRS[g.d][0];g.y+=DIRS[g.d][1];});
      MZ.caught();}
  },
  caught(){const p=AR.pl;const hit=AR.gh.some(g=>(g.x===p.x&&g.y===p.y)||(g.x===p.px&&g.y===p.py&&g.px===p.x&&g.py===p.y));
    if(hit&&!AR.lock){boom((p.x+.5)*CELL,(p.y+.5)*CELL,"#ffe066",30);lose("👻 Caught by a ghost!");if(!AR.over)MZ.reset();return true;}return false;},
  draw(dt){
    cx.fillStyle="#050716";cx.fillRect(0,0,W,H);
    for(let y=0;y<MAZE.length;y++)for(let x=0;x<15;x++)if(wall(x,y)){cx.fillStyle="#1b2a8f";rr(x*CELL+2,y*CELL+2,CELL-4,CELL-4,CELL*.25);cx.fill();cx.strokeStyle="#4361ee";cx.lineWidth=2;cx.stroke();}
    const f=Math.min(1,AR.pacc/[.24,.19,.155][AR.sp]),gf=Math.min(1,AR.gacc/[.5,.36,.28][AR.sp]),held=now()<AR.hold||AR.lock;
    AR.tok2.forEach(t=>token((t.x+.5)*CELL,(t.y+.5)*CELL,CELL*.36+Math.sin(AR.t*5+t.k)*1.5,t.k));
    AR.gh.forEach(g=>{const k=held?1:gf,x=(g.px+(g.x-g.px)*k+.5)*CELL,y=(g.py+(g.y-g.py)*k+.5)*CELL,r=CELL*.38;
      cx.fillStyle=g.c;cx.beginPath();cx.arc(x,y-r*.15,r,Math.PI,0);cx.lineTo(x+r,y+r*.8);for(let i=0;i<4;i++)cx.lineTo(x+r-(i+.5)*r/2,y+r*(i%2?.8:.5));cx.lineTo(x-r,y+r*.8);cx.closePath();cx.fill();
      cx.fillStyle="#fff";[-1,1].forEach(s=>{cx.beginPath();cx.arc(x+s*r*.38,y-r*.2,r*.22,0,6.283);cx.fill();});
      cx.fillStyle="#111";[-1,1].forEach(s=>{cx.beginPath();cx.arc(x+s*r*.38+DIRS[g.d][0]*r*.08,y-r*.2+DIRS[g.d][1]*r*.08,r*.11,0,6.283);cx.fill();});});
    const p=AR.pl,k=held?1:f,x=(p.px+(p.x-p.px)*k+.5)*CELL,y=(p.py+(p.y-p.py)*k+.5)*CELL,r=CELL*.4,m=.25+.2*Math.abs(Math.sin(AR.t*10)),a={right:0,down:Math.PI/2,left:Math.PI,up:-Math.PI/2}[p.d];
    cx.fillStyle="#ffe066";cx.shadowColor="#ffe066";cx.shadowBlur=12;cx.beginPath();cx.moveTo(x,y);cx.arc(x,y,r,a+m,a+6.283-m);cx.closePath();cx.fill();cx.shadowBlur=0;
    drawParts(dt);
  },
  dir(d){AR.pl.want=d;}
};

/* ---------- SNAKE ---------- */
const SN={
  init(){SN.reset(true);AR.food=[];},
  reset(first){const y=Math.floor(AR.snR/2);AR.sn=[{x:6,y},{x:5,y},{x:4,y}];AR.sd="right";AR.sq=[];AR.sacc=0;if(!first)AR.hold=now()+1000;},
  spawn(q){const used=new Set(AR.sn.map(s=>s.x+","+s.y)),h=AR.sn[0],cells=[];
    for(let y=1;y<AR.snR-1;y++)for(let x=1;x<AR.snC-1;x++)if(!used.has(x+","+y)&&Math.abs(x-h.x)+Math.abs(y-h.y)>=4)cells.push({x,y});
    AR.food=shuffle(cells).slice(0,q.order.length).map((c,k)=>Object.assign({k},c));},
  update(dt){
    if(now()<AR.hold||AR.lock)return;
    const st=[.2,.15,.11][AR.sp];AR.sacc+=dt;if(AR.sacc<st)return;AR.sacc-=st;
    if(AR.sq.length){const d=AR.sq.shift();if(!opp(d,AR.sd))AR.sd=d;}
    const h=AR.sn[0],n={x:h.x+DIRS[AR.sd][0],y:h.y+DIRS[AR.sd][1]};
    if(n.x<0||n.y<0||n.x>=AR.snC||n.y>=AR.snR||AR.sn.slice(0,-1).some(s=>s.x===n.x&&s.y===n.y)){
      boom((h.x+.5)*CELL,(h.y+.5)*CELL,"#9ef01a",30);lose(n.x<0||n.y<0||n.x>=AR.snC||n.y>=AR.snR?"🧱 Ouch, the wall!":"🐍 You bit your tail!");if(!AR.over){SN.reset();SN.moveFood();}return;}
    AR.sn.unshift(n);
    const f=AR.food.find(o=>o.x===n.x&&o.y===n.y);
    if(f){AR.food=AR.food.filter(o=>o!==f);boom((f.x+.5)*CELL,(f.y+.5)*CELL,AR_COL[f.k],20);if(pick(f.k)){AR.grow=(AR.grow||0)+2;}}
    if(AR.grow>0)AR.grow--;else AR.sn.pop();
  },
  moveFood(){const used=new Set(AR.sn.map(s=>s.x+","+s.y)),h=AR.sn[0];AR.food.forEach(f=>{if(used.has(f.x+","+f.y)||Math.abs(f.x-h.x)+Math.abs(f.y-h.y)<3){let c;do{c={x:1+rnd(AR.snC-2),y:1+rnd(AR.snR-2)};}while(used.has(c.x+","+c.y)||AR.food.some(o=>o.x===c.x&&o.y===c.y));f.x=c.x;f.y=c.y;}});},
  draw(dt){
    cx.fillStyle="#06140c";cx.fillRect(0,0,W,H);
    for(let y=0;y<AR.snR;y++)for(let x=0;x<AR.snC;x++)if((x+y)%2){cx.fillStyle="#0a1d12";cx.fillRect(x*CELL,y*CELL,CELL,CELL);}
    cx.strokeStyle="#2d6a4f";cx.lineWidth=4;cx.strokeRect(2,2,W-4,H-4);
    AR.food.forEach(f=>token((f.x+.5)*CELL,(f.y+.5)*CELL,CELL*.4+Math.sin(AR.t*5+f.k)*1.2,f.k));
    AR.sn.forEach((s,i)=>{cx.fillStyle=i?`hsl(${100+i*3},75%,${48-Math.min(18,i)}%)`:"#9ef01a";rr(s.x*CELL+2,s.y*CELL+2,CELL-4,CELL-4,CELL*.3);cx.fill();});
    const h=AR.sn[0],d=DIRS[AR.sd],ex=(h.x+.5)*CELL,ey=(h.y+.5)*CELL;cx.fillStyle="#fff";
    [[-1],[1]].forEach(([s])=>{const ox=d[1]*s*CELL*.18+d[0]*CELL*.15,oy=-d[0]*s*CELL*.18+d[1]*CELL*.15;cx.beginPath();cx.arc(ex+ox,ey+oy,CELL*.12,0,6.283);cx.fill();});
    drawParts(dt);
  },
  dir(d){const last=AR.sq.length?AR.sq[AR.sq.length-1]:AR.sd;if(d!==last&&!opp(d,last)&&AR.sq.length<3)AR.sq.push(d);}
};

/* ---------- WHACK-A-MOLE (HTML holes) ---------- */
const WK={
  init(){$("ar-holes").innerHTML=Array.from({length:9},(_,i)=>`<div class="ar-hole" data-h="${i}"><span class="ar-num">${i+1}</span><button class="ar-mole" data-h="${i}" tabindex="-1"><span class="ar-face">🐹</span><span class="ar-sign"></span></button><i class="ar-dirt"></i></div>`).join("");
    AR.holes=Array.from({length:9},()=>({k:-1,until:0}));AR.spawnT=0;
    document.querySelectorAll("#ar-holes .ar-mole").forEach(b=>b.onpointerdown=e=>{e.preventDefault();WK.hit(+b.dataset.h);});},
  spawn(){AR.holes.forEach((h,i)=>WK.down(i));AR.qEnd=now()+[16000,12000,9000][AR.sp]+([1300,900,650][AR.sp]);AR.spawnT=0;},
  down(i){const h=AR.holes[i];h.k=-1;const el=document.querySelector(`.ar-hole[data-h="${i}"]`);if(el)el.classList.remove("up","bonk","miss");},
  up(i,k){const h=AR.holes[i];h.k=k;h.until=now()+[2900,2200,1600][AR.sp];const el=document.querySelector(`.ar-hole[data-h="${i}"]`);
    el.querySelector(".ar-sign").textContent=AR.q.o[AR.q.order[k]];el.classList.remove("bonk","miss");el.classList.add("up");},
  update(dt){
    if(now()<AR.hold||AR.lock)return;
    const t=now(),q=AR.q;
    AR.holes.forEach((h,i)=>{if(h.k>=0&&t>h.until)WK.down(i);});
    AR.spawnT-=dt;const upN=AR.holes.filter(h=>h.k>=0).length;
    if(AR.spawnT<=0&&upN<3){AR.spawnT=[.95,.7,.5][AR.sp]*(0.7+Math.random()*.6);
      const free=AR.holes.map((h,i)=>h.k<0?i:-1).filter(i=>i>=0),live=q.order.map((_,k)=>k).filter(k=>!q.gone.has(k)),shown=new Set(AR.holes.map(h=>h.k));
      const ck=q.order.indexOf(0),cand=live.filter(k=>!shown.has(k)),choice=(!shown.has(ck)&&Math.random()<.45)?ck:(cand.length?cand[rnd(cand.length)]:live[rnd(live.length)]);
      if(free.length)WK.up(free[rnd(free.length)],choice);}
    const left=Math.max(0,AR.qEnd-t),full=[16000,12000,9000][AR.sp];$("ar-timer").style.width=(left/full*100)+"%";
    if(left<=0){AR.holes.forEach((_,i)=>WK.down(i));timeout();}
  },
  hit(i){if(!AR||AR.g!=="aw"||AR.paused||AR.lock||now()<AR.hold)return;const h=AR.holes[i];if(h.k<0)return;
    const el=document.querySelector(`.ar-hole[data-h="${i}"]`),k=h.k,ok=AR.q.order[k]===0;
    el.classList.add(ok?"bonk":"miss");h.until=now()+350;
    pick(k);if(ok)setTimeout(()=>{if(AR)AR.holes.forEach((_,j)=>WK.down(j));},600);},
  draw(){}
};

const GM={as:SH,am:MZ,an:SN,aw:WK};
const INIT={},SPAWN={};Object.keys(GM).forEach(g=>{INIT[g]=()=>GM[g].init();SPAWN[g]=q=>GM[g].spawn(q);});

/* ---------- loop ---------- */
function loop(ts){
  if(!AR||CUR!=="ar-game"){return;}
  const t=now(),dt=Math.min(.05,(t-AR.last)/1000);AR.last=t;
  if(!AR.paused&&!modalOpen()){AR.t+=dt;GM[AR.g].update(dt);}
  if(AR.ready&&now()>=AR.hold){AR.ready=false;if($("ar-flash").textContent==="Get ready…")flash("Go!","");}
  if(AR.g!=="aw")GM[AR.g].draw(AR.paused?0:dt);
  if(AR.g==="aw"&&!AR.paused&&!AR.lock&&now()<AR.hold)$("ar-timer").style.width="100%";
  arRaf=requestAnimationFrame(loop);
}

/* ---------- input ---------- */
const KEYMAP={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right",w:"up",s:"down",a:"left",d:"right",W:"up",S:"down",A:"left",D:"right"};
function busy(e){return e.target.tagName==="INPUT"||e.target.tagName==="TEXTAREA"||e.target.tagName==="SELECT"||modalOpen()||!$("page").classList.contains("hidden");}
document.addEventListener("keydown",e=>{
  if(!AR||CUR!=="ar-game"||busy(e))return;
  if(e.key==="p"||e.key==="P"||e.key==="Escape"){e.preventDefault();setPause(!AR.paused);return;}
  if(AR.paused)return;
  const d=KEYMAP[e.key];
  if(AR.g==="as"){if(d==="left"||d==="right"){AR.keys[d]=true;AR.ship.tx=null;e.preventDefault();}if(e.key===" "||d==="up"){AR.keys.fire=true;e.preventDefault();}}
  else if(AR.g==="aw"){if(/^[1-9]$/.test(e.key))WK.hit(+e.key-1);}
  else if(d){e.preventDefault();GM[AR.g].dir(d);}
});
document.addEventListener("keyup",e=>{if(!AR||AR.g!=="as")return;const d=KEYMAP[e.key];if(d==="left"||d==="right")AR.keys[d]=false;if(e.key===" "||d==="up")AR.keys.fire=false;});
let sw=null;
cv.addEventListener("pointerdown",e=>{if(!AR||AR.paused)return;e.preventDefault();const r=cv.getBoundingClientRect();
  if(AR.g==="as"){AR.ptrDown=true;AR.ship.tx=e.clientX-r.left;try{cv.setPointerCapture(e.pointerId);}catch(x){}}else sw={x:e.clientX,y:e.clientY};});
cv.addEventListener("pointermove",e=>{if(!AR)return;const r=cv.getBoundingClientRect();
  if(AR.g==="as"&&(e.pointerType==="mouse"||AR.ptrDown))AR.ship.tx=e.clientX-r.left;
  else if(sw&&AR.g!=="as"){const dx=e.clientX-sw.x,dy=e.clientY-sw.y;if(Math.max(Math.abs(dx),Math.abs(dy))>24){GM[AR.g].dir(Math.abs(dx)>Math.abs(dy)?(dx>0?"right":"left"):(dy>0?"down":"up"));sw={x:e.clientX,y:e.clientY};}}});
["pointerup","pointercancel"].forEach(ev=>cv.addEventListener(ev,()=>{if(AR)AR.ptrDown=false;sw=null;}));
cv.addEventListener("pointerleave",e=>{if(AR&&AR.g==="as"&&e.pointerType==="mouse")AR.ship.tx=null;});
cv.addEventListener("touchmove",e=>{if(AR&&CUR==="ar-game")e.preventDefault();},{passive:false});
document.querySelectorAll("#ar-pad [data-d]").forEach(b=>{
  const d=b.dataset.d,on=e=>{e.preventDefault();if(!AR||AR.paused)return;if(AR.g==="as"){if(d==="fire")AR.keys.fire=true;else{AR.keys[d]=true;AR.ship.tx=null;}}else if(d!=="fire")GM[AR.g].dir(d);},
    off=()=>{if(AR&&AR.g==="as")AR.keys[d==="fire"?"fire":d]=false;};
  b.addEventListener("pointerdown",on);["pointerup","pointerleave","pointercancel"].forEach(ev=>b.addEventListener(ev,off));});
})();
