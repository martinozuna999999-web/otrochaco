import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {esc,short,safeUrl,dateAR} from '../public/js/markdown.mjs';
import {frontSelection,frontMarkup,newsCard,frontParts,headerShell,markupKey,authorBox} from '../public/js/front.mjs';
import {mediaUrl} from '../public/js/media-url.mjs';
import {articleBodyHtml,richPlain,articleSubtitle,articleExcerpt} from '../public/js/richtext.mjs';
const root=path.resolve(import.meta.dirname,'..');
const out=path.join(root,'public');
const input=path.join(out,'data/site.json');
const raw=JSON.parse(fs.readFileSync(input,'utf8'));
const S=raw.settings||{};
const all=Array.isArray(raw.articles)?raw.articles:[];
const valid=all.filter(a=>a.status==='published'&&a.id&&/^[a-z0-9-]{1,120}$/.test(a.slug||'')&&a.title&&(!a.expiresAt||[true,'true'].includes(a.permanent)||Date.parse(a.expiresAt)>Date.now()));
// Canonical production domain, including builds on Pages preview hosts.
const base='https://otrochaco.com.ar';
const socialFallback=base+'/images/og-portada-cuadrada.png';
const articleUrl=a=>`/noticias/${encodeURIComponent(a.slug)}/`;
const src=u=>mediaUrl(u,'https://otro-chaco-web.pages.dev',{relative:true})||'/images/placeholder.svg';
const officialProfiles=[['facebookUrl','facebook.com'],['instagramUrl','instagram.com'],['youtubeUrl','youtube.com']].flatMap(([key,host])=>{try{const u=new URL(S[key]);return u.protocol==='https:'&&(u.hostname===host||u.hostname.endsWith('.'+host))?[u.href]:[];}catch{return [];}});
const org={"@context":"https://schema.org","@type":"NewsMediaOrganization","@id":base+'/#organization',"name":S.siteName||'OTRO CHACO',"url":base,"logo":base+'/images/og-portada-cuadrada.png',...(officialProfiles.length?{sameAs:officialProfiles}:{})};
function meta(s){return esc(s||'');}
function socialImage(u){
  if(!u)return socialFallback;
  try{const url=new URL(src(u),base);return /^https?:$/.test(url.protocol)&&!(/\.svg$/i.test(url.pathname))?url.href:socialFallback;}catch{return socialFallback;}
}
const socialPreviews=new Map();
// Serve an actual JPEG from the production domain, not a WebP or an HTML endpoint.
async function generateSocialPreviews(){
  const folder=path.join(out,'images','social');
  fs.mkdirSync(folder,{recursive:true});
  for(const a of valid){
    if(!a.image)continue;
    try{
      const url=new URL(socialImage(a.image));
      if(url.origin!==base||!url.pathname.startsWith('/images/')||! /\.(webp|png|jpe?g|avif)$/i.test(url.pathname))continue;
      const local=path.resolve(out,'.'+decodeURIComponent(url.pathname));
      if(!local.startsWith(path.join(out,'images')+path.sep)||!fs.existsSync(local))continue;
      const key=createHash('sha256').update(fs.readFileSync(local)).digest('hex').slice(0,20);
      const name=key+'-og-v1.jpg';
      const dest=path.join(folder,name);
      if(!fs.existsSync(dest))await sharp(local,{limitInputPixels:50000000}).rotate().resize(1200,630,{fit:'cover',position:'centre'}).flatten({background:'#ffffff'}).jpeg({quality:80,mozjpeg:true}).toFile(dest);
      socialPreviews.set(a.slug,base+'/images/social/'+name);
    }catch(error){console.warn('Vista previa social:',a.slug,error.message);}
  }
}
function articleHtml(a){
  const title=`${a.title} | OTRO CHACO`,description=(a.origin==='rss'?articleExcerpt(a,190):short(richPlain(a.seoDescription||a.subtitle||a.body),190)),canonical=base+articleUrl(a);
  const body=articleBodyHtml(a,src),source=a.sourceName&&a.sourceUrl&&a.showSource!==false&&a.showSource!=='false'?`<div class="source"><a href="${meta(safeUrl(a.sourceUrl))}" target="_blank" rel="noopener noreferrer nofollow">Fuente: ${meta(a.sourceName)}</a></div>`:'';
  const hero=a.image?`<figure class="article-hero"><img src="${meta(src(a.image))}" alt="${meta(a.imageAlt||a.title)}"><figcaption>${source}</figcaption></figure>`:(source||'');
  let video='';
  if(a.videoUrl){try{const v=new URL(a.videoUrl);let id='';if(v.hostname==='youtu.be')id=v.pathname.slice(1);else if(['www.youtube.com','youtube.com','m.youtube.com','www.youtube-nocookie.com'].includes(v.hostname))id=v.searchParams.get('v')||(v.pathname.match(/\/embed\/([^/]+)/)||[])[1]||'';
    if(/^[\w-]{11}$/.test(id))video=`<div class="video-frame"><iframe src="https://www.youtube-nocookie.com/embed/${meta(id)}" title="Video relacionado" loading="lazy" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`;
  }catch{}}
  const shareImage=socialPreviews.get(a.slug)||socialImage(a.image);
  const shareDimensions=socialPreviews.has(a.slug)?'<meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">':'';
  const schema={"@context":"https://schema.org","@type":"NewsArticle",headline:a.title,description,mainEntityOfPage:canonical,datePublished:a.publishedAt,dateModified:a.updatedAt,author:{"@type":"Person",name:a.authorName||'Redacción OTRO CHACO'},publisher:org,image:shareImage};
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="max-image-preview:large"><title>${meta(title)}</title><meta name="description" content="${meta(description)}"><link rel="canonical" href="${meta(canonical)}"><meta property="og:type" content="article"><meta property="og:url" content="${meta(canonical)}"><meta property="og:title" content="${meta(a.title)}"><meta property="og:description" content="${meta(description)}"><meta property="og:image" content="${meta(shareImage)}"><meta property="og:image:secure_url" content="${meta(shareImage)}">${shareDimensions}<meta property="og:image:alt" content="${meta(a.imageAlt||a.title)}"><meta property="og:site_name" content="OTRO CHACO"><meta property="og:locale" content="es_AR"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${meta(a.title)}"><meta name="twitter:description" content="${meta(description)}"><meta name="twitter:image" content="${meta(shareImage)}"><link rel="stylesheet" href="/css/style.css?v=oc-social13"><script type="application/ld+json">${JSON.stringify(schema).replace(/</g,'\\u003c')}</script></head><body class="nc-editorial-v12"><header class="site-header nc-masthead"><div class="top-rule"></div><div class="wrap brandrow"><a href="/" class="brand" aria-label="OTRO CHACO"><img class="brand-seal" src="/images/otro-chaco-logo.svg" alt="OtroChaco."><span class="brand-text"><span class="brand-title">Otro<em>Chaco</em><i>.</i></span><small>Diario digital</small></span></a><div class="header-links"><a href="/comunidad.html">Comunidad</a><a href="/clasificados.html">Clasificados</a><a href="/cuenta.html">Mi cuenta</a><a href="/admin/">Redacción</a></div></div><nav class="nav"><div class="wrap" id="nav"><a href="/">Portada</a><a href="/?seccion=Policiales">Policiales</a><a href="/?seccion=Política">Política</a><a href="/?seccion=Economía">Economía</a><a href="/?seccion=Sociedad">Sociedad</a><a href="/?seccion=Locales">Locales</a><a href="/?seccion=Deportes">Deportes</a><a href="/?seccion=Cultura">Cultura</a><a href="/?seccion=Opinión">Opinión</a><a href="/clasificados.html">Clasificados</a></div></nav></header><main class="wrap article-layout"><article><div class="eyebrow">${meta(a.category||'ACTUALIDAD')}</div><h1 class="article-title">${meta(a.title)}</h1>${articleSubtitle(a)?`<p class="article-subtitle">${meta(articleSubtitle(a))}</p>`:''}<div class="byline">${a.columnistId?`<a href="/?seccion=Columnistas&autor=${encodeURIComponent(a.columnistId)}">${meta(a.authorName)}</a>`:meta(a.authorName||'Redacción OTRO CHACO')} · ${meta(dateAR(a.publishedAt))}</div>${hero}<div class="article-body">${body}</div>${video}${authorBox((raw.columnists||[]).find(p=>p.id===a.columnistId),src)}<section class="comments"><h2>Conversación</h2><p class="muted">Los comentarios se publican después de su moderación.</p><div id="comments-list"></div><form id="comment-form" class="stack"><textarea required maxlength="1800" placeholder="Escribí tu comentario..."></textarea><button class="btn" type="submit">Enviar comentario</button></form><p id="comment-status" aria-live="polite"></p></section></article><aside class="right-sidebar"><div id="ad-article" class="ad-slot"><span>PUBLICIDAD</span><b>Tu marca puede estar aquí</b><small>Anunciá en OTRO CHACO</small><a href="/publicidad.html">Consultar espacios</a></div><div class="aside-head">Más información</div><div id="more-news"></div></aside></main><footer><div class="wrap foot-content"><b>OTRO CHACO</b><span>Diario digital · Información y comunidad del Chaco</span></div></footer><script>window.NC_ARTICLE_ID=${JSON.stringify(a.id).replace(/</g,'\\u003c')};window.NC_ARTICLE_CATEGORY=${JSON.stringify(a.category||'').replace(/</g,'\\u003c')};</script><script type="module" src="/js/common.js?v=oc-rss-clean1"></script></body></html>`;
}
function ensureDir(p){fs.mkdirSync(p,{recursive:true});}
function writeArticles(){
  const folder=path.join(out,'noticias');ensureDir(folder);
  // Se reconstruyen únicamente los HTML generados; ningún dato privado se publica.
  for(const name of fs.readdirSync(folder)){const dest=path.join(folder,name);if(fs.statSync(dest).isDirectory())fs.rmSync(dest,{recursive:true,force:true});}
  for(const a of valid){const dir=path.join(folder,a.slug);ensureDir(dir);fs.writeFileSync(path.join(dir,'index.html'),headerShell(articleHtml(a),raw.categories,valid));}
}
function buildIndex(){
  const tpl=fs.readFileSync(path.join(root,'scripts/index.template.html'),'utf8');
  const parts=frontParts(valid,raw.banners,articleUrl,src);
  let page=tpl.replace('<!-- LEAD_STATIC -->',parts.lead).replace('<!-- NEWS_STATIC -->',parts.grid).replace('<!-- POLICE_STATIC -->',parts.police).replace('<!-- TOP_STATIC -->',parts.top).replace('<!-- INLINE_STATIC -->',parts.inline).replace('<!-- SIDE_STATIC -->',parts.side).replace('<!-- TITLE_STATIC -->',meta(S.heroTitle||'La actualidad del Chaco, en primer plano')).replace('<!-- ABOUT_STATIC -->',meta(S.about||'Información para entender lo que pasa. Diario digital.')).replace('<!-- SEO_JSON -->',`<link rel="canonical" href="${meta(base+'/')}"><meta property="og:url" content="${meta(base+'/')}"><script type="application/ld+json">${JSON.stringify(org).replace(/</g,'\\u003c')}</script>`);
  if(S.breakingText)page=page.replace('id="breaking" hidden','id="breaking"').replace('<span id="breaking-text"></span>',`<span id="breaking-text">${meta(S.breakingText)}</span>`);
  for(const [id,key] of [["lead-container","lead"],["news-grid","grid"],["policiales-grid","police"],["ad-top","top"],["ad-inline","inline"],["ad-side","side"]])page=page.replace(`id="${id}"`,`id="${id}" data-nc-markup="${markupKey(parts[key])}"`);
  page=headerShell(page,raw.categories,valid);
  fs.writeFileSync(path.join(out,'index.html'),page);
}
function sitemap(){const urls=[`${base}/`,`${base}/comunidad.html`,`${base}/clasificados.html`,`${base}/streaming.html`,...valid.map(a=>base+articleUrl(a))];fs.writeFileSync(path.join(out,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(url=>`<url><loc>${esc(url)}</loc></url>`).join('')}</urlset>`);}
// News sitemap: only original editorial articles, with their actual publication dates.
function newsSitemapXml(articles,base,esc,now=Date.now()){
 const recent=articles.filter(a=>{const date=Date.parse(a.publishedAt);return a.origin==='original'&&Number.isFinite(date)&&date<=now&&date>=now-48*60*60*1000;}).sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt)).slice(0,1000);
 return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n'+recent.map(a=>`<url><loc>${esc(base+'/noticias/'+encodeURIComponent(a.slug)+'/')}</loc><news:news><news:publication><news:name>OTRO CHACO</news:name><news:language>es</news:language></news:publication><news:publication_date>${new Date(a.publishedAt).toISOString()}</news:publication_date><news:title>${esc(a.title)}</news:title></news:news></url>`).join('\n')+'\n</urlset>\n';
}
const clean=valid.map(({__row,body,...rest})=>rest.origin==='rss'?{...rest,subtitle:articleSubtitle({...rest,body}),seoDescription:articleExcerpt({...rest,body},190)}:rest);
fs.writeFileSync(path.join(out,'data/list.json'),JSON.stringify({...raw,articles:clean}));
await generateSocialPreviews();
writeArticles();buildIndex();sitemap();
fs.writeFileSync(path.join(out,'news-sitemap.xml'),newsSitemapXml(valid,base,esc));
console.log(`OTRO CHACO compilado: ${valid.length} noticias; ${raw.banners?.length||0} banners.`);
