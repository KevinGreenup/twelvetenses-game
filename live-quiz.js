/* ================= LIVE QUIZ (live-quiz.js) =================
   Kahoot-style live game. The teacher's big screen hosts; students join at /join
   with the game PIN and answer on their own phones. Every player answers every
   question; faster right answers score more. Uses the normal question picker, so
   any question set works. Rooms live in /api/live (Cloudflare D1).
   Loaded after the main scripts: uses $, esc, shuffle, qMC, ngQ, qLog, sfx, show, showModal... */
(function(){
const API="/api/live";
const COL=["#0d9488","#ea580c","#7c3aed","#db2777"],SHP=["★","♥","☾","⚡"],L="ABCD";
let LQ=null;

/* ---------- styles ---------- */
const css=document.createElement("style");css.textContent=`
.lq-bg{background:radial-gradient(ellipse at 50% 0%,#14857a,#0f766e 55%,#0b3b3a) fixed!important}
#lq-game{color:#fff}
.lq-top{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-bottom:18px}
.lq-top .chips{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.lq-card{background:#fff;color:#1d1338;border-radius:24px;padding:24px;box-shadow:0 8px 0 rgba(0,0,0,.3)}
.lq-join{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:22px;align-items:stretch}
.lq-join .lq-card{display:flex;flex-direction:column;justify-content:center;text-align:center;gap:8px}
.lq-url{font-size:clamp(18px,2.4vw,26px);font-weight:700;color:#0f766e}
.lq-pin{font-family:Fredoka,'Montserrat',sans-serif;font-size:clamp(64px,11vw,130px);line-height:1;letter-spacing:.08em;color:#1d1338;font-weight:700}
.lq-lbl{font-size:15px;font-weight:800;text-transform:uppercase;letter-spacing:1.5px;color:#6b5b95}
.lq-players{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:22px 0;min-height:60px}
.lq-pl{background:#fff;color:#1d1338;font-weight:800;font-size:19px;padding:10px 18px;border-radius:14px;box-shadow:0 4px 0 rgba(0,0,0,.3);animation:lqpop .35s}
@keyframes lqpop{from{transform:scale(.4);opacity:0}}
.lq-count{font-size:22px;font-weight:800;text-align:center}
.lq-q{background:#fff;color:#1d1338;border-radius:20px;padding:22px 26px;text-align:center;font-size:clamp(24px,3.4vw,40px);font-weight:800;line-height:1.2;box-shadow:0 8px 0 rgba(0,0,0,.3)}
.lq-q .lq-pic{font-size:1.6em;display:block;margin-bottom:6px}
.lq-mid{display:flex;align-items:center;justify-content:space-between;gap:16px;margin:18px 0}
.lq-timer{width:96px;height:96px;border-radius:50%;background:#fff;color:#0f766e;display:flex;align-items:center;justify-content:center;font:800 40px Montserrat,sans-serif;box-shadow:0 6px 0 rgba(0,0,0,.3)}
.lq-timer.low{background:#ffd35c;color:#7a1d00}
.lq-acount{text-align:center;font-weight:800;font-size:20px}
.lq-acount b{display:block;font-size:44px;line-height:1}
.lq-opts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.lq-opt{display:flex;align-items:center;gap:14px;background:var(--c);color:#fff;border-radius:16px;padding:18px 20px;font-size:clamp(18px,2.4vw,28px);font-weight:800;box-shadow:0 6px 0 rgba(0,0,0,.3);min-height:92px;position:relative}
.lq-opt .s{font-size:30px;width:40px;text-align:center;flex:none}
.lq-opt.dim{opacity:.35}
.lq-opt.ok{outline:6px solid #fff;outline-offset:-6px}
.lq-opt .n{margin-left:auto;background:rgba(0,0,0,.25);border-radius:10px;padding:2px 12px;font-size:22px}
.lq-opt .tick{position:absolute;top:-14px;right:-10px;background:#fff;color:#059669;border-radius:50%;width:40px;height:40px;display:flex;align-items:center;justify-content:center;font-size:24px;box-shadow:0 3px 0 rgba(0,0,0,.3)}
.lq-why{margin-top:16px;background:rgba(255,255,255,.14);border-radius:14px;padding:12px 16px;font-size:18px}
.lq-row{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;margin-top:20px}
.lq-board{max-width:760px;margin:0 auto}
.lq-bh{font-family:Fredoka,'Montserrat',sans-serif;font-size:clamp(30px,4vw,46px);text-align:center;margin:0 0 18px;font-weight:700}
.lq-li{display:flex;align-items:center;gap:14px;background:#fff;color:#1d1338;border-radius:14px;padding:12px 18px;margin-bottom:10px;font-size:22px;font-weight:800;box-shadow:0 4px 0 rgba(0,0,0,.3)}
.lq-li .r{width:40px;height:40px;border-radius:50%;background:#0f766e;color:#fff;display:flex;align-items:center;justify-content:center;font-size:18px;flex:none}
.lq-li .p{margin-left:auto}
.lq-li small{color:#059669;font-size:15px;margin-left:8px}
.lq-pod{display:flex;align-items:flex-end;justify-content:center;gap:14px;margin:10px 0 26px}
.lq-pod>div{flex:1;max-width:220px;text-align:center}
.lq-pod .nm{font-size:22px;font-weight:800;margin-bottom:8px;overflow-wrap:anywhere}
.lq-pod .blk{border-radius:16px 16px 0 0;color:#fff;font-family:Fredoka,'Montserrat',sans-serif;font-size:44px;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding-top:12px;box-shadow:0 6px 0 rgba(0,0,0,.3);font-weight:700}
.lq-pod .blk small{font:800 16px Montserrat,sans-serif;margin-top:4px}
.lq-qs{margin-top:20px}
.lq-qs div{display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid #eee;font-size:16px}
.lq-qs b{min-width:56px;text-align:right}
.lq-qs i{flex:none;width:120px;height:10px;border-radius:6px;background:#eee;overflow:hidden;font-style:normal}
.lq-qs i span{display:block;height:100%;background:#059669}
.lq-err{background:#ffe4e6;color:#9f1239;border-radius:12px;padding:10px 14px;font-weight:700;margin-top:12px;text-align:center}
@media(max-width:700px){.lq-join{grid-template-columns:1fr}.lq-opts{grid-template-columns:1fr}.lq-opt{min-height:64px}}
`;document.head.append(css);

/* ---------- screen ---------- */
const sec=document.createElement("section");sec.id="lq-game";sec.className="screen hidden";
sec.innerHTML=`<div class="lq-top"><div class="chips"><span class="chip gold" id="lq-chip"></span><span class="chip" id="lq-gchip"></span></div>
  <div class="chips"><button class="btn soundBtn" id="lq-snd">🔊 Sound on</button><button class="btn" id="lq-quit">Quit to menu</button></div></div>
  <div id="lq-body"></div>`;
(document.getElementById("ar-game")||document.querySelector(".screen")).after(sec);
NG_BG["lq-game"]="lq-bg";

/* ---------- registry ---------- */
const lqOpts=()=>{if(!S.lqN)S.lqN=10;if(!S.lqT)S.lqT=20;
  return seg("Questions","","lqN",[[5,"5"],[10,"10"],[15,"15"],[20,"20"]])
   +seg("Time for each question","","lqT",[[10,"10 s"],[20,"20 s"],[30,"30 s"],[60,"60 s"]])
   +`<div class="note">📱 Students join on their own phones or computers at <b>learn.twelvetenses.com/join</b> with the game PIN. No accounts needed.</div>`;};
GAMES.lq={name:"Live Quiz",icon:"📡",aud:true,bg:"lq-bg",solo:true,opts:lqOpts,start:()=>lqStart()};
HOWTO.lq={icon:"📡",title:"How to play: Live Quiz",steps:[
  ["📺","Show this screen to the class (share your screen or use a projector)."],
  ["📱","Students go to <b>learn.twelvetenses.com/join</b> and type the <b>game PIN</b> and a nickname."],
  ["⚡","Everyone answers every question on their own device. <b>Faster right answers score more.</b>"],
  ["🏆","After each question you see the answers and the top 5. At the end: the podium and a report."]]};

/* the tile, first in Game shows */
(function(){const g=document.querySelector('#home .hsec[data-cat="shows"] .tiles4');if(!g)return;
  const b=document.createElement("button");b.className="tile t-lq";b.dataset.g="lq";
  b.innerHTML=`<span class="tag">Whole class · players join on their phones</span><div class="ic">📡</div><h3>Live Quiz</h3><p>Host on the big screen. Students join with a game PIN and race to answer on their own devices.</p>`;
  b.onclick=()=>openSetup("lq");g.prepend(b);
  const st=document.createElement("style");st.textContent=".t-lq{--ac:#0f766e}";document.head.append(st);})();

/* ---------- helpers ---------- */
const liveOk=()=>typeof ttPinOk==="function"?ttPinOk():/twelvetenses\.com$|pages\.dev$|^localhost$/.test(location.hostname);
async function api(body){const r=await fetch(API,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});
  let d={};try{d=await r.json();}catch(e){}if(!r.ok)throw Object.assign({status:r.status},d.error?d:{error:"Connection problem – trying again…"});return d;}
const joinUrl=()=>(/twelvetenses\.com$/.test(location.hostname)?location.host:"learn.twelvetenses.com")+"/join";
const sid=id=>String(id).slice(0,6);
function ranked(){return LQ.players.map(p=>({id:p.id,name:p.name,score:LQ.score[p.id]||0,last:LQ.gain[p.id]||0,right:LQ.right[p.id]||0})).sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name));}
function pub(extra){if(!LQ)return;LQ.state=Object.assign({mode:"quiz",title:LQ.label,total:LQ.qs.length},extra);LQ.dirty=true;}

