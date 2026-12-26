import test from 'node:test';
import assert from 'node:assert/strict';
import {onRequest} from '../functions/api/[[path]].js';
const env={GAS_WEBAPP_URL:'https://script.google.com/macros/s/ejemplo/exec'};
function run(path,ip='192.0.2.1',body){
 const headers={'CF-Connecting-IP':ip,'Content-Type':'application/json'};
 const request=new Request('https://example.org/api/'+path,{method:body?'POST':'GET',body,headers});
 return onRequest({request,env});
}
test('Protección de solicitudes del portal, sin tráfico externo',async t=>{
 const saved=globalThis.caches;
 const cache=new Map(),calls=[];
 globalThis.caches={default:{
  match:async k=>cache.get(k.url)?.clone(),
  put:async(k,r)=>{cache.set(k.url,r)}
 }};
 t.after(()=>{if(saved===undefined) delete globalThis.caches;else globalThis.caches=saved});
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  const data=JSON.parse(options.body);
  if(data.action==='ping')throw new Error('detalle interno');
  calls.push(data.action);
  return Response.json({ok:true});
 });
 const start=Date.now();
 let clock=start;
 t.mock.method(Date,'now',()=>clock);
 const r=await run('banners');
 assert.equal(r.headers.get('cache-control'),'no-store');
 assert.equal(r.headers.get('X-Frame-Options'),'DENY');
 assert.equal((await run('banners')).headers.get('cache-control'),'no-store');
 assert.equal(calls.length,1);
 assert.equal((await run('news')).status,200);
 assert.equal((await run('radio')).status,200);
 assert.equal((await run('v1','192.0.2.2','{')).status,400);
 const health=await run('health');
 assert.equal(health.status,502);
 assert.doesNotMatch(await health.text(),/detalle interno/);
 const ip='192.0.2.3';
 for(let i=0;i<240;i++)assert.equal((await run('news',ip)).status,200);
 const stop=await run('news',ip);
 assert.equal(stop.status,429);
 assert.equal(stop.headers.get('Retry-After'),'10');
 assert.equal((await run('news','192.0.2.4')).status,200);
 assert.equal((await run('v1',ip,'{"action":"ejemplo"}')).headers.get('Cache-Control'),'no-store');
 assert.equal((await run('v1',ip,'{"action":"ejemplo"}')).status,200);
 assert.deepEqual(calls,['publicBanners','publicIndex','publicRadio','ejemplo','ejemplo']);
 clock+=10001;
 assert.equal((await run('news',ip)).status,200);
});
