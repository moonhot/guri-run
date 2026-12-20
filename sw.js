/* 구리네 러닝: 연결 앱에서 공유한 GPX 받기 */
const SHARE='guri-share';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='POST'||!u.pathname.endsWith('/share'))return;
  e.respondWith((async()=>{
    try{
      const fd=await e.request.formData(),c=await caches.open(SHARE);let i=0;
      for(const f of fd.getAll('gpx')){if(f&&f.size)await c.put(new URL('shared/'+Date.now()+'-'+(i++),self.registration.scope).href,new Response(f))}
    }catch(err){}
    return Response.redirect(new URL('./?shared=1',self.registration.scope).href,303);
  })());
});
