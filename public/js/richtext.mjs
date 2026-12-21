/** Representación editorial estructurada: texto y formato, nunca HTML arbitrario. */
import {markdown,esc} from './markdown.mjs';
export const RICH_PREFIX='NC_RICH_V1:';
const aligns=new Set(['left','center','right','justify']);
const types=new Set(['p','h2','h3','blockquote','li']);
const families=new Map([['montserrat','Montserrat'],['arial','Arial'],['georgia','Georgia'],['roboto','Roboto']]);
const sizes=new Set([14,16,18,20,22,24,28]);
function validateRun(r){
  const text=String(r?.text??'').slice(0,12000);
  let inside=esc(text).replace(/\n/g,'<br>');
  if(r?.bold)inside=`<strong>${inside}</strong>`;
  if(r?.italic)inside=`<em>${inside}</em>`;
  if(r?.underline)inside=`<u>${inside}</u>`;
  const fam=families.get(String(r?.family||'').toLowerCase());
  const sz=Number(r?.size);const styles=[];
  if(fam)styles.push(`font-family:${fam},sans-serif`);
  if(sizes.has(sz))styles.push(`font-size:${sz}px`);
  if(styles.length)inside=`<span style="${styles.join(';')}">${inside}</span>`;
  if(/^https:\/\//i.test(String(r?.href||''))){const url=String(r.href).slice(0,1200);inside=`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer nofollow">${inside}</a>`;}
  return inside;
}
export function richHtml(value,mapImage=x=>x){
  if(!String(value||'').startsWith(RICH_PREFIX))return markdown(value).replace(/(<img\b[^>]*\bsrc=")([^"]+)(")/g,(_,a,u,b)=>a+esc(mapImage(u.replace(/&amp;/g,'&'))||u)+b);
  let doc;try{doc=JSON.parse(value.slice(RICH_PREFIX.length));}catch{return '<p>Contenido no disponible: formato editorial inválido.</p>';}
  if(!Array.isArray(doc?.blocks))return '<p>Contenido no disponible: documento inválido.</p>';
  let out='',list='';
  let inlinePhotoCount=0;
  for(const b of doc.blocks.slice(0,600)){
    // Una foto secundaria opcional, ubicada entre párrafos del cuerpo.
    // La URL se valida y escapa; no aceptamos HTML arbitrario del editor.
    if(b?.type==='image'){
      if(list){out+=`</${list}>`;list='';}
      const image=String(b.src||'');
      if(inlinePhotoCount===0&&image.length<=1800&&/^https:\/\/[^\s<>"']+$/i.test(image)){
        out+=`<figure class="nc-inline-photo" data-nc-inline-image="1" contenteditable="false"><img src="${esc(mapImage(image)||image)}" alt="Fotografía dentro de la noticia" loading="lazy" decoding="async"></figure>`;
        inlinePhotoCount++;
      }
      continue;
    }
    const type=types.has(b?.type)?b.type:'p';
    const next=type==='li'?(b.list==='ol'?'ol':'ul'):'';
    if(next!==list){if(list)out+=`</${list}>`;if(next)out+=`<${next}>`;list=next;}
    const align=aligns.has(b?.align)?b.align:'left';
    const inner=Array.isArray(b?.runs)?b.runs.slice(0,1000).map(validateRun).join(''):'';
    out+=`<${type} style="text-align:${align}">${inner||'<br>'}</${type}>`;
  }
  if(list)out+=`</${list}>`;
  return out;
}
export function richPlain(value){
  if(!String(value||'').startsWith(RICH_PREFIX))return String(value||'').replace(/[#*_[\]>]/g,'').replace(/\s+/g,' ').trim();
  try{const d=JSON.parse(value.slice(RICH_PREFIX.length));return (d.blocks||[]).map(b=>(b.runs||[]).map(r=>String(r.text||'')).join('')).join(' ').replace(/\s+/g,' ').trim();}catch{return '';}
}

// Public reading only: preserve saved paragraphs; repair an obviously flattened RSS
// body without changing any words or guessing breaks in manually edited content.
export function restoreArticleParagraphs(article){
 const body=String(article?.body||'');
 if(article?.origin!=='rss'||body.startsWith(RICH_PREFIX)||body.length<600)return body;
 const blocks=body.split(/\n\s*\n/);
 const content=blocks.filter(b=>b.trim()&&!/^\*\*Fuente original:\*\*/i.test(b.trim()));
 if(content.length!==1)return body;
 const block=content[0];
 if(block.length<600||/\n|[*_#\[\]]/.test(block.trim()))return body;
 if(typeof Intl.Segmenter!=='function')return body;
 const sentences=[...new Intl.Segmenter('es',{granularity:'sentence'}).segment(block)];
 if(sentences.length<3)return body;
 let start=0,last=0;const boundaries=[];
 for(let i=1;i<sentences.length;i++){
  const at=sentences[i].index;
  if(at-start>=300&&block.length-at>=120){boundaries.push(at);start=at;}
 }
 if(!boundaries.length)return body;
 const pieces=[];for(const at of boundaries){pieces.push(block.slice(last,at).trimEnd());last=at;}
 pieces.push(block.slice(last));
 return blocks.map(b=>b===block?pieces.join('\n\n'):b).join('\n\n');
}
// El RSS puede contener Markdown incompleto y restos del sitio de origen.
function rssBlocks(value){
 const blocks=String(value||'').replace(/\r\n?/g,'\n').trim().split(/\n\s*\n/);
 const result=[];
 for(const raw of blocks){
  const block=raw.trim();
  if(/^#{1,6}\s+Temas en esta nota\s*$/i.test(block))break;
  if(/^(?:[-*]\s*)?Imagen\s*$/i.test(block))continue;
  if(block)result.push(block);
 }
 return result;
}
function rssPlain(value){
 return String(value||'').replace(/!\[[^\]]*\]\([^)]+\)/g,'').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/\*+|^#{1,6}\s+/g,'').replace(/\s+/g,' ').trim();
}
function sentences(value){
 if(typeof Intl.Segmenter==='function')return [...new Intl.Segmenter('es',{granularity:'sentence'}).segment(value)].map(s=>s.segment.trim()).filter(Boolean);
 return value.match(/[^.!?]+[.!?]+(?:[»”"')]+)?|[^.!?]+$/g)||[];
}
function completeSentence(s){return /[.!?…][»”"')\]]*$/.test(s.trim());}
function wordExcerpt(value,max){
 const s=String(value||'').trim();
 if(s.length<=max)return s;
 const at=s.lastIndexOf(' ',max-1);
 return (at>0?s.slice(0,at):s.slice(0,max-1)).trimEnd()+'…';
}
export function articleSubtitle(article){
 if(article?.origin!=='rss')return String(article?.subtitle||'');
 const hasBody=Boolean(article.body)&&!String(article.body).startsWith(RICH_PREFIX);
 const paragraphs=rssBlocks(hasBody?article.body:article.subtitle);
 const first=paragraphs.find(p=>!/^#{1,6}\s/.test(p));
 const text=rssPlain(first||article.subtitle||'');
 if(!text)return '';
 const complete=sentences(text).filter(completeSentence);
 if(complete.length){
  let result=complete[0];
  for(let i=1;i<complete.length&&result.length+1+complete[i].length<=320;i++)result+=' '+complete[i];
  return result.length<=700?result:wordExcerpt(result,700);
 }
 // Sin cuerpo completo, una bajada antigua puede terminar a mitad de palabra.
 return hasBody?wordExcerpt(text,320):wordExcerpt(text.replace(/\s+\S*$/,''),320).replace(/[.…]+$/,'')+'…';
}
export function articleExcerpt(article,max=165){
 return wordExcerpt(article?.origin==='rss'?articleSubtitle(article):richPlain(article?.subtitle||article?.body),max);
}
export function articleBodyHtml(article,mapImage=x=>x){
 const body=restoreArticleParagraphs(article);
 if(article?.origin!=='rss'||body.startsWith(RICH_PREFIX))return richHtml(body,mapImage);
 let blocks=rssBlocks(body);
 // El límite histórico de 14.000 caracteres cortaba incluso palabras.
 const clipped=String(article.body||'').length===14000;
 if(clipped&&blocks.length>0&&!completeSentence(rssPlain(blocks.at(-1)))){
  const last=blocks.at(-1),complete=sentences(last).filter(s=>completeSentence(rssPlain(s)));
  if(complete.length)blocks[blocks.length-1]=complete.join(' ');
  else blocks.pop();
 }
 const cleaned=blocks.join('\n\n').replace(/\*{3,}/g,'**');
 // Las marcas de énfasis válidas conservan su formato; nunca mostrar delimitadores
 // huérfanos en el texto visible. No tocar etiquetas, enlaces ni notas originales.
 const rendered=richHtml(cleaned,mapImage).split(/(<[^>]+>)/g).map((part,i)=>i%2?part:part.replace(/\*+/g,'')).join('');
 const link=/^https:\/\/[^\s<>"']+$/i.test(String(article.sourceUrl||''))?'<p><a href="'+esc(article.sourceUrl)+'" target="_blank" rel="noopener noreferrer nofollow">Continuar leyendo en la fuente original.</a></p>':'';
 return rendered+(clipped?link:'');
}
