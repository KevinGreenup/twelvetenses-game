/* ================= ARCADE: BURGER BLAST =================
   An original physics throwing game: a chef throws burgers at towers of crates, glass and stone
   to knock out the kitchen rats. Before each throw the student answers a question:
   right first time = a heavy burger, right after a mistake = a light bun.
   Physics by planck.js (MIT, self-hosted in lib/), loaded the first time the game starts. */
(function(){
const COL=["#ff4d6d","#3a86ff","#ffbe0b","#06d6a0"];
const MAT={w:{d:.7,hp:2.2,pts:500,c:"#c68642",e:"#8a5a2b"},g:{d:.5,hp:.9,pts:300,c:"rgba(160,225,245,.75)",e:"#4fa3c7"},s:{d:2.2,hp:6,pts:800,c:"#9aa5b8",e:"#5c677d"}};
const LAUNCH={x:4.3,y:2.5},WORLD_W=36;
let BB=null,raf=0,pl=null;
window.TT_BURGER=()=>BB; /* for testing */
NG_QUIT.push(()=>{BB=null;cancelAnimationFrame(raf);ui(null);});
GAMES.ab={name:"Burger Blast",icon:"🍔",aud:true,bg:"ar-bg",solo:true,start:()=>bbStart()};
HOWTO.ab={icon:"🍔",title:"How to play: Burger Blast",steps:[
  ["🐀","Sneaky <b>kitchen rats</b> are hiding in towers of crates, glass and stone. Knock them all out!"],
  ["❓","Before each throw, <b>answer a question</b>. Right first time = a heavy <b>🍔 burger</b>. Right after a mistake = a light <b>🍞 bun</b>."],
  ["👆","<b>Drag back</b> on the kitchen and let go to throw (like pulling a rubber band). Or use <b>← →</b> to aim, <b>↑ ↓</b> for power and <b>Space</b> to throw."],
  ["⭐","Clear the level with burgers left over for <b>more stars</b>. Stars unlock the next level!"],
  ["📱","On a phone? Turn it <b>sideways</b> for a bigger kitchen."]]};

/* ---------- levels ---------- */
/* tower(x, width, floors[{h,m,rat}], base, topRat) */
function tower(L,x,w,floors,base,topRat){
  let y=base||0;
  floors.forEach(f=>{const pw=.35;
    L.push({t:f.m,x:x-w/2+pw/2,y:y+f.h/2,w:pw,h:f.h},{t:f.m,x:x+w/2-pw/2,y:y+f.h/2,w:pw,h:f.h});
    if(f.rat)L.push({t:"r",x,y:y+.44});
    y+=f.h;L.push({t:f.pm||f.m,x,y:y+.175,w:w+.3,h:.35});y+=.35;});
  if(topRat)L.push({t:"r",x,y:y+.44});
}
function crates(L,x,n,m,base,topRat){let y=base||0;for(let i=0;i<n;i++){L.push({t:m,x,y:y+.5,w:1,h:1});y+=1;}if(topRat)L.push({t:"r",x,y:y+.44});}
const LEVELS=[
 {n:"Snack Bar",ammo:3,make:L=>{tower(L,24,2.6,[{h:2,m:"w",rat:1}],0,1);}},
 {n:"Twin Towers",ammo:3,make:L=>{tower(L,21,2.4,[{h:1.8,m:"w",rat:1}]);tower(L,27,2.4,[{h:1.8,m:"w",rat:1},{h:1.6,m:"w"}],0,1);}},
 {n:"Glass Café",ammo:3,make:L=>{tower(L,23,3,[{h:2,m:"g",rat:1},{h:1.8,m:"w",rat:1}],0,1);crates(L,28.5,3,"w",0,1);}},
 {n:"Stone Kitchen",ammo:4,make:L=>{tower(L,22.5,3,[{h:1.8,m:"s",rat:1},{h:1.8,m:"w",rat:1},{h:1.4,m:"g"}],0,1);tower(L,29,2.2,[{h:2,m:"g",rat:1}],0,1);}},
 {n:"Rat Fortress",ammo:4,make:L=>{tower(L,20.5,2.4,[{h:1.8,m:"w",rat:1},{h:1.6,m:"w"}],0,1);tower(L,24.5,2.4,[{h:1.8,m:"s",rat:1},{h:1.6,m:"g",rat:1},{h:1.4,m:"w"}],0,1);tower(L,28.5,2.4,[{h:1.8,m:"w",rat:1},{h:1.6,m:"g"}],0,1);}},
 {n:"Hilltop Diner",ammo:5,hill:[[23,0],[25.5,2],[33,2],[35,0]],make:L=>{tower(L,27,2.6,[{h:1.8,m:"s",rat:1},{h:1.6,m:"w",rat:1},{h:1.4,m:"g"}],2,1);tower(L,31.2,2.2,[{h:1.8,m:"w",rat:1},{h:1.4,m:"g"}],2,1);crates(L,21,2,"g",0,1);}}];
const LV_COL=[["#ffb347","#ffcc80"],["#ff7a59","#ffb199"],["#4cc9f0","#a0e7ff"],["#8d99ae","#c5ccd8"],["#e63946","#ff9aa2"],["#2a9d8f","#8fd8cf"]];

/* ---------- progress ---------- */
const prog=()=>store.get("bb-prog",{open:1,best:{}}),saveProg=p=>store.set("bb-prog",p);

/* ---------- start / menu ---------- */
function bbStart(){
  NG_QUIT.forEach(f=>{try{f();}catch(e){}});
  cancelAnimationFrame(raf);
  BB={tok:Date.now(),P:qMC(),state:"menu",parts:[],pops:[],keys:{}};
  $("ar-chip").textContent=BB.P.label;$("ar-gchip").textContent="🍔 Burger Blast";
  $("ar-stage").className="ar-stage ar-ab";$("ar-pad").className="ar-pad pad-ab";$("ar-tbar").style.display="none";$("ar-q").style.display="none";
  $("ar-keys").textContent="Drag back and let go to throw · or ← → aim, ↑ ↓ power, Space to throw · P pause";
  show("ar-game");$("ar-msg").classList.add("hidden");
  $("ar-hud").innerHTML=`<span id="bb-h1"></span><span id="bb-h2"></span><span id="bb-h3"></span>`;
  size();
  if(window.planck){pl=window.planck;menu();}
  else{ui(`<div class="tr-card"><h3>Loading the kitchen… 🍔</h3></div>`);
    const s=document.createElement("script");s.src="lib/planck.min.js?v=1";
    s.onload=()=>{pl=window.planck;if(BB)menu();};
    s.onerror=()=>ui(`<div class="tr-card"><h3>Sorry, the game couldn't load.</h3><p>Check your internet connection and try again.</p></div>`);
    document.head.appendChild(s);}
  raf=requestAnimationFrame(loop);
}
function menu(){
  const p=prog();BB.state="menu";BB.world=null;flash("Choose a level","");
  $("bb-h1").textContent="🍔 Burger Blast";$("bb-h2").textContent="";$("bb-h3").textContent=`⭐ ${Object.values(p.best).reduce((s,b)=>s+(b.stars||0),0)} / ${LEVELS.length*3}`;
  ui(`<div class="tr-card tr-menu"><h3>Choose a level</h3><div class="tr-levels">${LEVELS.map((L,i)=>{const b=p.best[i+1],open=i+1<=p.open;
    return `<button class="tr-lv" data-l="${i+1}" ${open?"":"disabled"} style="--a:${LV_COL[i][0]};--b:${LV_COL[i][1]}"><span class="tr-e">${open?"🍔":"🔒"}</span><b>${i+1} · ${L.n}</b><small>${b?"★".repeat(b.stars)+"☆".repeat(3-b.stars)+" · "+b.score.toLocaleString():open?`${L.ammo} burgers`:"Finish level "+i+" to unlock"}</small></button>`;}).join("")}</div>
    <p class="tr-note">Each throw starts with a question from your chosen set.</p></div>`);
  document.querySelectorAll("#tr-ui .tr-lv").forEach(b=>b.onclick=()=>play(+b.dataset.l));
}

/* ---------- world ---------- */
function play(n){
  const b=BB,L=LEVELS[n-1],V=pl.Vec2;
  Object.assign(b,{n,lv:L,ammo:L.ammo,score:0,right:0,asked:0,wrong:[],aim:{a:.7,p:.7},proj:null,state:"ask",parts:[],pops:[],tok:Date.now(),t:0,born:0,kills:[]});
  const w=b.world=new pl.World({gravity:V(0,-10)});
  const ground=w.createBody();ground.createFixture(pl.Edge(V(-20,0),V(80,0)),{friction:.9});
  ground.createFixture(pl.Edge(V(-.5,0),V(-.5,40)));ground.createFixture(pl.Edge(V(WORLD_W+6,0),V(WORLD_W+6,40)));
  if(L.hill){ground.createFixture(pl.Polygon(L.hill.map(([x,y])=>V(x,y))),{friction:.9});}
  const items=[];L.make(items);b.rats=0;
  items.forEach(it=>{
    if(it.t==="r"){const body=w.createBody({type:"dynamic",position:V(it.x,it.y)});body.createFixture(pl.Circle(.42),{density:.8,friction:.8,restitution:.1});
      body.setUserData({k:"rat",hp:.9});b.rats++;}
    else{const m=MAT[it.t],body=w.createBody({type:"dynamic",position:V(it.x,it.y),angle:it.a||0});body.createFixture(pl.Box(it.w/2,it.h/2),{density:m.d,friction:.75,restitution:.03});
      body.setUserData({k:"blk",m:it.t,hp:m.hp,max:m.hp,w:it.w,h:it.h});}});
  b.total=b.rats;b.dead=[];
  w.on("post-solve",(c,imp)=>{
    if(!BB||BB.t<1.2)return;
    const ni=imp.normalImpulses.reduce((s,v)=>s+v,0);if(ni<.35)return;
    const A=c.getFixtureA().getBody(),B=c.getFixtureB().getBody(),proj=A.getUserData()?.k==="proj"||B.getUserData()?.k==="proj";
    [A,B].forEach(bd=>{const u=bd.getUserData();if(!u||(u.k!=="rat"&&u.k!=="blk")||u.gone)return;
      u.hp-=(ni-.3)*(proj?1.4:1);if(u.hp<=0){u.gone=true;BB.dead.push(bd);}});
  });
  ui(null);hud();ask();
}
function hud(){const b=BB;if(!b.lv)return;
  $("bb-h1").textContent=`🍔 Level ${b.n} · 🐀 ${b.rats} left`;
  $("bb-h2").textContent=`Throws: ${"🍔".repeat(b.ammo)||"–"}`;$("bb-h3").textContent=`⭐ ${b.score.toLocaleString()}`;}
function flash(s,c){const f=$("ar-flash");f.textContent=s;f.className="ar-flash "+(c||"");}
function ui(html){let u=$("tr-ui");if(!u){u=document.createElement("div");u.id="tr-ui";$("ar-stage").appendChild(u);}u.innerHTML=html||"";u.classList.toggle("hidden",!html);}

/* ---------- questions ---------- */
function ask(){
  const b=BB;b.state="ask";const q=ngQ(b.P);q.gone=new Set();b.q=q;renderQ();
  flash(`Throw ${b.lv.ammo-b.ammo+1} of ${b.lv.ammo}: answer to get your burger!`,"");
}
function renderQ(fb){
  const q=BB.q,txt=esc(q.q).replace(/_{3,}/,`<span class="ar-gap">${fb==="ok"?esc(q.o[0]):"?"}</span>`);
  ui(`<div class="tr-card"><div class="tr-gate">🍔 Throw ${BB.lv.ammo-BB.ammo+1} of ${BB.lv.ammo}</div><div class="ar-cat">${qCatHTML(q.c)}</div>
    <div class="ar-qt">${q.p?`<span class="ar-pic">${q.p}</span>`:""}${txt}</div>
    <div class="tr-opts">${q.order.map((oi,k)=>`<button class="tr-opt ${q.gone.has(k)?"gone":""} ${fb==="ok"&&oi===0?"right":""}" data-k="${k}" style="--c:${COL[k]}" ${q.gone.has(k)||fb==="ok"?"disabled":""}><b>${k+1}</b>${esc(q.o[oi])}</button>`).join("")}</div>
    <div class="tr-fb ${fb||""}">${fb==="ok"?(q.miss?"✔ Correct! You get a light 🍞 bun this time.":"✔ Correct first time! Here's a big 🍔 burger!"):fb==="no"?"✘ Not that one. Try again (you'll get a bun, not a burger).":"Right first time = 🍔 burger · keys 1–4"}</div></div>`);
  document.querySelectorAll("#tr-ui .tr-opt").forEach(x=>x.onclick=()=>answer(+x.dataset.k));
}
function answer(k){
  const b=BB;if(!b||b.state!=="ask"||!b.q||b.q.gone.has(k)||b.q.done)return;
  const q=b.q,oi=q.order[k],ok=oi===0;
  if(!q.tried){q.tried=true;b.asked++;try{qLog(q,ok,q.o[oi]);}catch(e){}}
  if(ok){q.done=true;if(!q.miss)b.right++;sfx.correct();renderQ("ok");b.ammoType=q.miss?"bun":"burger";
    const tok=b.tok;setTimeout(()=>{if(!BB||BB.tok!==tok)return;ui(null);BB.state="aim";flash(BB.ammoType==="burger"?"🍔 Drag back and let go to throw!":"🍞 Bun ready. Drag back and let go!","ok");},900);}
  else{q.miss=true;q.gone.add(k);sfx.wrong();if(!q.wl){q.wl=true;b.wrong.push({q:q.q,your:q.o[oi],ans:q.o[0]});}renderQ("no");}
}

/* ---------- throwing ---------- */
const speed=p=>8+p*16;
function throwIt(){
  const b=BB;if(b.state!=="aim")return;const V=pl.Vec2,big=b.ammoType==="burger",r=big?.38:.3;
  const body=b.world.createBody({type:"dynamic",position:V(LAUNCH.x,LAUNCH.y),bullet:true});
  body.createFixture(pl.Circle(r),{density:big?5:1.6,friction:.6,restitution:.25});
  body.setUserData({k:"proj",r,big});const v=speed(b.aim.p);body.setLinearVelocity(V(Math.cos(b.aim.a)*v,Math.sin(b.aim.a)*v));body.setAngularVelocity(-4);
  b.proj=body;b.ammo--;b.state="fly";b.flyT=0;sfx.lock();flash("Wheee! 🍔","");hud();
}
function settled(){let ok=true;for(let bd=BB.world.getBodyList();bd;bd=bd.getNext()){if(!bd.isDynamic())continue;const v=bd.getLinearVelocity();if(Math.hypot(v.x,v.y)>.12||Math.abs(bd.getAngularVelocity())>.3){ok=false;break;}}return ok;}
function after(){
  const b=BB;if(b.proj){b.world.destroyBody(b.proj);b.proj=null;}
  if(b.rats<=0)return win();
  if(b.ammo<=0)return lose();
  ask();
}
function win(){
  const b=BB;b.state="end";const bonus=b.ammo*10000;b.score+=bonus;const stars=1+Math.min(2,b.ammo);sfx.win();
  const p=prog(),old=p.best[b.n];p.best[b.n]={stars:Math.max(stars,old?old.stars:0),score:Math.max(b.score,old?old.score:0)};if(b.n<LEVELS.length&&p.open<b.n+1)p.open=b.n+1;saveProg(p);
  try{pqPay("Burger Blast",[{name:"You",score:b.score,coins:b.right*5+stars*5}]);}catch(e){}
  hud();endCard(`🎉 Level ${b.n} cleared!`,`<div class="tr-stars">${"★".repeat(stars)}<span>${"☆".repeat(3-stars)}</span></div>
    <p><b>${b.score.toLocaleString()} points</b>${bonus?` (including +${bonus.toLocaleString()} for ${b.ammo} unused burger${b.ammo>1?"s":""})`:""}${old&&b.score>old.score?" · 🏅 best score!":""}</p>
    <p>❓ ${b.right} / ${b.asked} questions right first time</p>${stars<3?`<p class="tr-note">More stars: clear the level with burgers left over.</p>`:""}`,true);
}
function lose(){const b=BB;b.state="end";sfx.buzz();
  endCard(`😬 Out of burgers!`,`<p>${b.rats} rat${b.rats>1?"s are":" is"} still hiding. Try again: aim for the weak spots (glass breaks easily).</p><p>❓ ${b.right} / ${b.asked} questions right first time</p>`,false);}
function endCard(title,body,won){const b=BB;
  ui(`<div class="tr-card tr-end"><h3>${title}</h3>${body}${reviewHTML(b.wrong)}<div class="row"><button class="btn" id="bb-lvls">Levels</button><button class="btn ${won&&b.n<LEVELS.length?"":"gold"}" id="bb-retry">Try again</button>${won&&b.n<LEVELS.length?`<button class="btn gold" id="bb-next">Next level ▶</button>`:""}</div></div>`);
  $("bb-lvls").onclick=menu;$("bb-retry").onclick=()=>play(b.n);if($("bb-next"))$("bb-next").onclick=()=>play(b.n+1);}

/* ---------- loop ---------- */
const now=()=>performance.now();
function loop(){
  if(!BB||CUR!=="ar-game")return;
  const b=BB,n=now(),dt=Math.min(.05,(n-(b.last||n))/1000);b.last=n;
  if(b.world&&!b.paused&&!modalOpen()&&b.state!=="end"){
    b.acc=(b.acc||0)+dt;while(b.acc>=1/60){b.acc-=1/60;b.world.step(1/60,8,3);b.t+=1/60;}
    b.dead.forEach(bd=>{const u=bd.getUserData(),p=bd.getPosition();
      if(u.k==="rat"){b.rats--;b.score+=5000;pop(p.x,p.y,"+5,000");burst(p.x,p.y,"#c9c9c9",22);sfx.ding();}
      else{const m=MAT[u.m];b.score+=m.pts;burst(p.x,p.y,m.e,14);pop(p.x,p.y,"+"+m.pts);}
      b.world.destroyBody(bd);});
    if(b.dead.length)hud();b.dead=[];
    for(let bd=b.world.getBodyList();bd;bd=bd.getNext()){const u=bd.getUserData();if(!u||u.gone)continue;const p=bd.getPosition();
      if(p.y<-3||p.x>WORLD_W+5){if(u.k==="rat"||u.k==="blk"){u.gone=true;b.dead.push(bd);}}}
    if(b.state==="fly"){b.flyT+=dt;if((b.flyT>1.5&&settled())||b.flyT>9){b.state="wait";const tok=b.tok;setTimeout(()=>{if(BB&&BB.tok===tok&&BB.state==="wait")after();},350);}}
    if(b.state==="aim"&&(b.keys.left||b.keys.right||b.keys.up||b.keys.down)){const k=b.keys;b.aim.a=Math.max(.05,Math.min(1.45,b.aim.a+((k.left?1:0)-(k.right?1:0))*dt*.9));b.aim.p=Math.max(0,Math.min(1,b.aim.p+((k.up?1:0)-(k.down?1:0))*dt*.6));}
  }
  draw(dt);raf=requestAnimationFrame(loop);
}
function pop(x,y,t){BB.pops.push({x,y,t,life:1.2});}
function burst(x,y,c,n){for(let i=0;i<n;i++){const a=Math.random()*6.283,v=2+Math.random()*5;BB.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v+2,life:.9,c});}}

