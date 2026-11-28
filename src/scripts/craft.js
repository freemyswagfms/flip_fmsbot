/* FLIP 0.9.18 — duplicate workshop; server is the sole authority. */
(()=>{
'use strict';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const next={common:'rare',rare:'epic',epic:'legendary',legendary:'mythic'};
let mode='random',rarity='common',selected=[],available=[],busy=false,history=null,valid=false;
const limit=()=>mode==='random'?5:6;
const card=id=>{const [a,r,t]=String(id).split('/');return window.FLIPCatalog.getCard(a,r,t)};
const count=id=>selected.filter(x=>x===id).length;
const img=c=>c?.art?'<img src="'+esc(c.art)+'" alt="'+esc(c.title)+'" draggable="false">':'<span>FLIP</span>';
function render(state,{live,pending}={}){
 const owned=[...window.FLIPCollection.inventory(state).owned.values()];
 available=owned.filter(c=>c.color===rarity&&c.active!==false&&c.count-(c.testCount||0)>1).map(c=>({...c,spare:c.count-(c.testCount||0)-1})).sort((a,b)=>b.spare-a.spare||a.title.localeCompare(b.title));
 const old=selected;selected=[];for(const id of old){const c=available.find(x=>x.id===id);if(c&&count(id)<c.spare&&selected.length<limit()&&(mode==='random'||!selected.length||selected[0]===id))selected.push(id)}
 const target=mode==='target'&&selected.length?card(selected[0].split('/').slice(0,2).concat(next[rarity]).join('/')):null;
 valid=selected.length===limit()&& (mode==='random'||!!target&&target.active!==false);
 const disabled=busy||!live||!!pending;
 const btn=(act,value,label,on)=>'<button type="button" data-craft-action="'+act+'" data-value="'+esc(value)+'" class="'+(on?'active':'')+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
 const stats=history||{};
 const achievements=[['Алхимик',stats.total>=1],['Вторая жизнь',stats.spent>=50],['Безотходное производство',stats.spent>=250],['Мастер синтеза',stats.total>=100],['Из пепла',stats.legendary>=1],['Трансмутация',stats.mythic>=1]];
 return '<section class="panel flip-craft" data-rarity="'+next[rarity]+'"><button class="link" data-action="collection">← КОЛЛЕКЦИЯ</button><span class="eyebrow">FLIP / WORKSHOP</span><h2>CRAFT<span>.</span></h2><p class="desc">Повторки обретают новую жизнь. Последняя обычная копия защищена.</p>'+
 '<div class="craft-tabs">'+btn('mode','random','Случайный',mode==='random')+btn('mode','target','Целевой',mode==='target')+'</div>'+
 '<div class="craft-rarities">'+Object.keys(next).map(r=>btn('rarity',r,r.toUpperCase(),rarity===r)).join('')+'</div>'+
 '<div class="craft-reactor"><div class="craft-orbit"></div><div class="craft-result-preview">'+(target?img(target):'<b>?</b>')+'<small>'+next[rarity].toUpperCase()+'</small></div><div class="craft-slots">'+Array.from({length:limit()},(_,i)=>'<button type="button" data-craft-action="remove" data-value="'+i+'" style="--i:'+i+';--n:'+limit()+'" '+(disabled||!selected[i]?'disabled':'')+' aria-label="Убрать материал '+(i+1)+'">'+(selected[i]?img(card(selected[i])):'<span>+</span>')+'</button>').join('')+'</div><div class="craft-reactor-caption"><strong>'+selected.length+' / '+limit()+'</strong><span>ГАРАНТИРОВАННАЯ '+next[rarity].toUpperCase()+'</span></div></div>'+
 '<div class="craft-material-head"><strong>МАТЕРИАЛЫ</strong><button class="link" data-craft-action="auto" '+(disabled?'disabled':'')+'>Автовыбор</button><button class="link" data-craft-action="clear" '+(disabled?'disabled':'')+'>Сброс</button></div>'+
 '<p class="craft-note">'+(mode==='target'?'Нужно 6 копий одного релиза.':'Нужно 5 повторок одной редкости любых релизов.')+' Тестовые копии не учитываются.</p>'+
 '<div class="craft-grid">'+(available.length?available.map(c=>'<button type="button" data-craft-action="add" data-value="'+esc(c.id)+'" '+(disabled||selected.length>=limit()||count(c.id)>=c.spare||(mode==='target'&&selected.length&&selected[0]!==c.id)?'disabled':'')+'><div>'+img(c)+'<b>×'+(c.spare-count(c.id))+'</b></div><strong>'+esc(c.title)+'</strong><small>'+esc(c.artist)+'</small></button>').join(''):'<p>Нет доступных повторок этой редкости.</p>')+'</div>'+
 '<button class="craft-submit" data-craft-action="submit" '+(busy||!live||(!pending&&!valid)?'disabled':'')+'>'+(busy?'СИНТЕЗИРУЕМ…':pending?'ПОВТОРИТЬ НЕЗАВЕРШЁННЫЙ ЗАПРОС':'СИНТЕЗИРОВАТЬ КАРТОЧКУ')+'</button>'+
 (!live?'<p class="craft-note">Крафт доступен в авторизованном Telegram Mini App.</p>':'')+
 '<div class="craft-history"><h3>ИСТОРИЯ СИНТЕЗА</h3><div class="craft-stats"><span>Создано <b>'+Number(stats.total||0)+'</b></span><span>Переработано <b>'+Number(stats.spent||0)+'</b></span></div>'+
 (stats.items||[]).map(x=>{const c=card(x.result_card_id);return '<div class="craft-history-row">'+img(c)+'<span><strong>'+esc(c?.title||x.result_card_id)+'</strong><small>'+esc(c?.artist||'FLIP')+' · '+esc(c?.rarity||'')+' · '+(x.mode==='target'?'Целевой':'Случайный')+'</small></span></div>'}).join('')+
 '<h3>ВЕХИ МАСТЕРСКОЙ</h3><div class="craft-milestones">'+achievements.map(([n,ok])=>'<span class="'+(ok?'earned':'')+'">'+(ok?'✓ ':'')+esc(n)+'</span>').join('')+'</div></div></section>';
}
function handle(b){if(busy||b.disabled)return false;const a=b.dataset.craftAction,v=b.dataset.value;
 if(a==='mode'&&['random','target'].includes(v)){mode=v;selected=[]}
 else if(a==='rarity'&&next[v]){rarity=v;selected=[]}
 else if(a==='clear')selected=[];
 else if(a==='remove')selected.splice(Number(v),1);
 else if(a==='add'){const c=available.find(x=>x.id===v);if(c&&count(v)<c.spare&&selected.length<limit()&&(mode==='random'||!selected.length||selected[0]===v))selected.push(v)}
 else if(a==='auto'){selected=[];if(mode==='target'){const c=available.find(x=>x.spare>=limit());if(c)selected=Array(limit()).fill(c.id)}else for(const c of available){while(count(c.id)<c.spare&&selected.length<limit())selected.push(c.id)}}
 else return false;return true;
}
function reveal(c,materials,modal){
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 modal('<div class="craft-cinema" data-rarity="'+esc(c.color)+'"><div class="craft-cinema-head"><small>FLIP / SYNTHESIS COMPLETE</small><h3>ТРАНСМУТАЦИЯ<span>.</span></h3></div><div class="craft-cinema-core"><div class="craft-cinema-rings"></div><div class="craft-beam"></div>'+
 materials.map((m,i)=>'<div class="craft-flying" style="--i:'+i+';--n:'+materials.length+'">'+img(m)+'</div>').join('')+
 Array.from({length:32},(_,i)=>'<i class="craft-particle" style="--i:'+i+';--n:32;--d:'+((i%5)*13+62)+'px"></i>').join('')+
 '<button type="button" class="craft-created" disabled aria-label="Рассмотреть карточку">'+img(c)+'</button></div><div class="craft-cinema-info"><span>'+esc(c.rarity.toUpperCase())+'</span><h3>'+esc(c.title)+'</h3><p>'+esc(c.artist)+'</p><button class="craft-view">РАССМОТРЕТЬ В 3D</button></div><button class="craft-skip outlinebtn">Пропустить анимацию</button><button class="bigbtn craft-finish" id="closeReveal">ЗАБРАТЬ КАРТОЧКУ</button></div>');
 const node=document.querySelector('.craft-cinema');if(!node)return;
 let timer;
 const finish=()=>{clearTimeout(timer);node.classList.add('done');node.querySelector('.craft-created').disabled=false};
 const inspect=()=>{if(node.classList.contains('done'))window.FLIPCardViewer?.open(c,{mode:'owned',count:window.FLIPCollection.inventory(window.FLIPGame.state).owned.get(c.id)?.count||1,cards:[c]})};
 node.querySelector('.craft-skip').addEventListener('click',finish);
 node.querySelector('.craft-created').addEventListener('click',inspect);node.querySelector('.craft-view').addEventListener('click',inspect);
 if(reduced)finish();else timer=setTimeout(finish,3700);
}
window.FLIPCraft={render,handle,reveal,selection:()=>valid?{mode,materials:selected.slice()}:null,reset:()=>{selected=[];valid=false},setBusy:v=>busy=v,setHistory:v=>{history=v}};
})();
