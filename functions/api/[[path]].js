import weather from '../../lib/nc-weather.mjs';
import {legacyResponse} from '../../lib/nc-legacy-media.mjs';
// OTRO CHACO — Cloudflare Pages: puente editorial y lecturas públicas con caché regional.
const json=(body,status=200,ttl=0)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff','Cache-Control':ttl?`public, max-age=${Math.min(ttl,30)}, s-maxage=${ttl}`:'no-store'}});
const err=(error,status)=>json({ok:false,error},status);
function gasUrl(env){try{const u=new URL(env.GAS_WEBAPP_URL);if(u.origin==='https://script.google.com'&&/^\/macros\/s\/[\w-]+\/exec$/.test(u.pathname)&&!u.search&&!u.hash)return u.href;}catch{}return null;}
async function call(url,payload,timeout=26000){const r=await fetch(url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(payload),redirect:'follow',signal:AbortSignal.timeout(timeout)});if(!r.ok)throw Error('Servidor editorial HTTP '+r.status);const text=await r.text();if(text.length>4500000)throw Error('Respuesta demasiado grande');let d;try{d=JSON.parse(text);}catch{throw Error('Apps Script devolvió una página en lugar de JSON. Revisá el acceso público del /exec.');}if(typeof d?.ok!=='boolean')throw Error('Respuesta editorial inválida');return d;}
// Contadores temporales por instancia. No se registran IP ni datos de las cuentas en disco.
const buckets=new Map();
const windowMs=10000;
function overBudget(request,group,limit){
 const ip=request.headers.get('CF-Connecting-IP');
 if(!ip)return false;
 const now=Date.now(),id=group+':'+ip;
 let entry=buckets.get(id);
 if(!entry||entry.until<=now){
  for(const [key,val] of buckets){
   if(val.until>now)break;
   buckets.delete(key);
  }
  if(buckets.size>=4096)buckets.delete(buckets.keys().next().value);
  entry={until:now+windowMs,count:0};
  buckets.set(id,entry);
 }
 return ++entry.count>limit;
}
function limited(){
 const response=err('Demasiadas solicitudes. Volvé a intentar en unos segundos.',429);
 response.headers.set('Retry-After','10');
 return response;
}
export async function onRequest(ctx){
 const response=await handle(ctx);
 const out=new Response(response.body,response);
 out.headers.set('X-Content-Type-Options','nosniff');
 out.headers.set('Content-Security-Policy',"frame-ancestors 'none'; base-uri 'none'; object-src 'none'");
 out.headers.set('X-Frame-Options','DENY');
 out.headers.set('Referrer-Policy','strict-origin-when-cross-origin');
 return out;
}
async function handle(ctx){
 const {request,env}=ctx,u=new URL(request.url),name=u.pathname.replace(/^\/api\//,'').replace(/\/$/,'');
 const known=['v1','news','banners','radio','radio-block','weather','media','health'];
 if(!known.includes(name))return err('Ruta inexistente',404);
 if(request.method!==(name==='v1'?'POST':'GET'))return err('Método no permitido',405);
 // Presupuestos separados para que las imágenes y la radio no interfieran con Redacción.
 const group=name==='v1'?'editorial':name==='media'||name==='radio-block'?'multimedia':'lectura';
 const limit=group==='editorial'?120:group==='multimedia'?600:240;
 if(overBudget(request,group,limit))return limited();
 if(name==='media')return legacyResponse(ctx,u.searchParams.get('key'));
 if(name==='weather'){
  const cache=globalThis.caches?.default,key=new Request(new URL('/api/weather',u.origin));
  if(cache){try{const hit=await cache.match(key);if(hit)return hit;}catch{}}
  const result=await weather(request);
  if(cache&&result.ok){const task=cache.put(key,result.clone()).catch(()=>{});if(ctx.waitUntil)ctx.waitUntil(task);else await task;}
  return result;
 }
 const url=gasUrl(env);if(!url)return json({ok:false,release:'NC-CF-7',error:'Falta configurar GAS_WEBAPP_URL en Cloudflare Pages'},503);
 if(name==='health'){
  try{
   const d=await call(url,{action:'ping'},12000);
   if(d.ok===true)return json({ok:true,release:'NC-CF-7',editorial:'conectado'});
  }catch{}
  return json({ok:false,release:'NC-CF-7',editorial:'no disponible'},502);
 }
 if(name==='v1'){
  const origin=request.headers.get('origin');if(origin&&origin!==u.origin)return err('Origen no autorizado',403);
  if(!(request.headers.get('content-type')||'').includes('application/json'))return err('Se requiere JSON',415);
  try{
   if(Number(request.headers.get('content-length')||0)>3400000)return err('Solicitud demasiado grande',413);
   const body=await request.text();if(body.length>3400000)return err('Solicitud demasiado grande',413);
   let p;try{p=JSON.parse(body);}catch{return err('JSON inválido',400);}if(!p||typeof p.action!=='string'||!/^\w{2,32}$/.test(p.action)||p.action==='exportSnapshot')return err('Acción no permitida',400);
   return json(await call(url,p,55000));
  }catch{return err('No se pudo completar la consulta editorial.',502);}
 }
 let p,ttl,key=new URL('/api/'+name,u.origin),bypass=false;
 if(name==='news'){
  const slug=u.searchParams.get('slug');if(slug&&!/^[a-z0-9-]{1,120}$/.test(slug))return err('Identificador incorrecto',400);
  p=slug?{action:'publicArticle',slug}:{action:'publicIndex'};if(slug)key.searchParams.set('slug',slug);ttl=60;bypass=u.searchParams.has('revisar');
 }else if(name==='banners'){p={action:'publicBanners'};ttl=10;}
 else if(name==='radio'){p={action:'publicRadio'};ttl=120;}
 else{
  const id=u.searchParams.get('id'),fileId=u.searchParams.get('fileId'),start=Number(u.searchParams.get('start'));
  if(!/^[\w-]{10,100}$/.test(id||'')||!/^[-\w]{10,100}$/.test(fileId||'')||!u.searchParams.has('start')||!Number.isInteger(start)||start<0||start>=15*1024*1024||start%(2*1024*1024))return err('Fragmento inválido',400);
  p={action:'publicRadioBlock',id,fileId,start};ttl=120;for(const k of ['id','fileId','start'])key.searchParams.set(k,String(p[k]));
 }
 const cache=globalThis.caches?.default,cacheKey=new Request(key.href,{method:'GET'});
 if(cache&&!bypass){try{const hit=await cache.match(cacheKey);if(hit){
   if(name!=='banners')return hit;
   const fresh=new Response(hit.body,hit);
   fresh.headers.set('Cache-Control','no-store');
   return fresh;
  }}catch{}}
 try{
  const data=await call(url,p);if(!data.ok)return err(data.error||'Contenido no disponible',name==='news'?404:502);
  const response=json(data,200,bypass||name==='banners'?0:ttl);
  if(cache&&!bypass){const cached=response.clone();
   if(name==='banners')cached.headers.set('Cache-Control','public, max-age=10');
   const task=cache.put(cacheKey,cached).catch(()=>{});if(ctx.waitUntil)ctx.waitUntil(task);else await task;}
  return response;
 }catch{return err('No se pudo consultar el servidor editorial.',502);}
}