/* ---------- drawing ---------- */
const cv=$("ar-cv"),cx=cv.getContext("2d");let W=900,H=450,S=25,GY=400;
function size(){
  const box=$("ar-stage").clientWidth||900,vh=window.innerHeight||700;W=box;H=Math.round(Math.max(220,Math.min(vh*.6,W*.52,560)));
  const d=window.devicePixelRatio||1;cv.width=Math.round(W*d);cv.height=Math.round(H*d);cv.style.width=W+"px";cv.style.height=H+"px";cx.setTransform(d,0,0,d,0,0);
  S=W/WORLD_W;GY=H-Math.max(18,S*.9);
}
window.addEventListener("resize",()=>{if(BB&&CUR==="ar-game")size();});
const X=x=>x*S,Y=y=>GY-y*S;
function draw(dt){
  const b=BB;
  /* kitchen wall */
  const g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,"#fff4e0");g.addColorStop(1,"#ffd9a8");cx.fillStyle=g;cx.fillRect(0,0,W,H);
  cx.strokeStyle="rgba(200,140,80,.18)";cx.lineWidth=1;const ts=S*1.5;for(let y=GY;y>0;y-=ts){cx.beginPath();cx.moveTo(0,y);cx.lineTo(W,y);cx.stroke();}
  for(let x=0;x<W;x+=ts){cx.beginPath();cx.moveTo(x,0);cx.lineTo(x,GY);cx.stroke();}
  /* window & shelf for decoration */
  cx.fillStyle="#bde0fe";cx.fillRect(X(9),Y(9),S*5,S*3.5);cx.strokeStyle="#9c6644";cx.lineWidth=Math.max(2,S*.15);cx.strokeRect(X(9),Y(9),S*5,S*3.5);cx.beginPath();cx.moveTo(X(11.5),Y(9));cx.lineTo(X(11.5),Y(5.5));cx.stroke();
  /* floor */
  cx.fillStyle="#7f5539";cx.fillRect(0,GY,W,H-GY);for(let x=0;x<W;x+=S*1.2){cx.fillStyle=(Math.round(x/(S*1.2))%2)?"#6f4a31":"#8b5e3c";cx.fillRect(x,GY,S*1.2,H-GY);}
  cx.fillStyle="#5e3b24";cx.fillRect(0,GY,W,3);
  if(b.lv&&b.lv.hill){cx.fillStyle="#9c6644";cx.beginPath();b.lv.hill.forEach(([x,y],i)=>i?cx.lineTo(X(x),Y(y)):cx.moveTo(X(x),Y(y)));cx.closePath();cx.fill();cx.strokeStyle="#5e3b24";cx.lineWidth=3;cx.stroke();}
  if(!b.world){chef(.7,0);return;}
  /* bodies */
  for(let bd=b.world.getBodyList();bd;bd=bd.getNext()){const u=bd.getUserData();if(!u)continue;const p=bd.getPosition(),a=bd.getAngle();
    cx.save();cx.translate(X(p.x),Y(p.y));cx.rotate(-a);
    if(u.k==="blk")block(u);else if(u.k==="rat")rat(u);else if(u.k==="proj")food(u.r,u.big);
    cx.restore();}
  /* chef + aim */
  chef(b.aim.a,b.state==="aim"?b.aim.p:0);
  if(b.state==="aim"){const v=speed(b.aim.p);cx.fillStyle="rgba(90,50,20,.55)";
    for(let i=1;i<=14;i++){const t=i*.09,x=LAUNCH.x+Math.cos(b.aim.a)*v*t,y=LAUNCH.y+Math.sin(b.aim.a)*v*t-5*t*t;if(y<0)break;cx.beginPath();cx.arc(X(x),Y(y),Math.max(2,S*.09)*(1-i/20),0,6.283);cx.fill();}
    cx.save();cx.translate(X(LAUNCH.x),Y(LAUNCH.y));cx.rotate(-b.aim.a*0);food(b.ammoType==="burger"?.38:.3,b.ammoType==="burger");cx.restore();
    cx.fillStyle="rgba(0,0,0,.55)";rr(10,10,150,30,10);cx.fill();cx.fillStyle="#fff";cx.font="800 14px Montserrat,sans-serif";cx.textAlign="left";cx.textBaseline="middle";
    cx.fillText(`💪 Power ${Math.round(b.aim.p*100)}%`,22,25);}
  /* particles & score pops */
  b.parts=b.parts.filter(p=>(p.life-=dt)>0);b.parts.forEach(p=>{p.vy-=12*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;cx.globalAlpha=p.life/.9;cx.fillStyle=p.c;cx.fillRect(X(p.x)-3,Y(p.y)-3,6,6);});cx.globalAlpha=1;
  b.pops=b.pops.filter(p=>(p.life-=dt)>0);b.pops.forEach(p=>{p.y+=dt*1.2;cx.globalAlpha=Math.min(1,p.life*2);cx.fillStyle="#fff";cx.strokeStyle="#3d2314";cx.lineWidth=4;cx.font=`900 ${Math.max(14,S*.7)}px Montserrat,sans-serif`;cx.textAlign="center";cx.strokeText(p.t,X(p.x),Y(p.y));cx.fillText(p.t,X(p.x),Y(p.y));});cx.globalAlpha=1;
}
function rr(x,y,w,h,r){cx.beginPath();cx.moveTo(x+r,y);cx.arcTo(x+w,y,x+w,y+h,r);cx.arcTo(x+w,y+h,x,y+h,r);cx.arcTo(x,y+h,x,y,r);cx.arcTo(x,y,x+w,y,r);cx.closePath();}
function block(u){const m=MAT[u.m],w=u.w*S,h=u.h*S,dmg=1-Math.max(0,u.hp)/u.max;
  cx.fillStyle=m.c;cx.fillRect(-w/2,-h/2,w,h);cx.strokeStyle=m.e;cx.lineWidth=2;cx.strokeRect(-w/2,-h/2,w,h);
  if(u.m==="w"){cx.strokeStyle="rgba(90,50,20,.35)";cx.lineWidth=1;const long=w>h;for(let i=1;i<3;i++){cx.beginPath();if(long){cx.moveTo(-w/2+2,-h/2+h*i/3);cx.lineTo(w/2-2,-h/2+h*i/3);}else{cx.moveTo(-w/2+w*i/3,-h/2+2);cx.lineTo(-w/2+w*i/3,h/2-2);}cx.stroke();}
    if(u.w===1&&u.h===1){cx.beginPath();cx.moveTo(-w/2,-h/2);cx.lineTo(w/2,h/2);cx.moveTo(w/2,-h/2);cx.lineTo(-w/2,h/2);cx.stroke();}}
  if(u.m==="g"){cx.strokeStyle="rgba(255,255,255,.8)";cx.lineWidth=2;cx.beginPath();cx.moveTo(-w/2+3,h/2-3);cx.lineTo(-w/2+Math.min(w,h)*.5,h/2-3-Math.min(w,h)*.5);cx.stroke();}
  if(u.m==="s"){cx.fillStyle="rgba(255,255,255,.18)";cx.fillRect(-w/2,-h/2,w,Math.max(2,h*.15));}
  if(dmg>.3){cx.strokeStyle="rgba(30,20,10,.6)";cx.lineWidth=1.5;cx.beginPath();cx.moveTo(-w*.2,-h*.3);cx.lineTo(0,0);cx.lineTo(w*.15,h*.25);if(dmg>.6){cx.moveTo(0,0);cx.lineTo(w*.3,-h*.1);}cx.stroke();}
}
function rat(u){const r=.42*S;
  cx.fillStyle="#9e9e9e";cx.beginPath();cx.arc(-r*.7,-r*.75,r*.42,0,6.283);cx.arc(r*.7,-r*.75,r*.42,0,6.283);cx.fill();
  cx.fillStyle="#f4a7b9";cx.beginPath();cx.arc(-r*.7,-r*.75,r*.25,0,6.283);cx.arc(r*.7,-r*.75,r*.25,0,6.283);cx.fill();
  cx.fillStyle=u.hp<.5?"#b0a8a8":"#a8a8a8";cx.beginPath();cx.arc(0,0,r,0,6.283);cx.fill();cx.strokeStyle="#6b6b6b";cx.lineWidth=2;cx.stroke();
  cx.fillStyle="#222";rr(-r*.85,-r*.42,r*1.7,r*.42,r*.2);cx.fill();/* bandit mask */
  cx.fillStyle="#fff";cx.beginPath();cx.arc(-r*.35,-r*.2,r*.17,0,6.283);cx.arc(r*.35,-r*.2,r*.17,0,6.283);cx.fill();
  cx.fillStyle="#111";cx.beginPath();cx.arc(-r*.3,-r*.18,r*.08,0,6.283);cx.arc(r*.4,-r*.18,r*.08,0,6.283);cx.fill();
  cx.fillStyle="#ff8fab";cx.beginPath();cx.arc(0,r*.2,r*.14,0,6.283);cx.fill();
  cx.strokeStyle="#555";cx.lineWidth=1;[-1,1].forEach(s=>{cx.beginPath();cx.moveTo(s*r*.15,r*.25);cx.lineTo(s*r*.8,r*.15);cx.moveTo(s*r*.15,r*.3);cx.lineTo(s*r*.8,r*.4);cx.stroke();});
  cx.fillStyle="#fff";cx.fillRect(-r*.12,r*.38,r*.1,r*.14);cx.fillRect(r*.02,r*.38,r*.1,r*.14);
}
function food(r,big){r*=S;
  if(!big){cx.fillStyle="#e3a857";cx.beginPath();cx.ellipse(0,0,r,r*.85,0,0,6.283);cx.fill();cx.strokeStyle="#b97a2f";cx.lineWidth=2;cx.stroke();cx.fillStyle="rgba(255,255,255,.35)";cx.beginPath();cx.ellipse(-r*.3,-r*.35,r*.35,r*.18,-.4,0,6.283);cx.fill();return;}
  cx.fillStyle="#e3a857";cx.beginPath();cx.ellipse(0,-r*.25,r,r*.6,0,Math.PI,0);cx.fill();
  cx.fillStyle="#fff7d6";[[-.4,-.6],[0,-.72],[.4,-.58],[-.15,-.45],[.2,-.42]].forEach(([a,b])=>{cx.beginPath();cx.ellipse(a*r,b*r,r*.06,r*.035,0,0,6.283);cx.fill();});
  cx.fillStyle="#6ab04c";cx.beginPath();cx.moveTo(-r*1.05,-r*.2);for(let i=0;i<=8;i++)cx.lineTo(-r*1.05+i*r*.2625,-r*.2+(i%2?r*.16:0));cx.lineTo(r*1.05,-r*.05);cx.lineTo(-r*1.05,-r*.05);cx.fill();
  cx.fillStyle="#ffd23f";cx.fillRect(-r*.95,-r*.08,r*1.9,r*.14);
  cx.fillStyle="#6b3a1f";rr(-r*.98,r*.02,r*1.96,r*.34,r*.12);cx.fill();
  cx.fillStyle="#e3a857";cx.beginPath();cx.ellipse(0,r*.42,r*.95,r*.3,0,0,Math.PI);cx.fill();cx.fillRect(-r*.95,r*.36,r*1.9,r*.08);
}
function chef(a,pull){
  const bx=X(3.1),by=Y(0),s=S;
  cx.lineCap="round";cx.lineJoin="round";
  cx.strokeStyle="#2b2d42";cx.lineWidth=s*.28;cx.beginPath();cx.moveTo(bx-s*.25,by);cx.lineTo(bx-s*.2,by-s*.9);cx.moveTo(bx+s*.25,by);cx.lineTo(bx+s*.2,by-s*.9);cx.stroke();
  cx.fillStyle="#fff";rr(bx-s*.55,by-s*2,s*1.1,s*1.2,s*.3);cx.fill();cx.strokeStyle="#cfd4da";cx.lineWidth=2;cx.stroke();
  cx.fillStyle="#e63946";cx.beginPath();cx.moveTo(bx-s*.12,by-s*1.95);cx.lineTo(bx+s*.12,by-s*1.95);cx.lineTo(bx,by-s*1.75);cx.fill();
  cx.fillStyle="#ffefc2";rr(bx-s*.45,by-s*1.45,s*.9,s*.7,s*.12);cx.fill();
  cx.fillStyle="#2b2d42";[0,1,2].forEach(i=>{cx.beginPath();cx.arc(bx,by-s*(1.85-i*.18),s*.035,0,6.283);cx.fill();});
  const hx=bx,hy=by-s*2.35;cx.fillStyle="#f2c79b";cx.beginPath();cx.arc(hx,hy,s*.38,0,6.283);cx.fill();
  cx.fillStyle="#fff";cx.beginPath();cx.arc(hx-s*.2,hy-s*.55,s*.22,0,6.283);cx.arc(hx+s*.05,hy-s*.65,s*.26,0,6.283);cx.arc(hx+s*.28,hy-s*.52,s*.2,0,6.283);cx.fill();cx.fillRect(hx-s*.33,hy-s*.5,s*.66,s*.2);
  cx.fillStyle="#2b2d42";cx.beginPath();cx.arc(hx+s*.05,hy-s*.05,s*.05,0,6.283);cx.arc(hx+s*.22,hy-s*.05,s*.05,0,6.283);cx.fill();
  cx.fillStyle="#6b4226";cx.beginPath();cx.ellipse(hx+s*.14,hy+s*.12,s*.2,s*.07,0,0,6.283);cx.fill();
  cx.strokeStyle="#f2c79b";cx.lineWidth=s*.2;const sx=bx+s*.35,sy=by-s*1.85,ex=X(LAUNCH.x)-Math.cos(a)*s*.35*(1+pull),ey=Y(LAUNCH.y)+Math.sin(a)*s*.35*(1+pull);
  cx.beginPath();cx.moveTo(sx,sy);cx.lineTo(ex,ey);cx.stroke();
  cx.strokeStyle="#fff";cx.lineWidth=s*.24;cx.beginPath();cx.moveTo(sx,sy);cx.lineTo(sx+(ex-sx)*.45,sy+(ey-sy)*.45);cx.stroke();
}

