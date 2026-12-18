// 版番号は version.js だけを直す。変わると「新しい版があるよ」が出る
importScripts('version.js');
const C='linkish-'+VERSION,F=['./','index.html','style.css','version.js','data.js','app.js','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'}))))));
addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('linkish-')&&k!=C&&k!='linkish-audio')await caches.delete(k);await clients.claim()})()));
addEventListener('message',e=>{if(e.data=='skip')skipWaiting()});
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!='GET'||u.origin!=location.origin||u.pathname.includes('/a/'))return;
 e.respondWith((async()=>{const c=await caches.open(C);return await c.match(e.request,{ignoreSearch:true})||(e.request.mode=='navigate'&&await c.match('./'))||fetch(e.request)})())});
