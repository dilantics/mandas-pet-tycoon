// Ties the rules to the picture, the buttons, the sound and the save.
const $=id=>document.getElementById(id),KEY='rescue-tycoon-1';
let S=null,away=null,awaySince=0;
const ui={sel:-1,moving:null,tab:'gate',cost:0,open:false};

// ---------- sound: everything here is from Legend of Manda ----------
let quiet=false;try{quiet=localStorage.getItem(KEY+'-quiet')==='1'}catch(e){}
const music=new Audio('audio/hill-country.mp3');music.loop=true;music.volume=.28;music.preload='none';
const clips={},lastPlay={};
function sfx(n,vol){if(quiet||!awake)return;const now=performance.now();if(now-(lastPlay[n]||0)<90)return;lastPlay[n]=now;
  const a=clips[n]||(clips[n]=new Audio('audio/'+n+'.mp3'));a.volume=vol||.4;try{a.currentTime=0}catch(e){}a.play().catch(()=>{})}
let awake=false;
function wake(){if(awake)return;awake=true;if(!quiet)music.play().catch(()=>{awake=false})}
function setQuiet(q){quiet=q;try{localStorage.setItem(KEY+'-quiet',q?'1':'0')}catch(e){}if(q)music.pause();else music.play().catch(()=>{})}

// ---------- save ----------
function save(){try{localStorage.setItem(KEY,JSON.stringify({S,at:Date.now()}))}catch(e){}}
function load(){try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.S&&d.S.v===1)return d}catch(e){}return null}

// ---------- messages ----------
let toastT=0;function toast(m){if(!m)return;const t=$('toast');t.textContent=m;t.classList.add('on');toastT=2.6}
const COL={coins:'#ffd84a',food:'#ffc890',hearts:'#ff8fc0'};
function float(i,s,k,x){const q=LAY.rooms[i];if(k==='heart')floats.push({k,x:q.x+q.w/2+(x||0),y:q.y+16,t:0});else floats.push({s,col:COL[k]||'#fff',x:q.x+q.w*(k==='coins'?.62:.4),y:q.y+22,t:0})}
function react(e){
  switch(e.type){
    case'made':float(e.i,e.t,e.k);if(e.big)sfx('reward',.25);break;
    case'love':for(let n=0;n<e.h;n++)float(e.i,'','heart',n*7-7);break;
    case'coin':float(e.i,e.t,'coins');if(!e.quiet)sfx('coin');break;
    case'pet':for(let n=0;n<(e.woke?3:1);n++)float(e.i,'','heart',n*8-24);sfx('swap',.3);break;
    case'hammer':sfx('hammer');break;case'stir':sfx('swap',.3);break;
    case'swap':sfx('swap');break;
    case'fed':sfx('feed');if(e.kind)toast(GUESTS[e.kind].name+' will come back to visit!');break;
    case'moved':sfx('befriended');toast(ANIMALS[e.who].name+' moved in!');ui.sel=-1;ui.tab=S.recruited<8?'kitchen':'gate';break;
    case'dream':sfx('reward');toast(ANIMALS[e.who].name+' found a dream spot! +8 hearts');break;
    case'built':sfx('buy');toast('New room ready!');break;case'up':sfx('buy');float(e.i,'LEVEL '+S.rooms[e.i].lv,'coins');break;
    case'gate':if(e.who){sfx('reward',.25);ui.tab='gate';if(e.who!=='piper')toast(ANIMALS[e.who].name+' followed the smell of '+ANIMALS[e.who].treat.toLowerCase()+'!')}break;
    case'cook':break;case'dish':sfx('reward');toast(ANIMALS[e.who].dish+' ready!');break;
    case'eagle':sfx('eagle');ui.sel=-1;modal('The Bald Eagle is here','<p>It landed on the roof, and it is far too hungry to let anyone past.</p><p>Save '+MEAL_PIES+' pies. Then the whole sanctuary can cook it one giant meal.</p>',[['Let’s cook','close']]);break;
    case'mealstart':sfx('feed');ui.sel=-1;break;
    case'feast':sfx('eagle');ui.sel=-1;setTimeout(()=>sfx('feed'),2400);break;
    case'done':sfx('finale');save();finale();break;
  }
}

