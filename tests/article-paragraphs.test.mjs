import test from 'node:test';
import assert from 'node:assert/strict';
import {restoreArticleParagraphs,articleBodyHtml} from '../public/js/richtext.mjs';
test('Restores flattened RSS presentation without changing its words',()=>{
 const sentence='La comunidad participó de la actividad y los organizadores destacaron la importancia de sostener el encuentro. ';
 const body=sentence.repeat(14).trim()+'\n\n**Fuente original:** ver nota original';
 const a={origin:'rss',body};
 const result=restoreArticleParagraphs(a);
 assert.equal(result.replace(/\s+/g,' '),body.replace(/\s+/g,' '));
 assert.ok(result.split('\n\n').length>2);
 assert.ok((articleBodyHtml(a).match(/<p>/g)||[]).length>2);
});
test('Preserves existing paragraph breaks and manual rich-text formatting',()=>{
 const body='Primer párrafo. '.repeat(45).trim()+'\n\nSegundo párrafo.';
 assert.equal(restoreArticleParagraphs({origin:'rss',body}),body);
 const rich='NC_RICH_V1:'+JSON.stringify({blocks:[{type:'p',align:'justify',runs:[{text:'Primer párrafo.'}]},{type:'p',align:'justify',runs:[{text:'Segundo párrafo.'}]}]});
 assert.equal(restoreArticleParagraphs({origin:'original',body:rich}),rich);
 assert.equal((articleBodyHtml({origin:'original',body:rich}).match(/<p style="text-align:justify">/g)||[]).length,2);
});
