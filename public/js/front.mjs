import {readFrame,frameStyle} from './photo-frame.mjs';
import {esc,short,dateAR} from './markdown.mjs';
import {richPlain} from './richtext.mjs';
export function newsCard(a,link,src,{summary=true}={}){
 return `<a class="news-card" href="${esc(link(a))}">${a.image?`<img loading="lazy" decoding="async" style="${frameStyle(readFrame(a.image))}" src="${esc(src(a.image))}" alt="${esc(a.imageAlt||'')}">`:''}<div class="news-card-copy"><span class="eyebrow">${esc(a.category||'Actualidad')}</span><h3>${esc(a.title)}</h3>${summary?`<p>${esc(short(richPlain(a.subtitle||a.body),110))}</p>`:''}<small>${a.columnistId?esc(a.authorName)+' · ':''}${esc(dateAR(a.publishedAt))}</small></div></a>`;
}
export function frontSelection(items){
 const lead=items.find(a=>a.featured===true||a.featured==='true')||items[0];
 if(!lead)return {lead:null,latest:[],secondary:[],remaining:[]};
 const rest=items.filter(a=>a.id!==lead.id),secondary=rest.slice(0,2),latest=rest.slice(2,7),remaining=rest.slice(7);
 return {lead,latest,secondary,remaining};
}
export function frontMarkup(items,link,src){
 const {lead:a,latest,secondary}=frontSelection(items);if(!a)return '';
 const image=src(a.image)||'/images/placeholder.svg';
 return `<div class="nc-front-leads"><div class="nc-lead-column"><a class="lead-card" href="${esc(link(a))}"><img loading="eager" fetchpriority="high" style="${frameStyle(readFrame(a.image))}" src="${esc(image)}" alt="${esc(a.imageAlt||'')}"><div class="lead-copy"><span class="eyebrow">${esc(a.category||'Actualidad')}</span><h2>${esc(a.title)}</h2><p>${esc(short(a.subtitle||'',260))}</p></div></a>${secondary.length?`<div class="nc-lead-secondary">${secondary.map(a=>newsCard(a,link,src,{summary:false})).join('')}</div>`:''}</div>${latest.length?`<section class="nc-latest"><h2>En el día</h2>${latest.map(a=>`<a class="nc-latest-item" href="${esc(link(a))}"><img loading="lazy" decoding="async" style="${frameStyle(readFrame(a.image))}" src="${esc(src(a.image)||'/images/placeholder.svg')}" alt="${esc(a.imageAlt||'')}"><div><span class="eyebrow">${esc(a.category||'Actualidad')}</span><h3>${esc(a.title)}</h3><small>${esc(dateAR(a.publishedAt))}</small></div></a>`).join('')}<a class="nc-more-link" href="#news-grid">Ver más noticias →</a></section>`:''}</div>`;
}

