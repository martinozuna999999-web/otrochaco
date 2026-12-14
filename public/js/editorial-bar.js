import {editorialBarMarkup} from './front.mjs?v=oc-clean3';
const timezone='America/Argentina/Cordoba';
const dateFormat=new Intl.DateTimeFormat('es-AR',{timeZone:timezone,weekday:'long',day:'numeric',month:'long',year:'numeric'});
const timeFormat=new Intl.DateTimeFormat('es-AR',{timeZone:timezone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
let socialSettings={};
const networks=[['facebookUrl','Facebook','facebook.com'],['instagramUrl','Instagram','instagram.com'],['youtubeUrl','YouTube','youtube.com']];
const socialCards={
 facebookUrl:{network:'facebook',description:'Noticias, coberturas y debates con nuestra comunidad.',icon:'<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M14 22v-9h3l.5-3.5H14V7.3c0-1 .3-1.8 1.8-1.8H18V2.4c-.4-.1-1.5-.2-2.7-.2-2.8 0-4.8 1.7-4.8 4.9v2.4H7.3V13h3.2v9z"/></svg>'},
 instagramUrl:{network:'instagram',description:'Así vivimos el Chaco en fotos y videos.',icon:'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.4" cy="6.7" r="1" fill="currentColor" stroke="none"/></svg>'}
};
function decorateSocialLink(a,key,label){
 const card=socialCards[key];if(!card){a.textContent=label+' →';return;}
 a.className='nc-social-card';a.dataset.network=card.network;
 const icon=document.createElement('span');icon.className='nc-social-icon';icon.setAttribute('aria-hidden','true');icon.innerHTML=card.icon;
 const copy=document.createElement('span');copy.className='nc-social-copy';
 const name=document.createElement('span');name.className='nc-social-name';name.textContent=label;
 const description=document.createElement('span');description.className='nc-social-description';description.textContent=card.description;copy.append(name,description);
 const arrow=document.createElement('span');arrow.className='nc-social-arrow';arrow.setAttribute('aria-hidden','true');arrow.textContent='→';
 a.append(icon,copy,arrow);
}
export function updateSocialPanel(settings=socialSettings){socialSettings=settings;const panel=document.querySelector('.nc-social-panel');if(!panel)return;const list=panel.querySelector('.nc-social-list');list.replaceChildren();for(const [key,label,host] of networks){try{const u=new URL(settings[key]);if(u.protocol!=='https:'||!(u.hostname===host||u.hostname.endsWith('.'+host)))continue;const a=document.createElement('a');a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';decorateSocialLink(a,key,label);list.append(a);}catch{}}panel.hidden=!list.childElementCount;}
export function mountEditorialBar(){const header=document.querySelector('.site-header');if(!header||header.dataset.ncBarMounted)return;header.dataset.ncBarMounted='1';
let bar=header.querySelector('.nc-editorial-bar');if(!bar){bar=document.createElement('div');bar.className='nc-editorial-bar';bar.innerHTML=editorialBarMarkup;header.append(bar);}
const date=bar.querySelector('.nc-date'),clock=bar.querySelector('.nc-clock'),weather=bar.querySelector('.nc-weather-value');
function tick(){const now=new Date();date.textContent=dateFormat.format(now);date.dateTime=now.toISOString();clock.textContent=timeFormat.format(now);clock.dateTime=now.toISOString();}tick();setInterval(tick,10000);
const ticker=bar.querySelector('.nc-ticker'),viewport=ticker.querySelector('.nc-ticker-window'),track=ticker.querySelector('.nc-ticker-track'),groups=[...track.querySelectorAll('.nc-ticker-group')],pause=ticker.querySelector('.nc-ticker-pause');
let signature='',pending=null,paused=false,staticSignature=null;
try{paused=localStorage.getItem('nc_ticker_paused')==='1';}catch{}
function size(){
 const width=viewport.clientWidth;if(!width)return;
 track.style.setProperty('--nc-ticker-width',width+'px');
 const distance=groups[0].getBoundingClientRect().width;
 track.style.setProperty('--nc-ticker-duration',Math.max(12,distance/55)+'s');
}
function normalize(items){const seen=new Set();return (Array.isArray(items)?items:[]).filter(x=>{
 if(!x||typeof x.title!=='string'||!x.title.trim()||typeof x.url!=='string'||!x.url.startsWith('/')||x.url.startsWith('//'))return false;
 // Accept only the two editorial routes, never an external or executable link.
 try{const u=new URL(x.url,location.origin);if(u.origin!==location.origin||!(/^\/noticias\/[a-z0-9-]+\/?$/i.test(u.pathname)||(u.pathname==='/noticia.html'&&u.searchParams.has('slug'))))return false;}catch{return false;}
 if(seen.has(x.url))return false;seen.add(x.url);return true;
 }).slice(0,8).map(x=>({title:x.title.trim(),url:x.url}));}
function render(items){
 const stories=normalize(items);const key=JSON.stringify(stories);if(key===signature){pending=null;return;}
 if(signature&&paused&&ticker.matches(':focus-within')){pending=items;return;}pending=null;signature=key;
 const entries=stories;ticker.hidden=!stories.length;
 for(let i=0;i<groups.length;i++){const fragment=document.createDocumentFragment();for(const story of entries){const a=document.createElement('a');a.className='nc-ticker-link';a.href=story.url;a.textContent=story.title;if(i)a.tabIndex=-1;fragment.append(a);}groups[i].replaceChildren(fragment);}
 ticker.classList.toggle('nc-ticker-empty',!stories.length);size();
}
function flush(){if(pending&&!ticker.matches(':hover,:focus-within'))render(pending);}
ticker.addEventListener('pointerleave',flush);ticker.addEventListener('focusout',()=>setTimeout(flush,0));
function syncPause(){ticker.classList.toggle('nc-ticker-paused',paused);pause.setAttribute('aria-pressed',String(paused));pause.setAttribute('aria-label',paused?'Reanudar desplazamiento de titulares':'Pausar desplazamiento de titulares');pause.title=paused?'Reanudar cinta':'Pausar cinta';pause.textContent=paused?'▶':'❚❚';}
pause.addEventListener('click',()=>{paused=!paused;try{localStorage.setItem('nc_ticker_paused',paused?'1':'0');}catch{}syncPause();});
syncPause();
const initial=[...groups[0].querySelectorAll('a')].map(a=>({title:a.textContent,url:a.getAttribute('href')}));if(initial.length){signature=JSON.stringify(normalize(initial));size();}else render([]);if(typeof ResizeObserver!=='undefined'){const resize=new ResizeObserver(size);resize.observe(viewport);}else window.addEventListener('resize',size);
document.fonts?.ready.then(size);
// The persistent header receives the existing static/live news events without restarting on identical lists.
document.addEventListener('nc:headlines',e=>{const news=normalize(e.detail);if(news.length||signature==='')render(news);});
// Periodic refresh uses the small published index, never Apps Script. Failed requests retain the last headlines.
let headlinesBusy=false;async function refreshHeadlines(){if(headlinesBusy||document.hidden)return;headlinesBusy=true;try{const r=await fetch('/data/list.json',{cache:'no-cache',signal:AbortSignal.timeout(8000)});if(!r.ok)return;const d=await r.json();if(!Array.isArray(d.articles))return;const news=normalize(d.articles.filter(a=>a.status==='published'&&a.slug&&(!a.expiresAt||[true,'true'].includes(a.permanent)||Date.parse(a.expiresAt)>Date.now())).map(a=>({title:a.title,url:'/noticias/'+encodeURIComponent(a.slug)+'/'})));const key=JSON.stringify(news);if(news.length&&key!==staticSignature){staticSignature=key;render(news);}}catch{}finally{headlinesBusy=false;}}
void refreshHeadlines();setInterval(refreshHeadlines,120000);
let refreshing=false;async function refresh(){if(refreshing)return;refreshing=true;try{const r=await fetch('/api/weather',{signal:AbortSignal.timeout(8000)});const data=await r.json();if(!r.ok||!data.ok||!Number.isFinite(data.temperature))throw Error();weather.textContent=`${Math.round(data.temperature)} °C · ${data.condition}${Number.isFinite(data.humidity)?' · Humedad '+Math.round(data.humidity)+' %':''}`;weather.closest('.nc-weather').hidden=false;weather.title='Estimación meteorológica para '+new Date(data.validAt).toLocaleString('es-AR',{timeZone:timezone});}catch{/* Retain the last valid weather reading; no technical notice to readers. */}finally{refreshing=false;}}
// No bloquea la portada ni depende de Apps Script. Se consulta después de inicializar el documento.
if(document.readyState==='complete')setTimeout(refresh,500);else window.addEventListener('load',()=>setTimeout(refresh,500),{once:true});setInterval(()=>{if(!document.hidden)void refresh();},15*60*1000);
document.addEventListener('click',e=>{if(e.target.closest('.nc-promo-play')){const b=document.querySelector('#nc-radio .nc-play');if(b&&b.getAttribute('aria-label')!=='Pausar radio')b.click();}});
}