/* ---------- start ---------- */
function lqStart(){
  if(!liveOk()){showModal(`<h3>📡 Live Quiz works on the website</h3><p>Open <b>learn.twelvetenses.com</b> to host a live game. Students join from their own devices there.</p><div class="row"><button class="btn gold" id="lq-ok">OK</button></div>`,()=>{$("lq-ok").onclick=hideModal;});return;}
  NG_QUIT.forEach(f=>{try{f();}catch(e){}});
  const P=qMC(),N=Math.min(+S.lqN||10,P.items.length);
  if(N<1){showModal(`<h3>No questions</h3><p>Choose a question set with multiple-choice questions.</p><div class="row"><button class="btn gold" id="lq-ok">OK</button></div>`,()=>{$("lq-ok").onclick=hideModal;});return;}
  const qs=[];const seen=new Set();let tries=0;
  while(qs.length<N&&tries++<N*6){const q=ngQ(P);if(seen.has(q.q+"|"+q.o[0]))continue;seen.add(q.q+"|"+q.o[0]);
    const order=q.order.slice(0,4);if(!order.includes(0))order[order.length-1]=0;
    qs.push({src:q,t:q.q,p:q.p||"",o:order.map(oi=>q.o[oi]),k:order.indexOf(0),e:q.e||"",c:q.c});}
  LQ={tok:Date.now(),label:P.label,qs,T:+S.lqT||20,qi:-1,phase:"lobby",players:[],score:{},gain:{},right:{},streak:{},ans:{},stats:[],code:null,key:null,state:null,dirty:false,busy:false,err:""};
  $("lq-chip").textContent=P.label;$("lq-gchip").textContent=`📡 Live Quiz · ${qs.length} questions · ${LQ.T} s`;
  show("lq-game");render();
  pub({phase:"lobby"});
  api({a:"create",game:"quiz",state:LQ.state}).then(d=>{if(!LQ)return;LQ.code=d.code;LQ.key=d.key;LQ.dirty=false;render();tick();})
    .catch(e=>{if(!LQ)return;LQ.err=e.error||"Could not start a live game.";render();});
}