// ---------- the panel ----------
const esc=s=>String(s).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
const btn=(label,act,ok,cls,arg)=>`<button class="btn ${ok?cls||'':'off'}" data-act="${act}"${arg!=null?` data-arg="${arg}"`:''}${ok?'':' aria-disabled="true"'}>${label}</button>`;
const PIE=' <i class="ic pie"></i><span class="sr">pies</span>',COIN=' <i class="ic coin"></i><span class="sr">coins</span>';
const face=(who,kind)=>`<canvas data-who="${who||''}" data-kind="${kind||''}" aria-hidden="true"></canvas>`;
function gateView(){
  let h='';
  const people=S.gate.map(g=>{const a=g.who?ANIMALS[g.who]:GUESTS[g.kind],need=g.who?(g.who==='piper'?2:0):a.eat,room=!g.who||freeRoom(S)>=0;
    const line=g.who?(room?'Wants to move in and work':'Needs an empty room'):(g.t>40?'Napping until there is food':'Hungry guest, will visit again');
    return`<div class="row">${face(g.who,g.kind)}<div class="t">${esc(a.name)}<small>${line}</small></div>${btn(need?'Feed '+need+PIE:'Serve dish','feed',S.food>=need&&room,'',g.id)}</div>`}).join('');
  h+=people||'<p class="sub">Nobody is waiting right now. Tap a room to look after it.</p>';return h;
}
function kitchenView(){
  if(S.cooking||S.coming){const w=(S.cooking||S.coming).who;return`<div class="row"><div class="t">${ANIMALS[w].treat}<small>${S.cooking?'Cooking...':'Done! The smell is drifting over the hills.'}</small><div class="bar gold"><i data-live="cook"></i></div></div>${S.cooking?btn('Stir!','stir',true):''}</div>`}
  const list=recipes(S),busy=S.gate.some(g=>g.who)||S.placing;
  if(!list.length)return`<p class="sub">${S.recruited===8?'Every room has its animal. No new dishes for now.':'New recipes appear when new animals move in.'}</p>`;
  return(busy?'<p class="sub">Look after the animal at the gate first.</p>':'')+list.map(w=>{const a=ANIMALS[w];return`<div class="row"><div class="t">${a.treat}<small>Smells good to ${a.hint}</small></div>${btn('Cook '+a.feed+PIE,'cook',!busy&&S.food>=a.feed,'',w)}</div>`}).join('');
}
function roomView(i){
  const r=S.rooms[i];let h='';const x='<button class="x" data-act="close">Close</button>';
  if(!r.built)return r.work?`<div class="head"><div class="t"><h2>Building</h2></div>${x}</div><p>Hammer to finish sooner.</p><div class="bar gold"><i data-live="work"></i></div><div class="btns">${btn('Hammer!','hurry',true,'',i)}</div>`
    :`<div class="head"><div class="t"><h2>Empty lot</h2></div>${x}</div><p>Build a room here so another animal can move in.</p><div class="btns">${btn('Build '+buildCost(S)+COIN,'build',S.coins>=buildCost(S),'',i)}</div>`;
  if(!r.who)return`<div class="head"><div class="t"><h2>Empty room</h2></div>${x}</div><p>${S.recruited<8?'Cook a new dish in the kitchen to attract an animal for this room.':'Move someone in here if you like.'}</p>`;
  const a=ANIMALS[r.who],j=jobAt(S,i),b=bonuses(S,i);
  h+=`<div class="head">${face(r.who)}<div class="t"><h2>${a.name}</h2><span class="sub">Level ${r.lv}${r.who==='parrot'?(j?', copying '+ANIMALS[j].name:', nobody to copy'):''}${tired(r)?', sleepy':''}</span></div>${x}</div><p>${a.job}</p>`;
  h+=inDream(S,i)?'':`<p class="sub">Dream spot: ${a.dream}.</p>`;
  h+=b.map(o=>`<p class="${o.k<1?'bad':'good'}">${o.t}</p>`).join('');
  if(S.phase==='cook')return h+`<div class="btns">${btn('Help cook!','help',(S.dish[r.who]||0)<DISH_CYCLES,'',i)}</div>`;
  const up=r.work?btn('Hammer!','hurry',true,'',i):r.lv>=MAX_LV?btn('Top level','none',false):btn('Upgrade '+upCost(S,i)+COIN,'up',S.coins>=upCost(S,i),'',i);
  return h+`<div class="btns">${up}${btn('Move','move',!r.work,'alt',i)}${btn('Pet','pet',true,'alt',i)}</div>`;
}
function mealView(){
  if(S.phase==='eagle')return`<div class="head"><div class="t"><h2>Giant meal</h2><span class="sub">Every animal cooks one dish.</span></div></div><div class="bar gold"><i style="width:${Math.floor(Math.min(1,S.food/MEAL_PIES)*50)*2}%"></i></div><div class="btns">${btn('Start with '+MEAL_PIES+' pies','meal',S.food>=MEAL_PIES)}</div>`;
  return`<div class="dishes">${ORDER.map(w=>`<div>${ANIMALS[w].dish}<div class="bar gold"><i data-live="dish-${w}"></i></div></div>`).join('')}</div>`;
}
let last='',held=false;
function render(force){
  $('coins').textContent=Math.floor(S.coins).toLocaleString('en-US');$('food').textContent=Math.floor(S.food);$('hearts').textContent=S.hearts;
  ui.cost=buildCost(S);
  let h=`<p class="goal">${esc(goal(S))}</p>`;
  if(ui.moving!=null)h=`<p class="goal">Tap the room ${ANIMALS[S.rooms[ui.moving].who].name} should move to.</p><p class="sub">Dream spot: ${ANIMALS[S.rooms[ui.moving].who].dream}. Anyone already there swaps places.</p><div class="btns">${btn('Cancel','cancel',true,'alt')}</div>`;
  else if(S.placing)h+=`<div class="row">${face(S.placing)}<div class="t">${ANIMALS[S.placing].name}<small>Dream spot: ${ANIMALS[S.placing].dream}. You can move everyone later.</small></div></div>`;
  else if(ui.sel>=0)h+=roomView(ui.sel);
  else if(S.phase==='eagle'||S.phase==='cook'){h+=mealView();if(S.phase==='eagle')h+=gateView()}
  else if(S.phase==='feast')h+='<p class="sub">Everyone in the building is watching.</p>';
  else{const n=S.gate.length,can=!S.gate.some(g=>g.who)&&!S.cooking&&!S.coming&&recipes(S).some(w=>S.food>=ANIMALS[w].feed);
    if(S.recruited)h+=`<div class="btns" style="margin:0 0 4px">${btn('Gate'+(n?' ('+n+')':''),'tab',true,ui.tab==='gate'?'':'alt','gate')}${btn('Kitchen'+(can?' !':''),'tab',true,ui.tab==='kitchen'?'':'alt','kitchen')}</div>`;
    h+=ui.tab==='kitchen'?kitchenView():gateView()}
  if(force||(h!==last&&!held)){const p=$('panel'),had=p.contains(document.activeElement)&&document.activeElement.dataset.act;last=h;p.innerHTML=h;
    p.querySelectorAll('canvas').forEach(e=>iconCanvas(e,e.dataset.who,e.dataset.kind));if(had){const b=p.querySelector(`[data-act="${had}"]`);if(b)b.focus()}}
  for(const e of $('panel').querySelectorAll('[data-live]')){const k=e.dataset.live;let v=0;
    if(k==='cook')v=S.cooking?1-S.cooking.s/S.cooking.of:1;else if(k==='work'){const w=ui.sel>=0&&S.rooms[ui.sel].work;v=w?1-w.s/w.of:1}else v=(S.dish&&S.dish[k.slice(5)]||0)/DISH_CYCLES;
    e.style.width=Math.max(0,Math.min(1,v))*100+'%'}
}
function did(r){if(r!==true&&r){toast(r);sfx('denied',.3)}return r===true}
function act(a,arg){
  const i=+arg;
  switch(a){
    case'feed':did(feed(S,i));break;case'cook':did(cook(S,arg));break;case'stir':stir(S);break;
    case'tab':ui.tab=arg;break;case'close':ui.sel=-1;break;case'build':did(build(S,i));break;case'hurry':hurry(S,i);break;
    case'up':did(upgrade(S,i));break;case'move':ui.moving=i;break;case'cancel':ui.moving=null;break;case'pet':pet(S,i);break;case'meal':did(startMeal(S));break;
    case'help':help(i);break;
  }
  render(true);
}
const helped={};function help(i){const now=performance.now();if(now-(helped[i]||0)<180)return;helped[i]=now;addDish(S,i,.5);float(i,'STIR','food');sfx('swap',.25)}
function why(b){ // a greyed-out button still says why
  const a=b.dataset.act,g=S.gate.find(o=>o.id===+b.dataset.arg);
  if(a==='feed'&&g&&g.who&&freeRoom(S)<0)return'Build a room for '+ANIMALS[g.who].name+' first.';
  if(a==='build')return'You need '+buildCost(S)+' coins.';if(a==='up')return'You need '+upCost(S,+b.dataset.arg)+' coins.';
  if(a==='feed'||a==='meal')return'Not enough pies yet.';if(a==='cook')return S.gate.some(o=>o.who)?'Look after the animal at the gate first.':'Not enough pies yet.';if(a==='help')return'This dish is ready!';if(a==='move')return'Finish the upgrade first.';return'';
}
$('panel').addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;wake();if(b.getAttribute('aria-disabled')){did(why(b));return}act(b.dataset.act,b.dataset.arg)});
$('panel').addEventListener('pointerdown',()=>{held=true});for(const n of['pointerup','pointercancel'])addEventListener(n,()=>setTimeout(()=>{held=false},60));