// Un único renderizador para el HTML compilado y las actualizaciones en el navegador.
function mobileNavMarkup(categories){
 const names=[...new Map(categories.filter(c=>c?.name&&c.enabled!==false&&c.enabled!=='false').map(c=>[String(c.name).trim().toLocaleLowerCase('es-AR'),String(c.name).trim()])).values()];
 const preferred=['Actualidad','Política','Economía'];
 const visible=preferred.map(n=>names.find(x=>x.toLocaleLowerCase('es-AR')===n.toLocaleLowerCase('es-AR'))).filter(Boolean);
 const rest=names.filter(n=>!visible.includes(n)&&n!=='Columnistas'&&n!=='Clasificados'&&n!=='TV en vivo');
 const link=n=>`<a href="/?seccion=${encodeURIComponent(n)}">${esc(n)}</a>`;
 return '<div class="nav-mobile" role="group" aria-label="Navegación móvil"><a href="/">Portada</a>'+visible.map(link).join('')+'<details class="nav-mobile-more"><summary>Ver más</summary><div class="nav-mobile-panel">'+rest.map(link).join('')+'<a href="/streaming.html">TV en vivo</a><a href="/?seccion=Columnistas">Columnistas</a><a href="/clasificados.html">Clasificados</a></div></details></div>';
}
export function navMarkup(categories){
 const featured=['Actualidad','Policiales','Política','Economía','Sociedad','Locales','Interior','Educación','Salud','Deportes','Cultura','Opinión','Columnistas'];
 const cats=categories?.length?[...categories.filter(c=>c.name!=='Columnistas'),{name:'Columnistas'}]:featured.map(name=>({name}));
 const ordered=[...cats].sort((a,b)=>{const ai=featured.indexOf(a.name),bi=featured.indexOf(b.name);return (ai<0?100:ai)-(bi<0?100:bi);});
 const primary=ordered.filter(c=>featured.includes(c.name)),extra=ordered.filter(c=>!featured.includes(c.name));
 const link=c=>`<a href="/?seccion=${encodeURIComponent(c.name)}">${esc(c.name)}</a>`;
 return '<a href="/">Portada</a>'+primary.map(link).join('')+(extra.length?`<details class="nav-more"><summary>Más secciones</summary><div class="nav-more-panel">${extra.map(link).join('')}</div></details>`:'')+'<a href="/streaming.html">TV en vivo</a><a href="/clasificados.html">Clasificados</a>'+mobileNavMarkup(ordered);
}
export function bannerMarkup(b,src,wide=false){if(!b)return wide?`<div class="ad-banner"><strong>Tu marca puede estar aquí</strong><span>PUBLICIDAD · Anunciá en OTRO CHACO</span><a href="/publicidad.html">Consultar espacios</a></div>`:`<div class="ad-slot"><span>PUBLICIDAD</span><b>Tu marca puede estar aquí</b><small>Anunciá en OTRO CHACO</small><a href="/publicidad.html">Consultar espacios</a></div>`;
 const url=/^https:\/\//i.test(b.url||'')?b.url:'/publicidad.html';return `<div class="ad-card"><span>PUBLICIDAD</span><a href="${esc(url)}" target="_blank" rel="noopener sponsored noreferrer">${b.image?`<img src="${esc(src(b.image))}" alt="${esc(b.title)}">`:`<strong>${esc(b.title)}</strong>`}</a></div>`;
}
export function frontParts(articles,banners,link,src,section='',term=''){
 const filtered=articles.filter(a=>(section||term||!a.columnistId||a.featured===true||a.featured==='true')&&(!section||String(a.category).toLocaleLowerCase('es-AR')===section.toLocaleLowerCase('es-AR'))&&(!term||[a.title,a.subtitle,a.category,a.authorName].join(' ').toLocaleLowerCase('es-AR').includes(term)));
 const card=a=>newsCard(a,link,src),listed=(section||term?filtered:frontSelection(filtered).remaining).slice(0,60);
 const active=placement=>(banners||[]).filter(x=>x.placement===placement&&/^https:\/\//i.test(x.image||'')).at(-1);
 return {count:filtered.length,lead:section||term?'':frontMarkup(filtered,link,src),grid:listed.length?listed.map(card).join(''):(filtered.length?'':'<div class="empty"><h2>No hay noticias disponibles</h2><p>Podés consultar otras secciones o volver más tarde.</p></div>'),police:articles.filter(a=>String(a.category).toLowerCase()==='policiales').slice(0,4).map(card).join('')||'<p class="muted">Todavía no hay publicaciones en esta sección.</p>',top:active('cabecera')?bannerMarkup(active('cabecera'),src,true):'',inline:bannerMarkup(active('entre-noticias'),src,true),side:bannerMarkup(active('lateral'),src)};
}

export const radioPlaceholder=`<div class="nc-header-media" data-radio-placeholder><div class="nc-radio" ><div class="nc-radio-top"><b>◉ OTRO CHACO RADIO</b><span>Programación automática</span></div><div class="nc-radio-controls"><button type="button" class="nc-play" disabled aria-label="Reproducir radio">▶</button><div class="nc-radio-info"><span class="nc-now" role="status">Escuchá nuestra programación</span><progress value="0" max="1" aria-label="Progreso del audio"></progress></div><label class="nc-volume" title="Volumen"><span aria-hidden="true">♪</span><input type="range" min="0" max="1" step="0.05" value="0.25" aria-label="Volumen"></label></div></div></div>`;
export const editorialBarMarkup=`<div class="wrap nc-bar-inner"><div class="nc-datetime"><time class="nc-date">Argentina</time><time class="nc-clock"></time><span>Resistencia, Chaco</span></div><div class="nc-weather" hidden><span class="nc-weather-value"></span><a href="https://www.met.no/en" target="_blank" rel="noopener noreferrer" title="Estimación meteorológica de MET Norway, adaptada al español">MET Norway</a></div></div><section class="nc-ticker nc-ticker-running" aria-label="Últimas noticias"><b>ÚLTIMAS NOTICIAS</b><div class="nc-ticker-window"><div class="nc-ticker-track"><div class="nc-ticker-group"></div><div class="nc-ticker-group nc-ticker-copy" aria-hidden="true"></div></div></div><button type="button" class="nc-ticker-pause" aria-label="Pausar desplazamiento de titulares" aria-pressed="false" title="Pausar cinta">❚❚</button></section>`;
export function headerShell(html,cats,articles){
 const headlines=(articles||[]).slice(0,8).map(a=>({title:a.title,url:'/noticias/'+encodeURIComponent(a.slug)+'/'}));
 const group=(duplicate)=>headlines.map(a=>`<a class="nc-ticker-link" href="${esc(a.url)}"${duplicate?' tabindex="-1"':''}>${esc(a.title)}</a>`).join('');
 const bar=editorialBarMarkup.replace('<div class="nc-ticker-group"></div>',`<div class="nc-ticker-group">${group(false)}</div>`).replace('<div class="nc-ticker-group nc-ticker-copy" aria-hidden="true"></div>',`<div class="nc-ticker-group nc-ticker-copy" aria-hidden="true">${group(true)}</div>`);
 return html.replace(/(<div class="header-links">[\s\S]*?<\/div>)(<\/div><nav)/,(_,links,rest)=>links+radioPlaceholder+rest).replace(/(<div class="wrap" id="nav">)[\s\S]*?(<\/div><\/nav>)/,(_,a,b)=>a+navMarkup(cats)+b).replace('</header>',()=>'<div class="nc-editorial-bar">'+bar+'</div></header>');
}
// Fingerprint only of the rendered slot (not of a secret or authorization token).
export function markupKey(markup){let h=2166136261;for(let i=0;i<markup.length;i++)h=Math.imul(h^markup.charCodeAt(i),16777619);return markup.length+'-'+(h>>>0).toString(16);}


export const profileUrl=(p,page=1)=>'/?seccion=Columnistas&autor='+encodeURIComponent(p.id)+(page>1?'&pagina='+page:'');
const https=v=>/^https:\/\//i.test(String(v||''))?String(v):'';
export function authorBox(p,src){if(!p)return '';return `<section class="panel" style="margin:24px 0"><div style="display:flex;gap:16px;flex-wrap:wrap">${p.image?`<img src="${esc(src(p.image))}" alt="${esc(p.name)}" style="width:90px;height:110px;object-fit:cover">`:''}<div style="flex:1;min-width:160px"><small>ACERCA DEL AUTOR</small><h3>${esc(p.name)}</h3><p>${esc(short(p.bio||'',300))}</p><a href="${esc(profileUrl(p))}"><strong>Ver más sobre el autor y sus publicaciones →</strong></a></div></div></section>`;}
export function columnistsMarkup(profiles,link,src,author='',term='',page=1){
 const all=Array.isArray(profiles)?profiles:[],filtered=all.filter(p=>(!author||p.id===author)&&(!term||[p.name,p.bio,...(p.columns||[]).map(c=>c.title)].join(' ').toLocaleLowerCase('es-AR').includes(term)));
 if(!filtered.length)return '<div class="empty"><p>Columnistas no disponibles.</p></div>';
 return filtered.map(p=>{
 const cols=[...(p.columns||[])].sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt)),pages=Math.max(1,Math.ceil(cols.length/10)),n=Math.min(pages,Math.max(1,Number(page)||1));
 const items=author?cols.slice((n-1)*10,n*10):cols.slice(0,3);
 const socials=[['Instagram',p.instagram],['Facebook',p.facebook],['YouTube',p.youtube],['Sitio web',p.website]].filter(x=>https(x[1])).map(([label,url])=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer"><strong>${label}</strong></a>`).join(' · ');
 let works=[];try{works=JSON.parse(p.works||'[]');}catch{}if(!Array.isArray(works))works=[];
 return `<section class="panel" style="grid-column:1/-1"><div style="display:flex;flex-wrap:wrap;gap:20px;align-items:flex-start;padding:12px">${p.image?`<img loading="lazy" alt="${esc(p.name)}" src="${esc(src(p.image))}" style="width:130px;height:160px;object-fit:cover">`:''}<div style="flex:1;min-width:180px"><h2><a href="${esc(profileUrl(p))}">${esc(p.name)}</a></h2>${p.profession?`<p><strong>${esc(p.profession)}</strong></p>`:''}<p style="white-space:pre-line">${esc(author?p.bio:short(p.bio||'',450))}</p>${author&&socials?`<p>${socials}</p>`:''}${author&&works.length?`<h3>Obras y proyectos</h3>${works.map(w=>`<div style="display:flex;gap:14px;margin:16px 0">${https(w.image)?`<img loading="lazy" decoding="async" src="${esc(src(w.image))}" alt="" style="width:80px;object-fit:contain;align-self:start">`:''}<div><strong>${esc(w.title)}</strong><p>${esc(w.description||'')}</p>${https(w.url)?`<a href="${esc(w.url)}" target="_blank" rel="noopener noreferrer">Consultar obra o proyecto →</a>`:''}</div></div>`).join('')}`:''}<h3>${author?'Columnas publicadas':'Últimas columnas'}</h3>${items.length?items.map(c=>`<div style="margin:12px 0"><a href="${esc(link(c))}"><strong>${esc(c.title)}</strong></a><br><small class="muted">${esc(dateAR(c.publishedAt))}</small></div>`).join(''):'<p class="muted">Todavía no ha publicado columnas.</p>'}${author?`<p>${n>1?`<a href="${esc(profileUrl(p,n-1))}">← Anterior</a> · `:''}Página ${n} de ${pages}${n<pages?` · <a href="${esc(profileUrl(p,n+1))}">Siguiente →</a>`:''}</p><a href="/?seccion=Columnistas">← Todos los columnistas</a>`:`<a href="${esc(profileUrl(p))}"><strong>Ver perfil y todas sus columnas →</strong></a>`}</div></div></section>`;
 }).join('');
}

