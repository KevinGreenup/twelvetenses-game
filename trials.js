/* ================= ARCADE: TRIAL BIKE =================
   Ride a trials bike through 8 indoor arena courses (wooden pillars, log and plank ramps, giant tyres, barrels, scaffolding), in the style of the old Trial Bike Pro. Gates stop the bike:
   answer the question to open them. Crashes send you back to the last gate (a "fault").
   Uses the Arcade screen (#ar-game) from index.html and the helpers from the main scripts. */
(function(){
const COL=["#ff4d6d","#3a86ff","#ffbe0b","#06d6a0"],LET="ABCD";
/* ---------- junkyard obstacles (like the old Trial Bike Pro): piles of old cars, tyres, drums and planks ----------
   Each pile is a list of parts [type, x, base height, ...]. The track follows the top of the pile.
   car: [car,x,hb,colour,flip]   ty: upright tyre [ty,x,hb,radius,sink]   ts: flat tyre stack [ts,x,hb,n]
   dr: oil drum [dr,x,hb]   pl: plank ramp [pl,x0,h0,x1,h1]   rk: rock [rk,x,hb,w,h] */
const CARP=[[0,0],[0,20],[5,24],[20,26],[46,46],[78,46],[98,30],[118,26],[124,20],[124,0]];
const JUNK={
  tyres:[["ty",0,0,16,8],["ty",34,0,16,8],["ty",68,0,16,8]],
  tyres5:[["ty",0,0,16,8],["ty",34,0,16,8],["ty",68,0,16,8],["ty",102,0,16,8],["ty",136,0,16,8]],
  tsteps:[["ts",0,0,1],["ts",44,0,1],["ts",88,0,2],["ts",132,0,2],["ts",176,0,1]],
  tsteps3:[["ts",0,0,1],["ts",44,0,1],["ts",88,0,2],["ts",132,0,2],["ts",176,0,3],["ts",220,0,3],["ts",264,0,1]],
  car:[["car",0,0,"#c0392b"]],
  carB:[["car",0,0,"#2e86de",1]],
  carRamp:[["pl",0,0,122,46],["car",70,0,"#16a085"]],
  carSteps:[["ts",0,0,1],["ts",46,0,2],["car",92,0,"#8e44ad"],["ty",226,0,16,8]],
  drums:[["pl",0,0,70,40],["dr",66,0],["dr",98,0],["dr",130,0],["dr",162,0]],
  drums2:[["pl",0,0,80,40],["dr",76,0],["dr",108,0],["dr",140,0],["dr",108,40],["pl",140,40,220,0]],
  pile2:[["car",100,0,"#d35400",1],["pl",0,0,164,72],["ts",226,0,3],["car",150,46,"#2c3e50"],["ts",272,0,3]],
  bigTyre:[["ts",0,0,2],["ty",48,0,28,6]],
  scrap:[["rk",0,0,60,22],["ty",50,0,18,6],["car",80,0,"#7f8c8d",1],["rk",196,0,70,26]],
  tower:[["ts",0,0,1],["ts",44,0,1],["ts",88,0,2],["ts",132,0,2],["car",270,0,"#c0392b",1],["pl",176,28,340,72],["car",326,46,"#f39c12"],["dr",452,0],["dr",452,40],["dr",484,0]]};
function junkH(it,x){const[k]=it;
  if(k==="bl"||k==="sc"){const[,x0,hb,w,h]=it;return x>=x0&&x<=x0+w?hb+h:null;}
  if(k==="pk"||k==="lg"||k==="pp"){const[,x0,h0,x1,h1]=it;return x>=x0&&x<=x1?h0+(h1-h0)*(x-x0)/(x1-x0):null;}
  if(k==="tt"){const[,x0,hb,n]=it,w=96;if(x<x0||x>x0+w)return null;const e=Math.min(x-x0,x0+w-x);return hb+n*30-(e<8?(8-e)*.6:0);}
  if(k==="br"){const[,x0,hb,r]=it,d=x-(x0+r);if(Math.abs(d)>r)return null;return hb+r+Math.sqrt(r*r-d*d);}
  if(k==="car"){const[,x0,hb,,flip]=it;let u=x-x0;if(u<0||u>124)return null;if(flip)u=124-u;for(let i=1;i<CARP.length;i++){const[a0,b0]=CARP[i-1],[a1,b1]=CARP[i];if(u>=a0&&u<=a1){return hb+(a1===a0?Math.max(b0,b1):b0+(b1-b0)*(u-a0)/(a1-a0));}}return null;}
  if(k==="ty"){const[,x0,hb,r,sk]=it,d=x-(x0+r);if(Math.abs(d)>r)return null;return hb+r-sk+Math.sqrt(r*r-d*d);}
  if(k==="ts"){const[,x0,hb,n]=it;return x>=x0&&x<=x0+44?hb+n*14:null;}
  if(k==="dr"){const[,x0,hb]=it;return x>=x0&&x<=x0+30?hb+40:null;}
  if(k==="pl"){const[,x0,h0,x1,h1]=it;return x>=x0&&x<=x1?h0+(h1-h0)*(x-x0)/(x1-x0)+3:null;}
  if(k==="rk"){const[,x0,hb,w,h]=it,d=(x-(x0+w/2))/(w/2);return Math.abs(d)<=1?hb+h*Math.sqrt(1-d*d):null;}
  return null;}
function junkW(it){const[k,x0]=it;return k==="bl"||k==="sc"?x0+it[3]:k==="pk"||k==="lg"||k==="pp"?it[3]:k==="tt"?x0+96:k==="br"?x0+2*it[3]:k==="car"?x0+124:k==="ty"?x0+2*it[3]:k==="ts"?x0+44:k==="dr"?x0+30:k==="pl"?it[3]:k==="rk"?x0+it[3]:x0;}
const AP={"E1":[["tt",0,0,1]],"E2":[["tt",0,0,1],["tt",96,0,2],["tt",192,0,1]],"E3":[["br",0,0,17],["br",34,0,17],["br",68,0,17]],"E4":[["lg",0,0,130,40],["bl",126,0,130,40],["pk",256,40,370,0]],"E5":[["pk",0,0,90,40],["sc",86,0,140,40],["pk",226,40,316,0]],"E6":[["pk",0,0,80,40],["dr",76,0],["dr",106,0],["dr",136,0],["pk",166,40,246,0]],"M1":[["lg",0,0,170,70],["bl",166,0,110,70],["pk",276,70,400,0]],"M2":[["lg",0,0,170,70],["bl",166,0,90,70],["pk",256,70,356,70],["bl",352,0,90,70],["lg",442,70,600,0]],"M3":[["bl",0,0,120,40],["bl",120,0,120,80],["bl",240,0,120,40]],"M4":[["tt",0,0,1],["tt",96,0,2],["tt",192,0,3],["tt",288,0,2],["tt",384,0,1]],"M5":[["lg",0,0,110,50],["ty",104,0,40,4],["tt",180,0,1]],"M6":[["sc",0,0,120,30],["sc",120,0,120,60],["sc",240,0,120,90],["pk",360,90,480,0]],"M7":[["pp",0,0,160,60],["bl",156,0,60,60],["pp",216,60,300,96],["bl",296,0,90,96],["pk",386,96,520,0]],"M8":[["bl",0,0,100,60]],"H1":[["bl",0,0,120,40],["bl",120,0,120,80],["bl",240,0,120,120],["pk",360,120,520,0]],"H2":[["lg",0,0,200,80],["bl",196,0,200,80],["bl",456,0,120,80],["lg",576,80,740,0]],"H3":[["tt",0,0,1],["ty",96,0,44,4],["tt",180,0,2]],"H4":[["pk",0,0,80,40],["dr",76,0],["dr",106,0],["dr",136,0],["dr",166,0],["dr",196,0],["dr",136,40],["dr",166,40],["pk",196,80,300,0],["br",310,0,17]],"H5":[["sc",0,0,130,40],["sc",130,0,130,80],["sc",260,0,130,40]],"H6":[["bl",0,0,115,42],["bl",115,0,105,84],["bl",220,0,115,42]]};
const LEVELS=[
 {n:"Warm-up",e:"🏁",arena:true,noSigns:true,sky:["#1b2a6b", "#2b3f8f"],hill:"#222",gr:"#2b3f8f",top:"#5b6472",dirt:"#8d96a3",grip:1,
  ops:[["f",420],["f",60],["hint","\u2191 go \u00b7 \u2190 lean back \u00b7 \u2192 lean forward"],["f",120],["junk","E1"],["f",260],["f",60],["hint","Lean back \u2190 and press \u2191|to ride up the log"],["f",120],["junk","E4"],["f",260],["f",200],["g"],["f",220],["junk","E3"],["f",260],["f",60],["hint","On top? Lean forward \u2192|so you don't flip"],["f",120],["junk","E5"],["f",260],["f",200],["g"],["f",220],["junk","E2"],["f",260],["junk","E6"],["f",260],["f",200],["g"],["f",220],["junk","E4"],["f",260],["f",200],["g"],["f",220],["f",120],["e"]]},
 {n:"Logs & Barrels",e:"🪵",arena:true,noSigns:true,sky:["#3b1f0e", "#8b5a2b"],hill:"#222",gr:"#8b5a2b",top:"#5b6472",dirt:"#8d96a3",grip:1,
  ops:[["f",420],["junk","E3"],["f",260],["junk","M1"],["f",260],["f",200],["g"],["f",220],["junk","E6"],["f",260],["junk","M2"],["f",260],["f",200],["g"],["f",220],["junk","E2"],["f",260],["junk","M5"],["f",260],["f",200],["g"],["f",220],["junk","E4"],["f",260],["junk","M3"],["f",260],["f",200],["g"],["f",220],["f",120],["e"]]},
 {n:"Tyre Mountain",e:"🛞",arena:true,noSigns:true,sky:["#1d1d1d", "#555"],hill:"#222",gr:"#555",top:"#5b6472",dirt:"#8d96a3",grip:1,
  ops:[["f",420],["junk","M4"],["f",260],["junk","M5"],["f",260],["f",200],["g"],["f",220],["junk","E2"],["f",260],["junk","M3"],["f",260],["f",200],["g"],["f",220],["junk","M6"],["f",260],["junk","M4"],["f",260],["f",200],["g"],["f",220],["junk","M1"],["f",260],["junk","M7"],["f",260],["f",200],["g"],["f",220],["f",120],["e"]]},
 {n:"Plank Bridges",e:"🌉",arena:true,noSigns:true,sky:["#2a1a4a", "#7a4a24"],hill:"#222",gr:"#7a4a24",top:"#5b6472",dirt:"#8d96a3",grip:1,
  ops:[["f",420],["junk","M2"],["f",260],["junk","M1"],["f",260],["f",200],["g"],["f",220],["junk","M7"],["f",260],["junk","M3"],["f",260],["f",200],["g"],["f",220],["f",300],["junk","H2"],["f",260],["junk","M2"],["f",260],["f",200],["g"],["f",220],["junk","M6"],["f",260],["junk","M8"],["f",260],["f",200],["g"],["f",220],["f",120],["e"]]},
 {n:"Scaffolding",e:"🏗️",arena:true,noSigns:true,sky:["#5a0f0f", "#c0392b"],hill:"#222",gr:"#c0392b",top:"#5b6472",dirt:"#8d96a3",grip:1,
  ops:[["f",420],["junk","M6"],["f",260],["junk","H5"],["f",260],["f",200],["g"],["f",220],["junk","M3"],["f",260],["junk","M8"],["f",260],["f",200],["g"],["f",220],["junk","H1"],["f",260],["junk","M2"],["f",260],["f",200],["g"],["f",220],["f",300],["junk","H2"],["f",260],["junk","M7"],["f",260],["f",200],["g"],["f",220],["f",120],["e"]]},
 {n:"Barrel Yard",e:"🛢️",arena:true,noSigns:true,sky:["#3d2a14", "#e9c46a"],hill:"#222",gr:"#e9c46a",top:"#5b6472",dirt:"#8d96a3",grip:1,
  ops:[["f",420],["junk","H4"],["f",260],["junk","M5"],["f",260],["f",200],["g"],["f",220],["junk","H3"],["f",260],["junk","M4"],["f",260],["f",200],["g"],["f",220],["junk","M8"],["f",260],["junk","H4"],["f",260],["f",200],["g"],["f",220],["junk","H1"],["f",260],["f",300],["junk","H2"],["f",260],["f",200],["g"],["f",220],["f",120],["e"]]},
 {n:"Giant Tyres",e:"🚜",arena:true,noSigns:true,sky:["#101010", "#3a86ff"],hill:"#222",gr:"#3a86ff",top:"#5b6472",dirt:"#8d96a3",grip:1,
  ops:[["f",420],["junk","H3"],["f",260],["junk","H5"],["f",260],["f",200],["g"],["f",220],["junk","H6"],["f",260],["junk","H4"],["f",260],["f",200],["g"],["f",220],["junk","H1"],["f",260],["junk","H3"],["f",260],["f",200],["g"],["f",220],["f",300],["junk","H2"],["f",260],["junk","M8"],["f",260],["f",200],["g"],["f",220],["f",120],["e"]]},
 {n:"Pro Arena",e:"🏆",arena:true,noSigns:true,sky:["#0b1033", "#ffbe0b"],hill:"#222",gr:"#ffbe0b",top:"#5b6472",dirt:"#8d96a3",grip:1,
  ops:[["f",420],["junk","H6"],["f",260],["junk","H1"],["f",260],["f",200],["g"],["f",220],["junk","H5"],["f",260],["junk","H3"],["f",260],["f",200],["g"],["f",220],["junk","H4"],["f",260],["junk","H6"],["f",260],["f",200],["g"],["f",220],["f",300],["junk","H2"],["f",260],["junk","H1"],["f",260],["f",200],["g"],["f",220],["junk","H5"],["f",260],["junk","H6"],["f",260],["f",200],["g"],["f",220],["f",120],["e"]]}];
const G=1150,R=17,WB=68,ACC=950,VMAX=560,DT=1/120,CRATE=30;
let TR=null,raf=0;const TUNE={lean:20,gas:8,brk:8,air:24,wAir:4.6,wGr:2.2,dm:.05};
{const st=document.createElement("style");st.textContent=`.tr-cgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr));gap:8px;margin:8px 0}.tr-ctl h3{margin:0}.tr-ctl .tr-note{margin:6px 0 10px}.tr-crow{display:flex;align-items:center;gap:12px;background:#f3f6fb;border-radius:14px;padding:8px 12px}
.tr-key{flex:none;width:58px;height:58px;border-radius:12px;background:var(--k);color:#14213d;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 4px 0 rgba(0,0,0,.25)}.tr-key b{font:900 30px/1 system-ui,sans-serif}.tr-key small{font-size:12px;font-weight:800;opacity:.75}
.tr-cdo{display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-width:0}.tr-cdo svg{flex:none}.tr-cdo span{font-size:15px;line-height:1.3}
@media(max-width:520px){.tr-cdo svg{display:none}.tr-key{width:48px;height:48px}.tr-cdo span{font-size:15px}}`;document.head.appendChild(st);}
window.TT_TRIALS=()=>TR;window.TT_TRIALS_G=x=>groundY(x);window.TT_TRIALS_PLACE=x=>{place(x);TR.keys={};}; /* for testing */
NG_QUIT.push(()=>{TR=null;cancelAnimationFrame(raf);ui(null);});

GAMES.at={name:"Trial Bike",icon:"🏍️",aud:true,bg:"ar-bg",solo:true,start:()=>trStart()};
HOWTO.at={icon:"🏍️",title:"How to play: Trial Bike",steps:[
  ["⬆️","<b>↑</b> or <b>W</b> = accelerate. <b>↓</b> or <b>S</b> = brake (hold it when stopped to roll back)."],
  ["⚖️","<b>←</b> or <b>A</b> = lean back (front wheel goes up). <b>→</b> or <b>D</b> = lean forward. Leaning is how you balance, climb and land!"],
  ["🪵","Ride the <b>indoor arena</b>: logs and planks are ramps up onto wooden <b>pillars</b>, <b>tyres</b>, <b>barrels</b> and <b>scaffolding</b>."],
  ["🔥","<b>Wheelie:</b> hold <b>↑</b> and <b>←</b> to lift the front onto a step. When the front wheel is on top, lean forward <b>→</b> so the back wheel climbs up too. Lean back when you drop off."],
  ["🚧","At each <b>gate</b>, answer the question to open it (or press <b>1–4</b>). A wrong answer adds <b>5 seconds</b>."],
  ["💥","Hit your head and it's a <b>fault</b>: you go back to the last gate. Press <b>R</b> to restart from the gate."],
  ["⭐","8 arenas, from easy to very hard. Finish with no faults and every gate right first time for <b>3 stars</b>. Stars unlock the next arena!"]]};

/* ---------- progress ---------- */
const prog=()=>store.get("tr-prog",{open:1,best:{}});
const saveProg=p=>store.set("tr-prog",p);

/* ---------- terrain ---------- */
function build(L){
  const pts=[[-400,0]],gates=[],pits=[],signs=[],obs=[],hints=[];let x=0,y=0,end=0;
  const sign=h=>{if(!L.noSigns&&h>=22)signs.push(x-170);};
  /* a round thing (log, rock, tyre) sticking h out of the ground, radius r */
  const arc=(h,r)=>{const c=Math.sqrt(r*r-(r-h)*(r-h));seg(2*c,t=>{const d=(t*2-1)*c;return -(Math.sqrt(Math.max(0,r*r-d*d))-(r-h));});return c;};
  const seg=(len,f)=>{const n=Math.max(2,Math.round(len/8)),x0=x,y0=y;for(let i=1;i<=n;i++){const t=i/n;pts.push([x0+len*t,y0+f(t)]);}x=x0+len;y=y0+f(1);};
  pts.push([0,0]);
  L.ops.forEach(o=>{const[k,a,b,c]=o;
    if(k==="f")seg(a,()=>0);
    else if(k==="h")seg(a,t=>-b*(1-Math.cos(2*Math.PI*t))/2);
    else if(k==="s")seg(a,t=>b*t*t*(3-2*t));
    else if(k==="r"){seg(a,t=>-b*t*t);seg(b*2.6,t=>b*t*t*(3-2*t));}
    else if(k==="rj"){seg(a,t=>-b*t*t);seg(14,t=>b*t);}
    else if(k==="b")seg(a,t=>-c*Math.abs(Math.sin(b*Math.PI*t)));
    else if(k==="lg"){signs.push(x-170);const u=Math.max(10,a*.35);seg(u,t=>-a*t*t*(3-2*t));seg(34,()=>0);seg(u,t=>a*t*t*(3-2*t));}
    else if(k==="wl"){signs.push(x-170);seg(Math.max(12,a*.62),t=>-a*t*t*(3-2*t));}
    else if(k==="st")seg(Math.max(26,Math.abs(a)*1.15),t=>-a*t*t*(3-2*t));
    else if(k==="p"){const top=y;seg(12,t=>b*t);const x0=x;seg(a,()=>0);pits.push({x0:x0-12,x1:x+12,top});seg(12,t=>-b*t);}
    /* ---- obstacles (drawn as real objects) ----
       ["log",h]  log lying across the track      ["rock",h,w] boulder
       ["tyre",n] row of n tyres                  ["box",n,skin,w] block n crates high (skin: crate, barrel, ice, block, car)
       ["stk",[1,2,3,2,1],skin] stack of crates, one column per number      ["up",h,skin] climb up a ledge and stay up
       ["dn",h] drop down off a ledge */
    else if(k==="log"){sign(a);const r=Math.max(a*.62,14),x0=x,y0=y;arc(a,r);obs.push({k,x0,x1:x,y:y0,h:a,r});}
    else if(k==="rock"){sign(a);const w=b||a*2.4,r=Math.max(a,(w*w/4+a*a)/(2*a)),x0=x,y0=y;arc(a,r);obs.push({k,x0,x1:x,y:y0,h:a,r,seed:x0});}
    else if(k==="tyre"){const x0=x,y0=y;for(let i=0;i<a;i++)arc(12,15);obs.push({k,x0,x1:x,y:y0,n:a});}
    else if(k==="box"||k==="stk"){const cols=k==="box"?[a]:a,skin=(k==="box"?b:b)||L.skin||"crate",cw=(k==="box"?c:0)||(skin==="car"?120:k==="stk"?110:CRATE+6),x0=x,y0=y;
      sign(Math.max(...cols)*CRATE);let cur=0;
      cols.forEach(n=>{const h=n*CRATE,d=h-cur;if(d)seg(4,t=>-d*t);seg(cw-(d?4:0),()=>0);cur=h;y=y0-h;});
      if(cur)seg(4,t=>cur*t);obs.push({k:"box",x0,x1:x,y:y0,cols,cw,skin});}
    else if(k==="up"){sign(a);const x0=x;seg(4,t=>-a*t);obs.push({k:"up",x0,x1:x0+4,y:y+a,h:a,skin:b||L.skin||"block"});}
    else if(k==="dn")seg(4,t=>a*t);
    /* ---- agility-course ramps (drawn as wooden / metal structures) ----
       ["kick",h,len] kicker ramp that launches you (ends in a drop)
       ["af",h,len]   A-frame: straight up and straight down
       ["tbl",h,w,len] table: ramp up, flat deck w long, ramp down
       ["jump",h,gap,len] kicker, a gap to jump, landing deck and ramp down
       ["dk",h,w,len] ramp up to a deck w long that ends in a drop */
    else if(k==="kick"||k==="af"||k==="tbl"||k==="jump"||k==="dk"){const y0=y,parts=[];let i0=pts.length-1;
      const cut=()=>{parts.push([i0,pts.length-1]);};
      if(k==="kick"){seg(b||a*3,t=>-a*t*t);cut();seg(6,t=>a*t);}
      else if(k==="af"){const l=(b||a*2.2)/2;seg(l,t=>-a*t);seg(12,()=>0);seg(l,t=>a*t);cut();}
      else if(k==="tbl"||k==="dk"){const l=(k==="tbl"?c:c)||a*2.4;seg(l,t=>-a*t);seg(b,()=>0);if(k==="tbl")seg(l,t=>a*t);cut();if(k==="dk")seg(6,t=>a*t);}
      else{const l=c||a*3,top=y-a;seg(l,t=>-a*t*t);cut();const d=a+90;seg(6,t=>d*t);const gx=x;seg(b,()=>0);pits.push({x0:gx-6,x1:x+6,top:top+a});seg(6,t=>-d*t);i0=pts.length-1;seg(36,()=>0);seg(l*1.3,t=>a*t*t*(3-2*t)*0+a*t);cut();}
      obs.push({k:"ramp",y:y0,parts,af:k==="af",skin:L.ramp||"wood"});}
    else if(k==="junk"){const items=Array.isArray(a)?a:(AP[a]||JUNK[a]),w=Math.max(...items.map(junkW)),x0=x,y0=y;let top=0;
      const H=u=>{let h=0;items.forEach(it=>{const v=junkH(it,u);if(v!=null&&v>h)h=v;});return h;};
      for(let u=0;u<=w;u+=4)top=Math.max(top,H(u));sign(top);
      pts.push([x0+.5,y0-H(.5)]);for(let u=4;u<w;u+=4)pts.push([x0+u,y0-H(u)]);pts.push([x0+w-.5,y0-H(w-.5)]);pts.push([x0+w,y0]);x=x0+w;
      obs.push({k:"junk",x0,x1:x,y:y0,items,H});}
    else if(k==="hint")hints.push({x,t:a});
    else if(k==="g"){seg(110,()=>0);gates.push({x,y,open:false,lift:0});seg(150,()=>0);}
    else if(k==="e"){seg(200,()=>0);end=x;seg(700,()=>0);}
  });
  return {pts,gates,pits,signs,obs,hints,end,maxY:Math.max(...pts.map(p=>p[1]))};
}
function idx(x){const P=TR.T.pts;let lo=0,hi=P.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(P[m][0]<=x)lo=m;else hi=m;}return lo;}
function groundY(x){const P=TR.T.pts,i=idx(x),a=P[i],b=P[Math.min(i+1,P.length-1)];const t=b[0]===a[0]?0:(x-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*Math.max(0,Math.min(1,t));}
function closest(cx,cy){
  const P=TR.T.pts,i=idx(cx);let best=null,bd=1e9;
  for(let j=Math.max(0,i-8);j<Math.min(P.length-1,i+8);j++){
    const[ax,ay]=P[j],[bx,by]=P[j+1],dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy;let t=l?((cx-ax)*dx+(cy-ay)*dy)/l:0;t=Math.max(0,Math.min(1,t));
    const px=ax+t*dx,py=ay+t*dy,d=Math.hypot(cx-px,cy-py);if(d<bd){bd=d;best=[px,py];}}
  return {d:bd,x:best[0],y:best[1]};
}

/* ---------- bike ---------- */
function place(x){
  const gy=Math.min(groundY(x),groundY(x+WB));const p=(px,py)=>({x:px,y:py,px:px,py:py});
  TR.r=p(x,gy-R-2);TR.f=p(x+WB,gy-R-2);TR.h=p(x+WB*.42,gy-R-66);
  TR.L={rf:WB,rh:Math.hypot(WB*.42,64),fh:Math.hypot(WB*.58,64)};TR.rot=[TR.rot?TR.rot[0]:0,TR.rot?TR.rot[1]:0];
}
function step(){
  const t=TR,K=t.keys,grip=t.lv.grip;
  const ang=Math.atan2(t.f.y-t.r.y,t.f.x-t.r.x),px=-Math.sin(ang),py=Math.cos(ang); /* perpendicular, pointing "down" for a level bike */
  const air=!t.gr[0]&&!t.gr[1],lean=(K.back?-1:0)+(K.fwd?1:0);
  /* how far the bike is tipped compared with the ground under the back wheel: negative = front up, positive = back up */
  const gA=Math.atan2(t.tan[0][1],t.tan[0][0]),rel=Math.atan2(Math.sin(ang-gA),Math.cos(ang-gA));
  const vb=((t.r.x-t.r.px)*t.tan[0][0]+(t.r.y-t.r.py)*t.tan[0][1])/DT,vf=((t.f.x-t.f.px)*t.tan[1][0]+(t.f.y-t.f.py)*t.tan[1][1])/DT;
  /* Classic trials controls: the arrows LEAN the rider and that is what tips the bike.
     Gas only gives a small kick to the front, so gas + lean back = wheelie, gas alone = ride.
     w = how fast the bike is turning (rad/s, + = front going down). */
  const w=((t.f.x-t.f.px-(t.r.x-t.r.px))*px+(t.f.y-t.f.py-(t.r.y-t.r.py))*py)/DT/WB;
  let al=0;
  if(air)al=lean*TUNE.air;
  else{
    if(lean<0&&t.gr[0])al=-TUNE.lean;            /* lean back: lift the front on the back wheel */
    if(lean>0&&t.gr[1])al=TUNE.lean*.9;          /* lean forward: lift the back on the front wheel */
    if(lean>0&&!t.gr[1])al=TUNE.lean*1.1;        /* front up: bring it down */
    if(lean<0&&!t.gr[0])al=-TUNE.lean*1.1;       /* back up: bring it down */
    if(K.gas&&t.gr[0]&&!K.brake&&vb<VMAX)al-=TUNE.gas*Math.max(0,Math.min(1,1+rel/.4));
    if(K.brake&&t.gr[1]&&!K.gas&&vf>120)al+=TUNE.brk*Math.min(1,vf/400);
  }
  const wMax=air?TUNE.wAir:TUNE.wGr;
  if(al<0&&w<-wMax)al=0;if(al>0&&w>wMax)al=0;
  if(al){const dw=al*DT*WB*DT; /* change of speed (px per step) */
    if(air){t.f.px-=px*dw/2;t.f.py-=py*dw/2;t.r.px+=px*dw/2;t.r.py+=py*dw/2;}
    else if(al<0&&t.gr[0]){t.f.px-=px*dw;t.f.py-=py*dw;t.h.px-=px*dw*.4;t.h.py-=py*dw*.4;}
    else if(al>0&&t.gr[1]){t.r.px+=px*dw;t.r.py+=py*dw;t.h.px+=px*dw*.4;t.h.py+=py*dw*.4;}
    else{t.f.px-=px*dw/2;t.f.py-=py*dw/2;t.r.px+=px*dw/2;t.r.py+=py*dw/2;}}
  t.free=[al>0&&t.gr[1],al<0&&t.gr[0]];
  /* the rider shifts his body back / forward when you lean */
  t.sh=(t.sh||0)+((lean*14)-(t.sh||0))*.15;{const u=WB*.42+t.sh;t.L.rh=Math.hypot(u,64);t.L.fh=Math.hypot(WB-u,64);}
  /* on one wheel: damp the spin a little so wheelies and stoppies can be balanced */
  if(t.gr[0]!==t.gr[1]){const pv=t.gr[0]?t.r:t.f,o=t.gr[0]?t.f:t.r,rp=((o.x-o.px)-(pv.x-pv.px))*px+((o.y-o.py)-(pv.y-pv.py))*py;const dm=lean?TUNE.dm:TUNE.dm*3;o.px+=px*rp*dm;o.py+=py*rp*dm;}
  [t.r,t.f,t.h].forEach(p=>{const vx=(p.x-p.px)*.9995,vy=(p.y-p.py)*.9995;p.px=p.x;p.py=p.y;p.x+=vx;p.y+=vy+G*DT*DT;});
  for(let k=0;k<6;k++){con(t.r,t.f,t.L.rf,1);con(t.r,t.h,t.L.rh,.55);con(t.f,t.h,t.L.fh,.55);
    wheel(t.r,0);wheel(t.f,1);}
  /* drive */
  if(t.gr[0]){const tx=t.tan[0][0],ty=t.tan[0][1],vt=((t.r.x-t.r.px)*tx+(t.r.y-t.r.py)*ty)/DT;
    if(K.gas&&vt<VMAX){const a=ACC*grip*(1+(vt<220&&ty<-.45?Math.min(.9,-ty*1.1):0))*DT*DT;t.r.x+=tx*a;t.r.y+=ty*a;}
    if(K.brake){[0,1].forEach(i=>{const p=i?t.f:t.r;if(!t.gr[i])return;const vx=p.x-p.px,vy=p.y-p.py,v2=(vx*tx+vy*ty);
      if(v2>.05){p.px+=tx*v2*.06*grip;p.py+=ty*v2*.06*grip;}else if(!K.gas&&v2>-2){const a=-ACC*.3*grip*DT*DT;p.x+=tx*a;p.y+=ty*a;}});}}
  /* wheelie! */
  if(t.gr[0]&&!t.gr[1]&&rel<-.3){t.wt=(t.wt||0)+DT;if(t.wt>.45&&!t.wsaid){t.wsaid=true;flash("🔥 Wheelie!","ok");}}else if(t.gr[1]){t.wt=0;t.wsaid=false;}
  if(t.gr[1]&&!t.gr[0]&&rel>.25){t.st=(t.st||0)+DT;if(t.st>.3&&!t.ssaid){t.ssaid=true;flash("🤸 Stoppie!","ok");}}else if(t.gr[0]){t.st=0;t.ssaid=false;}
  /* wheels spin */
  [t.r,t.f].forEach((p,i)=>{const d=(p.x-p.px);t.rot[i]+=(t.gr[i]?d:(i===0&&K.gas?6:d*.5))/R;});
  /* crash checks */
  const hc=closest(t.h.x,t.h.y);if(hc.d<13)return crash("Ouch! Head first 💥");
  for(const p of t.T.pits)if(t.r.x>p.x0&&t.r.x<p.x1&&t.r.y>p.top+40)return crash(t.lv.lava?"Into the lava! 🔥":"Into the hole!");
  if(t.r.y>t.T.maxY+600)return crash("Off the track!");
  /* gates */
  const g=t.T.gates[t.gi];
  if(g&&!g.open&&t.f.x+R>=g.x-6){[t.r,t.f,t.h].forEach(p=>{p.px=p.x;p.py=p.y;});gateAsk();}
  if(t.r.x>t.T.end&&!t.done)finish();
}
function con(a,b,L,s){const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,k=(d-L)/d*.5*s;a.x+=dx*k;a.y+=dy*k;b.x-=dx*k;b.y-=dy*k;}
function wheel(p,i){
  const c=closest(p.x,p.y);
  if(c.d<R+.5){const nx=(p.x-c.x)/(c.d||1),ny=(p.y-c.y)/(c.d||1);
    if(c.d<R||!(TR.free&&TR.free[i])||((p.x-p.px)*nx+(p.y-p.py)*ny)<=0){p.x=c.x+nx*R;p.y=c.y+ny*R;let vx=p.x-p.px,vy=p.y-p.py;const vn=vx*nx+vy*ny;if(vn<0){vx-=nx*vn*1.15;vy-=ny*vn*1.15;}p.px=p.x-vx;p.py=p.y-vy;}
    TR.gr[i]=true;TR.tan[i]=[-ny,nx];TR.grT[i]=6;}
  else if(TR.grT[i]>0){TR.grT[i]--;if(!TR.grT[i])TR.gr[i]=false;}
}
function crash(msg){
  const t=TR;if(t.crashed)return;t.crashed=true;t.faults++;sfx.wrong();
  for(let i=0;i<26;i++){const a=Math.random()*6.283,v=80+Math.random()*200;t.parts.push({x:t.h.x,y:t.h.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-120,life:.8,col:t.lv.lava?"#ff7b00":"#ffd166"});}
  flash("💥 "+msg+" Fault +1","no");hud();
  const tok=t.tok;setTimeout(()=>{if(TR&&TR.tok===tok){respawn();TR.crashed=false;}},1100);
}
function respawn(){const t=TR;place(t.cp);t.keys={};flash("Back to the last gate. Go!","");}

/* ---------- gates & questions ---------- */
function gateAsk(){
  const t=TR;if(t.state==="gate")return;t.state="gate";t.keys={};
  const q=ngQ(t.P);q.gone=new Set();t.q=q;t.qStart=now();
  renderQ();
}
function renderQ(fb){
  const q=TR.q,txt=esc(q.q).replace(/_{3,}/,`<span class="ar-gap">${fb==="ok"?esc(q.o[0]):"?"}</span>`);
  ui(`<div class="tr-card"><div class="tr-gate">🚧 Gate ${TR.gi+1} of ${TR.T.gates.length}</div><div class="ar-cat">${qCatHTML(q.c)}</div>
    <div class="ar-qt">${q.p?`<span class="ar-pic">${q.p}</span>`:""}${txt}</div>
    <div class="tr-opts">${q.order.map((oi,k)=>`<button class="tr-opt ${q.gone.has(k)?"gone":""} ${fb==="ok"&&oi===0?"right":""}" data-k="${k}" style="--c:${COL[k]}" ${q.gone.has(k)||fb==="ok"?"disabled":""}><b>${k+1}</b>${esc(q.o[oi])}</button>`).join("")}</div>
    <div class="tr-fb ${fb||""}">${fb==="ok"?"✔ Correct! The gate is opening…":fb==="no"?"✘ Not that one. +5 seconds. Try again!":"Answer to open the gate · keys 1–4"}</div></div>`);
  document.querySelectorAll("#tr-ui .tr-opt").forEach(b=>b.onclick=()=>answer(+b.dataset.k));
}
function answer(k){
  const t=TR;if(!t||t.state!=="gate"||!t.q||t.q.gone.has(k)||t.q.done)return;
  const q=t.q,oi=q.order[k],ok=oi===0;
  if(!q.tried){q.tried=true;t.asked++;try{qLog(q,ok,q.o[oi]);}catch(e){}}
  if(ok){q.done=true;if(!q.miss)t.right++;sfx.correct();renderQ("ok");
    const g=t.T.gates[t.gi],tok=t.tok;setTimeout(()=>{if(!TR||TR.tok!==tok)return;g.open=true;t.gi++;t.cp=g.x+40;t.state="ride";ui(null);flash(`Gate ${t.gi} open! ${t.gi<t.T.gates.length?"Next gate ahead…":"Now ride to the finish! 🏁"}`,"ok");hud();},800);}
  else{q.miss=true;q.gone.add(k);t.pen+=5;sfx.wrong();if(!q.wl){q.wl=true;t.wrong.push({q:q.q,your:q.o[oi],ans:q.o[0]});}renderQ("no");hud();}
}

/* ---------- start, level select, finish ---------- */
function trStart(){
  NG_QUIT.forEach(f=>{try{f();}catch(e){}});
  cancelAnimationFrame(raf);
  TR={tok:Date.now(),P:qMC(),lv:null,state:"menu",keys:{},parts:[]};
  $("ar-chip").textContent=TR.P.label;$("ar-gchip").textContent="🏍️ Trial Bike";
  $("ar-stage").className="ar-stage ar-at";$("ar-pad").className="ar-pad pad-at";$("ar-tbar").style.display="none";$("ar-q").style.display="none";
  $("ar-keys").textContent="Keyboard: ↑ accelerate · ↓ brake / reverse · ← → lean (↑+← = wheelie) · R restart from gate · P pause";
  show("ar-game");$("ar-msg").classList.add("hidden");
  $("ar-hud").innerHTML=`<span id="tr-h1"></span><span id="tr-h2"></span><span id="tr-h3"></span>`;
  size();controls(true);raf=requestAnimationFrame(loop);
}
function controls(first){
  TR.state="menu";flash("How to ride","");if($("tr-h1")){$("tr-h1").textContent="🏍️ Trial Bike";$("tr-h2").textContent="";$("tr-h3").textContent="";}
  const key=(k,alt,col)=>`<div class="tr-key" style="--k:${col}"><b>${k}</b><small>${alt}</small></div>`;
  const row=(k,txt,pic)=>`<div class="tr-crow">${k}<div class="tr-cdo">${pic}<span>${txt}</span></div></div>`;
  ui(`<div class="tr-card tr-ctl"><h3>🎮 Controls</h3>
    <div class="tr-cgrid">
      ${row(key("↑","W","#06d6a0"),"<b>Accelerate.</b> Hold it with ← for a wheelie.",bikeSVG(0))}
      ${row(key("↓","S","#ff4d6d"),"<b>Brake.</b> Hold it when stopped to go backwards.",bikeSVG(0))}
      ${row(key("←","A","#3a86ff"),"<b>Lean back.</b> The front wheel lifts up. Use it to jump logs and land on your back wheel.",bikeSVG(-18))}
      ${row(key("→","D","#ffbe0b"),"<b>Lean forward.</b> Bring the front down so you don't flip over.",bikeSVG(8))}
    </div>
    <p class="tr-note">🚧 Answer the question at each gate to open it. 💥 Head on the ground = a fault. <b>R</b> restart from gate · <b>P</b> pause · on a tablet, use the buttons under the game.</p>
    <div class="row"><button class="btn gold" id="tr-go">${first?"Got it! Choose a level ▶":"Back to levels"}</button></div></div>`);
  $("tr-go").onclick=menu;
}
/* small bike picture, tilted: negative = front up, positive = back up */
function bikeSVG(deg){return `<svg viewBox="0 0 90 56" width="78" height="48" aria-hidden="true"><line x1="0" y1="50" x2="90" y2="50" stroke="#9ed57a" stroke-width="4"/><g transform="rotate(${deg} ${deg<0?22:68} 41)"><circle cx="22" cy="41" r="9" fill="#1d1d1d"/><circle cx="68" cy="41" r="9" fill="#1d1d1d"/><circle cx="22" cy="41" r="4" fill="#9aa0a6"/><circle cx="68" cy="41" r="4" fill="#9aa0a6"/><path d="M22 41 L40 34 L68 41 M22 41 L38 26 L54 25 L62 19 L68 41" fill="none" stroke="#e63946" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M40 27 L46 12" stroke="#2a9d8f" stroke-width="5" stroke-linecap="round"/><circle cx="47" cy="9" r="5" fill="#ffbe0b"/></g></svg>`}
function menu(){
  const p=prog();TR.state="menu";flash("Choose a level","");
  $("tr-h1").textContent="🏍️ Trial Bike";$("tr-h2").textContent="";$("tr-h3").textContent=`⭐ ${Object.values(p.best).reduce((s,b)=>s+(b.stars||0),0)} / ${LEVELS.length*3}`;
  ui(`<div class="tr-card tr-menu"><h3>Choose a level</h3><div class="tr-levels">${LEVELS.map((L,i)=>{const b=p.best[i+1],open=i+1<=p.open;
    return `<button class="tr-lv" data-l="${i+1}" ${open?"":"disabled"} style="--a:${L.sky[0]};--b:${L.gr}"><span class="tr-e">${open?L.e:"🔒"}</span><b>${i+1} · ${L.n}</b><small>${b?"★".repeat(b.stars)+"☆".repeat(3-b.stars)+" · "+fmt(b.time):open?"Not played yet":"Finish level "+i+" to unlock"}</small></button>`;}).join("")}</div>
    <p class="tr-note"><button class="btn" id="tr-ctl" style="margin-right:8px">🎮 Controls</button>${LEVELS.length} levels, from easy to very hard. ${LEVELS[0].ops.filter(o=>o[0]==="g").length}–${Math.max(...LEVELS.map(L=>L.ops.filter(o=>o[0]==="g").length))} gates per level. Each gate asks a question from your chosen set.</p></div>`);
  document.querySelectorAll("#tr-ui .tr-lv").forEach(b=>b.onclick=()=>play(+b.dataset.l));$("tr-ctl").onclick=()=>controls(false);
}
function play(n){
  const t=TR;t.n=n;t.lv=LEVELS[n-1];t.T=build(t.lv);t.gi=0;t.cp=60;t.faults=0;t.pen=0;t.right=0;t.asked=0;t.wrong=[];t.done=false;t.crashed=false;
  t.state="ride";t.time=0;t.gr=[false,false];t.grT=[0,0];t.tan=[[1,0],[1,0]];t.rot=[0,0];t.parts=[];t.tok=Date.now();
  place(60);t.cam={x:0,y:-200};ui(null);flash(`${t.lv.e} Level ${n}: ${t.lv.n}. ↑ go · ↓ brake · ← → lean`,"");hud();
}
function finish(){
  const t=TR;t.done=true;t.state="end";sfx.win();
  const total=t.time+t.pen,gates=t.T.gates.length,stars=(t.faults===0&&t.right===gates)?3:(t.faults<=2&&t.right>=gates-1)?2:1;
  const p=prog(),b=p.best[t.n],pb=!b||total<b.time;p.best[t.n]={time:b?Math.min(b.time,total):total,stars:Math.max(stars,b?b.stars:0)};
  if(t.n<LEVELS.length&&p.open<t.n+1)p.open=t.n+1;saveProg(p);
  const coins=t.right*5+stars*5;try{pqPay("Trial Bike",[{name:"You",score:stars*100+t.right*10,coins}]);}catch(e){}
  ui(`<div class="tr-card tr-end"><h3>🏁 ${t.lv.e} ${t.lv.n} complete!</h3><div class="tr-stars">${"★".repeat(stars)}<span>${"☆".repeat(3-stars)}</span></div>
    <p><b>${fmt(total)}</b>${t.pen?` (including +${t.pen}s for wrong answers)`:""}${pb?" · 🏅 best time!":""}</p>
    <p>💥 ${t.faults} fault${t.faults===1?"":"s"} · 🚧 ${t.right} / ${gates} gates right first time</p>
    ${stars<3?`<p class="tr-note">For 3 stars: no faults and every gate right first time.</p>`:""}${reviewHTML(t.wrong)}
    <div class="row"><button class="btn" id="tr-lvls">Levels</button><button class="btn" id="tr-retry">Try again</button>${t.n<LEVELS.length?`<button class="btn gold" id="tr-next">Next level ▶</button>`:""}</div></div>`);
  $("tr-lvls").onclick=menu;$("tr-retry").onclick=()=>play(t.n);if($("tr-next"))$("tr-next").onclick=()=>play(t.n+1);
}
const fmt=s=>`${Math.floor(s/60)}:${(s%60).toFixed(1).padStart(4,"0")}`;
function hud(){const t=TR;if(!t||!t.lv)return;
  $("tr-h1").textContent=`${t.lv.e} Level ${t.n} · 🚧 ${Math.min(t.gi,t.T.gates.length)}/${t.T.gates.length}`;
  $("tr-h2").textContent=`💥 ${t.faults}`;$("tr-h3").textContent=`⏱️ ${fmt(t.time+t.pen)}`;}
function flash(s,c){const f=$("ar-flash");f.textContent=s;f.className="ar-flash "+(c||"");}
function ui(html){let u=$("tr-ui");if(!u){u=document.createElement("div");u.id="tr-ui";$("ar-stage").appendChild(u);}u.innerHTML=html||"";u.classList.toggle("hidden",!html);}

/* ---------- canvas ---------- */
const cv=$("ar-cv"),cx=cv.getContext("2d");let W=800,H=450,SC=1;
function size(){
  const box=$("ar-stage").clientWidth||800,vh=window.innerHeight||700;W=box;H=Math.round(Math.min(560,Math.max(250,Math.min(vh*.56,W*.85))));
  const d=window.devicePixelRatio||1;cv.width=Math.round(W*d);cv.height=Math.round(H*d);cv.style.width=W+"px";cv.style.height=H+"px";cx.setTransform(d,0,0,d,0,0);
  SC=Math.max(.55,Math.min(1.1,H/470,W/620));
}
window.addEventListener("resize",()=>{if(TR&&CUR==="ar-game")size();});
const now=()=>performance.now();
function loop(){
  if(!TR||CUR!=="ar-game")return;
  const t=TR,n=now(),dt=Math.min(.05,(n-(t.last||n))/1000);t.last=n;
  if(t.state==="ride"&&!t.paused&&!modalOpen()){
    t.acc=(t.acc||0)+dt;while(t.acc>=DT){t.acc-=DT;if(!t.crashed)step();if(t.state!=="ride")break;}
    if(!t.crashed&&!t.done){t.time+=dt;}hud();
  }
  t.T&&t.T.gates.forEach(g=>{if(g.open&&g.lift<1)g.lift=Math.min(1,g.lift+dt*2.5);});
  draw(dt);raf=requestAnimationFrame(loop);
}
function draw(dt){
  const t=TR;if(!t.lv){cx.fillStyle="#0b1033";cx.fillRect(0,0,W,H);return;}
  const L=t.lv,ZS=SC*(L.arena?1.3:1),vw=W/ZS,vh=H/ZS;
  const bx=(t.r.x+t.f.x)/2,by=(t.r.y+t.f.y)/2;t.cam.x+=(bx-vw*.33-t.cam.x)*Math.min(1,dt*5);t.cam.y+=(by-vh*(L.arena?.66:.6)-t.cam.y)*Math.min(1,dt*4);
  const g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,L.sky[0]);g.addColorStop(1,L.sky[1]);cx.fillStyle=g;cx.fillRect(0,0,W,H);
  if(L.arena)arenaBG(t,L);else{
  /* parallax hills */
  cx.fillStyle=L.hill;cx.globalAlpha=.55;cx.beginPath();cx.moveTo(0,H);
  for(let x=0;x<=W;x+=12){const wx=x/SC+t.cam.x*.35;cx.lineTo(x,H*.62+Math.sin(wx/170)*28+Math.sin(wx/63)*10);}cx.lineTo(W,H);cx.fill();cx.globalAlpha=1;
  if(L.n==="Trials Arena"){for(let i=0;i<6;i++){const lx=((i*230-t.cam.x*.2)%1380+1380)%1380-100;cx.fillStyle="rgba(255,240,180,.08)";cx.beginPath();cx.moveTo(lx,0);cx.lineTo(lx-120,H);cx.lineTo(lx+120,H);cx.fill();cx.fillStyle="#fff7d6";cx.beginPath();cx.arc(lx,18,8,0,6.283);cx.fill();}}
  if(L.n==="Mountain"){cx.fillStyle="rgba(255,255,255,.35)";for(let i=-1;i<8;i++){const mx=i*260-((t.cam.x*.2)%260);cx.beginPath();cx.moveTo(mx,H*.66);cx.lineTo(mx+130,H*.28);cx.lineTo(mx+260,H*.66);cx.fill();}}
  if(L.n==="City"){cx.fillStyle="rgba(40,46,80,.35)";for(let i=-1;i<12;i++){const wx=i*130-((t.cam.x*.5)%130);const h=80+((i*53+Math.floor(t.cam.x*.5/130)*37)%7)*22;cx.fillRect(wx,H*.7-h,90,h+H);}}
  }
  cx.save();cx.scale(ZS,ZS);cx.translate(-t.cam.x,-t.cam.y);
  const P=t.T.pts,i0=Math.max(0,idx(t.cam.x-40)),i1=Math.min(P.length-1,idx(t.cam.x+vw+40)+1);
  /* pits glow */
  if(L.lava)t.T.pits.forEach(p=>{if(p.x1<t.cam.x||p.x0>t.cam.x+vw)return;const gg=cx.createLinearGradient(0,p.top+40,0,p.top+130);gg.addColorStop(0,"#ffb703");gg.addColorStop(1,"#d00000");cx.fillStyle=gg;cx.fillRect(p.x0,p.top+50+Math.sin(t.time*3)*3,p.x1-p.x0,200);});
  if(L.arena){/* flat arena floor; objects are drawn on top and the track follows their tops */
    const fg=cx.createLinearGradient(0,0,0,140);fg.addColorStop(0,"#d9dee6");fg.addColorStop(1,"#8d96a3");cx.fillStyle=fg;cx.fillRect(t.cam.x-50,0,vw+100,t.cam.y+vh+80);
    cx.fillStyle="#5b6472";cx.fillRect(t.cam.x-50,0,vw+100,3);cx.fillStyle="rgba(255,255,255,.5)";for(let x=Math.floor(t.cam.x/90)*90;x<t.cam.x+vw+90;x+=90){cx.fillRect(x+((x/90)%3)*20,14+((x/90)%2)*12,36,2);}
  }else{
  cx.beginPath();cx.moveTo(P[i0][0],P[i0][1]);for(let i=i0+1;i<=i1;i++)cx.lineTo(P[i][0],P[i][1]);
  cx.lineTo(P[i1][0],t.cam.y+vh+60);cx.lineTo(P[i0][0],t.cam.y+vh+60);cx.closePath();cx.fillStyle=L.gr;cx.fill();
  cx.strokeStyle=L.top;cx.lineWidth=7;cx.lineJoin="round";cx.beginPath();cx.moveTo(P[i0][0],P[i0][1]);for(let i=i0+1;i<=i1;i++)cx.lineTo(P[i][0],P[i][1]);cx.stroke();
  cx.strokeStyle=L.dirt;cx.globalAlpha=.25;cx.lineWidth=2;for(let i=i0;i<=i1;i+=6){cx.beginPath();cx.moveTo(P[i][0],P[i][1]+16);cx.lineTo(P[i][0]+10,P[i][1]+24);cx.stroke();}cx.globalAlpha=1;}
  /* gaps (holes you must jump) */
  if(!L.lava)t.T.pits.forEach(p=>{if(p.x1<t.cam.x||p.x0>t.cam.x+vw)return;const gg=cx.createLinearGradient(0,p.top,0,p.top+110);gg.addColorStop(0,"#2b2b2b");gg.addColorStop(1,"#050505");cx.fillStyle=gg;cx.fillRect(p.x0+6,p.top+4,p.x1-p.x0-12,108);});
  /* obstacles */
  t.T.obs.forEach(o=>{if(o.x1<t.cam.x-80||o.x0>t.cam.x+vw+80)return;drawOb(o);});
  /* hint boards (like the old game's tutorial signs) */
  t.T.hints.forEach(h=>{if(h.x<t.cam.x-200||h.x>t.cam.x+vw+200)return;cx.font="800 12px Montserrat,sans-serif";const lines=h.t.split("|"),w=Math.max(...lines.map(l=>cx.measureText(l).width))+20,hh=lines.length*16+12,y=groundY(h.x)-150;
    cx.fillStyle="#333";cx.fillRect(h.x-2,y+hh,4,150-hh);cx.fillStyle="rgba(10,14,40,.85)";rr(h.x-w/2,y,w,hh,8);cx.fill();cx.strokeStyle="#ffbe0b";cx.lineWidth=2;cx.stroke();
    cx.fillStyle="#fff";cx.textAlign="center";cx.textBaseline="middle";lines.forEach((l,i)=>cx.fillText(l,h.x,y+14+i*16));});
  /* wheelie warning signs */
  t.T.signs.forEach(sx=>{if(sx<t.cam.x-60||sx>t.cam.x+vw+60)return;const sy=groundY(sx);cx.fillStyle="#5c4033";cx.fillRect(sx-3,sy-70,6,70);
    cx.save();cx.translate(sx,sy-92);cx.rotate(Math.PI/4);cx.fillStyle="#ffbe0b";cx.fillRect(-24,-24,48,48);cx.strokeStyle="#2a1d00";cx.lineWidth=3;cx.strokeRect(-24,-24,48,48);cx.restore();
    cx.fillStyle="#2a1d00";cx.textAlign="center";cx.textBaseline="middle";cx.font="900 20px Montserrat,sans-serif";cx.fillText("⤴",sx,sy-98);cx.font="900 10px Montserrat,sans-serif";cx.fillText("WHEELIE!",sx,sy-80);});
  /* gates */
  t.T.gates.forEach((gt,k)=>{if(gt.x<t.cam.x-80||gt.x>t.cam.x+vw+80)return;const gy=gt.y;
    cx.fillStyle="#333";cx.fillRect(gt.x-4,gy-120,8,120);cx.fillRect(gt.x+40,gy-120,8,120);
    const lift=gt.lift*110;cx.save();cx.translate(gt.x,gy-14-lift);
    for(let s=0;s<6;s++){cx.fillStyle=s%2?"#fff":"#e63946";cx.fillRect(-2+s*8,-10,8,20);}
    cx.restore();
    cx.fillStyle=gt.open?"#2b9348":"#ffbe0b";cx.beginPath();cx.arc(gt.x+22,gy-140,16,0,6.283);cx.fill();
    cx.fillStyle=gt.open?"#fff":"#2a1d00";cx.font="900 18px Montserrat,sans-serif";cx.textAlign="center";cx.textBaseline="middle";cx.fillText(gt.open?"✓":"?",gt.x+22,gy-139);
    cx.font="800 13px Montserrat,sans-serif";cx.fillStyle="#fff";cx.fillText("GATE "+(k+1),gt.x+22,gy-166);});
  /* finish */
  {const fx=t.T.end,fy=groundY(fx);cx.fillStyle="#222";cx.fillRect(fx-3,fy-150,6,150);for(let r=0;r<4;r++)for(let c=0;c<6;c++){cx.fillStyle=(r+c)%2?"#fff":"#111";cx.fillRect(fx+3+c*10,fy-150+r*10,10,10);}}
  drawBike();
  t.parts=t.parts.filter(p=>(p.life-=dt)>0);t.parts.forEach(p=>{p.vy+=400*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;cx.globalAlpha=p.life/.8;cx.fillStyle=p.col;cx.fillRect(p.x-3,p.y-3,6,6);});cx.globalAlpha=1;
  cx.restore();
  if(t.state==="ride"&&t.T.gates[t.gi]){const d=Math.max(0,Math.round((t.T.gates[t.gi].x-t.f.x)/10));cx.fillStyle="rgba(0,0,0,.45)";rr(10,10,150,32,10);cx.fill();cx.fillStyle="#fff";cx.font="800 15px Montserrat,sans-serif";cx.textAlign="left";cx.textBaseline="middle";cx.fillText(`🚧 Gate ${t.gi+1}: ${d} m`,22,27);}
}
/* ---------- indoor arena background (night show, crowd, neon, scaffolding) ---------- */
function arenaBG(t,L){
  const g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,"#03040c");g.addColorStop(.55,"#0b1030");g.addColorStop(1,"#121a3f");cx.fillStyle=g;cx.fillRect(0,0,W,H);
  /* crowd stands */
  const off=t.cam.x*.15;for(let row=0;row<5;row++){const y=14+row*13;for(let i=-1;i<W/9+2;i++){const wx=i*9-(off%9)+(row%2)*4,seed=Math.abs(Math.floor((i+Math.floor(off/9))*7.3+row*13))%11;
      cx.fillStyle=seed<2?"#3a3f6b":seed<4?"#5a2a3a":seed<5?"#6b5a2a":"#1b1f3d";cx.beginPath();cx.arc(wx,y,4,0,6.283);cx.fill();}}
  cx.fillStyle="#0a0d22";cx.fillRect(0,76,W,10);
  /* camera flashes */for(let i=0;i<3;i++){const fx=((i*397+Math.floor(t.time*1.3)*173)%W),fy=14+((i*29+Math.floor(t.time*1.3)*11)%52);if((Math.floor(t.time*3)+i)%5===0){cx.fillStyle="rgba(255,255,255,.9)";cx.beginPath();cx.arc(fx,fy,2.5,0,6.283);cx.fill();}}
  /* spotlights */for(let i=0;i<4;i++){const lx=((i*340-t.cam.x*.1)%1360+1360)%1360-120;const gr=cx.createRadialGradient(lx,96,2,lx,96,60);gr.addColorStop(0,"rgba(120,150,255,.6)");gr.addColorStop(1,"rgba(120,150,255,0)");cx.fillStyle=gr;cx.beginPath();cx.arc(lx,96,60,0,6.283);cx.fill();}
  /* neon sign */{const nx=((W*.55-t.cam.x*.12)%(W*1.6)+W*1.6)%(W*1.6)-W*.2;cx.save();cx.font="italic 700 34px 'Brush Script MT','Segoe Script',cursive";cx.textAlign="left";cx.textBaseline="middle";
    cx.shadowColor="#3a86ff";cx.shadowBlur=18;cx.fillStyle="#7fb2ff";cx.fillText("Twelve Tenses",nx,112);cx.shadowBlur=6;cx.fillStyle="#d6e6ff";cx.fillText("Twelve Tenses",nx,112);cx.restore();}
  /* background scaffolding and wooden posts */
  const o2=t.cam.x*.45;for(let i=-1;i<W/180+2;i++){const k=i+Math.floor(o2/180),x=i*180-(o2%180),hh=90+(Math.abs(k*37)%5)*22,base=H*.86;
    if(Math.abs(k)%3===0){cx.strokeStyle="rgba(170,40,40,.55)";cx.lineWidth=3;cx.strokeRect(x,base-hh,70,hh);for(let y=base-hh+22;y<base;y+=22){cx.beginPath();cx.moveTo(x,y);cx.lineTo(x+70,y);cx.stroke();}}
    else if(Math.abs(k)%3===1){cx.fillStyle="rgba(90,60,35,.6)";cx.fillRect(x+20,base-hh-30,16,hh+30);cx.save();cx.translate(x+28,base-hh-30);cx.rotate(-.5);cx.fillRect(-6,-8,110,14);cx.restore();}}
}
/* ---------- obstacle pictures (the ground shape is already in the track; these just paint it) ---------- */
function drawOb(o){
  const L=TR.lv;cx.save();cx.lineJoin="round";
  const clipUp=(x0,x1,y)=>{cx.beginPath();cx.rect(x0-40,y-400,x1-x0+80,400);cx.clip();};
  if(o.k==="log"){const c=(o.x1-o.x0)/2,ccx=o.x0+c,ccy=o.y-o.h+o.r;clipUp(o.x0,o.x1,o.y+2);
    cx.fillStyle="#8b5a2b";cx.beginPath();cx.arc(ccx,ccy,o.r,0,6.283);cx.fill();cx.strokeStyle="#5e3a1a";cx.lineWidth=3;cx.stroke();
    cx.fillStyle="#d9a066";cx.beginPath();cx.arc(ccx,ccy,o.r*.72,0,6.283);cx.fill();cx.strokeStyle="#b07a45";cx.lineWidth=2;
    for(let k=1;k<4;k++){cx.beginPath();cx.arc(ccx,ccy,o.r*.72*k/4,0,6.283);cx.stroke();}}
  else if(o.k==="rock"){const c=(o.x1-o.x0)/2,ccx=o.x0+c,ccy=o.y-o.h+o.r;clipUp(o.x0,o.x1,o.y+2);
    const dark=L.lava;cx.fillStyle=dark?"#3a2f2c":"#8d949c";cx.beginPath();cx.arc(ccx,ccy,o.r,0,6.283);cx.fill();
    cx.fillStyle=dark?"#4d3f3a":"#a9b0b8";cx.beginPath();cx.arc(ccx-o.r*.25,ccy-o.r*.2,o.r*.75,0,6.283);cx.fill();
    cx.strokeStyle=dark?"#ff7b00":"#6c737a";cx.lineWidth=2;cx.globalAlpha=dark?.7:1;
    cx.beginPath();cx.moveTo(ccx-o.r*.3,o.y-o.h*.9);cx.lineTo(ccx-o.r*.1,o.y-o.h*.6);cx.lineTo(ccx-o.r*.25,o.y-o.h*.35);cx.moveTo(ccx+o.r*.35,o.y-o.h*.75);cx.lineTo(ccx+o.r*.2,o.y-o.h*.45);cx.stroke();cx.globalAlpha=1;}
  else if(o.k==="tyre"){const w=(o.x1-o.x0)/o.n;clipUp(o.x0,o.x1,o.y+3);
    for(let i=0;i<o.n;i++){const ccx=o.x0+w*(i+.5),ccy=o.y+3;cx.fillStyle="#1d1d1d";cx.beginPath();cx.arc(ccx,ccy,15,0,6.283);cx.fill();
      cx.fillStyle="#555";cx.beginPath();cx.arc(ccx,ccy,6,0,6.283);cx.fill();cx.strokeStyle="#333";cx.lineWidth=2;cx.beginPath();cx.arc(ccx,ccy,11,0,6.283);cx.stroke();}}
  else if(o.k==="junk"){const y0=o.y;
    /* dark scrap behind and under the pile */
    if(!TR.lv.arena){cx.fillStyle="#3b3530";cx.beginPath();cx.moveTo(o.x0,y0);for(let u=0;u<=o.x1-o.x0;u+=4)cx.lineTo(o.x0+u,y0-o.H(u)+3);cx.lineTo(o.x1,y0);cx.closePath();cx.fill();}
    clipUp(o.x0,o.x1,y0+1);
    o.items.forEach(it=>junkPic(it,o.x0,y0));}
  else if(o.k==="ramp"){const P=TR.T.pts;o.parts.forEach(([i0,i1])=>{
      const by=Math.max(P[i0][1],P[i1][1])+2,metal=o.skin==="metal";
      cx.beginPath();cx.moveTo(P[i0][0],by);for(let i=i0;i<=i1;i++)cx.lineTo(P[i][0],P[i][1]);cx.lineTo(P[i1][0],by);cx.closePath();
      cx.fillStyle=metal?"#8a94a6":"#e0a96d";cx.fill();
      cx.save();cx.clip();cx.strokeStyle=metal?"#6b7487":"#b07a45";cx.lineWidth=3;
      for(let xx=P[i0][0]+14;xx<P[i1][0];xx+=26){cx.beginPath();cx.moveTo(xx,by);cx.lineTo(xx,by-400);cx.stroke();}
      cx.lineWidth=2;for(let xx=P[i0][0];xx<P[i1][0];xx+=52){cx.beginPath();cx.moveTo(xx,by);cx.lineTo(xx+52,by-90);cx.stroke();}cx.restore();
      /* running surface: agility colours (yellow contact zones at the ends) */
      const n=i1-i0;for(let i=i0;i<i1;i++){const f=(i-i0)/n;
        cx.strokeStyle=metal?((Math.floor((P[i][0])/18)%2)?"#ffbe0b":"#222"):(f<.18||f>.82?"#ffbe0b":(o.af?"#3a86ff":"#8b5a2b"));
        cx.lineWidth=6;cx.lineCap="butt";cx.beginPath();cx.moveTo(P[i][0],P[i][1]);cx.lineTo(P[i+1][0],P[i+1][1]);cx.stroke();}
      cx.strokeStyle=metal?"#4a5163":"#6b4423";cx.lineWidth=2;cx.beginPath();cx.moveTo(P[i0][0],by);for(let i=i0;i<=i1;i++)cx.lineTo(P[i][0],P[i][1]);cx.lineTo(P[i1][0],by);cx.stroke();});}
  else if(o.k==="up"){const w=46,top=o.y-o.h;tile(o.skin,o.x0,top,w,o.h,true);}
  else if(o.k==="box"){
    if(o.skin==="car"){carPic(o.x0,o.y,o.x1-o.x0,o.cols[0]*CRATE);}
    else o.cols.forEach((n,i)=>{const x=o.x0+i*o.cw,w=o.cw;
      if(o.skin==="barrel"){const per=Math.max(1,Math.round(w/40)),bw=w/per;for(let r=0;r<n;r++)for(let k=0;k<per;k++)barrel(x+k*bw+1,o.y-(r+1)*CRATE,bw-2,CRATE);}
      else{const per=Math.max(1,Math.round(w/38)),bw=w/per;for(let r=0;r<n;r++)for(let k=0;k<per;k++)tile(o.skin,x+k*bw,o.y-(r+1)*CRATE,bw,CRATE);}});}
  cx.restore();
}
function junkPic(it,X,Y){const[k]=it;
  if(k==="bl"){const[,x0,hb,w,h]=it,x=X+x0,y=Y-hb-h;cx.fillStyle="#7a4a24";cx.fillRect(x,y,w,h);
    for(let xx=x+2,i=0;xx<x+w-2;xx+=11,i++){cx.fillStyle=i%2?"#8d5a2e":"#9b6534";cx.fillRect(xx,y+3,9,h-3);}
    cx.strokeStyle="rgba(40,20,5,.55)";cx.lineWidth=1.5;for(let xx=x+2;xx<x+w;xx+=11){cx.beginPath();cx.moveTo(xx+3,y+8);cx.quadraticCurveTo(xx+6,y+h*.5,xx+3,y+h-6);cx.stroke();}
    cx.fillStyle="#b07a45";cx.fillRect(x-2,y,w+4,5);cx.strokeStyle="#4a2a10";cx.lineWidth=2;cx.strokeRect(x,y,w,h);return;}
  if(k==="sc"){const[,x0,hb,w,h]=it,x=X+x0,y=Y-hb-h;cx.strokeStyle="#c0392b";cx.lineWidth=4;cx.lineCap="round";
    const cols=Math.max(1,Math.round(w/60));for(let i=0;i<=cols;i++){const xx=x+3+(w-6)*i/cols;cx.beginPath();cx.moveTo(xx,y+4);cx.lineTo(xx,Y-hb);cx.stroke();}
    for(let yy=y+4+22;yy<Y-hb-4;yy+=22){cx.beginPath();cx.moveTo(x+3,yy);cx.lineTo(x+w-3,yy);cx.stroke();}
    cx.lineWidth=2;for(let i=0;i<cols;i++){const a0=x+3+(w-6)*i/cols,a1=x+3+(w-6)*(i+1)/cols;cx.beginPath();cx.moveTo(a0,y+4);cx.lineTo(a1,Y-hb);cx.stroke();}
    cx.fillStyle="#6d6f75";cx.fillRect(x-3,y,w+6,6);cx.fillStyle="#9a9ca5";cx.fillRect(x-3,y,w+6,2);return;}
  if(k==="pk"){const[,x0,h0,x1,h1]=it;cx.save();cx.lineCap="butt";cx.strokeStyle="#5e3a1a";cx.lineWidth=10;cx.beginPath();cx.moveTo(X+x0,Y-h0+5);cx.lineTo(X+x1,Y-h1+5);cx.stroke();
    cx.strokeStyle="#a8743a";cx.lineWidth=7;cx.beginPath();cx.moveTo(X+x0,Y-h0+4);cx.lineTo(X+x1,Y-h1+4);cx.stroke();cx.strokeStyle="#c9945a";cx.lineWidth=2;cx.beginPath();cx.moveTo(X+x0,Y-h0+2);cx.lineTo(X+x1,Y-h1+2);cx.stroke();cx.restore();return;}
  if(k==="lg"||k==="pp"){const[,x0,h0,x1,h1,r0]=it,r=r0||(k==="lg"?11:12),a=Math.atan2(-(h1-h0),x1-x0),nx=-Math.sin(a)*r,ny=Math.cos(a)*r;
    const ax=X+x0+nx,ay=Y-h0+ny,bx=X+x1+nx,by=Y-h1+ny;cx.save();cx.lineCap="butt";
    cx.strokeStyle=k==="lg"?"#6b4423":"#8c8f94";cx.lineWidth=2*r;cx.beginPath();cx.moveTo(ax,ay);cx.lineTo(bx,by);cx.stroke();
    cx.strokeStyle=k==="lg"?"#8b5a2b":"#a9adb3";cx.lineWidth=r;cx.beginPath();cx.moveTo(ax-nx*.35,ay-ny*.35);cx.lineTo(bx-nx*.35,by-ny*.35);cx.stroke();
    if(k==="lg"){cx.strokeStyle="rgba(40,20,5,.5)";cx.lineWidth=1.5;const L=Math.hypot(bx-ax,by-ay);for(let d=10;d<L-6;d+=17){const px=ax+(bx-ax)*d/L,py=ay+(by-ay)*d/L;cx.beginPath();cx.moveTo(px-nx*.8,py-ny*.8);cx.lineTo(px+(bx-ax)/L*9-nx*.2,py+(by-ay)/L*9-ny*.2);cx.stroke();}}
    [[ax,ay],[bx,by]].forEach(([ex,ey],i)=>{cx.fillStyle=k==="lg"?"#d9a066":"#c4c7cc";cx.beginPath();cx.ellipse(ex,ey,r*.45,r,a,0,6.283);cx.fill();cx.strokeStyle=k==="lg"?"#8b5a2b":"#7a7d82";cx.lineWidth=1.5;cx.beginPath();cx.ellipse(ex,ey,r*.25,r*.55,a,0,6.283);cx.stroke();});
    cx.restore();return;}
  if(k==="tt"){const[,x0,hb,n]=it;for(let i=0;i<n;i++){const x=X+x0,y=Y-hb-(i+1)*30;cx.fillStyle="#151515";rr(x,y,96,30,12);cx.fill();
      cx.fillStyle="#2a2a2a";for(let tx=x+6;tx<x+90;tx+=9){cx.beginPath();cx.moveTo(tx,y+3);cx.lineTo(tx+5,y+3);cx.lineTo(tx+2,y+11);cx.closePath();cx.fill();cx.beginPath();cx.moveTo(tx,y+27);cx.lineTo(tx+5,y+27);cx.lineTo(tx+2,y+19);cx.closePath();cx.fill();}
      cx.fillStyle="#3b3b3b";cx.fillRect(x+10,y+13,76,4);}return;}
  if(k==="br"){const[,x0,hb,r]=it,ccx=X+x0+r,ccy=Y-hb-r;cx.fillStyle="#5c3a1e";cx.beginPath();cx.arc(ccx,ccy,r,0,6.283);cx.fill();
    cx.fillStyle="#8b5a2b";cx.beginPath();cx.arc(ccx,ccy,r*.78,0,6.283);cx.fill();cx.strokeStyle="#e9c46a";cx.lineWidth=3;cx.beginPath();cx.arc(ccx,ccy,r-2,0,6.283);cx.stroke();
    cx.strokeStyle="#5c3a1e";cx.lineWidth=1.5;for(let a=0;a<3.14;a+=.8){cx.beginPath();cx.moveTo(ccx+Math.cos(a)*r*.75,ccy+Math.sin(a)*r*.75);cx.lineTo(ccx-Math.cos(a)*r*.75,ccy-Math.sin(a)*r*.75);cx.stroke();}return;}
  if(k==="car"){const[,x0,hb,col,flip]=it,bx=X+x0,by=Y-hb,P=u=>flip?bx+124-u:bx+u;
    cx.fillStyle=col;cx.beginPath();CARP.forEach(([u,v],i)=>{i?cx.lineTo(P(u),by-v):cx.moveTo(P(u),by-v);});cx.closePath();cx.fill();
    cx.strokeStyle="rgba(0,0,0,.45)";cx.lineWidth=2;cx.stroke();
    /* rust patches and dents */cx.fillStyle="rgba(120,60,20,.45)";cx.beginPath();cx.ellipse(P(60),by-14,14,6,0,0,6.283);cx.fill();cx.beginPath();cx.ellipse(P(110),by-18,6,4,0,0,6.283);cx.fill();
    /* windows */cx.fillStyle="#9fb7c9";cx.beginPath();cx.moveTo(P(34),by-31);cx.lineTo(P(46),by-43);cx.lineTo(P(76),by-43);cx.lineTo(P(91),by-31);cx.closePath();cx.fill();
    cx.strokeStyle=col;cx.lineWidth=4;cx.beginPath();cx.moveTo(P(61),by-44);cx.lineTo(P(61),by-30);cx.stroke();
    cx.strokeStyle="rgba(255,255,255,.6)";cx.lineWidth=1.5;cx.beginPath();cx.moveTo(P(70),by-40);cx.lineTo(P(80),by-33);cx.moveTo(P(73),by-42);cx.lineTo(P(76),by-38);cx.stroke();
    cx.strokeStyle="rgba(0,0,0,.3)";cx.lineWidth=2;cx.beginPath();cx.moveTo(P(4),by-16);cx.lineTo(P(120),by-16);cx.moveTo(P(62),by-28);cx.lineTo(P(62),by-6);cx.stroke();
    /* flat wheels */[24,100].forEach(u=>{cx.fillStyle="#1d1d1d";cx.beginPath();cx.ellipse(P(u),by-9,12,10,0,0,6.283);cx.fill();cx.fillStyle="#6d6d6d";cx.beginPath();cx.arc(P(u),by-9,4,0,6.283);cx.fill();});}
  else if(k==="ty"){const[,x0,hb,r,sk]=it,ccx=X+x0+r,ccy=Y-hb-r+sk;cx.fillStyle="#1d1d1d";cx.beginPath();cx.arc(ccx,ccy,r,0,6.283);cx.fill();
    if(r>24){cx.fillStyle="#111";for(let a=0;a<6.28;a+=.32){cx.save();cx.translate(ccx+Math.cos(a)*(r-3),ccy+Math.sin(a)*(r-3));cx.rotate(a);cx.fillRect(-3,-5,7,10);cx.restore();}
      cx.strokeStyle="#333";cx.lineWidth=2;cx.beginPath();cx.arc(ccx,ccy,r*.72,0,6.283);cx.stroke();}
    cx.strokeStyle="#3a3a3a";cx.lineWidth=3;for(let a=0;a<6.28;a+=.45){cx.beginPath();cx.moveTo(ccx+Math.cos(a)*(r-1),ccy+Math.sin(a)*(r-1));cx.lineTo(ccx+Math.cos(a)*(r-5),ccy+Math.sin(a)*(r-5));cx.stroke();}
    cx.fillStyle="#555";cx.beginPath();cx.arc(ccx,ccy,r*.45,0,6.283);cx.fill();cx.fillStyle="#2b2b2b";cx.beginPath();cx.arc(ccx,ccy,r*.2,0,6.283);cx.fill();}
  else if(k==="ts"){const[,x0,hb,n]=it;for(let i=0;i<n;i++){const y=Y-hb-(i+1)*14;cx.fillStyle="#1d1d1d";rr(X+x0,y,44,14,6);cx.fill();cx.fillStyle="#3a3a3a";cx.fillRect(X+x0+6,y+5,32,4);}}
  else if(k==="dr"&&TR.lv.arena){const[,x0,hb]=it,x=X+x0,y=Y-hb-40;cx.fillStyle="#6b4423";rr(x,y,30,40,5);cx.fill();
    for(let i=0;i<4;i++){cx.fillStyle=i%2?"#8b5a2b":"#7a4b26";cx.fillRect(x+2+i*6.5,y+2,6,36);}
    cx.fillStyle="#e9c46a";cx.fillRect(x,y+7,30,4);cx.fillRect(x,y+29,30,4);cx.fillStyle="#3d2a14";cx.fillRect(x,y+18,30,3);cx.fillStyle="#a07040";cx.fillRect(x+1,y,28,3);}
  else if(k==="dr"){const[,x0,hb]=it,c=["#c0392b","#2980b9","#27ae60","#f39c12"][Math.abs(Math.round((X+x0+hb)/31))%4],x=X+x0,y=Y-hb-40;
    cx.fillStyle=c;rr(x,y,30,40,4);cx.fill();cx.strokeStyle="rgba(0,0,0,.4)";cx.lineWidth=2;cx.stroke();cx.fillStyle="rgba(0,0,0,.25)";cx.fillRect(x,y+12,30,3);cx.fillRect(x,y+26,30,3);
    cx.fillStyle="rgba(120,60,20,.5)";cx.fillRect(x+4,y+30,10,6);cx.fillStyle="rgba(255,255,255,.3)";cx.fillRect(x+5,y+3,4,34);}
  else if(k==="pl"){const[,x0,h0,x1,h1]=it;cx.strokeStyle="#8b5a2b";cx.lineWidth=7;cx.lineCap="round";cx.beginPath();cx.moveTo(X+x0,Y-h0-2);cx.lineTo(X+x1,Y-h1-2);cx.stroke();
    cx.strokeStyle="#c68642";cx.lineWidth=3;cx.beginPath();cx.moveTo(X+x0,Y-h0-3);cx.lineTo(X+x1,Y-h1-3);cx.stroke();}
  else if(k==="rk"){const[,x0,hb,w,h]=it;cx.fillStyle="#7f868d";cx.beginPath();cx.ellipse(X+x0+w/2,Y-hb,w/2,h,0,Math.PI,0);cx.fill();cx.fillStyle="#9aa1a8";cx.beginPath();cx.ellipse(X+x0+w*.42,Y-hb-h*.15,w*.32,h*.7,0,Math.PI,0);cx.fill();}
}
function tile(skin,x,y,w,h,wall){
  if(skin==="crate"){cx.fillStyle="#c68642";cx.fillRect(x,y,w,h);cx.strokeStyle="#7a4b1e";cx.lineWidth=3;cx.strokeRect(x+1.5,y+1.5,w-3,h-3);
    cx.lineWidth=2.5;cx.beginPath();cx.moveTo(x+3,y+3);cx.lineTo(x+w-3,y+h-3);cx.moveTo(x+w-3,y+3);cx.lineTo(x+3,y+h-3);cx.stroke();}
  else if(skin==="ice"){cx.fillStyle="#bfe3ff";cx.fillRect(x,y,w,h);cx.strokeStyle="#7fb6e0";cx.lineWidth=2;cx.strokeRect(x+1,y+1,w-2,h-2);
    cx.fillStyle="rgba(255,255,255,.7)";cx.fillRect(x+4,y+4,w*.35,3);cx.fillRect(x+4,y+9,3,h*.4);}
  else if(skin==="rock"){const dark=TR.lv.lava;cx.fillStyle=dark?"#3a2f2c":"#8d949c";cx.fillRect(x,y,w,h);cx.strokeStyle=dark?"#1f1513":"#6c737a";cx.lineWidth=2;
    for(let yy=y+10;yy<y+h;yy+=14){cx.beginPath();cx.moveTo(x,yy);cx.lineTo(x+w*.4,yy+4);cx.lineTo(x+w,yy-2);cx.stroke();}
    cx.fillStyle=dark?"#4d3f3a":"#a9b0b8";cx.fillRect(x,y,w,4);}
  else{/* block / brick */cx.fillStyle="#9a9ca5";cx.fillRect(x,y,w,h);cx.strokeStyle="#6d707a";cx.lineWidth=2;cx.strokeRect(x+1,y+1,w-2,h-2);
    for(let yy=y+15,r=0;yy<y+h;yy+=15,r++){cx.beginPath();cx.moveTo(x,yy);cx.lineTo(x+w,yy);cx.stroke();}
    for(let yy=y,r=0;yy<y+h;yy+=15,r++){const off=r%2?w/2:w/4;cx.beginPath();cx.moveTo(x+off,yy);cx.lineTo(x+off,Math.min(y+h,yy+15));cx.stroke();}}
}
function barrel(x,y,w,h){const cols=["#e63946","#3a86ff","#f4a261","#2a9d8f"],c=cols[Math.abs(Math.round(x/40))%4];
  cx.fillStyle=c;rr(x,y+1,w,h-2,6);cx.fill();cx.strokeStyle="rgba(0,0,0,.35)";cx.lineWidth=2;cx.stroke();
  cx.fillStyle="rgba(0,0,0,.25)";cx.fillRect(x,y+h*.3,w,3);cx.fillRect(x,y+h*.65,w,3);cx.fillStyle="rgba(255,255,255,.3)";cx.fillRect(x+w*.18,y+4,4,h-8);}