// ---------- tapping the picture ----------
function tapRoom(i){
  const r=S.rooms[i];
  if(ui.moving!=null){const a=ui.moving;if(did(swap(S,a,i))){ui.moving=null;ui.sel=i}else if(a===i)ui.moving=null}
  else if(S.placing)did(place(S,i));
  else if(r.work&&(r.work.k==='build'||ui.sel===i)){hurry(S,i);ui.sel=i}
  else if(S.phase==='cook'&&r.who){help(i);ui.sel=-1}
  else{if(r.who&&(r.energy<60||ui.sel===i))pet(S,i);ui.sel=i}
  render(true);
}
cv.addEventListener('pointerdown',e=>{
  wake();const b=cv.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*W,y=(e.clientY-b.top)/b.height*H;
  if(ui.moving==null&&!S.placing){let best=null,bd=121;for(const d of S.drops){const[a,q]=dropAt(d),k=(a+2-x)**2+(q+2-y)**2;if(k<bd){bd=k;best=d}}if(best){grab(S,best.id);render(true);return}}
  const i=LAY.rooms.findIndex(q=>x>=q.x-1&&x<=q.x+q.w+1&&y>=q.y-2&&y<=q.y+q.h+2);
  if(i>=0){tapRoom(i);return}
  if(ui.moving!=null)return;
  if(S.cooking&&y>LAY.ground-26&&x>56&&x<96){stir(S);return}
  ui.sel=-1;if(y>LAY.ground-42&&x<64)ui.tab='gate';render(true);
});
addEventListener('keydown',e=>{if(ui.open){if(e.key==='Escape')closeModal();return}
  if(/^[1-8]$/.test(e.key)&&!e.metaKey&&!e.ctrlKey&&!e.altKey){wake();tapRoom(+e.key-1)}else if(e.key==='Escape'){ui.moving=null;ui.sel=-1;render(true)}});