// Reading recommendations: prefer the same section, preserve recent order, and exclude the open story.
export function relatedArticles(items,current,limit=6){
 const seen=new Set([current?.slug].filter(Boolean)),category=String(current?.category||'').toLocaleLowerCase('es-AR'),same=[],other=[];
 for(const a of items||[]){
  if(!a?.slug||!a.title||a.id===current?.id||seen.has(a.slug)||a.status&&a.status!=='published'||a.expiresAt&&![true,'true'].includes(a.permanent)&&Date.parse(a.expiresAt)<=Date.now())continue;
  seen.add(a.slug);(category&&String(a.category||'').toLocaleLowerCase('es-AR')===category?same:other).push(a);
 }
 return same.concat(other).slice(0,limit);
}
export function relatedMarkup(items,current,link){
 return relatedArticles(items,current).map(a=>`<a class="aside-link" href="${esc(link(a))}"><span class="asidetag">${esc(a.category||'Actualidad')}</span>${esc(a.title)}</a>`).join('');
}
export function articleVideo(value){
 try{const v=new URL(value);let id='';if(v.hostname==='youtu.be')id=v.pathname.slice(1);else if(['www.youtube.com','youtube.com','m.youtube.com','www.youtube-nocookie.com'].includes(v.hostname))id=v.searchParams.get('v')||(v.pathname.match(/\/embed\/([^/]+)/)||[])[1]||'';
 if(/^[\w-]{11}$/.test(id))return `<div class="video-frame"><iframe src="https://www.youtube-nocookie.com/embed/${esc(id)}" title="Video relacionado" loading="lazy" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`;}catch{}
 return '';
}
