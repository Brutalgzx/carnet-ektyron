/* Fiche exercice « bio-scan » (style tableau de bord) : corps en verre qui tourne, muscles ciblés en orange avec étiquettes,
   cadre CIBLE, panneau des muscles, compteur de répétitions, coach qui écrit, bouton « Voir l'erreur ».
   S'ouvre par-dessus l'écran depuis le bouton « ◉ Bio-scan » sous chaque animation 3D (data-bio). Moteur : atlas3d/atlas3d.js (A3D_ENGINE.hud). */
(function(){
const NOM={"biceps-brachial":"Biceps","biceps-femoral":"Biceps fémoral",brachial:"Brachial","brachio-radial":"Brachio-radial","deltoide-anterieur":"Deltoïde ant.","deltoide-moyen":"Deltoïde moyen","deltoide-posterieur":"Deltoïde post.","dentele-anterieur":"Dentelé ant.","droit-femoral":"Droit fémoral","erecteurs-rachis":"Lombaires",fibulaires:"Fibulaires",gastrocnemien:"Gastrocnémien","grand-adducteur":"Adducteurs","grand-fessier":"Grand fessier","grand-pectoral":"Grand pectoral","grand-rond":"Grand rond","ilio-psoas":"Psoas","infra-epineux":"Infra-épineux","moyen-fessier":"Moyen fessier","oblique-externe":"Obliques","petit-pectoral":"Petit pectoral","petit-rond":"Petit rond",rhomboides:"Rhomboïdes",sartorius:"Sartorius","semi-membraneux":"Semi-membraneux","semi-tendineux":"Semi-tendineux",soleaire:"Soléaire","sterno-cleido-mastoidien":"Cou (SCM)",subscapulaire:"Subscapulaire","supra-epineux":"Supra-épineux","tenseur-fascia-lata":"Tenseur fascia lata","tibial-anterieur":"Tibial ant.",trapeze:"Trapèzes","triceps-brachial":"Triceps","vaste-intermediaire":"Vaste interm.","vaste-lateral":"Vaste latéral","vaste-medial":"Vaste médial","grand-dorsal":"Grand dorsal","grand-droit":"Grand droit (abdos)"};
const PROP={bench:"banc",barbell:"barre",dumbbells:"haltères",dumbbell:"haltère",pullupBar:"barre fixe",parallelBars:"barres parallèles",seat:"siège",backrest:"dossier",legPad:"boudin",latBar:"barre de tirage",handles:"poignées",mat:"tapis",rack:"rack",kettlebell:"kettlebell",sled:"chariot"};
const ROLE_TXT={principal:"moteur",secondaire:"aide",stabilisateur:"stabilise"};
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const cap=s=>{s=String(s||"").trim();return s?s[0].toUpperCase()+s.slice(1):s};
const dot=s=>{s=cap(s);return s&&!/[.!?…]$/.test(s)?s+".":s};

const CSS=`
.bs-ov{position:fixed;inset:0;z-index:9999;overflow-y:auto;-webkit-overflow-scrolling:touch;background:#0A0A0B}
.bs-in{margin:0 0 6px;text-align:left}.bs-in .btns{display:flex;gap:8px}.bs-in .btns .errb{width:auto;flex:2}.bs-in .btns .errb+.errb{flex:1}
.bs{color:#F2F4F8;font:15px/1.4 -apple-system,BlinkMacSystemFont,system-ui,sans-serif;--cy:#3FE0D0;--cyd:rgba(63,224,208,.35);--acc:#FF7A1A;--acc2:#FFAA66;--muted:#A1A1A6;--bad:#FF4D4D}
.bs *{box-sizing:border-box}
.bs .app{max-width:440px;margin:0 auto;padding:calc(env(safe-area-inset-top) + 14px) 14px 40px}
.bs .top{display:flex;align-items:flex-start;gap:10px}.bs .top>div{flex:1;min-width:0}
.bs .x{flex:none;width:38px;height:38px;border-radius:50%;border:1px solid var(--cyd);background:rgba(18,18,20,.8);color:var(--cy);font:700 16px system-ui;cursor:pointer}
.bs .eyebrow{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
.bs h1{font-size:24px;font-weight:800;letter-spacing:-.02em;margin:2px 0;line-height:1.15}
.bs .sub{color:var(--muted);font-size:14px;margin-bottom:12px}
.bs .mono{font-family:ui-monospace,"SF Mono",Menlo,monospace;letter-spacing:.07em;text-transform:uppercase}
.bs .scr{position:relative;height:540px;border-radius:22px;overflow:hidden;border:1px solid rgba(63,224,208,.28);background:radial-gradient(90% 70% at 50% 48%,#2a1608 0%,#140d09 45%,#0A0A0B 100%)}
.bs .scr.ko{border-color:rgba(255,77,77,.6)}
.bs .scr:before{content:"";position:absolute;inset:0;pointer-events:none;z-index:1;background:repeating-linear-gradient(0deg,rgba(63,224,208,.035) 0 1px,transparent 1px 3px)}
.bs .scan{position:absolute;left:0;right:0;height:80px;top:-80px;z-index:2;pointer-events:none;background:linear-gradient(180deg,transparent,rgba(63,224,208,.06) 60%,rgba(63,224,208,.28) 97%,transparent);animation:bsscan 5s linear infinite}
@keyframes bsscan{to{top:100%}}
.bs .beam{position:absolute;top:150px;bottom:70px;width:2px;z-index:2;pointer-events:none;background:linear-gradient(180deg,transparent,rgba(63,224,208,.8),transparent);box-shadow:0 0 12px #FF7A1A;opacity:.7;animation:bsbeam 7s ease-in-out infinite}
.bs .beam.b2{animation-delay:-3.5s;opacity:.45}
@keyframes bsbeam{0%,100%{left:30%}50%{left:70%}}
.bs .gl{position:absolute;left:0;right:0;top:96px;bottom:64px;z-index:3}
.bs .ov{position:absolute;inset:0;z-index:4;pointer-events:none;width:100%;height:100%}
.bs .pan{position:absolute;z-index:5;top:10px;border:1px solid var(--cyd);background:rgba(18,18,20,.72);border-radius:10px;padding:7px 8px;font-size:8.5px;line-height:1.35;color:var(--cy)}
.bs .pan.l{left:10px;width:158px}.bs .pan.r{right:10px;width:132px;text-align:right}
.bs .pan h4{font-size:8.5px;font-weight:700;color:#7ff5ea;margin:0 0 3px;display:flex;justify-content:space-between;gap:6px}
.bs .pan.r h4{justify-content:flex-end}
.bs .dotc{color:var(--acc)}
.bs .row{display:grid;grid-template-columns:1fr 34px 26px;gap:4px;align-items:center;margin-top:3px;color:#F2F4F8}
.bs .row .b{height:4px;background:rgba(63,224,208,.15);border-radius:3px;overflow:hidden}
.bs .row .b i{display:block;height:100%;background:var(--acc);box-shadow:0 0 6px var(--acc)}
.bs .row .v{text-align:right;color:#fff}
.bs .row.rk{color:#FF8A8A}.bs .row.rk .b i{background:var(--bad);box-shadow:0 0 6px var(--bad)}
.bs .bigrep{font:800 30px/1 ui-monospace,Menlo,monospace;color:#fff;margin:2px 0}.bs .bigrep b{color:var(--acc)}
.bs .ph{display:inline-block;padding:1px 5px;border-radius:4px;background:rgba(255,122,26,.16);color:#FFB070}
.bs .ph.exc{background:rgba(63,224,208,.16);color:#7ff5ea}.bs .ph.ko{background:rgba(255,77,77,.2);color:#FF8A8A}
.bs .ang{font:700 15px ui-monospace,Menlo,monospace;color:#fff}
.bs .tick{position:absolute;z-index:5;left:10px;right:10px;bottom:24px;font-size:11.5px;line-height:1.35;color:#F2F4F8;min-height:31px}
.bs .tick b{color:var(--cy);font-family:ui-monospace,Menlo,monospace;letter-spacing:.06em}
.bs .tick.ko b{color:var(--bad)}
.bs .tick:before{content:"";position:absolute;left:-10px;right:-10px;top:-6px;border-top:1px dashed var(--cyd)}
.bs .caret{display:inline-block;width:6px;height:12px;background:var(--acc);vertical-align:-1px;margin-left:2px;animation:bsbl 1s steps(2) infinite}
@keyframes bsbl{50%{opacity:0}}
.bs .cred{position:absolute;z-index:5;left:0;right:0;bottom:6px;text-align:center;font-size:8px;color:rgba(63,224,208,.55)}
.bs .ctl{position:absolute;z-index:6;right:10px;bottom:76px;display:flex;flex-direction:column;gap:6px}
.bs .ctl button{width:34px;height:34px;border-radius:50%;border:1px solid var(--cyd);background:rgba(18,18,20,.75);color:var(--cy);font:700 11px system-ui;cursor:pointer}
.bs .warn{position:absolute;z-index:6;left:50%;top:116px;transform:translateX(-50%);display:none;padding:4px 10px;border-radius:8px;border:1px solid var(--bad);background:rgba(40,8,8,.85);color:#FF8A8A;font-size:10px;font-weight:700;white-space:nowrap;max-width:92%;overflow:hidden;text-overflow:ellipsis}
.bs .scr.ko .warn{display:block}
.bs .load{position:absolute;inset:0;z-index:3;display:grid;place-items:center;color:var(--cy);font-size:11px}
.bs .errb{display:block;width:100%;margin-top:10px;border:1px solid var(--cyd);border-radius:14px;padding:12px;background:rgba(63,224,208,.07);color:var(--cy);font:700 13px ui-monospace,Menlo,monospace;letter-spacing:.06em;text-transform:uppercase;cursor:pointer}
.bs .errb.on{border-color:var(--bad);background:rgba(255,77,77,.1);color:#FF8A8A}
.bs .card{background:rgba(255,255,255,.065);border:1px solid rgba(255,255,255,.10);border-radius:22px;padding:14px;margin-top:12px}
.bs .card h3{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin:0 0 10px}
.bs .mus{display:grid;grid-template-columns:1.2fr 2fr 40px;gap:9px 10px;align-items:center;font-size:13.5px}
.bs .bar{height:8px;border-radius:9px;background:rgba(255,255,255,.08);overflow:hidden}
.bs .bar i{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#E85D00,#FFAA66)}
.bs .pct{text-align:right;color:var(--muted);font-variant-numeric:tabular-nums}
.bs .role{font-size:11px;color:var(--muted)}
.bs .grid4{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.bs .kv{background:rgba(255,255,255,.04);border-radius:14px;padding:10px}.bs .kv b{display:block;font-size:14.5px}.bs .kv span{font-size:11.5px;color:var(--muted)}
.bs ul.l{list-style:none;display:flex;flex-direction:column;gap:9px;font-size:14px;margin:0;padding:0}
.bs ul.l li{display:flex;gap:10px}
.bs ul.l li:before{flex:none;width:20px;height:20px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:800}
.bs ul.ok li:before{content:"✓";background:rgba(61,220,151,.15);color:#3DDC97}
.bs ul.ko li:before{content:"✕";background:rgba(255,107,107,.15);color:#FF6B6B}
.bs .steps{counter-reset:s;list-style:none;display:flex;flex-direction:column;gap:10px;font-size:14px;margin:0;padding:0}
.bs .steps li{display:flex;gap:10px}.bs .steps li:before{counter-increment:s;content:counter(s);flex:none;width:22px;height:22px;border-radius:50%;background:rgba(255,122,26,.18);color:var(--acc2);display:grid;place-items:center;font-weight:800;font-size:12px}
.bs p.why{font-size:14px;color:#d8dbe2;margin:0}
.anim-bio{border:1px solid rgba(63,224,208,.45);background:rgba(63,224,208,.08);color:#3FE0D0;border-radius:999px;padding:3px 9px;font:700 10.5px ui-monospace,Menlo,monospace;letter-spacing:.06em;text-transform:uppercase;cursor:pointer}
`;
let styled=false;const style=()=>{if(styled)return;styled=true;const s=document.createElement("style");s.textContent=CSS;document.head.appendChild(s)};

/* Part du travail (pédagogique) selon le rôle et le rang dans le rôle. */
function musclesOf(info){
 const P=[100,85,75],S=[60,50,42,36],T=[30,25,22,20,18];const out=[];
 info.primary.forEach((m,i)=>out.push([m,"principal",P[i]??70]));
 info.secondary.forEach((m,i)=>{if(!out.some(o=>o[0]===m))out.push([m,"secondaire",S[i]??32])});
 info.stabilizers.forEach((m,i)=>{if(!out.some(o=>o[0]===m))out.push([m,"stabilisateur",T[i]??15])});
 return out.map(([id,r,p])=>({id,r,p,n:NOM[id]||id}));
}
const sentences=t=>{const a=String(t||"").split(/(?<=[.;!?])\s+/).map(s=>s.replace(/[;.]$/,"").trim()).filter(Boolean);
 return a.length>1?a:String(t||"").split(/,\s+/).map(s=>s.trim()).filter(Boolean)};

/* Écran bio-scan (le tableau de bord de la démo) : utilisé dans chaque carte d'exercice ET dans la fiche complète. */
const SCR=`<div class="scr" data-k="scr"><div class="scan"></div><div class="beam"></div><div class="beam b2"></div>
  <div class="load mono" data-k="load">◐ Initialisation du bio-scan…</div><div class="gl" data-k="gl"></div><svg class="ov" data-k="ov"></svg>
  <div class="pan l mono"><h4><span><span class="dotc">◉</span> Bio-scan · séance</span><span data-k="clk">00:00</span></h4><div style="opacity:.75">Muscles sollicités</div><div data-k="rows"></div></div>
  <div class="pan r mono"><h4><span class="ph" data-k="ph">Concentrique</span></h4><div data-k="mv"></div><div class="bigrep" data-k="big"><b data-k="rep">01</b>/12</div><div>Série <span data-k="set">1</span>/3</div><div style="margin-top:4px">Effort <span class="ang" data-k="eff">0%</span></div></div>
  <div class="warn mono" data-k="warn"></div>
  <div class="ctl"><button data-k="pp" aria-label="Pause">❚❚</button><button data-k="sp">1×</button></div>
  <div class="tick" data-k="tick"><b data-k="tag">COACH •</b> <span data-k="say"></span><span class="caret"></span></div>
  <div class="cred">Anatomie : BodyParts3D © DBCLS, CC BY 4.0 (modifié)</div></div>`;
const gearOf=info=>info.machine||info.props.map(p=>PROP[p]).filter(Boolean).filter((v,i,a)=>a.indexOf(v)===i).join(", ")||"Poids du corps";

/** Monte l'écran dans host (qui contient SCR et un bouton data-k="err"). Renvoie {stop, active, ctx}. */
function screen(host,at,tkey,E){
 const $=k=>host.querySelector(`[data-k="${k}"]`);
 const st={typing:0,eng:null};
 const info=E.info(at);if(!info){$("load").textContent="Fiche indisponible";return null}
 const M=musclesOf(info),roles=Object.fromEntries(M.map(m=>[m.id,m.r]));
 const prim=M.filter(m=>m.r==="principal");
 const risk=(info.fault.risk.length?info.fault.risk:prim.map(m=>m.id));
 const LBL=M.slice(0,6).map(m=>m.id);for(const r of risk)if(!LBL.includes(r))LBL.push(r);
 const iso=!info.concentric,gear=gearOf(info),tempo=typeof tempoOf==="function"&&tkey?tempoOf(tkey):"";
 const steps=sentences(info.start),rep=[info.execution,info.amplitude].filter(Boolean);
 $("mv").textContent=(info.movement||"").replace("jambes-","jambes · ");
 if(iso)$("big").innerHTML=`<b data-k="rep">00</b>s`;
 $("rows").innerHTML=M.slice(0,7).map(m=>`<div class="row" data-m="${m.id}"><span>${esc(m.n)}</span><span class="b"><i style="width:${m.p}%"></i></span><span class="v">${m.p}%</span></div>`).join("");
 /* Coach : pourquoi, mise en place, réglages, repères, erreurs — tapés lettre par lettre. */
 const Q=[["POURQUOI",dot(info.description)],...steps.map(s=>["MISE EN PLACE",dot(s)]),["RÉGLAGES",`${cap(gear)}${tempo?" · "+tempo:""}.`],
  ...rep.map(s=>["REPÈRE",dot(s)]),...(info.conText?[["EFFORT",dot(info.conText)]]:[]),...(info.eccentric?[["RETOUR",dot(info.eccentric)]]:[]),
  ["RESPIRATION",dot(info.breathing)],...info.mistakes.map(s=>["ERREUR",dot(s)])];
 let qi=0;const say=(tag,s)=>{clearInterval(st.typing);$("tag").textContent=`COACH • ${tag}`;const o=$("say");o.textContent="";let i=0;st.typing=setInterval(()=>{o.textContent=s.slice(0,++i);if(i>=s.length)clearInterval(st.typing)},18)};
 const next=()=>{const [t,s]=Q[qi%Q.length];qi++;say(t,s)};next();
 /* Étiquettes reliées aux muscles + cadre CIBLE */
 const ov=$("ov"),NS="http://www.w3.org/2000/svg",L={};
 for(const mid of LBL){const g=document.createElementNS(NS,"g");
  g.innerHTML=`<polyline fill="none" stroke="#3FE0D0" stroke-opacity=".85" stroke-width="1"/><circle r="2.6" fill="#FF7A1A"/><circle r="6" fill="none" stroke="#3FE0D0" stroke-opacity=".5"/><text font-family="ui-monospace,Menlo,monospace" font-size="9" font-weight="700" letter-spacing=".07em" fill="#FFB070">${esc((NOM[mid]||mid).toUpperCase())}</text>`;
  g.style.opacity=0;ov.appendChild(g);L[mid]={g,pl:g.children[0],d:g.children[1],d2:g.children[2],tx:g.children[3]}}
 const cib=document.createElementNS(NS,"g");cib.setAttribute("fill","none");cib.setAttribute("stroke-width","1.6");
 cib.innerHTML=[[-1,-1],[1,-1],[-1,1],[1,1]].map(([x,y])=>`<path d="M${x*22},${y*12} L${x*22},${y*22} L${x*12},${y*22}"/>`).join("")+`<text x="-22" y="-27" stroke="none" font-size="8.5" font-weight="700" font-family="ui-monospace,Menlo,monospace" letter-spacing=".1em"></text>`;
 ov.appendChild(cib);const cibT=cib.lastChild;
 /* « Voir l'erreur » : bouton à part ; revient tout seul au bon geste après deux répétitions. */
 let bad=false,badReps=0,eng=null;
 const setBad=b=>{bad=b;badReps=0;eng.bad(b,risk);$("scr").classList.toggle("ko",b);$("tick").classList.toggle("ko",b);
  $("err").classList.toggle("on",b);$("err").textContent=b?"✓ Revenir au bon geste":"⚠ Voir l'erreur";
  $("warn").textContent="✗ À éviter : "+info.fault.label;
  host.querySelectorAll(".row").forEach(r=>r.classList.toggle("rk",b&&risk.includes(r.dataset.m)));
  if(b)say("ERREUR",`${info.fault.label}. Les zones en rouge prennent la charge à la place des bons muscles : c'est là que ça fatigue ou que ça fait mal.`);else say("BON GESTE","On revient au bon mouvement. "+dot(info.execution))};
 $("err").onclick=e=>{e.stopPropagation();setBad(!bad)};
 let lastT=0,reps=1,set=1,phase="",t0=performance.now();
 const frame=f=>{
  $("load").style.display="none";
  const sc=$("scr"),W=sc.clientWidth,glTop=96,yMin=150,yMax=sc.clientHeight-80;
  if(f.t<lastT-0.5){if(!iso){reps++;if(reps>12){reps=1;set=set>=3?1:set+1}}
   if(bad&&++badReps>=2)setBad(false);else if(!bad)next()}
  lastT=f.t;
  let ph,p;
  if(iso){ph="hold";p=1}else{const [c0,c1]=info.concentric;ph=f.t>=c0&&f.t<=c1?"con":"exc";p=ph=="con"?(f.t-c0)/(c1-c0):1-((f.t-c1+1)%1)/Math.max(.05,1-(c1-c0))}
  if(ph!==phase||bad!==$("ph").classList.contains("ko")){phase=ph;$("ph").textContent=bad?"Geste à éviter":ph=="con"?"Concentrique":ph=="hold"?"Maintien":"Excentrique";$("ph").className="ph"+(bad?" ko":ph=="exc"?" exc":"")}
  $("rep").textContent=iso?String(Math.floor((performance.now()-t0)/1000)%60).padStart(2,"0"):String(reps).padStart(2,"0");$("set").textContent=set;
  $("eff").textContent=Math.round(100*Math.max(0,Math.min(1,p)))+"%";
  host.querySelectorAll(".row .b i").forEach(i=>i.style.filter=`brightness(${(.7+.6*Math.max(0,Math.min(1,p))).toFixed(2)})`);
  const shown=LBL.filter(m=>f.pts[m]&&(roles[m]||bad&&risk.includes(m)));
  const items=shown.map(m=>({id:m,pt:f.pts[m]}));const cx=W/2,cols={l:[],r:[]};
  for(const it of items){it.ax=it.pt.x;it.ay=it.pt.y+glTop;(it.ax<cx?cols.l:cols.r).push(it)}
  for(const k of["l","r"]){const c=cols[k].sort((x,y)=>x.ay-y.ay);let y=yMin;
   for(const it of c){it.ly=Math.max(y,Math.min(it.ay,yMax));y=it.ly+28}
   for(let i=c.length-1;i>=0;i--){if(c[i].ly>yMax-(c.length-1-i)*28)c[i].ly=yMax-(c.length-1-i)*28}
   for(const it of c){const e=L[it.id],rk=bad&&risk.includes(it.id),x0=k=="l"?10:W-10,xe=k=="l"?x0+112:x0-112,mid=it.ax+(k=="l"?-18:18);
    e.tx.setAttribute("x",x0);e.tx.setAttribute("y",it.ly-4);e.tx.setAttribute("text-anchor",k=="l"?"start":"end");e.tx.setAttribute("fill",rk?"#FF8A8A":"#FFB070");
    e.pl.setAttribute("points",`${x0},${it.ly} ${xe},${it.ly} ${mid},${it.ly} ${it.ax},${it.ay}`);e.pl.setAttribute("stroke",rk?"#FF4D4D":"#3FE0D0");
    e.d.setAttribute("fill",rk?"#FF4D4D":"#FF7A1A");
    for(const d of[e.d,e.d2]){d.setAttribute("cx",it.ax);d.setAttribute("cy",it.ay)}
    e.g.style.opacity=it.pt.front?1:.55}}
  for(const m of LBL)if(!shown.includes(m))L[m].g.style.opacity=0;
  const tg=bad?risk.find(m=>f.pts[m]):prim.map(m=>m.id).find(m=>f.pts[m]),A=tg&&f.pts[tg];
  if(A){cib.style.opacity=1;cib.setAttribute("stroke",bad?"#FF4D4D":"#FF7A1A");cibT.setAttribute("fill",bad?"#FF4D4D":"#FF7A1A");cibT.textContent=bad?"⚠ ERREUR":"◉ CIBLE";
   cib.setAttribute("transform",`translate(${A.x},${A.y+glTop}) scale(${1+.07*Math.sin(performance.now()/170)})`)}else cib.style.opacity=0;
  const s=Math.floor((performance.now()-t0)/1000);$("clk").textContent=String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");
 };
 eng=E.hud($("gl"),info.anim,roles,frame);
 let play=true,sp=1;
 $("pp").onclick=e=>{e.stopPropagation();play=!play;eng.play(play);$("pp").textContent=play?"❚❚":"▶"};
 $("sp").onclick=e=>{e.stopPropagation();sp=sp==1?.5:1;eng.speed(sp);$("sp").textContent=sp+"×"};
 return {stop:()=>{clearInterval(st.typing);eng.stop()},active:b=>eng.active&&eng.active(b),ctx:{info,M,prim,steps,rep,gear,tempo}};
}

/** Carte d'exercice (a3d.js) : l'écran bio-scan complet + « Voir l'erreur » + accès à la fiche détaillée. */
window.bioScreen=function(el,at,id,a,E){
 style();el.innerHTML=`<div class="bs bs-in">${SCR}<div class="btns"><button class="errb" data-k="err">⚠ Voir l'erreur</button><button class="errb" data-bio="${esc(id)}" data-bioa="${esc(a||"")}" >Fiche complète ›</button></div></div>`;
 const r=screen(el.firstChild,at,a||id,E);if(!r)return null;
 const stop=()=>r.stop();stop.active=r.active;return stop;
};

/* Fiche complète par-dessus l'écran : l'écran bio-scan + toutes les explications. */
let cur=null;
function close(){if(!cur)return;try{cur.stop()}catch(e){}cur.el.remove();cur=null;document.documentElement.style.overflow="";window.a3dHold&&a3dHold(false)}
window.bioScan=function(id,a){
 const at=typeof a3dOf==="function"&&a3dOf(id,a);if(!at||!window.a3dLoad)return false;
 style();close();
 const ex=(typeof EX!=="undefined"&&(EX[id]||EX[a]))||null;
 const el=document.createElement("div");el.className="bs bs-ov";el.setAttribute("role","dialog");el.setAttribute("aria-label","Fiche bio-scan");
 el.innerHTML=`<div class="app"><div class="top"><div><div class="eyebrow" data-k="eb">Bio-scan · ${esc(ex?ex[1]:"")}</div><h1 data-k="h1">${esc(ex?ex[0]:"")}</h1><div class="sub" data-k="sub"></div></div><button class="x" data-k="x" aria-label="Fermer">✕</button></div>
 <div data-k="host">${SCR}<button class="errb" data-k="err">⚠ Voir l'erreur</button></div><div data-k="cards"></div></div>`;
 document.body.appendChild(el);document.documentElement.style.overflow="hidden";
 const $=k=>el.querySelector(`[data-k="${k}"]`);
 const st={el,stop:()=>{}};cur=st;window.a3dHold&&a3dHold(true);
 $("x").onclick=close;
 window.a3dLoad().then(E=>{
  if(cur!==st)return;
  const r=screen($("host"),at,a||id,E);if(!r)return;st.stop=r.stop;
  const {info,M,prim,steps,rep,gear,tempo}=r.ctx;
  if(!ex){$("h1").textContent=info.name;$("eb").textContent="Bio-scan"}
  $("sub").textContent=gear;
  $("cards").innerHTML=`<div class="card"><h3>Muscles sollicités</h3><div class="mus">${M.map(m=>`<div>${esc(m.n)}<div class="role">${ROLE_TXT[m.r]}</div></div><div class="bar"><i style="width:${m.p}%"></i></div><div class="pct">${m.p}%</div>`).join("")}</div></div>
  <div class="card"><h3>Mise en place</h3><ol class="steps">${steps.map(s=>`<li>${esc(dot(s))}</li>`).join("")}</ol></div>
  <div class="card"><h3>Réglages</h3><div class="grid4"><div class="kv"><b>${esc(cap(gear))}</b><span>matériel</span></div><div class="kv"><b>${esc(info.level||"")}</b><span>niveau</span></div><div class="kv"><b>${esc(tempo||"Contrôlé")}</b><span>rythme</span></div><div class="kv"><b>${esc(dot(info.breathing))}</b><span>respiration</span></div></div></div>
  <div class="card"><h3>Les repères</h3><ul class="l ok">${rep.concat(info.conText?["Effort : "+info.conText]:[],info.eccentric?["Retour : "+info.eccentric]:[],ex&&ex[5]?[ex[5]]:[]).map(s=>`<li>${esc(dot(s))}</li>`).join("")}</ul></div>
  <div class="card"><h3>Erreurs à éviter</h3><ul class="l ko"><li><b>${esc(info.fault.label)}</b>&nbsp;— appuie sur « Voir l'erreur » pour la voir.</li>${info.mistakes.map(s=>`<li>${esc(dot(s))}</li>`).join("")}</ul></div>
  ${info.safety.length?`<div class="card"><h3>Sécurité</h3><ul class="l ok">${info.safety.map(s=>`<li>${esc(dot(s))}</li>`).join("")}</ul></div>`:""}
  <div class="card"><h3>Pourquoi cet exercice ?</h3><p class="why">${esc(dot(info.description))} ${prim.length?`Moteur principal : ${esc(prim.map(m=>m.n).join(", "))}.`:""}</p></div>`;
 }).catch(()=>{if(cur===st)$("load").textContent="Bio-scan indisponible (3D)"});
 return true;
};
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-bio]");if(!b)return;e.preventDefault();e.stopPropagation();bioScan(b.dataset.bio,b.dataset.bioa||"")},true);
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&cur)close()});
})();
