// service worker v3 (çevrimdışı): kabuk önbellekte; index ağ önce (2,5 sn sınır; değişmediyse yeniden inmez); bölge verisi yerelden; PMTiles aralık okuma IndexedDB parçalarından
// Şablon (src3/sw.tpl.js): derleyici yayın ön ekini, sürümü ve kabuk listesini yerine koyar. IndexedDB şeması 76o-off.js offSchema ile AYNI.
const P='awf-',V='0.76.06',SHELL=P+'shell-'+V,RT=P+'rt-'+V,VND=P+'vnd',OFFC=P+'off-',OFFDB=P+'off',NET_MS=4000,NAV_MS=2500,RT_MAX=400;
const PRE=["index.html", "app.17bcbf3778.css", "app.ce13e96bf6.js", "manifest.webmanifest", "icon-180.png", "icon-192.png", "ornek-envanter.xlsx", "gomulu/01e5f46d0a83.webp", "gomulu/9f835e38a690.webp", "gomulu/ef0f14cc3953.webp", "gomulu/f3255a6849a0.jpg", "katalog.json?v=3a6b3323c1", "vendor/maplibre/maplibre-gl.js", "vendor/maplibre/maplibre-gl.css", "vendor/pmtiles/pmtiles.js", "fonts/bricolage-grotesque-latin-ext-opsz-normal.woff2", "fonts/bricolage-grotesque-latin-opsz-normal.woff2", "fonts/ibm-plex-mono-latin-400-normal.woff2", "fonts/ibm-plex-mono-latin-500-normal.woff2", "fonts/ibm-plex-mono-latin-600-normal.woff2", "fonts/ibm-plex-mono-latin-ext-400-normal.woff2", "fonts/ibm-plex-mono-latin-ext-500-normal.woff2", "fonts/ibm-plex-mono-latin-ext-600-normal.woff2", "fonts/ibm-plex-sans-latin-400-normal.woff2", "fonts/ibm-plex-sans-latin-500-normal.woff2", "fonts/ibm-plex-sans-latin-600-normal.woff2", "fonts/ibm-plex-sans-latin-ext-400-normal.woff2", "fonts/ibm-plex-sans-latin-ext-500-normal.woff2", "fonts/ibm-plex-sans-latin-ext-600-normal.woff2"],VAR='dosyalar.c2c485fd2b.json',KOK=new URL('./',location.href).pathname;
// kabuğun hepsi inmeden yeni sürüm etkinleşmez (eksik kabukla eski önbellek silinirse çevrimdışı açılış bozulurdu); inemezse eski sürüm çalışmaya devam eder, tarayıcı sonra yeniden dener
// 0.74.04: VAR sitedeki her dosyanın içerik kimliğini taşır. Önceki sürümün önbelleğinde aynı kimlikle duran dosya oradan alınır: güncelleme yalnız değişeni indirir (önceden harita motoru, yazı
//   tipleri, sözlük ve gösterilmiş fotoğraflar her güncellemede baştan iniyordu)
async function harita(c){for(const r of await c.keys())if(/\/dosyalar\.[0-9a-f]+\.json$/.test(new URL(r.url).pathname)){const x=await c.match(r);return x?x.json():null;}return null;}
async function onceki(){let o=null;for(const k of await caches.keys())if(k.indexOf(P+'shell-')===0&&k!==SHELL){const c=await caches.open(k),h=await harita(c).catch(()=>null);if(h)o={c,h};}return o;}
async function kur(){      // no-cache: sayfanın az önce indirdiği dosya sunucuya sorulur, aynıysa ikinci kez inmez
  const c=await caches.open(SHELL);await c.add(new Request(VAR,{cache:'no-cache'}));const yeni=await harita(c)||{},o=await onceki().catch(()=>null);
  await Promise.all(PRE.map(async u=>{const y=u.split('?')[0];if(o&&yeni[y]&&o.h[y]===yeni[y]){const r=await o.c.match(u,{ignoreSearch:true});if(r){await c.put(u,r);return;}}await c.add(new Request(u,{cache:'no-cache'}));}));
  // dağıtım sürerken yarım sürüm kurulmaz: sayfa bu sürümün değilse kurulum bozulur, eski sürüm çalışmayı sürdürür, tarayıcı sonra yeniden dener
  const x=await(await c.match('index.html')).text();if(x.indexOf('data-surum="'+V+'"')<0)throw new Error('sayfa başka sürüm');}
