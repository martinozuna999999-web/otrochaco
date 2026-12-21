import {frontParts,markupKey,columnistsMarkup} from '../front.mjs?v=oc-rss-clean1';
import {mediaUrl} from '../media-url.mjs';
let staticSnapshot=null,staticRequest=null,liveSnapshot=null,liveRequest=null,liveAt=0,staticAt=0;
function getStatic(){if(staticSnapshot&&Date.now()-staticAt<60000)return Promise.resolve(staticSnapshot);return staticRequest??=fetch('/data/list.json',{signal:AbortSignal.timeout(8000)}).then(r=>{if(!r.ok)throw Error('Índice no disponible');return r.json();}).then(d=>{staticAt=Date.now();return staticSnapshot=d;}).catch(()=>staticSnapshot).finally(()=>staticRequest=null);}
function getLive(){if(liveSnapshot&&Date.now()-liveAt<60000)return Promise.resolve(liveSnapshot);return liveRequest??=fetch('/api/news').then(async r=>{const v=await r.json();if(!r.ok||!v.ok||!Array.isArray(v.data?.articles))throw Error('Noticias no disponibles');liveAt=Date.now();return liveSnapshot=v.data;}).catch(()=>null).finally(()=>liveRequest=null);}
export async function init(root,url,breaking,articleIdFromHtml){
const $=s=>root.querySelector(s)||(breaking?.matches(s)?breaking:breaking?.querySelector(s))||null;
const q=url.searchParams,section=q.get('seccion')||'',term=(q.get('q')||'').trim().toLocaleLowerCase('es-AR');
if(root.isConnected)document.body.dataset.front=section||term?'listing':'cover';
// A published HTML article is the fastest, canonical reading path. Editorial timestamp
// differences must never send a reader back through the slower live Apps Script bridge.
let compiled=new Set();
const link=a=>compiled.has(a.slug)?'/noticias/'+encodeURIComponent(a.slug)+'/':'/noticia.html?slug='+encodeURIComponent(a.slug);

const src=value=>mediaUrl(value,location.origin,{relative:true})||'/images/placeholder.svg';
let articles=[], lastData=null;
const desired=new Map();
function setHtml(selector,markup){const el=$(selector);if(!el||desired.get(selector)===markup)return;desired.set(selector,markup);const key=markupKey(markup);if(el.dataset.ncMarkup===key)return;el.dataset.ncMarkup=key;const template=document.createElement('template');template.innerHTML=markup;el.replaceChildren(template.content);}
function setText(selector,text){const el=$(selector);if(el&&el.textContent!==text)el.textContent=text;}
function publishHeadlines(){if(root.isConnected)document.dispatchEvent(new CustomEvent('nc:headlines',{detail:articles.slice(0,8).map(a=>({title:a.title,url:link(a)}))}));}
root.ncPublishHeadlines=publishHeadlines;
function render(data){
 if(!data||data===lastData)return;lastData=data;
 articles=(data.articles||[]).filter(a=>a.status==='published'&&(!a.expiresAt||a.permanent===true||a.permanent==='true'||Date.parse(a.expiresAt)>Date.now()));
 const s=data.settings||{},parts=frontParts(articles,data.banners,link,src,section,term);
 const directory=section==='Columnistas';
 let directoryName='';
 if(directory){
  const profiles=[...(data.columnists||[])],author=q.get('autor')||'';
  const micaela={id:'micaela-sotelo',name:'Micaela Sotelo',profession:'Historietista chaqueña y docente en formación',bio:'En su primera historieta para Otro Chaco, una pregunta de la maestra cambia el rumbo de la clase. ¿Qué puede hacer distinto para que Mateo también participe?',image:''};
  const existing=profiles.findIndex(p=>p.id===micaela.id||p.name?.trim().toLowerCase()==='micaela sotelo');
  const profile=existing<0?micaela:{...micaela,...profiles[existing]};
  const story={title:'Cuando cambia el aula, todos aprenden',publishedAt:'2026-12-19T18:00:00-03:00'};
  profile.columns=[story,...(profile.columns||[]).filter(c=>c.title!==story.title)];
  if(existing<0)profiles.push(profile);else profiles[existing]=profile;
  const selected=author===micaela.id?profile.id:author;
  parts.grid=columnistsMarkup(profiles,c=>c===story?'#historietas/cuando-cambia-el-aula':link(c),src,selected,term,q.get('pagina'));
  parts.count=selected?profiles.filter(p=>p.id===selected).length:profiles.length;
  parts.lead='';
  directoryName=profiles.find(p=>p.id===selected)?.name;
 }
 publishHeadlines();
 if(s.about)setText('#page-subtitle',s.about);
 if($('#breaking')){$('#breaking').hidden=!s.breakingText;setText('#breaking-text',s.breakingText||'');}
 setText('#page-title',section||(term?`Resultados de «${q.get('q')}»`:(s.heroTitle||'La actualidad del Chaco, en primer plano')));
 
 setText('#list-heading',(directory&&q.get('autor')?directoryName:section)|| (term?'Resultados de búsqueda':'Últimas noticias'));
 setHtml('#lead-container',parts.lead);setHtml('#news-grid',parts.grid);setHtml('#policiales-grid',parts.police);
 const pg=$('#policiales-grid');if(pg){pg.hidden=!!(section||term);if(pg.previousElementSibling)pg.previousElementSibling.hidden=pg.hidden;}
 if(section){const cta=$('.newsroom-cta');if(cta){cta.href=directory?'/admin/#columnists':'/admin/#articles?category='+encodeURIComponent(section);cta.textContent=directory?'+ Crear columnista':'+ Añadir noticia en '+section;}}
 setHtml('#ad-top',parts.top);setHtml('#ad-inline',parts.inline);setHtml('#ad-side',parts.side);
 if(root.isConnected)delete document.body.dataset.ncQueryPending;
}
 // Guardamos únicamente la noticia elegida en esta pestaña para abrirla sin otra espera.
 root.addEventListener('click',event=>{
   const el=event.target.closest('a[href*="/noticia.html?slug="]');
   if(!el)return;
   try{
     const target=new URL(el.href,location.origin),selected=articles.find(x=>x.slug===target.searchParams.get('slug'));
     if(!selected||!selected.body||selected.status!=='published'||(selected.expiresAt&&!([true,'true'].includes(selected.permanent))&&Date.parse(selected.expiresAt)<=Date.now()))return;
     sessionStorage.setItem('nc_article_shortcache',JSON.stringify({at:Date.now(),item:selected}));
     sessionStorage.setItem('nc_related_shortcache',JSON.stringify(articles.slice(0,25).map(({id,slug,title,category})=>({id,slug,title,category,compiled:compiled.has(slug)}))));
   }catch{}
 },true);
 // Solo el directorio de columnistas evita la caché del navegador y del puente
 // editorial. Las demás secciones conservan exactamente su estrategia anterior.
 const directory=section==='Columnistas';
 const pending=directory
   ?fetch('/api/news?revisar=1',{cache:'no-store'}).then(async r=>{const v=await r.json();if(!r.ok||!v.ok||!Array.isArray(v.data?.articles)||!Array.isArray(v.data?.columnists))return null;return v.data;}).catch(()=>null)
   :getLive();
 const snapshot=directory
   ?await fetch('/data/list.json',{cache:'no-store',signal:AbortSignal.timeout(8000)}).then(r=>{if(!r.ok)throw Error('Índice no disponible');return r.json();}).catch(()=>staticSnapshot)
   :await getStatic();
 if(snapshot)compiled=new Set((snapshot.articles||[]).map(a=>a.slug).filter(Boolean));
 const initial=directory?(Array.isArray(snapshot?.columnists)?snapshot:(Array.isArray(liveSnapshot?.columnists)?liveSnapshot:null)):(snapshot||liveSnapshot);
 if(initial)render(initial);
 else if(!root.querySelector('.lead-card')||section||term)render({articles:[],settings:{},banners:[]});
 // Never replace a populated static page with an unavailable response. Subsequent
 // updates patch only changed slots; an identical index preserves the image DOM.
 void pending.then(fresh=>{if(fresh&&fresh!==initial)render(fresh);});
}