// ---------- windows ----------
let back=null;
function modal(title,html,buttons){back=document.activeElement;ui.open=true;$('card').innerHTML=`<h2>${title}</h2>${html}<div class="btns">${buttons.map(([t,a,c])=>`<button class="btn ${c||''}" data-m="${a}">${t}</button>`).join('')}</div>`;$('modal').hidden=false;$('card').querySelector('button').focus()}
function closeModal(){ui.open=false;$('modal').hidden=true;if(back&&back.focus)back.focus()}
$('modal').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b)return;wake();const m=b.dataset.m;
  if(m==='close')closeModal();if(m==='sound'){setQuiet(!quiet);menu()}if(m==='ask')modal('Start over?','<p>This empties the building and begins again from the first day.</p>',[['Keep my sanctuary','close'],['Start over','reset','alt']]);
  if(m==='reset'){S=newGame();ui.sel=-1;ui.moving=null;ui.tab='gate';floats.length=0;save();closeModal();render(true)}});
function menu(){modal('Rescue Tycoon','<p>Cook new dishes to attract new animals. Give each one a room, and look for the spot it dreams of.</p><p>Tap coins to grab them for a bonus. Tap a sleepy worker to wake it up.</p><p class="sub">The sanctuary keeps earning slowly for up to 8 hours while you are away. It is saved in this browser only.</p>',[['Play','close'],[quiet?'Sound on':'Sound off','sound','alt'],['Start over','ask','alt']])}
$('menuBtn').addEventListener('click',()=>{wake();menu()});
function finale(){const m=Math.max(1,Math.round(S.doneAt/60));modal('The Bald Eagle moved in!',`<p>Hill Country is fed. The eagle keeps watch from the roof, and everyone works 25% faster.</p><p class="sub">${m} minutes, ${S.fed} animals fed, ${dreams(S)} of 8 in their dream spot.</p><p class="sub">This is the end of the first version. You can keep playing in this building.</p>`,[['Keep playing','close']])}

