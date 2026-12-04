const CACHE='durr-v212';
const STATIC=[
  './app-preferences.js?v=121','./app-preferences.css?v=109','./app-cloud-extras.js?v=109',
  './reader-session.js?v=89','./reader-study.js?v=89','./audio-library.js?v=89','./recitation-core.js?v=89','./recitation-jobs.js?v=89','./reader-ui.js?v=89','./reader-tools.css?v=94','./app-data.js?v=111','./data/recitation-aliases.json',
  './manifest-rose.json?v=121','./manifest-navy.json?v=121','./manifest-olive.json?v=121','./manifest-plum.json?v=121',
  './icons/app-rose-192.png?v=121',
  './icons/app-rose-512.png?v=121',
  './icons/app-rose-1024.png?v=121',
  './icons/app-navy-192.png?v=121',
  './icons/app-navy-512.png?v=121',
  './icons/app-navy-1024.png?v=121',
  './icons/app-olive-192.png?v=121',
  './icons/app-olive-512.png?v=121',
  './icons/app-olive-1024.png?v=121',
  './icons/app-plum-192.png?v=121',
  './icons/app-plum-512.png?v=121',
  './icons/app-plum-1024.png?v=121',
  './ward-phase05-home-today.css?v=1','./ward-phase05-calendar-map.css?v=1','./ward-phase05-manual-settings-review.css?v=2','./ward-phase05-more-subpages.css?v=1','./ward-phase05-dialogs.css?v=1','./assets/ward-blossoms.svg',
  './quick-face-completion.js?v=176','./app-navigation.css?v=89','./reader-shell.css?v=176','./reader-core.js?v=211','./reader-audio.js?v=211',
  './data/mushaf-data.json','./data/mushaf-search.json',
  './data/mushaf-mutashabihat.json','./data/surah-frame.svg'
];

self.addEventListener('install',event=>{
  event.waitUntil(
    caches.open(CACHE).then(c=>c.addAll(STATIC)).catch(()=>{}).then(()=>self.skipWaiting())
  );
});

self.addEventListener('activate',event=>{
  event.waitUntil(
    caches.keys()
      .then(keys=>Promise.all(keys.filter(k=>k.startsWith('durr-')&&k!==CACHE).map(k=>caches.delete(k))))
      .then(()=>self.clients.claim())
  );
});

self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  if(url.origin!==self.location.origin)return;

  const isHTML=event.request.mode==='navigate'||url.pathname.endsWith('.html')||url.pathname.endsWith('/');
  const isRuntimeConfig=url.pathname.endsWith('/config.js')||url.pathname.endsWith('config.js');

  if(isRuntimeConfig){
    event.respondWith(
      fetch(event.request,{cache:'no-store'})
        .then(resp=>resp)
        .catch(()=>caches.match(event.request))
    );
    return;
  }

  if(isHTML){
    // مهم: الشبكة أولًا حتى لا تبقى index/mushaf قديمة محبوسة في Safari.
    event.respondWith(
      fetch(event.request,{cache:'no-store'})
        .then(resp=>{
          if(resp&&resp.ok){
            const copy=resp.clone();
            caches.open(CACHE).then(c=>c.put(event.request,copy)).catch(()=>{});
          }
          return resp;
        })
        .catch(()=>caches.match(event.request).then(r=>r||caches.match('./index.html')))
    );
    return;
  }

  // الملفات الثابتة: كاش أولًا مع تحديث هادئ من الشبكة.
  event.respondWith(
    caches.match(event.request).then(cached=>{
      const fresh=fetch(event.request).then(resp=>{
        if(resp&&resp.ok){
          const copy=resp.clone();
          caches.open(CACHE).then(c=>c.put(event.request,copy)).catch(()=>{});
        }
        return resp;
      }).catch(()=>cached);
      return cached||fresh;
    })
  );
});
