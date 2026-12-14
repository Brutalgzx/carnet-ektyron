const CACHE="ektyron-v133",VC="ektyron-vids";
const ASSETS=["./", "index.html", "fonts.css","app.css","data.js","aliments.js","prix.js","courses.js","app.js","nutri.js","repas.js","suivi.js","coach.js","reglages.js","prep.js","programme.js","corps.js","eau.js","jeu.js","perso.js","hist.js","anim.js","a3d.js","bioscan.js","news.js", "manifest.webmanifest", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png", "fonts/BarlowCondensed-600.woff2", "fonts/BarlowCondensed-800.woff2", "fonts/IBMPlexMono-500.woff2", "fonts/IBMPlexSans-400.woff2", "fonts/IBMPlexSans-600.woff2"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(u=>new Request(u,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!=="ektyron-data"&&k!==VC).map(k=>caches.delete(k)))).then(()=>caches.open(VC)).then(c=>Promise.all(VNEW.map(u=>c.match(u,{ignoreSearch:true}).then(r=>r&&c.delete(u,{ignoreSearch:true}).then(()=>c.add(u+"?v=2")))))).catch(()=>{}).then(()=>self.clients.claim())));
/* Vidéos refaites : l'ancienne copie gardée hors ligne est remplacée par la nouvelle. */
const VNEW=["renders/rowu.mp4"];
/* Réseau d'abord (toujours la dernière version), cache seulement hors ligne. */
self.addEventListener("fetch",e=>{if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin)return;
  /* Vidéos : celles du programme sont gardées dans « ektyron-vids » (bouton dans Réglages) ; les autres viennent du réseau. */
  if(/\.mp4$/.test(new URL(e.request.url).pathname)){e.respondWith(caches.open(VC).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r&&r.status===200?ranged(r,e.request):fetch(e.request)));return}
  const nav=e.request.mode==="navigate";
  e.respondWith(fetch(e.request,{cache:"no-cache"}).then(r=>{if(r.ok){const k=r.clone();caches.open(CACHE).then(c=>c.put(nav?"./":e.request,k))}return r})
   .catch(()=>caches.match(nav?"./":e.request,{ignoreSearch:true})))});
/* Safari lit les vidéos par morceaux (en-tête Range) : il faut lui rendre le morceau demandé (réponse 206). */
async function ranged(r,req){const g=req.headers.get("range");if(!g)return r;const b=await r.blob(),n=b.size,m=/bytes=(\d*)-(\d*)/.exec(g)||[];
  let s=m[1]?+m[1]:m[2]?n-+m[2]:0,t=m[1]&&m[2]?Math.min(+m[2],n-1):n-1;if(s>=n)return new Response(null,{status:416,headers:{"Content-Range":`bytes */${n}`}});
  return new Response(b.slice(s,t+1),{status:206,headers:{"Content-Type":"video/mp4","Content-Range":`bytes ${s}-${t}/${n}`,"Content-Length":String(t-s+1),"Accept-Ranges":"bytes"}})}
/* Rappels en arrière-plan (Chrome Android, appli installée) : l'appli recopie l'état utile dans le cache « ektyron-data ». */
self.addEventListener("periodicsync",e=>{if(e.tag==="coach-reminders")e.waitUntil(remind())});
async function remind(){const c=await caches.open("ektyron-data"),r=await c.match("reminders");if(!r)return;const D=await r.json();if(!D.on)return;
  const n=new Date(),wd=n.getDay(),day=864e5,now=Date.now(),tk=n.toISOString().slice(0,10),same=t=>!!t&&new Date(t).toDateString()===n.toDateString();const T=D.types||{seance:1,pesee:1,mesures:1,bilan:1},mf=D.mf||14,cf=D.cf||7;if(n.getHours()<Math.min(D.hour,D.shour??D.hour))return;const okH=k=>n.getHours()>=(k==="seance"?(D.shour??D.hour):D.hour);D.last=D.last||{};const out=[];
  if(T.pesee&&!same(D.lastW)&&(wd===D.wday||D.lastW&&now-D.lastW>8*day))out.push(["pesee","⚖️ Pesée ce matin","Avant de manger ou boire, après les toilettes, toujours sur la même balance."]);
  if(T.mesures&&!same(D.lastM)&&now-D.lastM>=(mf-1)*day&&(wd===D.wday||D.lastM&&now-D.lastM>(mf+2)*day))out.push(["mesures","📏 Jour de mensurations","Taille, bras, cuisse : 2 minutes avec un mètre ruban. Et la balance à impédance de ta salle si elle en a une."]);
  if(T.bilan&&!same(D.lastC)&&now-D.lastC>=(cf-1)*day&&(wd===D.wday||D.lastC&&now-D.lastC>(cf+2)*day))out.push(["bilan","📝 Ton bilan de la semaine","Sommeil, énergie, faim : 20 secondes pour que ton coach t'ajuste."]);
  const s=(D.train||[]).find(x=>x[0]===wd);if(T.seance&&s&&!same(D.lastG))out.push(["seance","💪 Séance "+s[1]+" aujourd'hui","Ton programme t'attend."]);
  for(const [k,t,b] of out){if(D.last[k]===tk||!okH(k))continue;D.last[k]=tk;await self.registration.showNotification(t,{body:b,tag:k,icon:"icons/icon-192.png",badge:"icons/icon-192.png",data:{go:k==="seance"?"today":"prog"}})}
  await c.put("reminders",new Response(JSON.stringify(D)))}
/* Vrai push : envoyé par ton Worker Cloudflare (voir worker/README.md). */
self.addEventListener("push",e=>{let d={};try{d=e.data?e.data.json():{}}catch(x){d={b:e.data?e.data.text():""}}
  e.waitUntil(self.registration.showNotification(d.t||"Ektyron Coach",{body:d.b||"",tag:d.tag||"ektyron",icon:"icons/icon-192.png",badge:"icons/icon-192.png",data:{go:d.go||"today"}}))});
self.addEventListener("notificationclick",e=>{e.notification.close();const go=(e.notification.data||{}).go||"prog";
  e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(cs=>{if(cs[0]){cs[0].postMessage({go});return cs[0].focus()}return clients.openWindow("./#"+go)}))});
