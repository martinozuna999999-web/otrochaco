import test from 'node:test';
import assert from 'node:assert/strict';
import {articleBodyHtml,articleSubtitle,articleExcerpt} from '../public/js/richtext.mjs';
const rss={origin:'rss',subtitle:'- Imagen\n\n**Un texto de prueba que se co',body:'- Imagen\n\n**Un texto de prueba que se conserva completo.**\n\nOtro párrafo con ***énfasis*** y **marcas sin cerrar.**\n\n### Temas en esta nota\n\n## Otro artículo.'};
test('RSS: bajada limpia, párrafos completos y sin asteriscos visibles',()=>{
 assert.equal(articleSubtitle(rss),'Un texto de prueba que se conserva completo.');
 const html=articleBodyHtml(rss);
 assert.match(html,/<p><strong>Un texto de prueba que se conserva completo\.<\/strong><\/p>/);
 assert.match(html,/Otro párrafo con/);assert.doesNotMatch(html,/\*|Imagen|Temas en esta nota|Otro artículo/);
 assert.equal(articleExcerpt(rss,28),'Un texto de prueba que se…');
});
test('RSS: no publica el final cortado sin avisar',()=>{
 const body=('Texto completo. '.repeat(875)).slice(0,13997)+'abc';
 assert.equal(body.length,14000);
 const html=articleBodyHtml({origin:'rss',body,sourceUrl:'https://example.com/nota'});
 assert.match(html,/Continuar leyendo en la fuente original/);
 assert.doesNotMatch(html,/abc/);
});
test('No modifica las bajadas ni el Markdown de notas propias',()=>{
 const original={origin:'original',subtitle:'Bajada editorial',body:'**Negrita**\n\nSegundo párrafo.'};
 assert.equal(articleSubtitle(original),'Bajada editorial');
 assert.equal(articleBodyHtml(original),'<p><strong>Negrita</strong></p>\n<p>Segundo párrafo.</p>');
});