function carPic(x,gy,w,h){const cols=["#e63946","#3a86ff","#ffbe0b","#06d6a0"],c=cols[Math.abs(Math.round(x/97))%4],y=gy-h;
  cx.fillStyle=c;rr(x,y,w,h,8);cx.fill();cx.strokeStyle="rgba(0,0,0,.35)";cx.lineWidth=2;cx.stroke();
  /* windows */cx.fillStyle="#cfe8ff";const wh=Math.min(16,h*.32);rr(x+w*.12,y+5,w*.32,wh,4);cx.fill();rr(x+w*.52,y+5,w*.32,wh,4);cx.fill();
  cx.fillStyle="rgba(0,0,0,.2)";cx.fillRect(x+4,y+h*.62,w-8,3);
  /* lights */cx.fillStyle="#fff3b0";cx.fillRect(x+w-6,y+h*.45,5,7);cx.fillStyle="#ff4d4d";cx.fillRect(x+1,y+h*.45,5,7);
  /* squashed wheels */[x+w*.22,x+w*.78].forEach(wx=>{cx.fillStyle="#1d1d1d";cx.beginPath();cx.arc(wx,gy-2,11,Math.PI,0);cx.fill();cx.fillStyle="#777";cx.beginPath();cx.arc(wx,gy-2,4,Math.PI,0);cx.fill();});}
