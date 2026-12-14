import {getPublishedIndex} from '../published-index.mjs?v=1';
import {escaped} from '../api.js?v=nc8';
export async function init(root,url,breaking,articleIdFromHtml){
const $=s=>root.querySelector(s)||(breaking?.matches(s)?breaking:breaking?.querySelector(s))||null;
try{const s=(await getPublishedIndex()).settings;$('#contact-email').innerHTML=`<a href="mailto:${escaped(s.contactEmail||'')}" class="btn">${escaped(s.contactEmail||'Correo aún no configurado')}</a>`;$('#about').textContent=s.about||'';}catch{}
}