/* ---------- heartbeat: every second ---------- */
async function tick(){
  if(!LQ||!LQ.code)return;const tok=LQ.tok;
  if(!LQ.busy){LQ.busy=true;
    try{const body={a:"host",code:LQ.code,key:LQ.key};if(LQ.dirty){body.state=LQ.state;LQ.dirty=false;}if(LQ.phase==="q")body.qi=LQ.qi;
      const d=await api(body);if(!LQ||LQ.tok!==tok)return;LQ.err="";
      const before=LQ.players.length;LQ.players=d.players||[];
      if(LQ.phase==="q"&&d.answers){d.answers.forEach(a=>{if(!LQ.ans[a.id])LQ.ans[a.id]={k:a.k,ms:a.ms};});}
      if(LQ.phase==="lobby"&&LQ.players.length>before)try{sfx.ding();}catch(e){}
      if(LQ.phase==="q"&&LQ.players.length&&Object.keys(LQ.ans).length>=LQ.players.length)reveal();
      else if(LQ.phase==="lobby"||LQ.phase==="q")render();
    }catch(e){if(LQ&&LQ.tok===tok){LQ.err=e.status===403?"This game has ended.":(e.error||"Connection problem – trying again…");render();}}
    if(LQ)LQ.busy=false;}
  setTimeout(()=>{if(LQ&&LQ.tok===tok)tick();},1000);
}