function rr(x,y,w,h,r){cx.beginPath();cx.moveTo(x+r,y);cx.arcTo(x+w,y,x+w,y+h,r);cx.arcTo(x+w,y+h,x,y+h,r);cx.arcTo(x,y+h,x,y,r);cx.arcTo(x,y,x+w,y,r);cx.closePath();}
function drawBike(){
  const t=TR,r=t.r,f=t.f,h=t.h,a=Math.atan2(f.y-r.y,f.x-r.x),c=Math.cos(a),s=Math.sin(a);
  const at=(u,v)=>[r.x+c*u-s*v,r.y+s*u+c*v];/* u along bike, v down */
  [[r,0],[f,1]].forEach(([p,i])=>{cx.fillStyle="#1d1d1d";cx.beginPath();cx.arc(p.x,p.y,R,0,6.283);cx.fill();cx.fillStyle="#9aa0a6";cx.beginPath();cx.arc(p.x,p.y,R-6,0,6.283);cx.fill();
    cx.strokeStyle="#333";cx.lineWidth=2;for(let k=0;k<3;k++){const q=t.rot[i]+k*2.094;cx.beginPath();cx.moveTo(p.x+Math.cos(q)*(R-6),p.y+Math.sin(q)*(R-6));cx.lineTo(p.x-Math.cos(q)*(R-6),p.y-Math.sin(q)*(R-6));cx.stroke();}});
  const seat=at(WB*.36,-28),tank=at(WB*.62,-30),bar=at(WB*.8,-42),eng=at(WB*.45,-12);
  cx.lineCap="round";cx.lineJoin="round";
  cx.strokeStyle="#e63946";cx.lineWidth=7;cx.beginPath();cx.moveTo(r.x,r.y);cx.lineTo(eng[0],eng[1]);cx.lineTo(f.x,f.y);cx.stroke();
  cx.beginPath();cx.moveTo(r.x,r.y);cx.lineTo(seat[0],seat[1]);cx.lineTo(tank[0],tank[1]);cx.lineTo(bar[0],bar[1]);cx.lineTo(f.x,f.y);cx.stroke();
  cx.fillStyle="#222";cx.beginPath();cx.arc(eng[0],eng[1],8,0,6.283);cx.fill();
  /* rider */
  const hip=at(WB*.4,-36),knee=at(WB*.62,-22),hand=bar;
  cx.strokeStyle="#264653";cx.lineWidth=8;cx.beginPath();cx.moveTo(hip[0],hip[1]);cx.lineTo(knee[0],knee[1]);cx.lineTo(at(WB*.55,-6)[0],at(WB*.55,-6)[1]);cx.stroke();
  cx.strokeStyle="#2a9d8f";cx.lineWidth=10;cx.beginPath();cx.moveTo(hip[0],hip[1]);cx.lineTo(h.x,h.y+12);cx.stroke();
  cx.strokeStyle="#2a9d8f";cx.lineWidth=6;cx.beginPath();cx.moveTo((hip[0]+h.x)/2+ (h.x-hip[0])*.25,(hip[1]+h.y)/2+(h.y-hip[1])*.25);cx.lineTo(hand[0],hand[1]);cx.stroke();
  cx.fillStyle="#ffbe0b";cx.beginPath();cx.arc(h.x,h.y,12,0,6.283);cx.fill();cx.fillStyle="#1d3557";cx.beginPath();cx.arc(h.x+Math.cos(a)*4,h.y+Math.sin(a)*4-1,6,-.6+a,1.2+a);cx.lineTo(h.x,h.y);cx.fill();
}

