import test from 'node:test';
import assert from 'node:assert/strict';
import {channels,defaultChannel} from '../public/js/tv-channels.mjs';
import {stepChannel,articleTVSlot} from '../public/js/header-tv.mjs';
import {navMarkup} from '../public/js/front.mjs';
test('C5N es la primera señal; el mando recorre el catálogo sin salirse',()=>{assert.equal(defaultChannel[0],'C5N');assert.equal(channels[0][0],'C5N');assert.equal(stepChannel(0,-1,channels.length),channels.length-1);assert.equal(stepChannel(channels.length-1,1,channels.length),0);assert.match(navMarkup([]),/href="\/streaming.html">TV en vivo/);});
test('TV lateral no modifica ni tapa las columnas del artículo',()=>{const s=articleTVSlot({right:777},{left:1041},{top:12,bottom:1500},{width:1342,height:628});assert.ok(s);assert.ok(s.left>=789);assert.ok(s.left+s.width<=1029);assert.equal(articleTVSlot({right:950},{left:1041},{top:12,bottom:1500},{width:1342,height:628}),null);});

import fs from 'node:fs';
test('TV lateral permanece visible al subir y bajar, sin invadir el artículo',()=>{
 const article={right:777},sidebar={left:1041},viewport={width:1342,height:628};
 const upper=articleTVSlot(article,sidebar,{top:500,bottom:1500},viewport);assert.ok(upper);assert.equal(upper.top,371);
 const lower=articleTVSlot(article,sidebar,{top:-600,bottom:1500},viewport);assert.ok(lower);assert.equal(lower.top,12);
 assert.equal(articleTVSlot(article,sidebar,{top:-1500,bottom:0},viewport),null);
 const measured=articleTVSlot(article,sidebar,{top:500,bottom:1500},{...viewport,cardHeight:300});assert.equal(measured.top,316);
});
test('Mando: controles finales e identidad independiente',()=>{const s=fs.readFileSync(new URL('../public/js/header-tv.mjs',import.meta.url),'utf8');assert.match(s,/OTRO CHACO TV/);assert.match(s,/requestFullscreen/);assert.match(s,/player\.unMute\(\)/);assert.match(s,/oc:radio-start/);assert.doesNotMatch(s,/COMUNICANEA|cnplus:|Todos los canales|Señal oficial/);});

test('Cabecera de Otro Chaco: marca a la izquierda, radio al centro y TV a la derecha',()=>{const css=fs.readFileSync(new URL('../public/css/style.css',import.meta.url),'utf8');assert.ok(css.includes('grid-template-areas:"links links links" "brand audio radio"'));assert.ok(css.includes('grid-template-areas:"links links" "brand brand" "audio radio"'));assert.match(css,/\.cn-header-tv-label>a,\.cn-header-tv-label \.cn-header-tv-source\{display:none!important\}/);});

import {readTVAudio,applyTVAudio,mobileReading} from '../public/js/header-tv.mjs';
test('TV: conserva volumen y silencio entre canales; móvil mantiene señal visible',()=>{const calls=[];const player={isMuted:()=>false,getVolume:()=>37,setVolume:v=>calls.push(v),unMute:()=>calls.push('sound'),mute:()=>calls.push('mute')};const state=readTVAudio(player);assert.deepEqual(state,{muted:false,volume:37});applyTVAudio(player,state);assert.deepEqual(calls,[37,'sound']);assert.deepEqual(readTVAudio(null,state),state);assert.equal(mobileReading(390),true);assert.equal(mobileReading(1342),false);});

test('Rotación móvil conserva el modo móvil incluso en horizontal ancho',()=>{assert.equal(mobileReading(960,390,true),true);assert.equal(mobileReading(390,960,true),true);assert.equal(mobileReading(1366,768,false),false);assert.equal(mobileReading(1366,900,true),false)});

test('Menú móvil: cuatro accesos principales y resto en Ver más',()=>{const html=navMarkup([]);const mobile=html.split('<div class="nav-mobile"')[1];assert.ok(mobile);const [primary,extra]=mobile.split('<details class="nav-mobile-more">');assert.equal((primary.match(/<a href=/g)||[]).length,4);for(const n of ['Portada','Actualidad','Política','Economía'])assert.ok(primary.includes('>'+n+'</a>'));assert.match(extra,/<summary>Ver más<\/summary>/);for(const n of ['Policiales','TV en vivo','Clasificados','Columnistas'])assert.ok(extra.includes('>'+n+'</a>'));});

import {isArticleLink} from '../public/js/header-tv.mjs';
test('Primer toque de noticia: solo enlaces locales a artículos',()=>{const origin='https://example.com';assert.ok(isArticleLink(new URL(origin+'/noticias/nota/'),origin));assert.ok(isArticleLink(new URL(origin+'/noticia.html?slug=nota'),origin));assert.equal(isArticleLink(new URL(origin+'/?seccion=Política'),origin),false);assert.equal(isArticleLink(new URL('https://elsewhere.test/noticias/nota/'),origin),false);});

import {reconcileTVAudio} from '../public/js/header-tv.mjs';
test('Audio no pierde la elección durante cambios de canal ni informes atrasados',()=>{const wanted={muted:false,volume:37};assert.deepEqual(reconcileTVAudio(wanted,{muted:true,volume:100},true),{state:wanted,pending:true});assert.deepEqual(reconcileTVAudio(wanted,wanted,true),{state:wanted,pending:false});assert.deepEqual(reconcileTVAudio(wanted,{muted:true,volume:37},false),{state:{muted:true,volume:37},pending:false});});

test('Mando en cualquier pantalla: sonido junto al encendido, con el mismo botón de audio',()=>{const js=fs.readFileSync(new URL('../public/js/header-tv.mjs',import.meta.url),'utf8');assert.match(js,/button\.after\(sound\)/);assert.doesNotMatch(js,/quietLabel\.(?:prepend|append)\(sound[,)]/);assert.match(js,/sound\.onclick=/);});

import {tvExpansionHistory} from '../public/js/header-tv.mjs';
test('Atrás cierra TV ampliada antes de navegar; Salir consume solo su paso',()=>{const entries=[{ncRadio:true,scroll:83}];let i=0,listener,visible=false;const host={location:{href:'https://example.com/noticias/nota/'},addEventListener:(type,fn)=>{assert.equal(type,'popstate');listener=fn},history:{get state(){return entries[i]},pushState(s,_,url){assert.equal(url,host.location.href);entries.splice(i+1);entries.push(s);i++},replaceState(s){entries[i]=s},back(){i--;listener({state:entries[i]})}}};const h=tvExpansionHistory('header',()=>{visible=true},()=>{visible=false},host);h.open();assert.equal(i,1);assert.ok(visible);h.open();assert.equal(i,1);host.history.back();assert.equal(i,0);assert.equal(visible,false);assert.equal(host.history.state.scroll,83);h.open();h.close();assert.equal(i,0);assert.equal(visible,false);h.close();assert.equal(i,0);});
