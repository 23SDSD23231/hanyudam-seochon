'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const glyphs={
  globe:'<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.2" ry="9.5"/><path d="M2.5 12h19"/>',
  down:'<path d="m5 9 7 7 7-7" stroke-width="2"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="1.7"/><path d="M3 10h18M8 3v4m8-4v4"/>',
  grid:'<path d="M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z"/>',
  close:'<path d="m4 4 16 16M4 20 20 4"/>',
  prev:'<path d="m15 4-8 8 8 8"/>',next:'<path d="m9 4 8 8-8 8"/>',
  expand:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  day:'<circle cx="12" cy="12" r="4.5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4.2 4.2l2 2m11.6 11.6 2 2m0-15.6-2 2M6.2 17.8l-2 2"/>',
  night:'<path d="M20.9 15.4A9.5 9.5 0 0 1 8.6 3.1 9.55 9.55 0 1 0 20.9 15.4Z"/><path d="M17 2v6m-3-3h6" stroke-width="1.2"/>'
};
const svg=n=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+glyphs[n]+'</svg>';
$$('[data-icon]').forEach(el=>el.innerHTML=svg(el.dataset.icon));
const language=document.documentElement.dataset.page;
const t=window.HOUSE.locales[language];
const head=$('#head'), hero=$('#home'), viewer=$('#viewer'), grid=$('#grid'), gallery=$('#gallery');
const asset=(k,s='')=>(language==='ko'?'':'../')+'assets/'+k+s+'.webp';
const label=(el,s)=>el.setAttribute('aria-label',s);
let room=2,shot=0,index=0,viewerKeys=[],viewIndex=0,request=0;
let currentImage=$('.slide');
const modulo=(a,n)=>(a+n)%n;


