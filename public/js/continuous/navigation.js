import {getPublicBanners} from '../public-banners.mjs?v=1';
import {mediaUrl} from '../media-url.mjs';
import {escaped} from '../api.js?v=nc8';
const modules={home:'site',live:'live-article',article:'article',community:'community',classifieds:'classifieds',contact:'contact',account:'account'};
const known={'/':'home','/index.html':'home','/noticia.html':'live','/noticia':'live','/comunidad.html':'community','/comunidad':'community','/clasificados.html':'classifieds','/clasificados':'classifieds','/contacto.html':'contact','/contacto':'contact','/cuenta.html':'account','/cuenta':'account','/publicidad.html':'plain','/publicidad':'plain'};
function kind(u){return u.origin===location.origin&&(known[u.pathname]||(/^\/noticias\/[a-z0-9-]+\/?$/i.test(u.pathname)?'article':null));}
function actual(u){return u.pathname+u.search+u.hash;}
function articleId(doc){const s=[...doc.querySelectorAll('script:not([src])')].map(x=>x.textContent).find(x=>x.includes('window.NC_ARTICLE_ID='));try{return JSON.parse(s.match(/window\.NC_ARTICLE_ID\s*=\s*("(?:[^"\\]|\\.)*")/)[1]);}catch{return '';}}
async function updateAds(root){
 const points=[['ad-top','cabecera'],['ad-inline','entre-noticias'],['ad-side','lateral'],['ad-article','lateral']];
 if(!points.some(([id])=>root.querySelector('#'+id)))return;
 try{
  const data=await getPublicBanners();if(!data||!root.isConnected)return;
  for(const [id,pos] of points){
   const el=root.querySelector('#'+id),a=data.find(x=>x.placement===pos);if(!el)continue;if(!a){if(id==='ad-article')el.querySelector('.ad-card')?.remove();continue;}
   const image=mediaUrl(a.image),url=/^https:\/\//i.test(a.url)?a.url:'/publicidad.html',title=escaped(a.title||'Publicidad');
   const content=image?`<a target="_blank" rel="noopener sponsored noreferrer" href="${escaped(url)}"><img loading="lazy" decoding="async" src="${escaped(image)}" alt="${title}"></a>`:`<strong>${title}</strong>`;
   const markup=`<div class="ad-card"><span>PUBLICIDAD</span>${content}</div>`;const old=el.querySelector(':scope > .ad-card');if(old?.outerHTML===markup)continue;const template=document.createElement('template');template.innerHTML=markup;if(old)old.replaceWith(template.content);else el.prepend(template.content);
  }
 }catch{}
}
export function startNavigation(afterPage){
 if(!kind(new URL(location.href))||!document.querySelector('.site-header')||!document.querySelector('main'))return;
 let seq=0,controller,current=new URL(location.href);
 // Keep at most one prefetched article, so opening it reuses the same in-flight HTML.
 let warm=null,hoverTimer=0,hoverLink=null;
 function warmArticle(target){
  if(kind(target)!=='article'||navigator.connection?.saveData||/^(slow-2g|2g)$/.test(navigator.connection?.effectiveType||''))return;
  const key=target.pathname+target.search;
  if(warm?.key===key&&Date.now()-warm.at<15000)return;
  warm?.controller.abort();
  const controller=new AbortController();
  const entry={key,at:Date.now(),controller,promise:null};
  const timeout=setTimeout(()=>controller.abort(),6000);
  entry.promise=fetch(key,{signal:controller.signal}).then(async r=>{if(!r.ok)throw Error('HTTP '+r.status);return await r.text();}).catch(()=>null).finally(()=>clearTimeout(timeout));
  warm=entry;
 }
 function intent(e){const a=e.target.closest?.('a[href]');if(!a||(a.target&&a.target!=='_self'))return;try{warmArticle(new URL(a.href));}catch{}}
 document.addEventListener('pointerdown',intent,{passive:true,capture:true});
 document.addEventListener('focusin',intent);
 document.addEventListener('pointerover',e=>{if(e.pointerType!=='mouse')return;const link=e.target.closest?.('a[href]');if(!link||link===hoverLink)return;clearTimeout(hoverTimer);hoverLink=link;hoverTimer=setTimeout(()=>{if(link.isConnected)intent(e);},140);},{passive:true});
 document.addEventListener('pointerout',e=>{if(hoverLink&&!hoverLink.contains(e.relatedTarget)){clearTimeout(hoverTimer);hoverLink=null;}},{passive:true});
 history.replaceState({...history.state,ncRadio:true,scroll:scrollY},'',location.href);history.scrollRestoration='manual';
 function active(u){document.querySelectorAll('.nav a').forEach(a=>{const x=new URL(a.href);a.classList.toggle('active',x.pathname===u.pathname&&x.search===u.search);});}
 function init(root,u,type,id,prepared=false){window.NC_ARTICLE_ID=id||root.dataset.articleId||'';afterPage();active(u);if(type!=='home')void updateAds(root);if(!prepared&&modules[type])void import('./'+modules[type]+'.js?v='+ (type==='home'?'oc-editorial8':(type==='live'||type==='article'?'oc-editorial8':'nc8'))).then(m=>{if(root.isConnected)return m.init(root,u,document.querySelector('#breaking'),id);}).catch(e=>console.warn('Vista NC:',e));}
 async function go(target,{pop=false,restore=0}={}){
  const type=kind(target);if(!type)return;const id=++seq;controller?.abort();controller=new AbortController();clearTimeout(hoverTimer);hoverLink=null;
  if(warm&&warm.key!==target.pathname+target.search){warm.controller.abort();warm=null;}document.querySelector('main')?.setAttribute('aria-busy','true');
  try{const key=target.pathname+target.search;let html=null;
   if(type==='article'&&warm?.key===key&&Date.now()-warm.at<15000){const entry=warm;warm=null;const signal=controller.signal;const cancel=()=>entry.controller.abort();signal.addEventListener('abort',cancel,{once:true});try{html=await entry.promise;}finally{signal.removeEventListener('abort',cancel);}if(id!==seq)return;}
   if(html===null){const r=await fetch(key,{signal:controller.signal});if(!r.ok)throw Error('HTTP '+r.status);html=await r.text();}
   const doc=new DOMParser().parseFromString(html,'text/html');const next=doc.querySelector('main');if(!next||!doc.querySelector('.site-header'))throw Error('Página no disponible');if(id!==seq)return;
   const root=document.importNode(next,true), sourceBreaking=doc.querySelector('#breaking');
   const breaking=sourceBreaking?document.importNode(sourceBreaking,true):null;
   // Same off-DOM preparation as Info Gran Chaco; keep radio/header mounted.
   const prepareHome=type==='home'&&(target.searchParams.has('seccion')||target.searchParams.has('q'));
   if(prepareHome){const home=await import('./site.js?v=oc-editorial8');await home.init(root,target,breaking,articleId(doc));if(id!==seq)return;}
   if(type==='live'){const live=await import('./live-article.js?v=oc-editorial8');await live.init(root,target,breaking,articleId(doc));if(id!==seq){root.dispatchEvent(new Event('oc:dispose'));return;}}
   if(!pop){history.replaceState({...history.state,scroll:scrollY},'',location.href);history.pushState({ncRadio:true,scroll:0},'',actual(target));}
   document.querySelector('#breaking')?.remove();if(breaking)document.querySelector('.site-header').after(breaking);
   const previous=document.querySelector('main');previous.dispatchEvent(new Event('oc:dispose'));previous.replaceWith(root);const foot=doc.querySelector('footer');if(foot&&document.querySelector('footer'))document.querySelector('footer').replaceWith(document.importNode(foot,true));
   document.body.dataset.page=type==='home'?'home':'';document.body.dataset.front=type==='home'?(target.searchParams.has('seccion')||target.searchParams.has('q')?'listing':'cover'):'';document.title=root.dataset.articleTitle||doc.title;current=target;
   for(const selector of ['link[rel="canonical"]','meta[name="description"]','meta[property^="og:"]','meta[name^="twitter:"]','script[type="application/ld+json"]']){document.head.querySelectorAll(selector).forEach(n=>n.remove());doc.head.querySelectorAll(selector).forEach(n=>document.head.append(document.importNode(n,true)));}
   document.querySelectorAll('.nav-more,.nav-mobile-more').forEach(d=>d.removeAttribute('open'));if(!pop){root.setAttribute('tabindex','-1');root.focus({preventScroll:true});}window.scrollTo({top:restore,left:0,behavior:'instant'});if(target.hash){try{document.getElementById(decodeURIComponent(target.hash.slice(1)))?.scrollIntoView();}catch{}}
   delete document.body.dataset.ncQueryPending;root.ncPublishHeadlines?.();init(root,target,type,articleId(doc),prepareHome||type==='live');
  }catch(e){if(id!==seq||e.name==='AbortError')return;console.warn('Navegación NC:',e);location.href=actual(target);}finally{if(id===seq)document.querySelector('main')?.removeAttribute('aria-busy');}
 }
 document.addEventListener('click',e=>{if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;const a=e.target.closest('a[href]');if(!a||a.hasAttribute('download')||(a.target&&a.target!=='_self'))return;const raw=a.getAttribute('href');if(raw.startsWith('#'))return;const u=new URL(a.href);if(!kind(u))return;e.preventDefault();void go(u);});
 document.addEventListener('submit',e=>{if(e.target.id!=='search-form')return;e.preventDefault();const u=new URL('/',location.origin);u.search=new URLSearchParams(new FormData(e.target));void go(u);});
 window.addEventListener('popstate',e=>{const u=new URL(location.href);if(!kind(u))return location.reload();if(u.pathname===current.pathname&&u.search===current.search){current=u;return;}void go(u,{pop:true,restore:e.state?.scroll||0});});
 init(document.querySelector('main'),current,kind(current),articleId(document));
}
