import test from 'node:test';
import assert from 'node:assert/strict';
test('Published index shares in-flight requests and caches successful snapshots',async()=>{
 const original=globalThis.fetch;let calls=0,release;
 globalThis.fetch=()=>{calls++;return new Promise(resolve=>{release=resolve;});};
 try{
  const {getPublishedIndex}=await import('../public/js/published-index.mjs?test=1');
  const a=getPublishedIndex(),b=getPublishedIndex();
  assert.equal(a,b);assert.equal(calls,1);
  release(Response.json({articles:[{id:'1'}]}));
  const data=await a;assert.equal(await b,data);assert.equal(await getPublishedIndex(),data);assert.equal(calls,1);
 }finally{globalThis.fetch=original;}
});
test('Failed index request is retryable',async()=>{
 const original=globalThis.fetch;let calls=0;
 globalThis.fetch=async()=>{calls++;return calls===1?new Response('',{status:503}):Response.json({articles:[]});};
 try{const {getPublishedIndex}=await import('../public/js/published-index.mjs?test=2');assert.equal(await getPublishedIndex(),null);assert.deepEqual(await getPublishedIndex(),{articles:[]});assert.equal(calls,2);}finally{globalThis.fetch=original;}
});
