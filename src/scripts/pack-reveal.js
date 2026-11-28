/* FLIP v0.9.17 — cinematic three-card pack reveal and inspection.
 * Purely visual. Cards have already been awarded transactionally by the server.
 */
(()=>{
 'use strict';
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39'
 }[c]));
 const names={standard:'STANDARD',archive:'ARCHIVE','new-era':'NEW ERA'};
 const rarityNames={common:'COMMON',rare:'RARE',epic:'EPIC',
   legendary:'LEGENDARY',mythic:'MYTHIC',hidden:'HIDDEN'};
 let active=false,timers=[],cards=[],ready=false;
 let modal,overlay;
 const clear=()=>{for(const id of timers)clearTimeout(id);timers=[]};
 function close(){
  clear();active=false;ready=false;cards=[];
  if(window.FLIPCardViewer?.isOpen?.()&&document.querySelector('.flip-viewer[data-mode="pack"]'))window.FLIPCardViewer.close(true);
  if(overlay)overlay.classList.remove('flip-pack-modal-active','show');
  if(modal)modal.classList.remove('flip-pack-presentation');
  if(overlay)overlay.removeAttribute('aria-label');
 }
 function open(received,{type='standard',price=350}={}){
  if(!Array.isArray(received)||received.length!==3||!received.every(Boolean))
    return false;
  overlay=document.getElementById('overlay');
  modal=document.getElementById('modal');
  if(!overlay||!modal)return false;
  if(active)close();
  active=true;ready=false;cards=received.slice();
  const title=names[type]||names.standard;
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true;
  modal.classList.add('flip-pack-presentation');
  overlay.classList.add('show','flip-pack-modal-active');
  overlay.setAttribute('aria-label','Открытие '+title+' пака');
  const packPrice=Number.isFinite(Number(price))&&Number(price)>=0?Number(price):350;
  const rewardText='−'+esc(packPrice)+' F';
  modal.innerHTML='<div class="flip-pack-scene" data-pack-type="'+esc(names[type]?type:'standard')+'">'+
    '<div class="flip-pack-energy" aria-hidden="true"></div>'+
    '<main class="flip-pack-stage">'+
      '<header class="flip-pack-heading">'+
        '<span class="flip-pack-kicker">FLIP / PACK OPENING</span>'+
        '<h2>'+esc(title)+'<span>.</span></h2>'+
        '<p class="flip-pack-subtitle">РАСКРЫВАЕМ НАБОР</p>'+
      '</header>'+
      '<div class="flip-pack-cards" aria-label="Три карточки из пака">'+cards.map((c,i)=>{
        const rarity=String(c.color||c.rarity||'common').toLowerCase();
        const art=c.art?'<img src="'+esc(c.art)+'" alt="'+esc(c.title)+
          '" decoding="async" draggable="false">':
          '<span class="flip-pack-unknown">FLIP</span>';
        return '<button type="button" class="flip-pack-slot '+esc(rarity)+'" data-pack-index="'+i+'" disabled aria-label="Карточка '+(i+1)+' закрыта">'+
          '<div class="flip-pack-flip">'+
            '<div class="flip-pack-face flip-pack-back">'+
              '<span class="flip-pack-back-mark">FLIP<b>.</b></span>'+
              '<small>COLLECT / TRADE</small><em>0'+(i+1)+'</em>'+
            '</div>'+
            '<div class="flip-pack-face flip-pack-front">'+art+
              '<span class="flip-pack-card-rarity">'+
                esc(rarityNames[rarity]||rarity.toUpperCase())+'</span>'+
            '</div>'+
          '</div><span class="flip-pack-inspect-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/></svg></span></button>';
      }).join('')+'</div>'+
      '<section class="flip-pack-found" aria-label="Содержимое пака" aria-live="polite">'+
        '<div class="flip-pack-found-head">'+
          '<span class="flip-pack-found-label">ТВОИ КАРТОЧКИ</span>'+
          '<span class="flip-pack-found-count">00 / 03</span>'+
        '</div>'+
        '<div class="flip-pack-found-titles">'+cards.map((c,i)=>{
          const rarity=String(c.color||c.rarity||'common').toLowerCase();
          return '<article class="flip-pack-found-item" data-pack-found="'+i+'">'+
            '<small class="flip-pack-found-index">0'+(i+1)+'</small>'+
            '<strong>'+esc(c.title||'Карточка')+'</strong>'+
            '<span class="flip-pack-found-artist">'+esc(c.artist||'FLIP')+'</span>'+
            '<span class="flip-pack-found-rarity '+esc(rarity)+'">'+
              esc(rarityNames[rarity]||rarity.toUpperCase())+'</span>'+
          '</article>';
        }).join('')+'</div>'+
      '</section><p class="flip-pack-inspect-hint">Нажми на карточку, чтобы рассмотреть её в 3D</p>'+
      '<div class="flip-pack-bottom" aria-label="Стоимость пака и полученный опыт">'+
        '<span class="flip-pack-cost">'+rewardText+'</span>'+
        '<span class="flip-pack-xp">+30 XP</span>'+
      '</div>'+
    '</main>'+
    '<footer class="flip-pack-footer">'+
      '<button type="button" class="flip-pack-action" data-flip-pack-skip>'+
        '<span>ПОКАЗАТЬ ВСЁ</span><span>↗</span>'+
      '</button>'+
    '</footer>'+
  '</div>';
  // Pack opening bypasses the regular app renderer, so convert its controls
  // before displaying them instead of letting iOS render the arrow as emoji.
  window.FLIPIcons?.render(modal);
  overlay.scrollTop=0;
  if(reduced)revealAll();
  else {
    [700,1370,2040].forEach((delay,i)=>timers.push(setTimeout(()=>reveal(i),delay)));
    timers.push(setTimeout(finished,2830));
  }
  return true;
 }
 function reveal(i){
  if(!active||!modal)return;
  const slot=modal.querySelector('[data-pack-index="'+i+'"]');
  if(!slot||slot.classList.contains('is-revealed'))return;
  slot.classList.add('is-revealed');
  modal.querySelector('[data-pack-found="'+i+'"]')?.classList.add('is-revealed');
  const count=modal.querySelectorAll('.flip-pack-slot.is-revealed').length;
  const counter=modal.querySelector('.flip-pack-found-count');
  if(counter)counter.textContent=String(count).padStart(2,'0')+' / 03';
  const scene=modal.querySelector('.flip-pack-scene');
  if(scene)scene.dataset.lastRarity=String(cards[i].color||cards[i].rarity||'common').toLowerCase();
 }
 function finished(){
  if(!active||!modal||ready)return;
  clear();ready=true;
  modal.querySelectorAll('[data-pack-index]').forEach((slot,i)=>{
    slot.disabled=false;
    slot.setAttribute('aria-label','Рассмотреть '+(cards[i].title||'карточку')+' — '+(cards[i].artist||'FLIP'));
  });
  const subtitle=modal.querySelector('.flip-pack-subtitle');
  if(subtitle)subtitle.textContent='3 КАРТОЧКИ ПОЛУЧЕНО';
  const kicker=modal.querySelector('.flip-pack-kicker');
  if(kicker)kicker.textContent='FLIP / PACK OPENED';
  modal.querySelector('.flip-pack-scene')?.classList.add('is-finished');
  modal.querySelector('.flip-pack-found')?.setAttribute?.('aria-label','Полученные карточки');
  const b=modal.querySelector('[data-flip-pack-skip]');
  if(b){
    b.dataset.flipPackSkip='done';
    b.innerHTML='<span>ЗАБРАТЬ КАРТОЧКИ</span><span>↗</span>';
    window.FLIPIcons?.render(b);
    b.focus({preventScroll:true});
  }
 }
 function revealAll(){
  if(!active)return;
  clear();
  modal?.querySelector('.flip-pack-scene')?.classList.add('is-instant');
  for(let i=0;i<cards.length;i++)reveal(i);
  finished();
 }
 document.addEventListener('click',event=>{
  const slot=event.target.closest('[data-pack-index]');
  if(slot&&active&&ready&&modal?.contains(slot)){
    event.preventDefault();event.stopPropagation();
    const index=Number(slot.dataset.packIndex);
    if(Number.isInteger(index)&&cards[index])window.FLIPCardViewer?.open(cards[index],{mode:'pack',cards,index});
    return;
  }
  const button=event.target.closest('[data-flip-pack-skip]');
  if(!button||!active)return;
  event.preventDefault();
  event.stopPropagation();
  if(button.dataset.flipPackSkip==='done')close();
  else revealAll();
 });
 window.FLIPPackReveal={open,close,isOpen:()=>active,revealAll};
})();
