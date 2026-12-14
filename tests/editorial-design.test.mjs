import test from 'node:test';
import assert from 'node:assert/strict';
import {newsCard,frontMarkup} from '../public/js/front.mjs';
const a={id:'1',slug:'ejemplo',title:'Titular',image:'https://example.org/a.webp#nc-frame=cover,25,80',imageAlt:'Fotografía editorial',category:'Actualidad'};
const src=u=>u.split('#')[0],link=x=>'/noticias/'+x.slug+'/';
test('Secondary and latest cards preserve editorial photo framing and alternative text',()=>{
 const card=newsCard(a,link,src);assert.match(card,/object-position:25% 80%/);assert.match(card,/alt="Fotografía editorial"/);
 const items=Array.from({length:5},(_,i)=>({...a,id:String(i),slug:'nota-'+i}));
 const markup=frontMarkup(items,link,src);assert.equal((markup.match(/object-position:25% 80%/g)||[]).length,5);
});
