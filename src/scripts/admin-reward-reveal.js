/* FLIP 0.9.15 — signed admin reward receipts, grouped and acknowledged once. */
(()=>{
 'use strict';
 const pending=new Map(),seen=new Set();
 let root=null,active=null,timer=null,ack=null,refresh=null;
 const fmt=n=>Number(n||0).toLocaleString('ru-RU');
 function normalize(e){
   if(e?.kind!=='admin_reward'||e.read!==false||!Number.isSafeInteger(e.id)||e.id<=0)return null;
   const d=e.details||{};
   if(!['f','xp'].includes(d.kind)||!Number.isSafeInteger(d.amount)||d.amount<1||d.amount>1000000)return null;
   return {id:e.id,kind:d.kind,amount:d.amount,levelBefore:Number(d.level_before)||0,
     levelAfter:Number(d.level_after)||0,levelF:Math.max(0,Number(d.level_f)||0),
     packs:Math.max(0,Number(d.bonus_packs)||0)};
 }
 function summarize(list){
   return list.reduce((a,e)=>({f:a.f+(e.kind==='f'?e.amount:0),xp:a.xp+(e.kind==='xp'?e.amount:0),
    level:Math.max(a.level,e.levelAfter>e.levelBefore?e.levelAfter:0),
    levelF:a.levelF+e.levelF,packs:a.packs+e.packs}),{f:0,xp:0,level:0,levelF:0,packs:0});
 }
 function busy(){
   return document.visibilityState==='hidden'||window.FLIPDelivery?.isOpen?.()||
     window.FLIPReveal?.isOpen?.()||window.FLIPPackReveal?.isOpen?.()||
     document.getElementById('overlay')?.classList.contains('show')||
     !!document.querySelector('.flip-card-viewer.is-active,.flip-card-viewer.show');
 }
 function enqueue(list,{onAcknowledge,onRefresh}={}){
   if(typeof onAcknowledge==='function')ack=onAcknowledge;
   if(typeof onRefresh==='function')refresh=onRefresh;
   let added=false;
   for(const e of Array.isArray(list)?list:[]){
     const v=normalize(e);
     if(v&&!seen.has(v.id)&&!pending.has(v.id)){pending.set(v.id,v);added=true;}
   }
   schedule();return added;
 }
 function schedule(){
   if(active||timer!==null||!pending.size)return;
   timer=setTimeout(()=>{timer=null;if(!pending.size||active)return;
     if(busy()||!document.querySelector('.phone')){schedule();return;}
     open();
   },600);
 }
 function open(){
   active=[...pending.values()];
   const a=summarize(active);
   if(!root){root=document.createElement('section');root.className='flip-admin-reward';
     root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');
     root.setAttribute('aria-label','Награда от администрации');document.querySelector('.phone').append(root);}
   const value=(label,n,unit,cls='')=>'<div class="flip-admin-reward-value '+cls+'"><span>'+label+'</span><b data-value="'+n+'" data-unit="'+unit+'">+'+fmt(n)+' '+unit+'</b></div>';
   root.innerHTML='<div class="flip-admin-reward-panel"><div class="flip-admin-reward-mark" aria-hidden="true">'+(a.f?'F':'XP')+'</div>'+
     '<small>FLIP / REWARD</small><h2>ТЕБЕ ПОДАРОК!</h2><p>Администрация FLIP начислила тебе награды.</p>'+
     '<div class="flip-admin-reward-values">'+(a.f?value('FLIPS',a.f,'F'):'')+
     (a.xp?value('ОПЫТ',a.xp,'XP','is-xp'):'')+
     (a.level?'<div class="flip-admin-reward-value is-level"><span>НОВЫЙ УРОВЕНЬ</span><b>LVL '+fmt(a.level)+'</b></div>':'')+
     (a.levelF?value('БОНУС УРОВНЯ',a.levelF,'F','is-level'):'')+
     (a.packs?value('БОНУСНЫЕ ПАКИ',a.packs,'','is-level'):'')+
     '</div><button type="button">КРУТО!</button><div class="flip-admin-reward-status" role="status"></div></div>';
   root.hidden=false;
   const button=root.querySelector('button');
   button.onclick=finish;
   button.focus?.();
   if(!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches&&typeof requestAnimationFrame==='function'){
     const nodes=[...root.querySelectorAll('[data-value]')];let start=null;
     function frame(t){if(!active||root.hidden)return;start??=t;
       const p=Math.min(1,(t-start)/650),eased=1-Math.pow(1-p,3);
       for(const n of nodes)n.textContent='+'+fmt(Math.round(Number(n.dataset.value)*eased))+' '+n.dataset.unit;
       if(p<1)requestAnimationFrame(frame);
     }requestAnimationFrame(frame);
   }
 }
 async function finish(){
   if(!active||!ack)return;
   const button=root.querySelector('button');if(button.disabled)return;button.disabled=true;
   try{
     for(const e of active){await ack(e.id);seen.add(e.id);pending.delete(e.id);}
     active=null;root.hidden=true;refresh?.();schedule();
   }catch{root.querySelector('.flip-admin-reward-status').textContent='Не удалось отметить просмотр. Попробуй ещё раз.';button.disabled=false;}
 }
 window.FLIPAdminReward={enqueue,isOpen:()=>!!active,normalize,summarize};
})();