/* ---------- phases ---------- */
function ask(){
  LQ.qi++;if(LQ.qi>=LQ.qs.length){finish();return;}
  const q=LQ.qs[LQ.qi];LQ.phase="q";LQ.ans={};LQ.ends=Date.now()+LQ.T*1000;LQ.gain={};
  pub({phase:"q",qi:LQ.qi,q:{t:q.t,o:q.o,p:q.p},T:LQ.T});
  try{sfx.ding();}catch(e){}
  if(S.tVoice!==false&&typeof speakQ==="function"){}
  render();
  clearInterval(LQ.ti);const tok=LQ.tok;
  LQ.ti=setInterval(()=>{if(!LQ||LQ.tok!==tok||LQ.phase!=="q"){clearInterval(LQ&&LQ.ti);return;}
    const left=Math.ceil((LQ.ends-Date.now())/1000);const el=$("lq-t");if(el){el.textContent=Math.max(0,left);el.classList.toggle("low",left<=5);}
    if(left<=0)reveal();},250);
}
function reveal(){
  if(!LQ||LQ.phase!=="q")return;clearInterval(LQ.ti);
  const q=LQ.qs[LQ.qi],T=LQ.T*1000,counts=[0,0,0,0];
  const res={};let right=0;
  LQ.players.forEach(p=>{const a=LQ.ans[p.id];let ok=-1,g=0;
    if(a){counts[a.k]=(counts[a.k]||0)+1;ok=a.k===q.k?1:0;}
    if(ok===1){right++;LQ.streak[p.id]=(LQ.streak[p.id]||0)+1;g=Math.round(500+500*Math.max(0,1-Math.min(a.ms,T)/T))+Math.min(3,LQ.streak[p.id]-1)*100;LQ.right[p.id]=(LQ.right[p.id]||0)+1;}
    else LQ.streak[p.id]=0;
    LQ.gain[p.id]=g;LQ.score[p.id]=(LQ.score[p.id]||0)+g;res[sid(p.id)]=[ok,g,0,0];});
  const R=ranked();R.forEach((r,i)=>{const x=res[sid(r.id)];if(x){x[2]=r.score;x[3]=i+1;}});
  LQ.stats[LQ.qi]={right,total:LQ.players.length,counts};
  try{qLog(q.src,right>=LQ.players.length/2,q.o[q.k]);}catch(e){}
  LQ.phase="reveal";LQ.counts=counts;
  pub({phase:"reveal",qi:LQ.qi,q:{t:q.t,o:q.o,p:q.p},k:q.k,counts,res,n:LQ.players.length});
  try{(right?sfx.correct:sfx.wrong)();}catch(e){}
  render();
}
function board(){LQ.phase="board";const R=ranked();const res={};R.forEach((r,i)=>res[sid(r.id)]=[-2,r.last,r.score,i+1]);
  pub({phase:"board",qi:LQ.qi,res,top:R.slice(0,5).map(r=>[r.name,r.score])});render();}
function finish(){LQ.phase="end";clearInterval(LQ.ti);const R=ranked();const res={};R.forEach((r,i)=>res[sid(r.id)]=[-3,0,r.score,i+1]);
  pub({phase:"end",res,top:R.slice(0,3).map(r=>[r.name,r.score]),n:R.length});
  try{sfx.win();}catch(e){}render();}