/* ---------- input ---------- */
const KM={ArrowUp:"gas",w:"gas",W:"gas",ArrowDown:"brake",s:"brake",S:"brake",ArrowLeft:"back",a:"back",A:"back",ArrowRight:"fwd",d:"fwd",D:"fwd"};
const busy=e=>e.target.tagName==="INPUT"||e.target.tagName==="TEXTAREA"||modalOpen()||!$("page").classList.contains("hidden");
document.addEventListener("keydown",e=>{
  if(!TR||CUR!=="ar-game"||busy(e))return;
  if(e.key==="p"||e.key==="P"||e.key==="Escape"){e.preventDefault();pause(!TR.paused);return;}
  if(TR.state==="gate"){if(/^[1-4]$/.test(e.key))answer(+e.key-1);return;}
  if(TR.state!=="ride")return;
  if((e.key==="r"||e.key==="R")&&!TR.crashed){TR.faults++;respawn();hud();return;}
  const k=KM[e.key];if(k){e.preventDefault();TR.keys[k]=true;}
});
document.addEventListener("keyup",e=>{if(!TR)return;const k=KM[e.key];if(k)TR.keys[k]=false;});
document.querySelectorAll("#ar-pad [data-d]").forEach(b=>{const m={gas:"gas",brake:"brake",up:"gas",down:"brake",left:"back",right:"fwd"}[b.dataset.d];if(!m)return;
  b.addEventListener("pointerdown",e=>{if(!TR||TR.state!=="ride")return;e.preventDefault();TR.keys[m]=true;});
  ["pointerup","pointerleave","pointercancel"].forEach(ev=>b.addEventListener(ev,()=>{if(TR)TR.keys[m]=false;}));});
function pause(p){if(!TR||TR.state==="menu"||TR.state==="end")return;TR.paused=p;$("ar-pause").textContent=p?"▶ Resume":"⏸ Pause";
  const m=$("ar-msg");m.classList.toggle("hidden",!p);m.innerHTML=p?`<b>⏸ Paused</b><button class="btn gold big" id="tr-res">▶ Resume</button>`:"";if(p)$("tr-res").onclick=()=>pause(false);}
$("ar-pause").addEventListener("click",()=>{if(TR)pause(!TR.paused);});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&TR&&CUR==="ar-game"&&TR.state==="ride")pause(true);});
})();