// Small same-photo backgrounds are visible until the larger image decodes.
const previews=document.createElement('link');
previews.rel='stylesheet';previews.href=new URL('previews.css',document.currentScript.src);
document.head.append(previews);
function thumbnail(key,small=false){
 return '<img loading="lazy" decoding="async" data-preview="'+key+'" src="'+asset(key,small?'-mini':'-t')+'" alt="'+t.alts[key]+'">'
}
document.addEventListener('error',event=>{
 const el=event.target;
 if(!(el instanceof HTMLImageElement)||el.id==='full'||!el.src)return;
 const key=el.dataset.preview||el.dataset.alt||(el.classList.contains('slide')?'night':null);
 if(!key||el.dataset.failed===key)return;
 el.dataset.failed=key;
 el.removeAttribute('srcset');
 el.closest('picture')?.querySelector('source')?.remove();
 el.src=asset(key,el.src.endsWith('-t.webp')?'-mini':'-t');
},true);
const roomOrder=[2,3,4,1,5,0];
$('#rooms').innerHTML=roomOrder.map(i=>{
 const r=t.rooms[i],cover=r.photos[0];
 const photo=r.beds?'<img loading="lazy" data-preview="'+cover+'" src="'+asset(cover,'-mini')+'" alt="">':'';
 return '<button aria-controls="zoom" data-room="'+i+'">'+photo+'<span>'+r.name+(r.beds?'<small>'+r.beds+'</small>':'')+'</span></button>'
}).join('');
function revealPond(){
 const el=$('#compare'),v=Number(el.value);
 $('.water-view').style.setProperty('--point',v+'%');
 $('.sun-label').hidden=v<19;$('.moon-label').hidden=v>81;
 el.setAttribute('aria-valuetext',t.dayLabel+' '+v+'%, '+t.nightLabel+' '+(100-v)+'%')
}
$('#compare').addEventListener('input',revealPond);
function renderRoom(){
 const current=t.rooms[room];
 $$('[data-room]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.room)===room));
 $('#caption').textContent=current.body;
 $('#thumbs').innerHTML=current.photos.map((k,i)=>'<button data-shot="'+i+'">'+thumbnail(k,true)+'</button>').join('');
 setShot(shot);edgeHint()
}
function setShot(j){
 const photos=t.rooms[room].photos;shot=modulo(j,photos.length);
 const key=photos[shot];
 $('#number').textContent=String(shot+1).padStart(2,'0')+' / '+String(photos.length).padStart(2,'0');
 const big=$('#big');
 if(big.dataset.alt!==key){
   big.removeAttribute('srcset');big.removeAttribute('sizes');big.removeAttribute('data-failed');
   big.dataset.alt=key;big.dataset.preview=key;big.src=asset(key)
 }
 $('#big').alt=t.alts[key];$('#big').style.objectPosition=({folk:'50% 50%',rest:'32% 50%',bed:'42% 50%',window:'46% 50%',alcove:'52% 50%',open:'43% 50%',through:'34% 50%',bath:'46% 50%',evening:'30% 50%',lattice:'38% 50%'})[key]||'center';label($('#zoom'),t.alts[key]+' · '+t.expand);
 big.style.backgroundPosition=big.style.objectPosition;
 $('#shotStatus').textContent=t.alts[key]+' · '+$('#number').textContent;
 const thumbs=Array.from($('#thumbs').children);
 thumbs.forEach((b,i)=>{
   b.setAttribute('aria-pressed',i===shot);
   label(b,(i+1)+' / '+photos.length+' · '+t.alts[photos[i]])
 });
 const b=thumbs[shot],box=$('#thumbs');
 if(b){box.scrollLeft+=b.getBoundingClientRect().left-box.getBoundingClientRect().left-(box.clientWidth-b.offsetWidth)/2}
}
function edgeHint(){
 const el=$('#thumbs');
 el.classList.toggle('more-left',el.scrollLeft>3);
 el.classList.toggle('more-right',el.scrollWidth-el.scrollLeft-el.clientWidth>3)
}
$('#thumbs').addEventListener('scroll',edgeHint,{passive:true});
window.addEventListener('resize',edgeHint);
function updateTracks(){
 $$('[data-slide]').forEach(el=>{const i=Number(el.dataset.slide);el.setAttribute('aria-pressed',i===index);label(el,el.textContent.trim()+' · '+t.alts[t.slides[i]])})
}
async function go(n){
 const id=++request,j=modulo(n,t.slides.length),key=t.slides[j];
 const slides=$('.slides');slides.removeAttribute('aria-busy');
 if(index===j)return;
 slides.setAttribute('aria-busy','true');
 const frame=document.createElement('picture'),source=document.createElement('source'),image=new Image();
 source.media='(max-aspect-ratio: 3/5)';source.srcset=asset(key,'-phone-m');frame.append(source,image);
 image.className='slide';image.sizes=currentImage.sizes;image.srcset=asset(key,'-s')+' 1440w, '+asset(key)+' 2200w';image.src=asset(key);
 try{await image.decode()}catch{if(id===request)slides.removeAttribute('aria-busy');return}
 if(id!==request)return;
 slides.removeAttribute('aria-busy');image.alt=t.alts[key];
 const prev=currentImage;slides.append(frame);void image.offsetWidth;
 image.classList.add('active');prev.classList.remove('active');prev.setAttribute('aria-hidden','true');
 setTimeout(()=>prev.parentElement?.remove(),1000);index=j;currentImage=image;
 slides.style.backgroundImage='none';hero.classList.toggle('daylight',j===1);updateTracks()
}
function nav(open=false){
 head.classList.toggle('open',open);
 $('#mob').setAttribute('aria-expanded',open);
 label($('#mob'),open?t.close:t.menu);
 for(const el of $$('main,footer,.skip'))el.inert=open;
 if(open){pop();$('#links a').focus({preventScroll:true})}
}
function pop(open=false){$('#languages').hidden=!open;$('#lang').setAttribute('aria-expanded',open)}
function show(dialog){
 pop();
 if(head.classList.contains('open')){nav();$('#mob').focus({preventScroll:true})}
 dialog.showModal();dialog.scrollTop=0;
 dialog.querySelector('[data-close]').focus({preventScroll:true})
}
function openGrid(){
 if(!grid.childElementCount)grid.innerHTML=t.rooms.map(r=>'<h3>'+r.name+'</h3>'+r.photos.map(k=>'<button class="photo" aria-haspopup="dialog" data-photo="'+k+'">'+thumbnail(k)+'</button>').join('')).join('');
 show(gallery)
}
function enlarge(k,keys=t.rooms.flatMap(r=>r.photos)){
 viewerKeys=keys;viewIndex=keys.indexOf(k);viewPhoto(0);show(viewer)
}
function viewPhoto(step){
 viewIndex=modulo(viewIndex+step,viewerKeys.length);const k=viewerKeys[viewIndex];
 const full=$('#full');$('#retry').hidden=true;
 full.dataset.preview=k;full.alt=t.alts[k];full.src=asset(k);
 full.onerror=()=>{full.onerror=null;full.src=asset(k,'-t');$('#retry').hidden=false};
 $('figcaption').textContent=t.alts[k]+'  ·  '+(viewIndex+1)+' / '+viewerKeys.length;
}
function swipe(el,fn){
 let start,startedAt;
 el.addEventListener('touchstart',e=>{startedAt=e.timeStamp;start=e.touches.length===1?e.touches[0]:null},{passive:true});
 el.addEventListener('touchcancel',()=>start=null,{passive:true});
 el.addEventListener('touchend',e=>{if(!start||e.touches.length)return;
 const x=e.changedTouches[0].clientX-start.clientX,y=e.changedTouches[0].clientY-start.clientY;start=null;
 if(Math.abs(x)>48&&Math.abs(x)>Math.abs(y)*1.35){fn(x<0?1:-1);return}
 // A tap just after a horizontal swipe can arrive without a synthesized click.
 if(el.id==='zoom'&&e.cancelable&&Math.hypot(x,y)<9&&e.timeStamp-startedAt<450){
   e.preventDefault();el.click()
 }
 },{passive:el.id!=='zoom'})
}
swipe(viewer,viewPhoto);swipe(hero,d=>go(index+d));swipe($('#zoom'),d=>setShot(shot+d));
for(const d of $$('dialog')){
 d.addEventListener('click',e=>{if(e.target===d&&d!==gallery)d.close()})
}
$('#retry').addEventListener('click',()=>viewPhoto(0));
document.addEventListener('focusin',e=>{
 if(!e.target.closest('.languages')&&!$('#languages').hidden)pop()
});
document.addEventListener('click',e=>{
 const button=e.target.closest('button,a');
 if(!e.target.closest('.languages')&&!$('#languages').hidden)pop();
 if(!button)return;
 const a=button.dataset;
 if(button.id==='lang'){pop($('#languages').hidden);return}
 if(button.id==='mob'){nav(!head.classList.contains('open'));return}
 if(a.locale){
   const k=a.locale;
   if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;
   try{localStorage.setItem('hanyudam-locale',k)}catch{}
   if(k===language){e.preventDefault();pop();if(head.contains(button))$('#lang').focus();return}
   const dest=new URL(button.href);
   const section=$$('main section[id]').filter(s=>s.getBoundingClientRect().top<=innerHeight*.4).pop();
   if(button.closest('footer'))dest.hash='footer';
   else if(section&&section!==hero)dest.hash=section.id;
   if(location.protocol==='file:')dest.pathname+='index.html';
   button.href=dest.href;return
 }
 if(button.matches('a[href^="#"]')){
   nav();
   const target=$(button.hash);
   if(target){target.tabIndex=-1;target.focus({preventScroll:true})}
 }
 if('gallery' in a)openGrid();
 if('close' in a)button.closest('dialog').close();
 if(a.photo){e.preventDefault();enlarge(a.photo)}
 if(a.step)viewPhoto(Number(a.step));
 if(button.id==='zoom')enlarge(t.rooms[room].photos[shot],t.rooms[room].photos);
 if(a.room){room=Number(a.room);shot=0;renderRoom();const area=$('.explore').getBoundingClientRect();if(area.top<head.offsetHeight||area.bottom>innerHeight)$('#rooms').scrollIntoView({block:'start'})}
 if(a.shot){setShot(Number(a.shot));const r=$('#zoom').getBoundingClientRect();if(r.top<head.offsetHeight)$('#zoom').scrollIntoView({block:'start'})}
 if(a.slide)go(Number(a.slide));
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!$('dialog[open]')){
  if(!$('#languages').hidden){pop();$('#lang').focus()}else if(head.classList.contains('open')){nav();$('#mob').focus()}
 }
 if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowRight','ArrowLeft'].includes(e.key))return;
 const step=e.key==='ArrowRight'?1:-1;
 if(viewer.open){e.preventDefault();viewPhoto(step)}
 else if(e.target.matches('[data-shot],#zoom')){
   e.preventDefault();setShot(shot+step);
   if(e.target.matches('[data-shot]'))$('[data-shot][aria-pressed="true"]').focus({preventScroll:true})
 }
});
const navLinks=$$('#links a'), sections=navLinks.map(a=>$(a.hash));
function scrollState(){
 head.classList.toggle('ink',scrollY>=hero.offsetHeight*.13);
 head.classList.toggle('inside',scrollY>=hero.offsetHeight-head.offsetHeight-1);
 const pos=head.offsetHeight+innerHeight*.22;
 sections.forEach((el,i)=>{const r=el.getBoundingClientRect();if(r.top<=pos&&r.bottom>pos)navLinks[i].setAttribute('aria-current','location');else navLinks[i].removeAttribute('aria-current')})
}
window.addEventListener('scroll',scrollState,{passive:true});
window.addEventListener('resize',()=>{if(innerWidth>960&&head.classList.contains('open'))nav();scrollState()});
revealPond();updateTracks();renderRoom();
document.documentElement.classList.add('enhanced');
edgeHint();scrollState();
