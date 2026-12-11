/* Twelve Tenses – online accounts (nickname + PIN, no email) and class codes.
   Loaded at the end of index.html. Uses functions/api/acct.js.
   - New accounts are saved online (if the server is reachable), so the same name + PIN works on any device.
   - Each online student keeps st.on = {tok, ver} in the local save; the PIN itself is never stored on the device,
     only a scrambled copy (st.ph) so you can still sign in when the internet is down.
   - Progress is sent to the server a moment after it changes; the newest copy is loaded when you sign in.
   - Teachers make classes (🏫 My classes, in teacher mode). Students join with the class code.
     The teacher sees their progress and can give a student a new PIN. */
(function(){
  if(typeof pqLoad!=="function"||typeof signupForm!=="function")return;
  const API="/api/acct";
  const ONLINE=typeof ttPinOk==="function"?ttPinOk():/twelvetenses\.com$|pages\.dev$|^localhost$|^127\./.test(location.hostname);
  const PIN_RE=/^(\d{4}|\d{6})$/;
  const LS_CLASSES="tt-classes";

  async function api(body,opt){
    const r=await fetch(API,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body),keepalive:!!(opt&&opt.keepalive)});
    let d={};try{d=await r.json();}catch(e){}
    if(!r.ok&&!d.conflict){const e=new Error(d.error||"Couldn't reach the server. Check your internet.");e.status=r.status;e.d=d;throw e;}
    return d;}
  const netErr=e=>!e||!e.status||e.status>=500;
  async function localHash(name,pin){try{const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("tt|"+nk(name)+"|"+pin));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");}catch(e){return "";}}
  /* what gets saved online: everything except the device-only bits */
  const payload=st=>{const o={...st};delete o.on;delete o.ph;delete o.pin;return o;};
  const lastSent={};
  /* what each online student looked like when the page opened (unsent changes are marked dirty) */
  (function(){const t=pqLoad();if(!t||!t.students)return;for(const n of Object.keys(t.students)){const st=t.students[n];if(st.on&&!st.on.dirty)lastSent[n]=JSON.stringify(payload(st));}})();

  /* ---------- sync ---------- */
  let timer=null,busy=false;
  function schedule(ms){clearTimeout(timer);timer=setTimeout(pushAll,ms==null?1500:ms);}
  async function pushAll(keepalive){
    if(busy&&!keepalive)return schedule(1500);
    const t=pqLoad();if(!t||!t.students)return;
    busy=true;
    try{for(const n of Object.keys(t.students)){const st=t.students[n];if(!st.on||!st.on.tok)continue;
      const body=JSON.stringify(payload(st));if(lastSent[n]===body)continue;
      try{const d=await api({a:"save",tok:st.on.tok,data:payload(st),ver:st.on.ver||1},{keepalive:keepalive===true});
        if(d.conflict){
          /* changed on another device too: keep whichever copy has played more, then save that */
          const mine=payload(st),theirs=d.data||{};
          if((theirs.played||0)>(mine.played||0)){applyServer(n,theirs,d.ver);continue;}
          const d2=await api({a:"save",tok:st.on.tok,data:mine,ver:d.ver,force:true});setVer(n,d2.ver,body);}
        else setVer(n,d.ver,body);}
      catch(e){if(e.status===401)signedOut(n);else{markDirty(n);}}}}
    finally{busy=false;}}
  function setVer(n,ver,body){const t=pqLoad();if(!t||!t.students[n]||!t.students[n].on)return;t.students[n].on.ver=ver;delete t.students[n].on.dirty;rawSave(t);lastSent[n]=body;}
  function markDirty(n){const t=pqLoad();if(!t||!t.students[n]||!t.students[n].on||t.students[n].on.dirty)return;t.students[n].on.dirty=1;rawSave(t);}
  function applyServer(n,data,ver){const t=pqLoad();if(!t||!t.students[n])return;const keep=t.students[n];
    t.students[n]={...data,on:{...keep.on,ver},ph:keep.ph};delete t.students[n].on.dirty;rawSave(t);lastSent[n]=JSON.stringify(payload(t.students[n]));
    try{pqChip();}catch(e){}}
  function signedOut(n){const t=pqLoad();if(!t||!t.students[n]||!t.students[n].on)return;t.students[n].on.tok="";rawSave(t);
    if(t.current===n){t.current=null;rawSave(t);try{pqChip();}catch(e){}pqToast("🔒 Please sign in again");}}

  /* every save also sends the change online (a moment later) */
  const rawSave=pqSave;
  pqSave=function(s){rawSave(s);schedule();};
  window.addEventListener("message",e=>{const d=e.data;if(d&&typeof d==="object"&&(d.pq==="coins"||d.pq==="payout"))schedule(800);});
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")pushAll(true);else pullCurrent();});
  setInterval(()=>pushAll(),30000);

  /* when the site opens: get the newest copy of the signed-in student */
  async function pullCurrent(){const t=pqLoad();const n=t&&t.current;const st=n&&t.students[n];if(!st||!st.on||!st.on.tok)return;
    try{const d=await api({a:"get",tok:st.on.tok});const cur=pqLoad().students[n];
      const unsent=cur.on.dirty||lastSent[n]!==JSON.stringify(payload(cur));
      if(d.ver>(cur.on.ver||0)&&!unsent)applyServer(n,d.data,d.ver);
      saveClass(n,d.cls,d.clsName);}
    catch(e){if(e.status===401)signedOut(n);}}

  function saveClass(n,cls,clsName){const t=pqLoad();if(!t||!t.students[n]||!t.students[n].on)return;const on=t.students[n].on;
    if((on.cls||"")===(cls||"")&&(on.clsName||"")===(clsName||""))return;on.cls=cls||"";on.clsName=clsName||"";rawSave(t);}

  /* ---------- PIN box (async, for online accounts) ---------- */
  function pinBox(title,check,back){
    $("signin").classList.remove("hidden");
    $("si-box").innerHTML=`<div class="si-pinbox"><h2>🔒 ${esc(title)}</h2><input class="si-pin" id="si-pin" type="password" inputmode="numeric" maxlength="6" autocomplete="off"><p class="si-err" id="si-err"></p><div class="si-foot"><button class="btn" id="si-back">← Back</button><button class="btn gold" id="si-ok">Go ›</button></div></div>`;
    const inp=$("si-pin");inp.style.cssText="font-size:30px;letter-spacing:12px;text-align:center;max-width:240px;width:100%;padding:10px;border:2px solid #d6c8f0;border-radius:12px;display:block;margin:0 auto";
    let going=false;
    const go=async()=>{if(going)return;const v=inp.value.trim();if(!PIN_RE.test(v)){$("si-err").textContent="Type your 4 or 6 number PIN.";return;}
      going=true;$("si-ok").disabled=true;$("si-err").textContent="";
      try{await check(v);}catch(e){if($("si-err")){$("si-err").textContent=e.message;inp.value="";inp.focus();}}
      finally{going=false;if($("si-ok"))$("si-ok").disabled=false;}};
    $("si-ok").onclick=go;inp.onkeydown=e=>{if(e.key==="Enter")go();};
    inp.oninput=()=>{if(inp.value.length===6)go();};
    inp.focus();$("si-back").onclick=back||signinOpen;}

  /* sign in to an online account: checks the PIN with the server and loads the newest progress */
  async function onlineLogin(name,pin){
    const d=await api({a:"login",name,pin});
    const t=pqLoad()||{students:{},current:null,v:1};t.students=t.students||{};
    /* a different, device-only account with the same name: keep it under another name */
    const local=Object.keys(t.students).find(x=>nk(x)===nk(d.name));
    if(local&&!t.students[local].on){let alt=local+" (this device)",i=2;while(t.students[alt])alt=local+" ("+(i++)+")";t.students[alt]=t.students[local];}
    if(local)delete t.students[local];
    t.students[d.name]={...d.data,on:{tok:d.tok,ver:d.ver,cls:d.cls||"",clsName:d.clsName||""},ph:await localHash(d.name,pin)};
    rawSave(t);lastSent[d.name]=JSON.stringify(payload(t.students[d.name]));
    signIn(d.name);}

  /* ---------- "Who's playing?" screen ---------- */
  const _open=signinOpen;
  signinOpen=function(){_open.apply(this,arguments);
    const t=pqLoad()||{students:{}};const st=t.students||{};
    document.querySelectorAll("#si-box .si-p[data-n]").forEach(b=>{const n=b.dataset.n,s=st[n];if(!s||!s.on)return;
      const sm=b.querySelector("small");if(sm)sm.textContent=`🪙 ${s.coins||0} · 🌍`;
      b.onclick=()=>pinBox(`Hi ${n}! Enter your PIN.`,async pin=>{
        try{await onlineLogin(n,pin);}
        catch(e){/* no internet: check the PIN on this device instead */
          if(netErr(e)&&s.ph&&s.ph===await localHash(n,pin)){signIn(n);pqToast("📴 Offline: your progress will be saved online later");return;}
          throw e;}});});
    const grid=document.querySelector("#si-box .si-grid");
    if(grid&&ONLINE&&!$("si-have")){grid.insertAdjacentHTML("beforeend",`<button class="si-p si-new" id="si-have"><span class="si-av">🌍</span><b>I have an account</b><small>Sign in on this device</small></button>`);
      $("si-have").onclick=loginForm;}
    const note=document.querySelector("#si-box .si-note");
    if(note&&ONLINE)note.textContent="Your account works on any device: just sign in with your name and PIN. No email needed.";
    try{if(typeof ttTr==="function")ttTr($("si-box"));}catch(e){}};

  function loginForm(){
    $("signin").classList.remove("hidden");
    $("si-box").innerHTML=`<div class="si-logo">Twelve Tenses</div><div class="si-form">
      <h2>🌍 Sign in</h2><p style="margin:4px 0 0;color:#6b5a8e;font-weight:600">Use the name and PIN you made on another phone or computer.</p>
      <label>Your name</label><input id="li-name" maxlength="20" autocomplete="off" autocapitalize="off">
      <label>PIN</label><input id="li-pin" type="password" inputmode="numeric" maxlength="6" autocomplete="off" style="max-width:180px;letter-spacing:6px">
      <p class="si-err" id="li-err"></p>
      <p style="font-size:14px;color:#6b5a8e;margin:6px 0 0">Forgot your PIN? Ask your teacher to give you a new one.</p>
      <div class="si-foot" style="justify-content:flex-start"><button class="btn gold big" id="li-ok">Sign in ›</button><button class="btn" id="li-back">← Back</button></div></div>`;
    $("signin").scrollTop=0;$("li-name").focus();
    let going=false;
    const go=async()=>{if(going)return;const name=$("li-name").value.trim(),pin=$("li-pin").value.trim(),err=m=>{$("li-err").textContent=m;};
      if(!name)return err("Type your name.");if(!PIN_RE.test(pin))return err("Type your 4 or 6 number PIN.");
      going=true;$("li-ok").disabled=true;err("");
      try{await onlineLogin(name,pin);}catch(e){if($("li-err")){err(e.message);$("li-pin").value="";}}
      finally{going=false;if($("li-ok"))$("li-ok").disabled=false;}};
    $("li-ok").onclick=go;$("li-pin").onkeydown=e=>{if(e.key==="Enter")go();};
    $("li-back").onclick=signinOpen;}

  /* ---------- New account / My account form ---------- */
  const _form=signupForm;
  signupForm=function(edit){_form.apply(this,arguments);
    const t0=pqLoad()||{students:{}};const old=edit&&t0.students&&t0.students[edit];
    const isOn=!!(old&&old.on);
    const pinIn=$("su-pin"),pinLab=pinIn&&pinIn.previousElementSibling,ok=$("su-ok");if(!pinIn||!ok)return;
    pinIn.maxLength=6;
    const pinPart=`<div class="su-pinlen" id="su-plen" style="display:flex;gap:8px;margin:8px 0 0;flex-wrap:wrap"><button type="button" class="btn sel" data-l="4">4 numbers</button><button type="button" class="btn" data-l="6">6 numbers (safer)</button></div>`;
    const clsPart=`<label>Class code <small>(optional: from your teacher)</small></label><input id="su-cls" maxlength="8" autocomplete="off" autocapitalize="characters" placeholder="e.g. TGR4KX" style="max-width:200px;text-transform:uppercase;letter-spacing:3px" value="${isOn?esc(old.on.cls||""):""}">${isOn&&old.on.clsName?`<p style="margin:6px 0 0;font-weight:700;color:#14857a">🏫 You're in: ${esc(old.on.clsName)}</p>`:""}`;
    if(isOn){
      /* online account: PIN is changed with its own button, not stored on the device */
      pinLab.outerHTML=`<label>🌍 Online account <small>(works on any device with your name + PIN)</small></label>`;
      pinIn.style.display="none";pinIn.value="";
      pinIn.insertAdjacentHTML("afterend",`<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn" id="su-chpin">🔑 Change my PIN</button><button type="button" class="btn" id="su-out">🚪 Sign out on this device</button><button type="button" class="btn bad" id="su-del">🗑️ Delete my online account</button></div>${clsPart}`);
      $("su-chpin").onclick=()=>changePin(edit);
      $("su-out").onclick=()=>signOutHere(edit);
      $("su-del").onclick=()=>deleteOnline(edit);
    }else{
      if(pinLab)pinLab.innerHTML=ONLINE?`PIN <small>(you need it to sign in on another device)</small>`:pinLab.innerHTML;
      pinIn.insertAdjacentHTML("afterend",pinPart+(ONLINE?clsPart+`<label class="su-onl" style="display:flex;align-items:center;gap:10px;font-weight:700;margin-top:16px"><input type="checkbox" id="su-online" style="width:22px;height:22px"${old?"":" checked"}> 🌍 Use my account on any device (saved online)</label>`:""));
      let len=old&&old.pin&&old.pin.length===6?6:4;
      const setLen=l=>{len=l;pinIn.maxLength=l;pinIn.placeholder="•".repeat(l);document.querySelectorAll("#su-plen button").forEach(b=>b.classList.toggle("sel",+b.dataset.l===l));
        document.querySelectorAll("#su-plen button").forEach(b=>b.classList.toggle("gold",+b.dataset.l===l));};
      document.querySelectorAll("#su-plen button").forEach(b=>b.onclick=()=>setLen(+b.dataset.l));setLen(len);
      pinIn.dataset.len=len;
      Object.defineProperty(pinIn,"_len",{get:()=>len,configurable:true});
    }
    const origOk=ok.onclick;
    let going=false;
    ok.onclick=async()=>{if(going)return;const err=m=>{$("su-err").textContent=m;};err("");
      const t=pqLoad()||{students:{},current:null,v:1};t.students=t.students||{};
      const name=old?edit:$("su-name").value.trim().replace(/\s+/g," ").slice(0,20);
      const cls=$("su-cls")?$("su-cls").value.toUpperCase().replace(/[^A-Z0-9]/g,""):"";
      if(isOn){/* only the class can change online here; the rest is saved by the normal form */
        if(cls!==(old.on.cls||"")){going=true;try{const d=await api({a:"join",tok:old.on.tok,cls});saveClass(edit,d.cls,d.clsName);if(d.cls)pqToast(`🏫 You joined ${d.clsName}`);}
          catch(e){going=false;if(e.status===401){signedOut(edit);return signinOpen();}return err(e.message);}going=false;}
        return origOk();}
      const pin=pinIn.value.trim(),len=pinIn._len||4,wantOnline=!!($("su-online")&&$("su-online").checked);
      if(!name)return err("Please type your name.");
      if(!old&&Object.keys(t.students).some(x=>nk(x)===nk(name)))return err("That name is already used on this device. Try adding your surname's first letter.");
      if(!document.querySelector("#su-grps button.sel"))return err("Please choose what you want to practise.");
      if(wantOnline){
        if(name.length<2)return err("Your name needs at least 2 letters.");
        if(!new RegExp(`^\\d{${len}}$`).test(pin))return err(`Choose a PIN of ${len} numbers. You'll need it to sign in on another device.`);
        going=true;ok.disabled=true;ok.textContent="Saving…";
        let d;
        try{const cur=old?payload(t.students[edit]):{coins:30,cards:{},played:0,right:0,lvl:"",note:""};
          d=await api({a:"signup",name,pin,cls,data:cur});}
        catch(e){going=false;ok.disabled=false;ok.textContent=old?"Save ✓":"Create my account ✓";
          if(e.d&&e.d.taken)return err(`Someone already has the name "${name}" online.`+(e.d.suggest&&!old?` How about "${e.d.suggest}"?`:old?" Untick 🌍 to keep this account on this device only.":""));
          if(netErr(e))return err("Couldn't reach the server. Untick 🌍 to make the account on this device only, or try again.");
          return err(e.message);}
        /* the normal form saves the name, picture and group (without a local PIN) */
        pinIn.value="";
        if(!old)$("su-name").value=d.name;
        origOk();
        const t2=pqLoad();const st=t2&&t2.students[d.name];
        if(st){delete st.pin;st.on={tok:d.tok,ver:d.ver,cls:d.cls||"",clsName:d.clsName||"",dirty:1};st.ph=await localHash(d.name,pin);rawSave(t2);schedule(200);}
        if(d.clsName)pqToast(`🏫 You joined ${d.clsName}`);else if(old)pqToast("🌍 Your account is online now");
        return;}
      /* device-only account (the old way) */
      if(pin&&!new RegExp(`^\\d{${len}}$`).test(pin))return err(`The PIN must be exactly ${len} numbers, or leave it empty.`);
      if(pin.length===6){/* the original form only accepts 4 numbers: save the 6-digit PIN ourselves */
        pinIn.value="";origOk();const t2=pqLoad(),st=t2&&t2.students[name];if(st){st.pin=pin;rawSave(t2);}return;}
      origOk();};
    try{if(typeof ttTr==="function")ttTr($("si-box"));}catch(e){}};

  /* the device PIN box (old accounts) must accept 6 numbers too */
  const _pinCheck=pinCheck;
  pinCheck=function(pin,title,ok){_pinCheck.apply(this,arguments);const i=$("si-pin");if(i)i.maxLength=6;};

  function changePin(n){const t=pqLoad(),st=t&&t.students[n];if(!st||!st.on)return;
    $("si-box").innerHTML=`<div class="si-logo">Twelve Tenses</div><div class="si-form"><h2>🔑 Change my PIN</h2>
      <label>Your PIN now</label><input id="cp-old" type="password" inputmode="numeric" maxlength="6" style="max-width:180px;letter-spacing:6px">
      <label>New PIN <small>(4 or 6 numbers)</small></label><input id="cp-new" type="password" inputmode="numeric" maxlength="6" style="max-width:180px;letter-spacing:6px">
      <p class="si-err" id="cp-err"></p><div class="si-foot" style="justify-content:flex-start"><button class="btn gold big" id="cp-ok">Save ✓</button><button class="btn" id="cp-back">← Back</button></div></div>`;
    $("cp-back").onclick=()=>signupForm(n);
    $("cp-ok").onclick=async()=>{const o=$("cp-old").value.trim(),p=$("cp-new").value.trim(),err=m=>{$("cp-err").textContent=m;};
      if(!PIN_RE.test(p))return err("The new PIN must be 4 or 6 numbers.");
      try{await api({a:"pin",tok:st.on.tok,old:o,pin:p});const t2=pqLoad();t2.students[n].ph=await localHash(n,p);rawSave(t2);pqToast("🔑 PIN changed");signinClose();}
      catch(e){if(e.status===401){signedOut(n);return signinOpen();}err(e.message);}};}

  async function signOutHere(n){const t=pqLoad(),st=t&&t.students[n];if(!st)return;
    await pushAll(true);
    try{if(st.on&&st.on.tok)await api({a:"logout",tok:st.on.tok});}catch(e){}
    const t2=pqLoad();delete t2.students[n];if(t2.current===n)t2.current=null;rawSave(t2);delete lastSent[n];
    pqToast("🚪 Signed out. Your progress is saved online.");pqChip();signinOpen();}

  function deleteOnline(n){const t=pqLoad(),st=t&&t.students[n];if(!st||!st.on)return;
    pinBox(`Delete ${n}'s online account? Type your PIN to confirm.`,async pin=>{
      await api({a:"delete",tok:st.on.tok,pin});
      const t2=pqLoad();delete t2.students[n];if(t2.current===n)t2.current=null;rawSave(t2);delete lastSent[n];
      pqToast("🗑️ Your online account was deleted");pqChip();signinOpen();},()=>signupForm(n));}

  /* the "saved in this browser only" bar on the home page */
  if(typeof hubRender==="function"){const _hub=hubRender;hubRender=function(){_hub.apply(this,arguments);
    const s=pqLoad(),cur=s&&s.current&&s.students&&s.students[s.current],bar=$("tt-save");
    if(bar&&cur&&cur.on){bar.classList.add("hidden");}};}

  /* ---------- teachers: 🏫 My classes ---------- */
  const myClasses=()=>{try{return JSON.parse(localStorage.getItem(LS_CLASSES)||"[]");}catch(e){return [];}};
  const setClasses=a=>{try{localStorage.setItem(LS_CLASSES,JSON.stringify(a));}catch(e){}};
  const ago=ms=>{if(!ms)return "–";const d=Math.floor((Date.now()-ms)/86400000);return d<=0?"today":d===1?"yesterday":d<30?`${d} days ago`:`${Math.floor(d/30)} mo ago`;};

  function classesHome(){const list=myClasses();
    showModal(`<h3>🏫 My classes</h3><p style="font-size:15px">Students join a class with its code (New account → Class code, or ✏️ My account). You can see their progress and give them a new PIN if they forget it.</p>
      <div style="display:flex;flex-direction:column;gap:8px;margin:0 0 14px">${list.length?list.map((c,i)=>`<button class="btn" data-i="${i}" style="justify-content:space-between;display:flex;width:100%"><b>${esc(c.name)}</b><span style="letter-spacing:2px">${esc(c.code)}</span></button>`).join(""):`<p class="muted" style="font-size:15px">No classes on this device yet.</p>`}</div>
      <div class="row" style="justify-content:center;flex-wrap:wrap;gap:8px"><button class="btn gold" id="cl-new">＋ New class</button><button class="btn" id="cl-open">🔓 Open a class with its password</button><button class="btn" id="cl-close">Close</button></div>`,()=>{
      document.querySelectorAll("#modal [data-i]").forEach(b=>b.onclick=()=>classView(list[+b.dataset.i]));
      $("cl-new").onclick=classNew;$("cl-open").onclick=()=>classOpen();$("cl-close").onclick=hideModal;});}

  function classNew(){
    showModal(`<h3>＋ New class</h3>
      <p style="font-size:15px;text-align:left;margin:0 0 6px"><b>Class name</b></p><input class="inp" id="cn-name" maxlength="40" placeholder="e.g. Saturday kids" style="width:100%">
      <p style="font-size:15px;text-align:left;margin:14px 0 6px"><b>Teacher password</b> (at least 6 characters, to open this class on another device)</p><input class="inp" id="cn-pass" type="password" style="width:100%">
      <p style="font-size:15px;text-align:left;margin:14px 0 6px"><b>Password again</b></p><input class="inp" id="cn-pass2" type="password" style="width:100%">
      <p id="cn-err" style="color:#d9363e;font-weight:700;min-height:22px;font-size:14px;margin:10px 0"></p>
      <div class="row" style="justify-content:center;gap:8px"><button class="btn gold" id="cn-ok">Make the class</button><button class="btn" id="cn-back">← Back</button></div>`,()=>{
      $("cn-name").focus();$("cn-back").onclick=classesHome;
      $("cn-ok").onclick=async()=>{const name=$("cn-name").value.trim(),p=$("cn-pass").value,err=m=>{$("cn-err").textContent=m;};
        if(!name)return err("Give the class a name.");if(p.length<6)return err("The password needs at least 6 characters.");if(p!==$("cn-pass2").value)return err("The two passwords are different.");
        $("cn-ok").disabled=true;
        try{const d=await api({a:"cnew",name,pass:p});const a=myClasses();a.push({code:d.code,name:d.name,key:d.key});setClasses(a);classView(a[a.length-1],true);}
        catch(e){$("cn-ok").disabled=false;err(e.message);}};});}

  function classOpen(code){
    showModal(`<h3>🔓 Open a class</h3>
      <p style="font-size:15px;text-align:left;margin:0 0 6px"><b>Class code</b></p><input class="inp" id="co-code" maxlength="8" style="width:100%;text-transform:uppercase;letter-spacing:3px" value="${esc(code||"")}">
      <p style="font-size:15px;text-align:left;margin:14px 0 6px"><b>Teacher password</b></p><input class="inp" id="co-pass" type="password" style="width:100%">
      <p id="co-err" style="color:#d9363e;font-weight:700;min-height:22px;font-size:14px;margin:10px 0"></p>
      <div class="row" style="justify-content:center;gap:8px"><button class="btn gold" id="co-ok">Open</button><button class="btn" id="co-back">← Back</button></div>`,()=>{
      (code?$("co-pass"):$("co-code")).focus();$("co-back").onclick=classesHome;
      const go=async()=>{const c=$("co-code").value.toUpperCase().replace(/[^A-Z0-9]/g,"");
        try{const d=await api({a:"copen",code:c,pass:$("co-pass").value});const a=myClasses().filter(x=>x.code!==d.code);const it={code:d.code,name:d.name,key:d.key};a.push(it);setClasses(a);classView(it);}
        catch(e){$("co-err").textContent=e.message;}};
      $("co-ok").onclick=go;$("co-pass").onkeydown=e=>{if(e.key==="Enter")go();};});}

  async function classView(c,isNew){
    showModal(`<h3>🏫 ${esc(c.name)}</h3><p style="font-size:15px">Loading…</p>`);
    let d;try{d=await api({a:"clist",code:c.code,key:c.key});}
    catch(e){if(e.status===401)return classOpen(c.code);return showModal(`<h3>🏫 ${esc(c.name)}</h3><p>${esc(e.message)}</p><div class="row" style="justify-content:center"><button class="btn" onclick="hideModal()">Close</button></div>`);}
    const rows=d.students.map((s,i)=>`<tr><td style="padding:6px"><span style="display:inline-grid;place-items:center;width:34px;height:34px;border-radius:50%;${s.avc?`background:${esc(s.avc)}`:"background:#eee"}">${esc(s.av)}</span></td>
      <td style="padding:6px;text-align:left"><b>${esc(s.name)}</b>${s.locked?` <span title="Locked after wrong PINs">🔒</span>`:""}</td><td style="padding:6px">🪙 ${s.coins}</td><td style="padding:6px">${s.played}</td>
      <td style="padding:6px">${s.played&&s.right!=null?`${s.right}`:"–"}</td><td style="padding:6px">${s.cards}</td><td style="padding:6px;font-size:13px">${ago(s.seen)}</td>
      <td style="padding:6px;white-space:nowrap"><button class="btn" data-pin="${i}" style="padding:6px 10px;font-size:14px">🔑 New PIN</button> <button class="btn bad" data-rm="${i}" style="padding:6px 10px;font-size:14px" title="Remove from class">✖</button></td></tr>`).join("");
    showModal(`<h3>🏫 ${esc(c.name)}</h3>
      <div style="background:#fff7d6;border:2px dashed #e0b84a;border-radius:14px;padding:10px;margin:0 0 14px"><div style="font-size:14px;font-weight:700">${isNew?"✅ Class made! ":""}Class code</div><div style="font-size:34px;font-weight:900;letter-spacing:6px">${esc(c.code)}</div><div style="font-size:13px">Students: New account (or ✏️ My account) → Class code</div></div>
      ${d.students.length?`<div style="max-height:52vh;overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:15px"><tr style="font-size:13px;color:#6b5a8e"><th></th><th style="text-align:left">Name</th><th>Coins</th><th>Games</th><th>Right</th><th>Cards</th><th>Last seen</th><th></th></tr>${rows}</table></div>`:`<p style="font-size:15px">No students yet.</p>`}
      <p id="cv-msg" style="font-weight:700;min-height:22px;font-size:14px;margin:10px 0"></p>
      <div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap"><button class="btn" id="cv-ref">🔄 Refresh</button><button class="btn" id="cv-back">← My classes</button><button class="btn bad" id="cv-forget">Remove from this device</button></div>`,()=>{
      const m=$("modal");if(m)m.classList.add("wide");
      $("cv-ref").onclick=()=>classView(c);$("cv-back").onclick=classesHome;
      $("cv-forget").onclick=()=>{setClasses(myClasses().filter(x=>x.code!==c.code));classesHome();};
      document.querySelectorAll("#modal [data-pin]").forEach(b=>b.onclick=async()=>{const s=d.students[+b.dataset.pin];
        const p=prompt(`New PIN for ${s.name} (4 or 6 numbers):`);if(p==null)return;
        if(!PIN_RE.test(p.trim())){$("cv-msg").textContent="The PIN must be 4 or 6 numbers.";return;}
        try{await api({a:"creset",code:c.code,key:c.key,who:s.name,pin:p.trim()});$("cv-msg").textContent=`✅ ${s.name}'s new PIN is ${p.trim()}. Tell them to sign in again.`;}
        catch(e){$("cv-msg").textContent=e.message;}});
      document.querySelectorAll("#modal [data-rm]").forEach(b=>b.onclick=async()=>{const s=d.students[+b.dataset.rm];
        if(!confirm(`Remove ${s.name} from ${c.name}? Their account and progress are kept.`))return;
        try{await api({a:"cremove",code:c.code,key:c.key,who:s.name});classView(c);}catch(e){$("cv-msg").textContent=e.message;}});});}

  /* modal width goes back to normal for other windows */
  if(typeof hideModal==="function"){const _hide=hideModal;hideModal=function(){_hide.apply(this,arguments);const m=$("modal");if(m)m.classList.remove("wide");};}

  const tools=$("hub-tools");
  if(tools&&ONLINE&&!$("homeClasses")){const b=document.createElement("button");b.className="btn";b.id="homeClasses";b.textContent="🏫 My classes";b.onclick=classesHome;tools.insertBefore(b,tools.firstChild);}

  /* start */
  if(ONLINE){pullCurrent();schedule(3000);}
  if($("signin")&&!$("signin").classList.contains("hidden")&&$("si-new"))signinOpen();
})();