function close(){if(!LQ)return;clearInterval(LQ.ti);const {code,key}=LQ;LQ=null;if(code)api({a:"close",code,key}).catch(()=>{});}
NG_QUIT.push(close);
window.addEventListener("pagehide",()=>{if(LQ&&LQ.code){try{navigator.sendBeacon(API,new Blob([JSON.stringify({a:"close",code:LQ.code,key:LQ.key})],{type:"application/json"}));}catch(e){}}});

/* ---------- drawing ---------- */
function opts(q,rev){return `<div class="lq-opts">${q.o.map((o,i)=>`<div class="lq-opt ${rev?(i===q.k?"ok":"dim"):""}" style="--c:${COL[i]}"><span class="s" aria-hidden="true">${SHP[i]}</span><span>${esc(o)}</span>${rev?`<span class="n">${LQ.counts[i]||0}</span>`:""}${rev&&i===q.k?`<span class="tick" aria-label="right answer">✓</span>`:""}</div>`).join("")}</div>`;}
function lbItems(R,n){return R.slice(0,n).map((r,i)=>`<div class="lq-li"><span class="r">${i+1}</span><span>${esc(r.name)}</span><span class="p">${r.score}${r.last?`<small>+${r.last}</small>`:""}</span></div>`).join("");}
function render(){
  if(!LQ)return;const b=$("lq-body");const err=LQ.err?`<div class="lq-err">${esc(LQ.err)}</div>`:"";
  if(LQ.phase==="lobby"){
    b.innerHTML=`<div class="lq-join"><div class="lq-card"><div class="lq-lbl">Join at</div><div class="lq-url">${esc(joinUrl())}</div><div class="lq-lbl" style="margin-top:10px">Game PIN</div><div class="lq-pin">${LQ.code?esc(LQ.code):"····"}</div></div>
      <div class="lq-card"><div class="lq-lbl">Players</div><div style="font:800 64px Montserrat,sans-serif;color:#0f766e">${LQ.players.length}</div><button class="btn gold big" id="lq-go" ${LQ.code&&LQ.players.length?"":"disabled"}>▶ Start the quiz</button><p style="margin:6px 0 0;color:#6b5b95;font-size:14px">${LQ.players.length?"Start when everyone is in.":"Waiting for players to join…"}</p></div></div>
      <div class="lq-players">${LQ.players.map(p=>`<span class="lq-pl">${esc(p.name)}</span>`).join("")}</div>${err}`;
    const g=$("lq-go");if(g)g.onclick=ask;return;}
  if(LQ.phase==="q"){const q=LQ.qs[LQ.qi],n=Object.keys(LQ.ans).length,left=Math.max(0,Math.ceil((LQ.ends-Date.now())/1000));
    b.innerHTML=`<div class="lq-lbl" style="color:#e9ddff;text-align:center;margin-bottom:8px">Question ${LQ.qi+1} of ${LQ.qs.length}</div>
      <div class="lq-q">${q.p?`<span class="lq-pic">${q.p}</span>`:""}${esc(q.t)}</div>
      <div class="lq-mid"><div class="lq-timer ${left<=5?"low":""}" id="lq-t">${left}</div><button class="btn" id="lq-skip">Show the answer</button><div class="lq-acount"><b>${n}</b>of ${LQ.players.length} answered</div></div>
      ${opts(q,false)}${err}`;
    $("lq-skip").onclick=reveal;return;}
  if(LQ.phase==="reveal"){const q=LQ.qs[LQ.qi],st=LQ.stats[LQ.qi];
    b.innerHTML=`<div class="lq-lbl" style="color:#e9ddff;text-align:center;margin-bottom:8px">Question ${LQ.qi+1} of ${LQ.qs.length} · ${st.right} of ${st.total} right</div>
      <div class="lq-q">${q.p?`<span class="lq-pic">${q.p}</span>`:""}${esc(q.t)}</div><div style="height:18px"></div>
      ${opts(q,true)}${q.e?`<div class="lq-why">💡 ${esc(q.e)}</div>`:""}
      <div class="lq-row"><button class="btn gold big" id="lq-next">Scoreboard ▶</button></div>${err}`;
    $("lq-next").onclick=board;return;}
  if(LQ.phase==="board"){const R=ranked(),last=LQ.qi>=LQ.qs.length-1;
    b.innerHTML=`<div class="lq-board"><h2 class="lq-bh">🏆 Scoreboard</h2>${lbItems(R,5)||`<p style="text-align:center">No players.</p>`}
      <div class="lq-row"><button class="btn gold big" id="lq-next">${last?"Final results 🏁":"Next question ▶"}</button></div></div>${err}`;
    $("lq-next").onclick=ask;return;}
  if(LQ.phase==="end"){const R=ranked(),pod=[R[1],R[0],R[2]],h=[150,200,110],bg=["#9aa5b1","#f59e0b","#b06b2d"],pl=[2,1,3];
    const tot=LQ.stats.reduce((a,s)=>a+(s?s.right:0),0),all=LQ.stats.reduce((a,s)=>a+(s?s.total:0),0);
    b.innerHTML=`<div class="lq-board"><h2 class="lq-bh">🎉 Final results</h2>
      <div class="lq-pod">${pod.map((r,i)=>r?`<div><div class="nm">${esc(r.name)}</div><div class="blk" style="height:${h[i]}px;background:${bg[i]}">${pl[i]}<small>${r.score}</small></div></div>`:`<div></div>`).join("")}</div>
      <div class="lq-card"><h3 style="margin:0 0 10px">📋 Report · ${all?Math.round(tot/all*100):0}% right overall</h3>
        ${R.map((r,i)=>`<div class="lq-li" style="box-shadow:none;background:#f6f1ff;font-size:17px;padding:8px 14px;margin-bottom:6px"><span class="r" style="width:30px;height:30px;font-size:14px">${i+1}</span><span>${esc(r.name)}</span><span class="p">${r.score} · ${r.right}/${LQ.qs.length} right</span></div>`).join("")||"<p>No players joined.</p>"}
        <div class="lq-qs"><h4 style="margin:14px 0 4px">Hardest questions first</h4>${LQ.qs.map((q,i)=>({q,i,s:LQ.stats[i]})).filter(x=>x.s&&x.s.total).sort((a,b)=>a.s.right/a.s.total-b.s.right/b.s.total).map(x=>{const p=Math.round(x.s.right/x.s.total*100);return `<div><b>${p}%</b><i><span style="width:${p}%"></span></i><span>${esc(x.q.t)} <span style="color:#059669">→ ${esc(x.q.o[x.q.k])}</span></span></div>`;}).join("")}</div>
        <div class="lq-row"><button class="btn" id="lq-csv">⬇️ Download results (CSV)</button><button class="btn gold" id="lq-again">↺ Play again</button><button class="btn" id="lq-menu">Back to menu</button></div></div></div>`;
    $("lq-csv").onclick=csv;$("lq-again").onclick=()=>{close();lqStart();};$("lq-menu").onclick=()=>{close();show("home");};return;}
}
function csv(){
  const R=ranked(),head=["Rank","Name","Score","Right"].concat(LQ.qs.map((q,i)=>"Q"+(i+1)));
  const rows=[head].concat(R.map((r,i)=>[i+1,r.name,r.score,r.right]));
  rows.push([]);rows.push(["Question","Right answer","% right"]);
  LQ.qs.forEach((q,i)=>{const s=LQ.stats[i];rows.push([q.t,q.o[q.k],s&&s.total?Math.round(s.right/s.total*100)+"%":"–"]);});
  const out=rows.map(r=>r.map(c=>`"${String(c??"").replace(/"/g,'""')}"`).join(",")).join("\n");
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["﻿"+out],{type:"text/csv"}));a.download="live-quiz-results.csv";a.click();}

$("lq-quit").onclick=()=>showModal(`<h3>End the live game?</h3><p>Players' phones will go back to the start.</p><div class="row"><button class="btn" id="lq-no">Keep playing</button><button class="btn gold" id="lq-yes">End game</button></div>`,()=>{
  $("lq-no").onclick=hideModal;$("lq-yes").onclick=()=>{hideModal();close();show("home");};});
$("lq-snd").onclick=()=>{const b=document.querySelector(".soundBtn:not(#lq-snd)");if(b)b.click();$("lq-snd").textContent=(typeof sound!=="undefined"&&sound)?"🔊 Sound on":"🔇 Sound off";};
})();
