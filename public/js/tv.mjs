import {channels,defaultChannel} from './tv-channels.mjs?v=3';
import {youtubeAPI,readTVAudio,applyTVAudio,reconcileTVAudio,tvExpansionHistory,mountCineMateMusic} from './header-tv.mjs?v=14';
const root=document.getElementById('cn-tv');
if(root){
 const $=id=>document.getElementById(id),screen=$('tv-screen'),initial=screen.firstElementChild.cloneNode(true),title=$('tv-title'),status=$('tv-status'),source=$('tv-source'),stop=$('tv-stop'),list=$('tv-channels'),filters=$('tv-filters');
 let selected=null,category='Todos',player=null,ready=false,frame=null,audio={muted:true,volume:100},audioChoice=false,audioPending=true;
 const make=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};
 const stage=screen.closest('.tv-stage'),expand=make('button','Ampliar','btn outline tv-directory-expand');expand.type='button';expand.setAttribute('aria-pressed','false');stage.append(expand);
 const touch=()=>innerWidth<=850||((navigator.maxTouchPoints>0||matchMedia('(pointer: coarse)').matches)&&Math.min(window.screen.width,window.screen.height)<=850);
 function hideExpanded(){stage.classList.remove('tv-directory-expanded');expand.textContent='Ampliar';expand.setAttribute('aria-pressed','false')}
 function showExpanded(){stage.classList.add('tv-directory-expanded');expand.textContent='Salir de pantalla completa';expand.setAttribute('aria-pressed','true')}
 const expandedHistory=tvExpansionHistory('directory',showExpanded,hideExpanded);
 function closeExpanded(){expandedHistory.close()}
 expand.onclick=()=>{if(stage.classList.contains('tv-directory-expanded')){closeExpanded();return}if(touch())expandedHistory.open();else showExpanded()};
 document.addEventListener('keydown',e=>{if(e.key==='Escape')closeExpanded()});
 function render(){
  filters.replaceChildren();for(const c of ['Todos',...new Set(channels.map(a=>a[1]))]){const b=make('button',c);b.type='button';b.setAttribute('aria-pressed',String(category===c));b.onclick=()=>{category=c;render()};filters.append(b)}
  list.replaceChildren();for(const ch of channels.filter(a=>category==='Todos'||a[1]===category)){const b=make('button','','tv-channel');b.type='button';b.setAttribute('aria-pressed',String(selected===ch));const mark=make('span',ch[2],'tv-channel-mark'),info=make('span');info.append(make('b',ch[0]),make('small',ch[1]));b.append(mark,info);b.onclick=()=>play(ch);list.append(b)}
 }
 function capture(){if(!ready||!player)return;const old=audio;const r=reconcileTVAudio(audio,readTVAudio(player,audio),audioPending);audio=r.state;audioPending=r.pending;if(audio.muted!==old.muted)audioChoice=true}
 function apply(){if(ready&&player)applyTVAudio(player,audio)}
 function settle(node=frame){for(const delay of [180,650,1400])setTimeout(()=>{if(!selected||frame!==node||!ready||!audioPending)return;capture();if(audioPending)apply()},delay)}
 document.addEventListener('click',e=>{if(!selected||e.isTrusted===false||e.defaultPrevented||e.button!==0||e.target.closest?.('.cn-header-audio,#nc-radio,.nc-promo-play,#tv-stop,.tv-channel'))return;capture();if(!audioChoice||(!audio.muted&&audioPending)){audioChoice=true;audio.muted=false;audioPending=true;if(ready&&player){apply();try{player.playVideo()}catch{}settle()}else play(selected,false)}},true);
 function play(ch,automatic=false){
  if(ch[3]!=='cm-music'&&!/^[A-Za-z0-9_-]{11}$/.test(ch[3]))return;
  document.dispatchEvent(new Event('oc:tv-start'));selected=ch;
  capture();
  if(!automatic&&!audioChoice){audioChoice=true;audio.muted=false}
  audioPending=true;
  let reused=false;
  if(ch[3]!=='cm-music'&&ready&&player&&frame&&typeof player.loadVideoById==='function'){try{apply();player.loadVideoById(ch[3]);apply();settle();frame.title=ch[0]+' · Reproductor oficial';reused=true}catch{}}
  if(!reused){
   ready=false;try{player?.destroy()}catch{}player=null;
   const iframe=make('iframe');frame=iframe;iframe.title=ch[0]+' · Reproductor oficial';
   if(ch[3]==='cm-music'){
    iframe.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';iframe.allowFullscreen=!touch();iframe.referrerPolicy='strict-origin-when-cross-origin';player=mountCineMateMusic(iframe,audio,state=>{if(frame===iframe&&selected){if(state.audioBlocked)audioPending=true;if(typeof state.muted==='boolean')capture()}});ready=true;screen.replaceChildren(iframe);
   }else{
   iframe.src='https://www.youtube-nocookie.com/embed/'+ch[3]+'?autoplay=1&playsinline=1&fs='+(touch()?'0':'1')+'&enablejsapi=1&origin='+encodeURIComponent(location.origin)+(audio.muted?'&mute=1':'&mute=0');iframe.allow=touch()?"autoplay; encrypted-media; fullscreen 'none'":"autoplay; encrypted-media; picture-in-picture; fullscreen";iframe.allowFullscreen=!touch();iframe.referrerPolicy='strict-origin-when-cross-origin';
   screen.replaceChildren(iframe);
   void youtubeAPI().then(YT=>{if(!YT||frame!==iframe||!selected)return;try{player=new YT.Player(iframe,{events:{onReady:e=>{if(frame!==iframe)return;player=e.target;ready=true;apply();settle()},onStateChange:e=>{if(frame!==iframe||!ready)return;if(e.data===1){if(audioPending){apply();settle()}else capture()}},onAutoplayBlocked:()=>{if(frame===iframe)audioPending=true}}})}catch{}});
   }
  }title.textContent=ch[0];status.textContent='Señal del canal. Si no reproduce, consultá su transmisión oficial.';source.href=ch[4];source.hidden=false;stop.hidden=false;render();if(!automatic&&innerWidth<=850)screen.scrollIntoView({block:'start',behavior:'smooth'});
 }
 stop.onclick=()=>{closeExpanded();capture();ready=false;frame=null;try{player?.destroy()}catch{}player=null;selected=null;screen.replaceChildren(initial.cloneNode(true));title.textContent='Tu ventana a la televisión argentina';status.textContent='Seleccioná un canal.';source.hidden=true;stop.hidden=true;render()};
 document.addEventListener('oc:radio-start',()=>{if(selected)stop.click()});
 play(defaultChannel,true);
}
