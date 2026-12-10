/* ================= FRONT PAGE (landing.js) =================
   The first thing a new visitor sees: what Twelve Tenses is, "I'm a teacher" (host a live game)
   and "I'm a student" (join with a PIN, or practise at home). Returning visitors go straight to
   the games. The logo in the games' top bar opens this page again.
   Loaded last: uses $, esc, pqMode, pqSetMode, pqLoad, pqSave, pqChip, show, hubRender,
   signinOpen, signinClose, signupForm, openSetup, ttLangSelect, ttTr, PP_URL. */
(function(){
const PP=typeof PP_URL!=="undefined"?PP_URL:"https://preply.in/KEVIN6EN23134467102?ts=17966446";
const css=document.createElement("style");css.textContent=`
#landing{position:fixed;inset:0;z-index:600;overflow:auto;background:#fff7ec;color:#13223a;font-family:Montserrat,system-ui,sans-serif;-webkit-overflow-scrolling:touch}
#landing.hidden{display:none}
#landing *{box-sizing:border-box}
#landing a{color:#0f766e}
.ld-h{font-family:Fredoka,Montserrat,sans-serif;font-weight:700}
.ld-in{max-width:1180px;margin:0 auto}
.ld-top{background:#0f766e;padding:14px 5vw;display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:space-between}
.ld-logo{display:flex;align-items:center;gap:12px;color:#fff!important;text-decoration:none;font-size:27px}
.ld-nav{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.ld-nav .ln{color:#fff!important;text-decoration:none;font-weight:700;padding:10px 12px;background:none;border:0;font:700 16px Montserrat,sans-serif;cursor:pointer}
.ld-nav select{font:700 15px Montserrat,sans-serif;padding:10px 12px;border-radius:12px;border:0;background:#0b3b3a;color:#fff}
.ld-b{display:inline-flex;align-items:center;justify-content:center;gap:6px;border:0;cursor:pointer;text-decoration:none;font:800 16px Montserrat,sans-serif;padding:10px 18px;border-radius:12px;min-height:44px}
.ld-b.w{background:#fff;color:#0f766e;box-shadow:0 4px 0 #0b3b3a}
.ld-b.y{background:#ffd23f;color:#0b3b3a;box-shadow:0 4px 0 #b38600}
.ld-b.t{background:#0f766e;color:#fff;box-shadow:0 5px 0 #0b3b3a}
.ld-b.o{background:#fff;color:#0f766e;border:3px solid #0f766e}
.ld-b.big{font-size:18px;padding:14px 24px;border-radius:14px}
.ld-b:active{transform:translateY(3px);box-shadow:none}
.ld-b:focus-visible,.ld-nav .ln:focus-visible{outline:3px solid #ffd23f;outline-offset:2px}
.ld-hero{background:#0f766e;color:#fff;padding:48px 5vw 72px}
.ld-row{display:flex;flex-wrap:wrap;gap:44px;align-items:center}
.ld-row>.tx{flex:999 1 460px;min-width:0;display:flex;flex-direction:column;gap:18px}
.ld-hero h1{margin:0;font-size:clamp(38px,5vw,62px);line-height:1.05}
.ld-hero p{margin:0;font-size:20px;line-height:1.5;color:#ccfbf1;max-width:540px}
.ld-pic{flex:1 1 420px;min-width:0;position:relative;height:320px}
.ld-scr{position:absolute;left:0;top:0;width:88%;height:250px;background:#0b3b3a;border-radius:18px;padding:12px;box-shadow:0 10px 0 #072827}
.ld-scr>div{background:#fff7ec;border-radius:10px;height:100%;padding:14px;display:flex;flex-direction:column;gap:10px}
.ld-q{background:#fff;color:#13223a;border-radius:10px;padding:10px;font-weight:800;font-size:15px;text-align:center;box-shadow:0 3px 0 #f0dcc2}
.ld-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;flex-grow:1}
.ld-g div,.ld-ph div.o{color:#fff;border-radius:10px;padding:10px;font-weight:800;font-size:14px;display:flex;align-items:center;gap:8px}
.ld-meta{display:flex;justify-content:space-between;font-size:12px;font-weight:800;color:#3b4a5c}
.ld-ph{position:absolute;right:0;bottom:0;width:132px;height:236px;background:#13223a;border-radius:24px;padding:8px;box-shadow:0 8px 0 #0b1424}
.ld-ph>div{background:#e6f7f4;border-radius:18px;height:100%;padding:10px 8px;display:flex;flex-direction:column;gap:6px}
.ld-ph div.o{border-radius:8px;padding:9px 6px;font-size:12px}
.ld-cards{display:flex;flex-wrap:wrap-reverse;gap:20px;margin-top:36px}
.ld-card{flex:1 1 360px;min-width:0;background:#fff;color:#13223a;border-radius:24px;padding:26px;box-shadow:0 8px 0 #0b3b3a;display:flex;flex-direction:column;gap:12px}
.ld-k{font-size:14px;font-weight:800;text-transform:uppercase;letter-spacing:1.5px}
.ld-card h2,.ld-card label.ld-h{margin:0;font-size:28px}
.ld-card p{margin:0;color:#3b4a5c;line-height:1.5}
.ld-pin{display:flex;gap:10px;flex-wrap:wrap}
.ld-pin input{flex:1 1 160px;min-width:0;font:800 26px Montserrat,sans-serif;letter-spacing:6px;text-align:center;padding:12px;border:3px solid #f0dcc2;border-radius:14px;color:#13223a;background:#fff}
.ld-pin input:focus{outline:none;border-color:#0f766e}
.ld-strip{background:#ffd23f;padding:18px 5vw}
.ld-strip ul{margin:0 auto;padding:0;list-style:none;display:flex;flex-wrap:wrap;gap:10px 28px;justify-content:center;font-weight:800;color:#0b3b3a;font-size:16px;max-width:1180px}
.ld-sec{padding:64px 5vw 24px}
.ld-sec h2.ld-h{margin:0 0 8px;font-size:36px;color:#0f766e}
.ld-sub{margin:0 0 28px;font-size:18px;color:#3b4a5c}
.ld-3{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:20px}
.ld-step{background:#fff;border-radius:20px;padding:24px;box-shadow:0 6px 0 #f0dcc2;display:flex;flex-direction:column;gap:10px}
.ld-step span{width:48px;height:48px;border-radius:14px;font-weight:800;font-size:22px;display:flex;align-items:center;justify-content:center}
.ld-step h3{margin:0;font-size:21px}.ld-step p{margin:0;color:#3b4a5c;line-height:1.5}
.ld-4{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px}
.ld-gt{border:0;text-align:left;cursor:pointer;border-radius:20px;padding:22px;min-height:140px;font:inherit}
.ld-gt h3{margin:0 0 6px;font-size:23px}.ld-gt p{margin:0;font-weight:600}
.ld-gt:hover{transform:translateY(-3px)}
.ld-pp{max-width:1180px;margin:0 auto;background:#fff;border-radius:22px;padding:24px 28px;display:flex;flex-wrap:wrap;gap:18px;align-items:center;justify-content:space-between;box-shadow:0 6px 0 #f0dcc2}
.ld-pp>div{flex:999 1 420px;min-width:0}.ld-pp h3{margin:0 0 4px;font-size:22px}.ld-pp p{margin:0;color:#3b4a5c}
.ld-pp a{background:#e11d48;color:#fff!important;text-decoration:none;font-weight:800;padding:14px 22px;border-radius:14px;box-shadow:0 5px 0 #9f1239}
.ld-foot{background:#0b3b3a;color:#ccfbf1;padding:28px 5vw;font-size:14px;margin-top:56px}
.ld-foot .ld-in{display:flex;flex-wrap:wrap;gap:18px;justify-content:space-between}
.ld-foot a{color:#fff!important}
.ld-err{color:#be123c;font-weight:700;min-height:20px;font-size:15px}
@media(max-width:600px){.ld-pic{height:220px}.ld-scr{width:100%;height:210px}.ld-ph{display:none}.ld-hero{padding-top:28px}.ld-nav .ln{display:none}.ld-nav{gap:8px}.ld-nav .ld-b{padding:8px 12px;font-size:15px}.ld-nav select{padding:8px 10px}.ld-pin input{font-size:22px;letter-spacing:3px}.ld-top{padding:12px 4vw}}
`;document.head.append(css);

const logo=`<svg width="46" height="46" viewBox="0 0 46 46" role="img" aria-label="Twelve Tenses logo"><circle cx="23" cy="23" r="21" fill="#ffd23f" stroke="#0b3b3a" stroke-width="3"/><g stroke="#0b3b3a" stroke-width="2.5" stroke-linecap="round"><line x1="23" y1="6" x2="23" y2="10"/><line x1="23" y1="36" x2="23" y2="40"/><line x1="6" y1="23" x2="10" y2="23"/><line x1="36" y1="23" x2="40" y2="23"/></g><line x1="23" y1="23" x2="23" y2="13" stroke="#0b3b3a" stroke-width="3.5" stroke-linecap="round"/><line x1="23" y1="23" x2="30" y2="27" stroke="#ea580c" stroke-width="3.5" stroke-linecap="round"/><circle cx="23" cy="23" r="2.8" fill="#0b3b3a"/></svg>`;
const opt=(c,s,t)=>`<div class="o" style="background:${c}"><span>${s}</span>${t}</div>`;
const O=[["#0d9488","★","walk"],["#ea580c","♥","walks"],["#7c3aed","☾","walking"],["#db2777","⚡","is walk"]];

const el=document.createElement("div");el.id="landing";el.className="hidden";el.setAttribute("role","dialog");el.setAttribute("aria-label","Twelve Tenses");
el.innerHTML=`
<header class="ld-top">
  <a class="ld-logo ld-h" href="#" id="ld-logo">${logo}<span>Twelve Tenses</span></a>
  <nav class="ld-nav" aria-label="Main">
    <button class="ln" id="ld-n-t">For teachers</button>
    <button class="ln" id="ld-n-s">Practise at home</button>
    ${typeof ttLangSelect==="function"?ttLangSelect(""):""}
    <button class="ld-b w" id="ld-login">Log in</button>
    <button class="ld-b y" id="ld-signup">Sign up free</button>
  </nav>
</header>
<section class="ld-hero">
  <div class="ld-in">
    <div class="ld-row">
      <div class="tx">
        <h1 class="ld-h">English games your whole class can play live</h1>
        <p>Host a quiz on the big screen. Students answer on their own phones. Practise at home between lessons.</p>
      </div>
      <div class="ld-pic" aria-hidden="true">
        <div class="ld-scr"><div><div class="ld-q">She ___ to school every day.</div>
          <div class="ld-g">${O.map(o=>`<div style="background:${o[0]}"><span>${o[1]}</span>${o[2]}</div>`).join("")}</div>
          <div class="ld-meta"><span>Game PIN 4827</span><span>18 of 24 answered</span></div></div></div>
        <div class="ld-ph"><div><div style="font-size:10px;font-weight:800;color:#0f766e;text-align:center">Question 3 of 10</div>${O.map(o=>opt(o[0],o[1],o[2])).join("")}</div></div>
      </div>
    </div>
    <div class="ld-cards">
      <div class="ld-card" id="ld-teachers">
        <span class="ld-k" style="color:#0f766e">I'm a teacher</span>
        <h2 class="ld-h">Run a live game in one minute</h2>
        <p>Pick a question set, press Host, and show the PIN. You get a report when it ends.</p>
        <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:4px"><button class="ld-b y big" id="ld-host">Host a game</button><button class="ld-b o big" id="ld-signup2">Sign up free</button></div>
      </div>
      <form class="ld-card" id="ld-students" autocomplete="off">
        <span class="ld-k" style="color:#c2410c">I'm a student</span>
        <label for="ld-pin" class="ld-h">Join a game</label>
        <div class="ld-pin"><input id="ld-pin" inputmode="numeric" maxlength="4" placeholder="Game PIN"><button class="ld-b t big" type="submit">Enter</button></div>
        <div class="ld-err" id="ld-err" aria-live="polite"></div>
        <a href="#" id="ld-practise" style="font-weight:800;color:#c2410c">Or practise on my own →</a>
      </form>
    </div>
  </div>
</section>
<section class="ld-strip" aria-label="Why Twelve Tenses"><ul>
  <li>✓ Free</li><li>✓ No ads</li><li>✓ No student accounts needed</li><li>✓ Works in countries where other quiz sites are blocked</li><li>✓ Starters to C2, IELTS and Cambridge</li></ul></section>
<section class="ld-sec"><div class="ld-in">
  <h2 class="ld-h">How it works</h2><p class="ld-sub">From question set to live game in under a minute.</p>
  <div class="ld-3">
    <div class="ld-step"><span style="background:#ffd23f;color:#0b3b3a">1</span><h3>Pick or make a question set</h3><p>Use ready questions for every level, from Starters to C2, or write your own.</p></div>
    <div class="ld-step"><span style="background:#ff8a3d;color:#13223a">2</span><h3>Choose a game and press Host</h3><p>Any set works in any game. Your screen shows a PIN and the players as they join.</p></div>
    <div class="ld-step"><span style="background:#059669;color:#fff">3</span><h3>Play, then see the report</h3><p>A live scoreboard during the game. Afterwards, every student's score and the hardest questions.</p></div>
  </div></div></section>
<section class="ld-sec" style="padding-top:48px"><div class="ld-in">
  <h2 class="ld-h" style="margin-bottom:24px">Games students ask for again</h2>
  <div class="ld-4">
    <button class="ld-gt" data-cat="shows" style="background:#f59e0b;color:#2a1a00;box-shadow:0 6px 0 #b07f00"><h3 class="ld-h">Game shows</h3><p>Live Quiz, Star Ladder, Quiz Board, Spin and Solve</p></button>
    <button class="ld-gt" data-cat="board" style="background:#ea580c;color:#fff;box-shadow:0 6px 0 #9a3412"><h3 class="ld-h">Board games</h3><p>Racing Cars, Battleships, Blinko, Chess</p></button>
    <button class="ld-gt" data-cat="words" style="background:#047857;color:#fff;box-shadow:0 6px 0 #064e3b"><h3 class="ld-h">Word games</h3><p>Hangman, Memory Pairs, Word Scramble</p></button>
    <button class="ld-gt" data-cat="arcade" style="background:#6d28d9;color:#fff;box-shadow:0 6px 0 #4c1d95"><h3 class="ld-h">Arcade</h3><p>Space Shooter, Trial Bike, Burger Blast</p></button>
  </div></div></section>
<section class="ld-sec" style="padding-top:24px"><div class="ld-pp">
  <div><h3>Speak English with more confidence</h3><p>These games were made by Kevin, a CELTA-qualified teacher with 12+ years' experience. Book a 1-to-1 lesson for speaking, grammar and Business English.</p></div>
  <a href="${PP}" target="_blank" rel="noopener">Book a lesson on Preply</a></div></section>
<footer class="ld-foot"><div class="ld-in">
  <span>© Twelve Tenses · Independent practice games, not linked to Cambridge, IELTS or Duolingo</span>
  <span style="display:flex;flex-wrap:wrap;gap:18px"><a href="privacy.html">Privacy</a><a href="terms.html">Terms</a></span></div></footer>`;
document.body.append(el);

/* ---------- actions ---------- */
function asGuest(){if(!pqMode()){const s=pqLoad();if(s){s.current=null;pqSave(s);}pqSetMode("student");}}
function leave(then){el.classList.add("hidden");document.body.style.overflow="";try{signinClose();}catch(e){}
  try{pqChip();}catch(e){}try{show("home");}catch(e){}try{VIEW="main";hubRender();}catch(e){}window.scrollTo(0,0);if(then)setTimeout(then,30);}
function open(){el.classList.remove("hidden");el.scrollTop=0;try{signinClose();}catch(e){}}
window.ttLanding=open;
$("ld-n-t").onclick=()=>$("ld-teachers").scrollIntoView({behavior:"smooth",block:"center"});
$("ld-n-s").onclick=()=>{asGuest();leave();};
$("ld-practise").onclick=e=>{e.preventDefault();asGuest();leave();};
$("ld-login").onclick=()=>{leave(()=>signinOpen());};
const su=()=>leave(()=>{try{signinOpen();}catch(e){}try{signupForm();}catch(e){}});
$("ld-signup").onclick=su;$("ld-signup2").onclick=su;
$("ld-host").onclick=()=>{asGuest();leave(()=>openSetup("lq"));};
$("ld-logo").onclick=e=>{e.preventDefault();el.scrollTop=0;};
el.querySelectorAll(".ld-gt").forEach(b=>b.onclick=()=>{asGuest();leave(()=>{try{VIEW="games";GCAT=b.dataset.cat;hubRender();}catch(e){}});});
$("ld-pin").addEventListener("input",()=>{$("ld-pin").value=$("ld-pin").value.replace(/\D/g,"").slice(0,4);});
$("ld-students").onsubmit=e=>{e.preventDefault();const c=$("ld-pin").value;
  if(c.length!==4){$("ld-err").textContent="Type the 4-number game PIN from your teacher's screen.";$("ld-pin").focus();return;}
  location.href="join.html?code="+c;};
if(typeof ttTr==="function")try{ttTr(el);}catch(e){}

/* the logo in the games' top bar opens the front page again */
const ht=document.querySelector("#home .hub-title");if(ht){ht.style.cursor="pointer";ht.title="Front page";ht.addEventListener("click",open);}

/* first visit (or a homework link): front page instead of the sign-in box */
let go=null;try{go=new URLSearchParams(location.search).get("go");}catch(e){}
if(!pqMode()&&!go)open();
})();