// gösterilmiş dosyalar (fotoğraf, sözlük, harita yazısı) değişmediyse yeni sürüme taşınır
async function tasi(){const yeni=await harita(await caches.open(SHELL)),o=await onceki();if(!yeni||!o)return;const rt=await caches.open(RT);
  for(const k of await caches.keys())if(k.indexOf(P+'rt-')===0&&k!==RT){const c=await caches.open(k);await Promise.all((await c.keys()).map(async r=>{const p=new URL(r.url).pathname.slice(KOK.length);if(yeni[p]&&yeni[p]===o.h[p]){const x=await c.match(r);if(x)await rt.put(r,x);}}));}}
self.addEventListener('install',e=>{e.waitUntil(kur().then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(tasi().catch(()=>{}).then(()=>caches.keys()).then(ks=>Promise.all(ks.filter(k=>k.indexOf(P)===0&&k!==SHELL&&k!==RT&&k!==VND&&k.indexOf(OFFC)!==0).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
// bildirimler (önceki sürümde fetch dinleyicisinin içinde kalmıştı: ilk çalıştırmada eklenmeleri gerekir)
self.addEventListener('notificationclick',e=>{e.notification.close();const h=(e.notification.data&&e.notification.data.url)||'';e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs){if('focus' in c){if(h)c.postMessage({hash:h});return c.focus();}}return self.clients.openWindow('./'+h);}));});
self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{};}catch(_){d={body:e.data?e.data.text():''};}e.waitUntil(self.registration.showNotification(d.title||'Alyssa',{body:d.body||'',tag:d.tag||'push',icon:'icon-192.png',data:{url:d.url||''}}));});
self.addEventListener('message',e=>{if(e.data==='off-eski'){eskiB=null;return;}if(e.data==='sw-surum'&&e.source)e.source.postMessage({sw:V});});
const timeout=(p,ms)=>new Promise((res,rej)=>{const t=setTimeout(()=>rej(new Error('zaman')),ms);p.then(v=>{clearTimeout(t);res(v);},x=>{clearTimeout(t);rej(x);});});
async function rtPut(req,res){try{const c=await caches.open(/\/vendor\/(ocr|pocr)\//.test(new URL(req.url||req,location.href).pathname)?VND:RT);await c.put(req,res);const ks=await c.keys();for(let i=0;i<ks.length-RT_MAX;i++)await c.delete(ks[i]);}catch(_){}}
async function offMatch(req){const ks=await caches.keys();for(const k of ks){if(k.indexOf(OFFC)!==0)continue;const c=await caches.open(k);const r=await c.match(req,{ignoreSearch:true});if(r)return r;}return null;}
// gevşek eşleşme (sorgu yok sayılır) yalnız veri dosyalarında: sürüm parmak izli dosyada (?v=) eski sürüm dönmesin
async function anyMatch(req,loose){return (await caches.match(req))||(loose?(await offMatch(req))||(await caches.match(req,{ignoreSearch:true})):null);}
// önbellekten verilen yedek yanıt işaretlenir: sayfa verinin ağdan değil son kopyadan geldiğini bilsin (X-Off-Cache)
const mark=r=>{try{const h=new Headers(r.headers);h.set('X-Off-Cache','1');return new Response(r.body,{status:r.status,statusText:r.statusText,headers:h});}catch(_){return r;}};
// ağ önce (sınırlı süre), sonra önbellek; geç gelen ağ yanıtı yine önbelleğe yazılır
async function netFirst(req,put,key){const net=fetch(req,{cache:'no-store'}).then(r=>{if(r.ok&&put){const cp=r.clone();put(key||req,cp);}return r;});
  try{return await timeout(net,NET_MS);}catch(_){const c=await anyMatch(key||req,true);if(c)return mark(c);try{return await net;}catch(x){return new Response('',{status:504,statusText:'offline'});}}}
// sayfa: ağ önce ki yeni sürüm hemen görünsün. Tarayıcı elindeki kopyayı sunucuya sorar, değişmediyse yeniden inmez (0.74.04; önceden her açılışta 1,5 MB iniyordu). Yanıt 2,5 sn'de gelmezse kabuktaki sürüm
//   açılır. Ağdan gelen sayfa kabuğa yazılmaz: kabuk hep kendi sürümünün tamamıdır, çevrimdışı açılışta dosyası eksik kalmaz.
async function sayfa(req){const net=fetch(req,{cache:'no-cache'});net.catch(()=>{});
  try{const r=await timeout(net,NAV_MS);if(r.ok||r.type==='opaqueredirect')return r;throw 0;}catch(_){const c=await(await caches.open(SHELL)).match('index.html')||await caches.match('index.html');if(c)return mark(c);try{return await net;}catch(x){return new Response('',{status:504,statusText:'offline'});}}}
// indirilmiş bölgenin döşemesi (sorgu yok sayılır: ?g= her 6 saatte değişir) yerelden; yoksa ağ önce, sonra son kopya
// 0.72.01: harita yenilendiyse (sayfa 76oe-eski.js, chunk '_eski' işareti) değişen kutudaki döşeme ağdan; ağ yoksa indirilmiş eski kopya (20 sn boyunca ağ denenmez)
let eskiB=null,eskiT=0,eskiKap=0;
async function eskiMi(p){if(!eskiB||Date.now()-eskiT>60000){try{eskiB=(await iget('chunk','_eski'))||{};}catch(_){eskiB={};}eskiT=Date.now();}
  const m=/\/([ns])(\d+\.\d+)_([ew])(\d+\.\d+)\.[^/]*$/.exec(p);if(!m||!eskiB.kutu||!eskiB.kutu.length)return false;const la=(m[1]==='s'?-1:1)*m[2],lo=(m[3]==='w'?-1:1)*m[4],t=/\/(bf|km|th|ek\/inceh?)\//.test(p)?.1:.5;
  return eskiB.kutu.some(k=>lo<k[2]&&lo+t>k[0]&&la<k[3]&&la+t>k[1]);}
async function regionFirst(req){const c=await offMatch(req);if(!c)return netFirst(req,rtPut);if(!(await eskiMi(new URL(req.url).pathname))||Date.now()<eskiKap)return c;
  try{const r=await timeout(fetch(req,{cache:'no-store'}),NET_MS);if(r.ok||r.status===404)return r;}catch(_){eskiKap=Date.now()+20000;}return c;}
async function cacheFirst(req,loose){const c=await anyMatch(req,loose);if(c)return c;try{const r=await fetch(req);if(r.ok)rtPut(req,r.clone());return r;}catch(_){return new Response('',{status:504,statusText:'offline'});}}
// ---- IndexedDB (sayfadaki OFF_DB ile aynı şema)
function offSchema(db){[['reg','id'],['pm','path'],['wx','id'],['trk','id']].forEach(([n,k])=>{if(!db.objectStoreNames.contains(n))db.createObjectStore(n,{keyPath:k});});['chunk','pt'].forEach(n=>{if(!db.objectStoreNames.contains(n))db.createObjectStore(n);});}
let dbp=null;const idb=()=>dbp||(dbp=new Promise((res,rej)=>{const r=indexedDB.open(OFFDB,1);r.onupgradeneeded=()=>offSchema(r.result);r.onsuccess=()=>{const d=r.result;d.onversionchange=()=>{d.close();dbp=null;};res(d);};r.onerror=()=>{dbp=null;rej(r.error);};}));
const iget=(st,k)=>idb().then(d=>new Promise((res,rej)=>{const q=d.transaction(st).objectStore(st).get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);}));
const imany=(st,ks)=>idb().then(d=>new Promise((res,rej)=>{const t=d.transaction(st),s=t.objectStore(st),o=new Array(ks.length);ks.forEach((k,i)=>{s.get(k).onsuccess=e=>{o[i]=e.target.result;};});t.oncomplete=()=>res(o);t.onerror=()=>rej(t.error);}));
const ck=(p,v,i)=>p+'|'+v+'|'+String(i).padStart(5,'0');
// PMTiles: bölge inmişse aralık yanıtı yerelden (çevrimiçiyken de: veri harcanmaz, ETag karışmaz); yoksa ağ
async function pmServe(req,u){let m=null;try{const r=await iget('pm',u.pathname);m=r&&r.cur;}catch(_){}
  if(!m)return fetch(req);
  const rg=req.headers.get('range'),H={'Content-Type':'application/octet-stream','Accept-Ranges':'bytes','ETag':'"'+m.ver+'"','Cache-Control':'no-cache'};
  let a=0,b=m.size-1;
  if(rg){const x=/^bytes=(\d*)-(\d*)$/.exec(rg.trim());if(!x)return new Response('',{status:416,headers:{'Content-Range':'bytes */'+m.size}});
    if(x[1]===''){a=Math.max(0,m.size-(+x[2]));}else{a=+x[1];if(x[2]!=='')b=Math.min(+x[2],m.size-1);}
    if(a>=m.size||a>b)return new Response('',{status:416,headers:{'Content-Range':'bytes */'+m.size}});}
  const i0=Math.floor(a/m.csz),i1=Math.floor(b/m.csz),ks=[];for(let i=i0;i<=i1;i++)ks.push(ck(u.pathname,m.ver,i));
  const parts=await imany('chunk',ks);if(parts.some(p=>!p))return fetch(req).catch(()=>new Response('',{status:504,statusText:'eksik parça'}));
  const body=new Blob(parts.map((p,j)=>{const base=(i0+j)*m.csz;return p.slice(Math.max(0,a-base),Math.min(p.size,b-base+1));}));
  H['Content-Length']=String(body.size);
  if(!rg)return new Response(body,{status:200,headers:H});
  H['Content-Range']='bytes '+a+'-'+b+'/'+m.size;return new Response(body,{status:206,statusText:'Partial Content',headers:H});}
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==location.origin)return;
  const p=u.pathname,s=u.search;
  if(/\/(satis\/|sifre\/|acilis\.json$)/.test(p))return;   // 0.75.07: satış sayfaları ve paket anahtarı hep ağdan (eski fiyat ya da eski sözleşme görünmesin) · 0.76.02: şifre sayfası da (adresinde tek kullanımlık kod var, önbelleğe yazılmaz)
  if(/[?&]offdl=/.test(s))return;   // bölge indirmesi: doğrudan ağ (önbelleğe ikinci kopya yazılmaz)
  if(/\.pmtiles$/.test(p)){e.respondWith(pmServe(r,u));return;}
  if(/\/deniz\/v1\/(bf|dc|dp|km|th|lm|ek\/ince|ek\/inceh)\/[^/]+\.(bin|png|json|gz)$/.test(p)&&!/\/(index|tum)\.json$/.test(p)){e.respondWith(regionFirst(r));return;}   // döşeme: indirilmiş bölgedeyse yerelden, değilse ağ önce
  if(/\/deniz\/|\/harita\//.test(p)){e.respondWith(netFirst(r,rtPut));return;}   // index.json, Copernicus tahmini: ağ önce, sonra son kopya
  if(r.mode==='navigate'||/\/(index\.html)?$/.test(p)){e.respondWith(sayfa(r));return;}
  if(/[?&]v=/.test(s)||/\/(vendor|fonts|anim|hero|deneme)\//.test(p)||/\.(png|webp|svg|woff2|css|js|webmanifest)$/.test(p)){e.respondWith(cacheFirst(r));return;}
  e.respondWith(netFirst(r,rtPut));});   // geri kalan (ör. paket/ozel.enc.json, parmak izsiz JSON): ağ önce, sonra son kopya