/* ---------- input ---------- */
let drag=null;
cv.addEventListener("pointerdown",e=>{if(!BB||BB.state!=="aim"||BB.paused)return;e.preventDefault();drag={x:e.clientX,y:e.clientY};try{cv.setPointerCapture(e.pointerId);}catch(x){}});
cv.addEventListener("pointermove",e=>{if(!BB||!drag||BB.state!=="aim")return;const dx=drag.x-e.clientX,dy=e.clientY-drag.y,len=Math.hypot(dx,dy);
  if(len<6)return;BB.aim.a=Math.max(.05,Math.min(1.45,Math.atan2(dy,dx)));BB.aim.p=Math.max(0,Math.min(1,len/Math.max(120,W*.22)));});
cv.addEventListener("pointerup",e=>{if(!BB||!drag)return;const moved=Math.hypot(drag.x-e.clientX,drag.y-e.clientY);drag=null;if(BB.state==="aim"&&moved>14)throwIt();});
cv.addEventListener("pointercancel",()=>{drag=null;});
const KM={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"up",ArrowDown:"down",a:"left",d:"right",w:"up",s:"down"};
const busy=e=>e.target.tagName==="INPUT"||e.target.tagName==="TEXTAREA"||modalOpen()||!$("page").classList.contains("hidden");
document.addEventListener("keydown",e=>{
  if(!BB||CUR!=="ar-game"||busy(e))return;
  if(e.key==="p"||e.key==="P"||e.key==="Escape"){e.preventDefault();pause(!BB.paused);return;}
  if(BB.state==="ask"){if(/^[1-4]$/.test(e.key))answer(+e.key-1);return;}
  if(BB.state!=="aim"||BB.paused)return;
  if(e.key===" "||e.key==="Enter"){e.preventDefault();throwIt();return;}
  const k=KM[e.key];if(k){e.preventDefault();BB.keys[k]=true;}
});
document.addEventListener("keyup",e=>{if(!BB)return;const k=KM[e.key];if(k)BB.keys[k]=false;});
function pause(p){if(!BB||!BB.world||BB.state==="end")return;BB.paused=p;$("ar-pause").textContent=p?"▶ Resume":"⏸ Pause";
  const m=$("ar-msg");m.classList.toggle("hidden",!p);m.innerHTML=p?`<b>⏸ Paused</b><button class="btn gold big" id="bb-res">▶ Resume</button>`:"";if(p)$("bb-res").onclick=()=>pause(false);}
$("ar-pause").addEventListener("click",()=>{if(BB)pause(!BB.paused);});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&BB&&CUR==="ar-game"&&BB.world)pause(true);});
})();