// ---------- run ----------
function resize(){const b=$('stage').getBoundingClientRect();if(b.width<10||b.height<10)return;layout(b.width,b.height,Math.min(3,devicePixelRatio||1))}
let then=0,saveT=0,uiT=0;
function step(dt){if(!ui.open)for(let left=dt;left>0;left-=.05)tick(S,Math.min(.05,left));while(event.length)react(event.shift())}
function frameLoop(now){
  const dt=Math.min(.1,(now-then)/1000||0);then=now;step(dt);
  drawAll(S,ui,dt);if(toastT>0&&(toastT-=dt)<=0)$('toast').classList.remove('on');
  uiT+=dt;if(uiT>.12){uiT=0;render()}saveT+=dt;if(saveT>4){saveT=0;save()}
  requestAnimationFrame(frameLoop);
}
function welcome(a){if(!a||(!a.coins&&!a.food))return;const h=a.s/3600,m=Math.round(a.s/60);modal('Welcome back!',`<p>While you were away for ${h>=1?Math.round(h)+(Math.round(h)===1?' hour':' hours'):m+' minutes'}${a.s>=AWAY_H*3600?' or more':''}, the sanctuary earned ${a.coins.toLocaleString('en-US')} coins and baked ${a.food} pies.</p>`,[['Thank you, everyone','close']])}
document.addEventListener('visibilitychange',()=>{if(document.hidden){save();awaySince=Date.now();music.pause()}else{if(awaySince)welcome(awayPay(S,(Date.now()-awaySince)/1000));awaySince=0;if(awake&&!quiet)music.play().catch(()=>{})}});
addEventListener('pagehide',save);
function start(){
  const d=load();S=d?d.S:newGame();if(d)away=awayPay(S,(Date.now()-d.at)/1000);
  resize();new ResizeObserver(resize).observe($('stage'));render(true);welcome(away);requestAnimationFrame(t=>{then=t;frameLoop(t)});
}
try{document.fonts.load('8px "Press Start 2P"').catch(()=>{})}catch(e){}
window.__game={get S(){return S},ui,tapRoom,act,step};
start();
