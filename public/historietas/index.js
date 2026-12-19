(()=>{
if(document.querySelector('dialog.oc-h'))return;
const base='/historietas/', image=n=>base+n+'.jpg';
const author={name:'Micaela Sotelo',photo:'',bio:'Historietista chaqueña y docente en formación. En su primera historieta para Otro Chaco, una pregunta de la maestra cambia el rumbo de la clase. ¿Qué puede hacer distinto para que Mateo también participe?'};
const works=[{slug:'cuando-cambia-el-aula',title:'Cuando cambia el aula, todos aprenden',intro:'Mateo lee la consigna y piensa que no entiende nada. Su maestra se pregunta qué puede cambiar para que él también participe.',pages:Array.from({length:12},(_,i)=>image(i+1))}];
const root='#historietas',d=document.createElement('dialog');
d.className='oc-h';d.setAttribute('aria-label','Historietas de Otro Chaco');
document.body.append(d);
const style=document.createElement('style');
style.textContent=`
html:has(dialog.oc-h[open]){overflow:hidden}
dialog.oc-h{margin:0;border:0;padding:0;max-width:none;max-height:none;width:100%;height:100%;background:#f7f3eb;color:#07366b;overflow:auto;overscroll-behavior:contain;font:17px/1.5 Arial,sans-serif}
.oc-h *{box-sizing:border-box}
.oc-h a{color:inherit;text-decoration:none}
.oc-h header{background:white;border-top:4px solid #0055a4;border-bottom:1px solid #ccd6dc}
.oc-h .inner,.oc-h article{width:min(1040px,94%);margin:auto}
.oc-h .inner{display:flex;align-items:center;justify-content:space-between;gap:6px}
.oc-h .brandh{font:bold 28px Georgia;color:#0055a4;letter-spacing:-1.6px;padding:12px 0}
.oc-h .brandh i{font-family:Georgia}
.oc-h .brandh b,.oc-h .tag{color:#16833f}
.oc-h button,.oc-h select,.oc-h .back{min-height:42px;cursor:pointer;color:#07366b;background:white;border:1px solid #c6d4e0;border-radius:6px;font:bold 15px Arial;padding:8px 12px}
.oc-h button:hover,.oc-h .back:hover{background:#eaf3ff}
.oc-h button:disabled{opacity:.4}
.oc-h h1,.oc-h h2{font:bold clamp(32px,4vw,53px)/1.06 Georgia;margin:12px 0;letter-spacing:-.035em}
.oc-h h2{font-size:clamp(25px,3vw,36px)}
.oc-h .tag{font:bold 13px Arial;letter-spacing:1.6px;text-transform:uppercase}
.oc-h article{padding:30px 0}
.oc-h p{margin:10px 0 16px;max-width:780px;color:#344652;font:19px/1.45 Georgia}
.oc-h .story{display:grid;grid-template-columns:53% 1fr;gap:25px;align-items:center;padding:22px 0;border-block:1px solid #bdcbd2;margin:23px 0}
.oc-h img{display:block;width:100%;height:auto}
.oc-h .link{font-weight:bold;color:#0055a4;text-decoration:underline;text-underline-offset:4px}
.oc-h .bar{position:sticky;top:0;z-index:3;background:#07366b;padding:7px 0}
.oc-h .bar .inner{justify-content:center;gap:6px}
.oc-h .bar select{width:82px;padding:4px}.oc-h .bar button{width:clamp(34px,10.8vw,48px);font-size:21px;padding:0;flex:none}.oc-h .bar .inner{max-width:100%}
.oc-h .sheet{overflow:auto;width:100%;margin:0 auto 18px;scroll-margin-top:58px}
.oc-h .sheet img{width:var(--zoom,100%);max-width:none;cursor:zoom-in}
.oc-h .pages{max-width:1200px;margin:auto}
.oc-h .finish{text-align:center;padding:16px 0 50px;min-height:calc(100dvh - min(56vw,675px) - 76px)}
.oc-h.big header,.oc-h.big article{display:none}
.oc-h.big{background:#172636}
.oc-h.big .pages{max-width:none}
.oc-h.big .finish{color:white}
.oc-h .portrait{width:85px;border-radius:50%}
@media(max-width:700px){.oc-h .story{display:block}.oc-h .story img{margin-bottom:16px}.oc-h article{padding:18px 0}.oc-h .brandh{font-size:22px}.oc-h button,.oc-h select,.oc-h .back{padding:6px 8px;font-size:14px}.oc-h .bar .inner{width:100%;gap:4px}.oc-h p{font-size:17px}}
.oc-h-card{display:grid;grid-template-columns:42% 1fr;align-items:center;gap:20px;color:#07366b;background:white;border-top:4px solid #16833f;margin:16px 0;padding:15px;text-decoration:none}
.oc-h-card img{width:100%;display:block}
.oc-h-card strong{display:block;font:bold clamp(24px,2.4vw,34px)/1.08 Georgia;margin:8px 0}
.oc-h-card small{color:#16833f;font:bold 12px Arial;letter-spacing:1.3px}
@media(max-width:650px){.oc-h-card{display:block}.oc-h-card img{margin-bottom:12px}}
`;
document.head.append(style);
function install(){
 for(const p of document.querySelectorAll('#nav .nav-more-panel,#nav .nav-mobile-panel')){
 if(!p.querySelector('[data-hlink]'))p.insertAdjacentHTML('afterbegin','<a data-hlink href="#historietas">Historietas</a>');
 }
 const host=document.querySelector('.home-stories #lead-container'),old=document.querySelector('.oc-h-card');
 if(!host||new URLSearchParams(location.search).has('seccion')||new URLSearchParams(location.search).has('q')){old?.remove();return}
 const w=works[0];
 if(!old)host.insertAdjacentHTML('afterend',`<a class="oc-h-card" href="${root}/${w.slug}"><img loading="lazy" src="${w.pages[0]}" alt="Mateo en clase de lectura"><span><small>HISTORIETAS</small><strong>${w.title}</strong>Por Micaela Sotelo · ${w.pages.length} páginas</span></a>`);
}
install();
const observer=new MutationObserver(install);
for(const el of [document.querySelector('#nav'),document.body])if(el)observer.observe(el,{subtree:el!==document.body,childList:true});
let depth=0,idx=0,z=1,raf=0;
function close(){if(depth)history.go(-depth);else{history.replaceState(history.state,'',location.pathname+location.search);render()}}
function render(){
 install();depth=history.state?.ocDepth||0;
 const hash=location.hash,w=works.find(x=>hash===root+'/'+x.slug);
 if(document.fullscreenElement===d)document.exitFullscreen().catch(()=>{});
 d.classList.remove('big');d.style.removeProperty('--zoom');z=1;idx=0;
 if(!w&&hash!==root&&hash!==root+'/autora'){if(d.open)d.close();d.replaceChildren();return}
 document.querySelectorAll('#nav details[open]').forEach(x=>x.open=false);
 const profile=hash===root+'/autora';
 d.innerHTML=`<header><div class="inner"><a class="brandh" href="#historietas">Otro<i>Chaco</i><b>.</b></a>${w||profile?'<a class="back" href="#historietas">Historietas</a>':''}<button data-op="close">Volver al diario</button></div></header><article>`+
 (w?`<a class="tag" href="#historietas">Historietas</a><h1>${w.title}</h1><p>${w.intro}</p><a class="link" href="#historietas/autora">${author.name}</a> · ${w.pages.length} páginas</article>
 <div class="bar"><div class="inner"><button data-op="prev" aria-label="Página anterior">‹</button><select aria-label="Página">${w.pages.map((_,i)=>`<option value="${i}">${i+1} / ${w.pages.length}</option>`).join('')}</select><button data-op="next" aria-label="Página siguiente">›</button><button data-op="less" aria-label="Reducir">−</button><button data-op="more" aria-label="Ampliar">+</button><button data-op="full" aria-label="Pantalla completa">⛶</button><button data-op="close" aria-label="Cerrar">×</button></div></div>
 <div class="pages">${w.pages.map((src,i)=>`<div class="sheet"><img loading="${i?'lazy':'eager'}" width="2048" height="1152" src="${src}" alt="${w.title}, página ${i+1}"></div>`).join('')}</div><div class="finish"><a href="#historietas">Volver a Historietas</a></div>`:
 `<span class="tag">${profile?'Autora':'Otro Chaco · Cultura'}</span><h1>${profile?author.name:'Historietas'}</h1>${profile?(author.photo?'<img class="portrait" alt="" src="'+author.photo+'">':'')+'<p>'+author.bio+'</p>':'<a class="link" href="#historietas/autora">Conocé a Micaela Sotelo</a>'}
 ${works.map(x=>`<a class="story" href="${root}/${x.slug}"><img src="${x.pages[0]}" alt="Primera página"><div><span class="tag">Historieta · ${x.pages.length} páginas</span><h2>${x.title}</h2><p>${x.intro}</p><span class="link">Leer historieta →</span></div></a>`).join('')}</article>`);
 if(!d.open)d.showModal();d.scrollTop=0;sync();
}
function sync(){
 const list=d.querySelectorAll('.sheet');if(!list.length)return;
 idx=0;list.forEach((s,i)=>{if(s.getBoundingClientRect().top<=65)idx=i});
 if(d.scrollHeight-d.scrollTop-d.clientHeight<2)idx=list.length-1;
 d.querySelector('select').selectedIndex=idx;
 for(const [op,off] of Object.entries({prev:!idx,next:idx===list.length-1,more:z>=4,less:z<=1}))d.querySelector('[data-op='+op+']').disabled=off;
}
function go(i){const el=d.querySelectorAll('.sheet')[i];if(!el)return;el.scrollIntoView({block:'start'});sync();idx=i;d.querySelector('select').selectedIndex=i}
d.onscroll=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(sync)};
d.onchange=e=>go(+e.target.value);
d.oncancel=e=>{e.preventDefault();close()};
d.onclick=e=>{
 const op=e.target.dataset.op;
 if(op==='close')close();
 if(op==='prev'||op==='next')go(idx+(op==='prev'?-1:1));
 if(op==='full'){
 const i=idx,b=d.classList.toggle('big');
 if(b)d.requestFullscreen?.().catch(()=>{});else if(document.fullscreenElement===d)document.exitFullscreen();
 go(i)
 }
 if(op==='more'||op==='less'||e.target.closest('.sheet')){
 const sheet=e.target.closest('.sheet'),i=sheet?[...d.querySelectorAll('.sheet')].indexOf(sheet):idx;
 z=sheet?(z===1?2:1):Math.min(4,Math.max(1,z+(op==='more'?.5:-.5)));
 d.style.setProperty('--zoom',z*100+'%');go(i);
 }
};
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)d.classList.remove('big')});
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#historietas"]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 e.preventDefault();if(location.hash!==a.hash)history.pushState({...history.state,ocDepth:++depth},'',a.hash);render()
});
window.addEventListener('popstate',render);window.addEventListener('hashchange',()=>{if(!history.state?.ocDepth)render()});render();
})();
