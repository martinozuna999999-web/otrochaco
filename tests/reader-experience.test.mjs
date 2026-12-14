import test from 'node:test';
import assert from 'node:assert/strict';
import {relatedArticles,relatedMarkup,articleVideo} from '../public/js/front.mjs';
test('Related reading prioritizes matching sections and omits duplicates and unpublished stories',()=>{
 const current={id:'1',slug:'current',category:'Cultura'};
 const items=[current,{id:'2',slug:'other',title:'Other',category:'Política'},{id:'3',slug:'same',title:'Same',category:'Cultura'},{id:'4',slug:'same',title:'Duplicate',category:'Cultura'},{id:'5',slug:'draft',title:'Draft',category:'Cultura',status:'draft'}];
 assert.deepEqual(relatedArticles(items,current).map(a=>a.slug),['same','other']);
 assert.match(relatedMarkup(items,current,a=>'/noticias/'+a.slug+'/'),/href="\/noticias\/same\//);
});
test('Only recognized YouTube videos are embedded',()=>{
 assert.match(articleVideo('https://youtu.be/abcdefghijk'),/youtube-nocookie\.com\/embed\/abcdefghijk/);
 assert.equal(articleVideo('https://example.org/embed/abcdefghijk'),'');
});
