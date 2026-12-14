import test from 'node:test';
import assert from 'node:assert/strict';
test('Public banners share a single request and short cache',async()=>{
 const original=globalThis.fetch;let calls=0,finish;
 globalThis.fetch=()=>{calls++;return new Promise(resolve=>{finish=resolve;});};
 try{const {getPublicBanners}=await import('../public/js/public-banners.mjs?test=1');const a=getPublicBanners(),b=getPublicBanners();assert.equal(a,b);assert.equal(calls,1);finish(Response.json({ok:true,data:[{placement:'lateral'}]}));const data=await a;assert.deepEqual(await b,data);assert.equal(await getPublicBanners(),data);assert.equal(calls,1);}finally{globalThis.fetch=original;}
});
