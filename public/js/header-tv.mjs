import {channels,defaultChannel} from './tv-channels.mjs?v=2';
let syncMounted=()=>{};
export function syncHeaderTV(){syncMounted()}
 // Fit only inside unused space; never alter the article or related news columns.
export function articleTVSlot(article,sidebar,main,viewport){
 const left=Math.max(12,Math.ceil(article.right)+12),right=Math.min(viewport.width-12,Math.floor(sidebar.left)-12);
 const width=Math.min(250,right-left),top=Math.max(12,Math.ceil(main.top));
 if(width<218||main.bottom<top+285||viewport.height<top+285)return null;
 return {left:left+Math.floor((right-left-width)/2),top,width};
}
export function stepChannel(index,delta,count){return count>0?((index+delta)%count+count)%count:0}
export function mountHeaderTV(){
 const media=document.querySelector('.nc-header-media'),radio=document.getElementById('nc-radio');
 if(!media||!radio||media.querySelector('.cn-header-tv'))return;
 const isTV=!!document.getElementById('cn-tv'),audioPanel=document.createElement('section');
 audioPanel.className='cn-header-radio cn-header-audio';audioPanel.setAttribute('aria-label','Radio de OTRO CHACO');
 const heading=document.createElement('div');heading.className='cn-header-radio-label';heading.textContent='RADIO EN LÍNEA';
 audioPanel.append(heading,radio);media.after(audioPanel);
 media.parentElement.classList.add('cn-av-header');
 const panel=document.createElement('section');panel.className='cn-header-tv';panel.setAttribute('aria-label','Televisión en vivo');
 panel.innerHTML='<div class="cn-header-tv-label"><strong>OTRO CHACO TV</strong><a href="/streaming.html">Todos los canales</a></div>';
 media.prepend(panel);
 if(isTV)return;
 const screen=document.createElement('div');screen.className='cn-header-tv-screen';panel.append(screen);
 const controls=document.createElement('div');controls.className='cn-header-tv-controls';panel.append(controls);
 const select=document.createElement('select');select.setAttribute('aria-label','Cambiar canal');
 for(const [i,ch] of channels.entries()){const o=document.createElement('option');o.value=String(i);o.textContent=ch[0];select.append(o)}
 select.value=String(channels.indexOf(defaultChannel));
 const icons={
  power:'<path d="M12 2v10M6.1 5.8a9 9 0 1 0 11.8 0"/>',
  previous:'<path d="m15 18-6-6 6-6"/>',
  next:'<path d="m9 18 6-6-6-6"/>'
 };
 function remoteButton(kind,label){
  const b=document.createElement('button');b.type='button';b.className='cn-remote-key cn-remote-'+kind;b.title=label;b.setAttribute('aria-label',label);
  b.innerHTML='<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[kind]+'</svg>';return b;
 }
 controls.classList.add('cn-tv-remote');controls.setAttribute('role','group');controls.setAttribute('aria-label','Control remoto de televisión');
 const button=remoteButton('power','Encender televisión'),previous=remoteButton('previous','Canal anterior'),next=remoteButton('next','Canal siguiente');
 controls.append(button,previous,select,next);
 const source=document.createElement('a');source.className='cn-header-tv-source';source.target='_blank';source.rel='noopener noreferrer';source.textContent='Señal oficial';panel.querySelector('.cn-header-tv-label').append(source);
 function updatePower(){const label=active?'Apagar televisión':'Encender televisión';button.title=label;button.setAttribute('aria-label',label);button.setAttribute('aria-pressed',String(active));}
 let active=false,reading=!!document.querySelector('main.article-layout'),currentMain=null,raf=0;
 const quietLabel=document.createElement('span');quietLabel.className='cn-tv-reading-label';quietLabel.textContent='Sin sonido durante la lectura';panel.append(quietLabel);
 function play(automatic=false){
  const ch=channels[Number(select.value)];if(!ch)return;
  document.dispatchEvent(new Event('oc:tv-start'));
  const frame=document.createElement('iframe');frame.title=ch[0]+' · Televisión en vivo';frame.src='https://www.youtube-nocookie.com/embed/'+ch[3]+'?autoplay=1&playsinline=1'+((automatic||reading)?'&mute=1':'')+(reading?'&controls=0&disablekb=1':'');if(reading)frame.tabIndex=-1;frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';screen.replaceChildren(frame);source.href=ch[4];active=true;updatePower();
 }
 function stop(){active=false;const label=document.createElement('span');label.textContent='Televisión en pausa';screen.replaceChildren(label);updatePower()}
 button.onclick=()=>active?stop():play();select.onchange=()=>play();
 const step=delta=>{select.value=String(stepChannel(Number(select.value),delta,channels.length));play()};
 previous.onclick=()=>step(-1);next.onclick=()=>step(1);
 document.addEventListener('oc:radio-start',stop);
 function layout(){
  raf=0;if(!reading||!currentMain)return;
  const article=currentMain.querySelector('article'),sidebar=currentMain.querySelector('.right-sidebar');
  const slot=article&&sidebar?articleTVSlot(article.getBoundingClientRect(),sidebar.getBoundingClientRect(),currentMain.getBoundingClientRect(),{width:document.documentElement.clientWidth,height:window.innerHeight}):null;
  panel.classList.toggle('cn-tv-gap-visible',!!slot);
  if(slot){panel.style.setProperty('--tv-gap-left',slot.left+'px');panel.style.setProperty('--tv-gap-top',slot.top+'px');panel.style.setProperty('--tv-gap-width',slot.width+'px')}
 }
 function schedule(){if(reading&&!raf)raf=requestAnimationFrame(layout)}
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(schedule):null;
 function sync(){
  const next=document.querySelector('main.article-layout'),wasReading=reading;
  reading=!!next;document.body.classList.toggle('cn-reading',reading);
  if(next!==currentMain){observer?.disconnect();currentMain=next;if(next){observer?.observe(next);const a=next.querySelector('article'),s=next.querySelector('.right-sidebar');if(a)observer?.observe(a);if(s)observer?.observe(s)}}
  // Recreate once at entry/exit to guarantee mute even if the previous
  // embedded player had been unmuted manually. Keep channel and stop state.
  if(wasReading!==reading&&active)play(true);
  if(reading){layout();schedule()}else panel.classList.remove('cn-tv-gap-visible');
 }
 syncMounted=sync;window.addEventListener('resize',schedule,{passive:true});window.addEventListener('scroll',schedule,{passive:true});
 sync();play(true);
}
