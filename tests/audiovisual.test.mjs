import test from 'node:test';
import assert from 'node:assert/strict';
import {channels,defaultChannel} from '../public/js/tv-channels.mjs';
import {stepChannel,articleTVSlot} from '../public/js/header-tv.mjs';
import {navMarkup} from '../public/js/front.mjs';
test('C5N es la primera señal; el mando recorre el catálogo sin salirse',()=>{assert.equal(defaultChannel[0],'C5N');assert.equal(channels[0][0],'C5N');assert.equal(stepChannel(0,-1,channels.length),channels.length-1);assert.equal(stepChannel(channels.length-1,1,channels.length),0);assert.match(navMarkup([]),/href="\/streaming.html">TV en vivo/);});
test('TV lateral no modifica ni tapa las columnas del artículo',()=>{const s=articleTVSlot({right:777},{left:1041},{top:12,bottom:1500},{width:1342,height:628});assert.ok(s);assert.ok(s.left>=789);assert.ok(s.left+s.width<=1029);assert.equal(articleTVSlot({right:950},{left:1041},{top:12,bottom:1500},{width:1342,height:628}),null);});
