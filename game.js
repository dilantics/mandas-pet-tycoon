// Ties the rules to the picture, the buttons, the sound and the save.
const $=id=>document.getElementById(id),KEY='rescue-tycoon-1';
let S=null,away=null,awaySince=0;
// sel: -1 nothing, 0 and up a room, -10 and down a boss floor. pick: choosing a worker for a room. who: one animal's page
const ui={sel:-1,moving:null,tab:'gate',cost:[],open:false,pick:null,who:null,landing:0,path:[],kf:'all',af:'all',more:false};

// ---------- sound: everything here is from Legend of Manda ----------
let quiet=false;try{quiet=localStorage.getItem(KEY+'-quiet')==='1'}catch(e){}
// music: a shuffled mix. Four songs from the start, and every region reached adds its own
const SONGS=[['hill-country','Long Afternoon',0],['lofi-porch','Porch Light',0],['lofi-crumbs','Warm Crumbs',0],['lofi-hammock','Hammock Weather',0],['lofi-redwood','Mossy Steps',1],['lofi-bamboo','Tea at Dawn',2],['lofi-marsh','Firefly Hour',3],['lofi-hollow','Honey Waltz',5],['lofi-coral','Slow Tide',6],['lofi-taiga','Night Pines',7],['lofi-polar','Snowed In',8],['lofi-peak','Above the Weather',9],['lofi-badlands','Dust and Dusk',10]];
const VOL=.3,music={a:null,now:null,bag:[],bad:{},
  list:()=>SONGS.filter(s=>s[2]<=(S?S.bosses:0)&&!music.bad[s[0]]),
  draw(){ // play every song once, in a random order, before any of them comes around again
    const L=music.list();if(!L.length){music.bad={};return SONGS[0]}
    music.bag=music.bag.filter(s=>L.includes(s));if(!music.bag.length){music.bag=L.slice().sort(()=>Math.random()-.5);if(music.bag.length>1&&music.bag[0]===music.now)music.bag.push(music.bag.shift())}
    return music.bag.shift()},
  fresh(s){if(s[2]&&!music.bag.includes(s))music.bag.unshift(s)}, // a song you have just unlocked is up next
  next(){music.now=music.draw();const a=music.a||(music.a=new Audio());if(!a.onended){a.volume=VOL;a.onended=()=>{music.wait=setTimeout(()=>{if(!quiet&&!document.hidden)music.next().catch(()=>{})},1800)};a.onerror=()=>{if(!music.now)return;music.bad[music.now[0]]=1;if(music.list().length&&!quiet)music.next().catch(()=>{})}}
    a.src='audio/'+music.now[0]+'.mp3';return a.play()},
  play(){clearTimeout(music.wait);return music.now&&!music.a.ended&&!music.a.error?music.a.play():music.next()},
  pause(){clearTimeout(music.wait);if(music.a)music.a.pause()}};
const clips={},lastPlay={};
function sfx(n,vol){if(quiet||!awake)return;const now=performance.now();if(now-(lastPlay[n]||0)<90)return;lastPlay[n]=now;
  const a=clips[n]||(clips[n]=new Audio('audio/'+n+'.mp3'));a.volume=vol||.4;try{a.currentTime=0}catch(e){}a.play().catch(()=>{})}
let awake=false;
function wake(){if(awake)return;awake=true;if(!quiet)music.play().catch(()=>{awake=false})}
function setQuiet(q){quiet=q;try{localStorage.setItem(KEY+'-quiet',q?'1':'0')}catch(e){}if(q)music.pause();else{awake=true;music.play().catch(()=>{})}}

// ---------- save ----------
function save(){try{localStorage.setItem(KEY,JSON.stringify({S,at:Date.now()}))}catch(e){}}
function load(){try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.S){d.S=upgradeSave(d.S);if(d.S)return d}}catch(e){}return null}

// ---------- messages ----------
let toastT=0;function toast(m){if(!m)return;const t=$('toast');t.textContent=m;t.classList.add('on');toastT=2.6}
const COL={sad:'#9ab8e8',coins:'#ffd84a',food:'#ffc890',hearts:'#ff8fc0'};
const low=t=>t.charAt(0).toLowerCase()+t.slice(1);
function float(i,s,k,x){const q=LAY.rooms[i];if(!q||!inView(q))return;const o={t:0,g:LAY.ground};
  if(k==='heart')Object.assign(o,{k,x:q.x+q.w/2+(x||0),y:q.y+16});else if(k==='food')Object.assign(o,{k,f:s,n:x,x:q.x+q.w*.55,y:q.y+14});else Object.assign(o,{s,col:COL[k]||'#fff',x:q.x+q.w*(k==='coins'?.62:.4),y:q.y+22});floats.push(o)}
function react(e){
  newsPost(S,e);const a=e.a,near=e.i==null||(LAY.rooms[e.i]&&inView(LAY.rooms[e.i]));
  switch(e.type){
    case'made':float(e.i,e.f,'food',e.n);break;
    case'love':for(let n=0;n<Math.min(3,e.h);n++)float(e.i,'','heart',n*7-7);break;
    case'coin':float(e.i,e.t,'coins');if(!e.quiet)sfx('coin');break;
    case'pet':for(let n=0;n<(e.woke?3:1);n++)float(e.i,'','heart',n*8-24);sfx('swap',.3);break;
    case'petboss':sfx('reward',.3);toast('The '+bossAt(e.n).name+' loved that. +'+e.h+' hearts');break;
    case'hammer':sfx('hammer');break;case'stir':sfx('swap',.3);break;case'swap':sfx('swap');break;case'bought':sfx('buy');break;
    case'fed':sfx('feed');toast(GUESTS[e.kind].name+' will come back to visit!');break;
    case'welcome':sfx('befriended');toast(e.isNew?'New animal: '+SPECIES[a.sp][0]+'!':a.name+' joined you!');ui.sel=-1;ui.pick=null;ui.who=null;break;
    case'moved':if(!e.quiet)sfx('swap',.3);break;
    case'dream':sfx('reward');toast(a.name+' got their dream job! +8 hearts');break;
    case'soldout':if(near)float(e.i,'OUT OF '+FOODS[e.f].toUpperCase().split(' ').pop(),'sad');break;
    case'rider':sfx('reward',.15);break;
    case'ride':{S.guide.seen.ride=1;const spot=e.how==='spot',who=GUESTS[e.kind].name,c=e.c?' +'+big(e.c)+' coins':'';sfx(spot?'reward':'feed',.35);if(near)for(let n=0;n<3;n++)float(e.i,'','heart',n*7-7);
      const m={guest:'Thanks for the ride!'+c,critic:e.note==='good'?'The food critic loved the staff!'+c:'The food critic wanted two well-suited workers.'+c,builder:'The builder got to work. That job will be done sooner!',delivery:'Delivered! The '+low(FOODS[e.f]||'')+' shelf is full.',spender:e.note?'The big spender bought '+e.note+' '+low(FOODS[e.f]||'')+'!'+c:'Nothing left to buy up here.'+c,baby:'The little '+who.toLowerCase()+' found '+((byId(S,e.mum)||{}).name||'a friend')+'! +'+e.h+' hearts',hire:(e.rider?e.rider.name:'')+' loved the tour and is waiting at the gate!'}[e.who];toast((spot?'Perfect stop! ':'')+m);break}
    case'page':sfx('finale',.3);toast('Page complete! +'+big(e.coins)+' coins and +'+e.hearts+' hearts');break;
    case'gold':sfx('reward');toast(e.k==='build'?'The golden guest pushed the building work along!':e.k==='cook'?'The golden guest helped in the kitchen!':'The golden guest left '+e.c.toLocaleString('en-US')+' coins!');break;
    case'spot':toast(roomName(S.rooms[e.i])+' is in a great spot! +8 hearts');break;
    case'home':sfx('befriended');toast(a.name+' found a new home! +10 hearts');break;
    case'built':sfx('buy');toast('New room ready!');break;case'up':sfx('buy');float(e.i,'LEVEL '+S.rooms[e.i].lv,'coins');if(S.rooms[e.i].lv===RARE_LV&&ROOMS[S.rooms[e.i].type].rare)toast('This room can now find '+low(FOODS[ROOMS[S.rooms[e.i].type].rare])+'!');break;
    case'gate':if(e.a){sfx('reward',.25);if(ui.sel===-1&&ui.who==null&&!ui.path.length)ui.tab='gate';if(e.k)toast('Someone followed the smell of '+low(RECIPES[e.k].name)+'!')}break;
    case'cooked':sfx('reward');toast(RECIPES[e.k].name+(RECIPES[e.k].name.endsWith('s')&&!RECIPES[e.k].name.endsWith('ss')?' are':' is')+' ready!');break;
    case'dish':sfx('reward',.3);if(near)toast(roomName(S.rooms[e.i])+' has done its part!');break;
    case'eagle':{const B=bossAt(S.bosses);sfx('eagle');clear();ui.landing=1;lookAt('top');save();const o=bossOrder(S);
      modal('The '+B.name+' is here',`<p>It has settled on the roof, and nobody can build any higher until it is fed.</p><p>It wants ${list(Object.keys(o).map(k=>(o[k]>1?o[k]+' × ':'')+low(RECIPES[k].name)))}, and ${mealPies(S)} pies.</p>`,[['Let’s cook','close']]);break}
    case'mealstart':sfx('feed');clear();lookAt(S.bosses);break;
    case'feast':sfx('eagle');clear();lookAt('top');setTimeout(()=>sfx('feed'),1500);break;
    case'done':sfx('finale');for(const s of SONGS)if(s[2]===S.bosses)music.fresh(s);clear();ui.tab='gate';save();movedIn(e.n);break;
  }
}
const clear=()=>{ui.path=[];ui.sel=-1;ui.moving=null;ui.pick=null;ui.who=null};
const list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];

// ---------- the panel ----------
const esc=s=>String(s).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
const btn=(label,act,ok,cls,arg)=>`<button class="btn ${ok?cls||'':'off'}" data-act="${act}"${arg!=null?` data-arg="${arg}"`:''}${ok?'':' aria-disabled="true"'}>${label}</button>`;
const PIE=' <i class="ic pie"></i><span class="sr">pies</span>',COIN=' <i class="ic coin"></i><span class="sr">coins</span>';
const face=(who,kind)=>`<canvas class="face" data-who="${who||''}" data-kind="${kind||''}" aria-hidden="true"></canvas>`;
const food=(f,t)=>`<canvas class="fd" data-food="${f}" role="img" aria-label="${FOODS[f]}"></canvas>${t||''}`;
const stars=(n,of=5)=>`<span class="st" role="img" aria-label="${n} of ${of} stars">${'★'.repeat(n)}<i>${'★'.repeat(of-n)}</i></span>`;
const closeB='<button class="x" data-act="close">Close</button>';
const jobOf=a=>{const i=roomOf(S,a.id);return i<0?'Resting in the meadow':'Works in the '+roomName(S.rooms[i]).replace(/^the /i,'')};
const who1=a=>esc(a.name)+(a.name===SPECIES[a.sp][0]?'':' <em>'+SPECIES[a.sp][0]+'</em>');
// how good somebody would be here, in the same stars their skills use
const suits=(a,t)=>stars(a.sk[ROOMS[t].skill])+(a.dream===t?' <b class="dj">Dream job</b>':'');
const grade=sp=>GRADE[gradeOf(sp)]?`<small class="tag">${GRADE[gradeOf(sp)]}</small>`:'';
function gateView(){
  let h='';
  h=S.gate.map(g=>{
    if(g.a){const a=g.a,first=!S.animals.length;return`<div class="row">${face(a.sp)}<div class="t">${who1(a)}${grade(a.sp)}<small>Dreams of the ${ROOMS[a.dream].name}. ${TRAITS[a.trait][0]}.</small><small class="hum">“${esc(waitLine(S,a))}”</small></div>${btn(first?'Feed 2'+PIE:'Welcome!','feed',!first||S.food.pie>=2,'',g.id)}</div>`}
    const G=GUESTS[g.kind];if(g.want){const have=S.dishes[g.want]>0;return`<div class="row">${face('',g.kind)}<div class="t">${G.name}<small>Craving ${low(RECIPES[g.want].name)}</small></div>${have?btn('Serve it','feed',true,'',g.id):btn((S.cooking&&S.cooking.k===g.want?'Cooking':'Not cooked yet')+' ›','recipe',true,'alt',g.want)}</div>`}
    return`<div class="row">${face('',g.kind)}<div class="t">${G.name}<small>${g.t>40?'Napping until there is food':'Hungry, will visit again'}</small></div>${btn('Feed '+G.eat+PIE,'feed',S.food.pie>=G.eat,'',g.id)}</div>`}).join('');
  return h||'<p class="sub">Nobody is waiting right now. Tap a room to look after it, or drag the picture to climb the tower.</p>';
}
// small buttons above a long list, to see only part of it
const chips=(act,L,now)=>`<div class="chips">${L.map(([k,t,n])=>`<button class="chip ${k===now?'on':''}" data-act="${act}" data-arg="${k}" aria-pressed="${k===now}">${t}${n==null?'':' '+n}</button>`).join('')}</div>`;
const cravers=k=>S.gate.filter(g=>g.want===k); // guests at the gate waiting for this dish
const boss4=k=>S.phase==='eagle'&&(bossOrder(S)[k]||0)>(S.dishes[k]||0);
const wanted=k=>boss4(k)||cravers(k).length>0&&!(S.dishes[k]>0);
const cookingRow=()=>S.cooking?`<div class="row"><div class="t">${RECIPES[S.cooking.k].name}<small><span data-time="cook"></span> left</small><div class="bar gold"><i data-live="cook"></i></div></div>${btn('Stir!','stir',!spent(S.cooking))}</div>`:'';
const forWhom=k=>[...(boss4(k)?['the '+bossAt(S.bosses).name]:[]),...cravers(k).map(g=>GUESTS[g.kind].name)];
const brings=k=>['','a new animal','a new animal','a skilled worker','an expert worker'][RECIPES[k].tier];
function recipeRow(k){
  const R=RECIPES[k],ok=!missing(S,k).length,w=wanted(k);
  return`<div class="row slim"><button class="t tapr" data-act="recipe" data-arg="${k}" aria-label="${R.name}, open recipe">${R.name} ${stars(R.tier,4)}${w?`<small class="tag">For ${list(forWhom(k))}</small>`:S.made[k]?'':`<small class="tag">New! Attracts ${brings(k)}</small>`}<small class="need">${Object.keys(R.need).map(f=>`<span class="${(S.food[f]||0)<R.need[f]?'no':''}">${food(f,Math.min(S.food[f]||0,99)+'/'+R.need[f])}</span>`).join('')}${Object.keys(R.dish||{}).map(d=>`<span class="${S.dishes[d]>0?'':'no'}">+ ${low(RECIPES[d].name)}</span>`).join('')}</small></button>${btn('Cook','cook',ok&&!S.cooking,'',k)}</div>`;
}
const serveRow=k=>`<div class="row slim"><div class="t">${RECIPES[k].name}${S.dishes[k]>1?' × '+S.dishes[k]:''}${S.phase==='eagle'&&bossOrder(S)[k]?`<small>The ${bossAt(S.bosses).name} ordered this</small>`:cravers(k).length?`<small>${GUESTS[cravers(k)[0].kind].name} at the gate wants this</small>`:S.coming.some(c=>c.k===k)?'<small>Somebody is on the way</small>':''}</div>${btn('Set out','setout',true,'alt',k)}</div>`;
// long lists start short. The most useful rows come first, and the rest are one tap away
const some=(L,n,row,word)=>{const all=ui.more||L.length<=n+3;return(all?L:L.slice(0,n)).map(row).join('')+(all?'':`<div class="btns">${btn('Show all '+L.length+' '+word,'more',true,'alt')}</div>`)};
function kitchenView(){
  const m=known(S),can=BOOK.filter(k=>canLearn(S,k,m)),shelf=BOOK.filter(k=>S.dishes[k]>0),long=can.length>6;let h=cookingRow();
  const rank=k=>(wanted(k)?-20:0)+(S.made[k]?10:0)+(missing(S,k).length?4:0)+RECIPES[k].tier/10;can.sort((a,b)=>rank(a)-rank(b));
  const ready=can.filter(k=>!missing(S,k).length),fresh=can.filter(k=>!S.made[k]),f=long?ui.kf:'all';
  if(long)h+=chips('kf',[['all','All'],['ready','Can cook',ready.length],['new','New',fresh.length],['serve','Serve',shelf.length],['pantry','Pantry']],f);
  const pantry='<div class="pantry">'+Object.keys(FOODS).filter(f=>m.has(f)).map(f=>`<span title="${FOODS[f]}">${food(f,S.food[f]||0)}</span>`).join('')+'</div>';
  if(f==='pantry')return h+pantry;
  if(f==='serve')return h+'<p class="sub">Put a dish outside and see who comes.</p>'+some(shelf,8,serveRow,'dishes');
  if(f==='all'&&shelf.length)h+='<h3>Ready to serve</h3>'+(long&&shelf.length>2?`<div class="row slim"><div class="t">${shelf.length} kinds of dishes</div>${btn('Show','kf',true,'alt','serve')}</div>`:shelf.map(serveRow).join(''));
  if(f==='all')h+='<h3>Recipes</h3>';
  const L=f==='ready'?ready:f==='new'?fresh:can;h+=some(L,8,recipeRow,'recipes')||`<p class="sub">${f==='new'?'You have cooked everything you know.':'Nothing yet. Your rooms are gathering ingredients.'}</p>`;
  const hid=BOOK.filter(k=>!can.includes(k)),near=hid.find(k=>within(S,k));
  if(hid.length&&f!=='ready')h+=`<p class="sub">${hid.length} more to discover. ${near?'Next: '+low(RECIPES[near].name)+'. '+lacking(S,near,m):nextUp()}</p>`;
  return h+(long?'':'<h3>Pantry</h3>'+pantry);
}
// one recipe on its own page: what it needs, how much there is, and where each thing comes from
function sourceOf(f){const L=S.rooms.map((r,i)=>i).filter(i=>{const r=S.rooms[i],j=ready(r)&&(jobAt(S,i)||r.type);return j&&(ROOMS[j].makes===f||r.lv>=RARE_LV&&ROOMS[j].rare===f)});return L.find(i=>crew(S,i).length)??L[0]??-1}
function recipeView(k){
  const R=RECIPES[k],m=known(S),lack=lacking(S,k,m),g=cravers(k)[0],have=S.dishes[k]||0,who=forWhom(k);
  const needs=Object.keys(R.need).map(f=>{const n=S.food[f]||0,i=sourceOf(f),ok=n>=R.need[f],t=`${food(f)}<span class="t">${FOODS[f]}<small>${i<0?'Nobody makes this yet':esc(roomName(S.rooms[i]))+(S.bosses?', '+placeName(region(i)):'')+(crew(S,i).length?'':'. Nobody works there')}</small></span><b class="${ok?'good':'no'}">${Math.min(n,99)}/${R.need[f]}</b>`;
    return i<0?`<div class="row slim">${t}</div>`:`<button class="row slim tapr" data-act="toroom" data-arg="${i}">${t}</button>`}).join('')+
    Object.keys(R.dish||{}).map(d=>`<button class="row slim tapr" data-act="recipe" data-arg="${d}"><span class="t">${RECIPES[d].name}<small>Another dish. Tap for its recipe</small></span><b class="${S.dishes[d]>0?'good':'no'}">${Math.min(S.dishes[d]||0,R.dish[d])}/${R.dish[d]}</b></button>`).join('');
  return`<div class="head"><div class="t"><h2>${R.name}</h2><span class="sub">${stars(R.tier,4)} Takes ${roughly(cookTime(S,k))}</span></div><button class="x" data-act="close">Back</button></div>
  ${who.length?`<p class="tag">For ${list(who)}</p>`:S.made[k]?'':`<p class="tag">New! Attracts ${brings(k)}</p>`}
  ${lack?`<p class="no">${esc(lack)}</p>`:''}${cookingRow()}
  <div class="btns">${g&&have?btn('Serve '+GUESTS[g.kind].name,'feed',true,'',g.id):''}${S.cooking&&S.cooking.k===k?'':btn('Cook','cook',!lack&&!S.cooking&&!missing(S,k).length,g&&have?'alt':'',k)}${have?btn('Set out','setout',true,'alt',k):''}</div>${needs}`;
}
// what opens next, and when
function nextUp(){const t=TYPES.find(t=>ROOMS[t].from>S.bosses);return t?'The '+ROOMS[t].name+' opens in '+placeName(ROOMS[t].from)+'.':''}
const pen=(k,id)=>`<button class="pen" data-act="rename" data-arg="${k}:${id}">Rename</button>`;
// ---------- thoughts: now and then somebody working in view says something ----------
const waiting=id=>{const g=S.gate.find(g=>g.a&&g.a.id===id);return g&&g.a};
const minds={};let talk={id:0,t:6};
const mind=a=>minds[a.id]||(minds[a.id]=think(S,a));
function chatter(dt){
  const b=$('bubble');talk.t-=dt;
  if(talk.id){const p=heads[talk.id],off=!p||talk.t<=0||S.placing||ui.moving!=null||S.phase==='feast'||!(byId(S,talk.id)||waiting(talk.id));
    if(off){b.classList.remove('on');b.tabIndex=-1;talk={id:0,t:9+Math.random()*8};return}
    const r=cv.getBoundingClientRect(),st=$('stage').getBoundingClientRect(),w=b.offsetWidth,x=p[0]/W*r.width,y=(p[1]-3)/H*r.height,l=Math.max(6,Math.min(st.width-w-6,x-w/2)),under=y-b.offsetHeight<4;
    b.style.transform=`translate(${Math.round(l)}px,${Math.round(under?y+22/H*r.height:y-b.offsetHeight-6)}px)`;b.style.setProperty('--tip',Math.round(x-l)+'px');b.classList.toggle('under',under);return}
  if(talk.t>0||ui.open||guiding()||feedOpen||bookOpen||S.placing||ui.moving!=null||S.phase==='feast')return;
  const ids=Object.keys(heads).filter(k=>!(rideKey&&heads[k][1]>H*.72)&&heads[k][1]>24&&heads[k][1]<H-12);if(!ids.length){talk.t=3;return}
  const w=ids.filter(k=>waiting(+k)),id=+(w.length&&Math.random()<.6?pick(w):pick(ids)),out=waiting(id),a=out||byId(S,id);if(!a){talk.t=1;return}
  const s=out?waitLine(S,a):minds[a.id]=think(S,a);b.innerHTML='<b>'+esc(a.name)+':</b> '+esc(s);b.dataset.id=a.id;b.tabIndex=0;b.classList.add('on');talk={id:a.id,t:4+s.length*.05};
}
function animalsView(){
  if(ui.who!=null){const a=byId(S,ui.who);if(a)return animalView(a);ui.who=null}
  const idle=a=>roomOf(S,a.id)<0?0:1,L=S.animals.slice().sort((a,b)=>idle(a)-idle(b)||a.id-b.id);
  const none=L.filter(a=>roomOf(S,a.id)<0),off=L.filter(a=>{const i=roomOf(S,a.id);return i>=0&&S.rooms[i].type!==a.dream}),long=L.length>6,f=long?ui.af:'all',see=f==='none'?none:f==='off'?off:L;
  return(long?chips('af',[['all','All',L.length],['none','No job',none.length],['off','Not in dream job',off.length]],f):'')+`<p class="sub">You have met ${Object.keys(S.met).length} of ${Object.keys(SPECIES).length} kinds. Room for ${homeOf(S)-L.length} more.</p>`+(see.length?'':'<p class="sub">Nobody here. Everyone is sorted!</p>')+some(see,10,a=>{const i=roomOf(S,a.id),d=i>=0&&S.rooms[i].type===a.dream;return`<button class="row tapr" data-act="who" data-arg="${a.id}">${face(a.sp)}<span class="t">${who1(a)}<small>${esc(jobOf(a))}${d?'':'. Dreams of the '+ROOMS[a.dream].name}</small></span>${d?'<b class="dj">Dream job</b>':''}</button>`},'animals');
}
function animalView(a){
  const i=roomOf(S,a.id);
  return`<div class="head">${face(a.sp)}<div class="t"><h2>${esc(a.name)} ${pen('animal',a.id)}</h2><span class="sub">${a.name===SPECIES[a.sp][0]?'':SPECIES[a.sp][0]+'. '}${esc(jobOf(a))}</span>${grade(a.sp)}</div>${closeB}</div>
  <p class="say">“${esc(mind(a))}”</p>
  <p>Dream job: <b class="gold">${ROOMS[a.dream].name}</b>, 50% faster there. ${TRAITS[a.trait][0]}: ${low(TRAITS[a.trait][1])}</p>
  <div class="skills">${Object.keys(SKILLS).map(k=>`<span>${SKILLS[k]} ${stars(a.sk[k])}</span>`).join('')}</div>
  <div class="btns">${btn(i<0?'Give a job':'New job','place',true,'',a.id)}${i<0?'':btn('Rest','rest',true,'alt',a.id)}${btn('New home','askhome',S.animals.length>1,'alt',a.id)}</div>`;
}
function liftRows(){
  const L=S.lift,c=LIFT.cost[L.lv],n=LIFT.cost.length;
  return`<h3>The lift</h3><div class="row"><div class="t">Faster motor<small>${c==null?'As fast as a lift can go':'Level '+(L.lv+1)+' of '+(n+1)+'. Reaches higher floors in less time'}</small></div>${c==null?'<span class="good">Top speed</span>':btn(big(c)+COIN,'liftup',S.coins>=c)}</div>
  <div class="row"><div class="t">Lift operator<small>${L.own?(L.op?'Drives anyone you leave waiting, for half the tip':'Having a day off'):'Drives when you don’t want to, for half the tip'}</small></div>${L.own?btn(L.op?'Day off':'Back to work','operator',true,'alt'):btn(big(LIFT.op)+COIN,'operator',S.coins>=LIFT.op)}</div>`;
}
function shopView(){
  let h=liftRows()+'<h3>For the tower</h3>'+Object.keys(DECOR).map(k=>`<div class="row"><div class="t">${DECOR[k][0]}<small>Visitors pay 10% more</small></div>${S.decor[k]?'<span class="good">Yours</span>':btn(DECOR[k][1]+COIN,'decor',S.coins>=DECOR[k][1],'',k)}</div>`).join('');
  for(const[kind,name,L]of[['hat','Hats for Manda',HATS],['shirt','Outfits for Manda',SHIRTS]])h+=`<h3>${name}</h3><div class="wears">`+L.map(o=>{const key=kind+':'+o.id,own=S.wear.own[key],on=S.wear[kind]===o.id;
    return`<button class="wear ${on?'on':''}" data-act="wear" data-arg="${key}"${own||S.hearts>=WEAR_COST[o.id]?'':' aria-disabled="true"'}><canvas class="wr" data-wear="${key}" aria-hidden="true"></canvas><span>${esc(o.name.charAt(0)+o.name.slice(1).toLowerCase())}</span><small>${on?'Wearing':own?'Wear':WEAR_COST[o.id]+' <i class="ic heart"></i><span class="sr">hearts</span>'}</small></button>`}).join('')+'</div>';
  return h;
}
function pickView(){
  const{i,out}=ui.pick,t=S.rooms[i].type,L=S.animals.filter(a=>roomOf(S,a.id)!==i).sort((a,b)=>fit(b,t)+(roomOf(S,b.id)<0?.25:0)-fit(a,t)-(roomOf(S,a.id)<0?.25:0)).slice(0,14);
  return`<div class="head"><div class="t"><h2>${esc(roomName(S.rooms[i]))}</h2><span class="sub">Who should work here? Needs ${SKILLS[ROOMS[t].skill].toLowerCase()}.</span></div><button class="x" data-act="unpick">Back</button></div>`+
    (L.map(a=>`<div class="row">${face(a.sp)}<div class="t">${who1(a)}<small>${suits(a,t)}</small><small>${esc(jobOf(a))}</small></div>${btn('Choose','choose',true,'',a.id)}</div>`).join('')||'<p class="sub">Everyone you have is already here. Cook a new recipe to meet somebody.</p>');
}
function roomView(i){
  const r=S.rooms[i],n=region(i);if(!r)return'';
  if(!r.type){const c=buildCost(S,n),here=S.rooms.slice(n*8,n*8+8),built=here.filter(o=>o.type).length,wait=n?[]:Object.keys(EARLY).filter(t=>EARLY[t]>built).sort((a,b)=>EARLY[a]-EARLY[b]);
    return`<div class="head"><div class="t"><h2>Empty lot</h2><span class="sub">${placeName(n)}. ${site(S)?'The builders are busy with the '+ROOMS[site(S).type].name+'.':'Building takes '+roughly(buildTime(S,n))+'.'}</span></div>${closeB}</div>`+unbuilt(S,n).map(t=>roomRow(i,t,'build',c)).join('')+
      (wait.length?`<p class="sub">The ${ROOMS[wait[0]].name} opens once you have ${EARLY[wait[0]]} rooms. ${wait.length>1?wait.length-1+' more after that.':''}</p>`:`<p class="sub">${nextUp()}</p>`)}
  const R=ROOMS[r.type];
  if(!ready(r))return`<div class="head"><div class="t"><h2>${R.name}</h2><span class="sub">Under construction</span></div>${closeB}</div>${workBar(i)}<div class="btns">${btn('Hammer!','hurry',!spent(r.work),'',i)}</div>`;
  const j=jobAt(S,i),J=j&&ROOMS[j],team=crew(S,i);
  let h=`<div class="head"><div class="t"><h2>${esc(roomName(r))} ${pen('room',i)}</h2><span class="sub">${r.name?R.name+'. ':''}Level ${r.lv}${r.type==='copy'?(j?', copying the '+J.name:', nobody to copy'):''}. ${J?food(J.makes):''}${J?(r.lv>=RARE_LV?food(J.rare):`<span class="sub in">${low(FOODS[J.rare])} at level 3</span>`):''}</span></div>${closeB}</div>`;
  if(S.phase==='cook')return h+`<div class="btns">${btn('Help cook!','help',n<S.bosses||(S.meal[i&7]||0)<dishCycles(S),'',i)}</div>`;
  for(let k=0;k<2;k++){const a=team[k];h+=a?`<div class="row">${face(a.sp)}<div class="t">${who1(a)}<small>${suits(a,r.type)}${tired(a)?' <b class="bad">Sleepy</b>':''}</small></div>${btn('Change','pick',true,'alt',i+':'+a.id)}</div>`:`<div class="row"><div class="t">Free spot<small>Needs ${SKILLS[R.skill].toLowerCase()}</small></div>${btn('Add someone','pick',true,'',i+':0')}</div>`}
  if(J&&J.makes!=='pie'){const w=GUEST_ORDER.filter(k=>LIKES[k].some(f=>gives(S,i,f)));if(w.length)h+=`<p class="sub">${list(w.map(k=>GUESTS[k].name+'s'))} come here to buy.</p>`}
  h+=bonuses(S,i).map(o=>`<p class="${o.k<1?'bad':'good'}">${o.t}</p>`).join('');if(!inSpot(S,i))h+=`<p class="sub">Works best ${R.spot}.</p>`;
  if(n<S.bosses)h+=`<p class="sub">The ${bossAt(n).name} looks after this floor, so nobody gets sleepy.</p>`;
  if(r.work)h+=workBar(i);else if(r.lv<MAX_LV)h+=`<p class="sub">The next upgrade takes ${roughly(upTime(S,i))}.</p>`;
  const up=r.work?btn('Hammer!','hurry',!spent(r.work),'',i):r.lv>=MAX_LV?btn('Top level','none',false):btn('Upgrade '+big(upCost(S,i))+COIN,'up',S.coins>=upCost(S,i),'',i);
  if(couldBe(S,i).length&&!r.work)h+=`<div class="btns">${btn('Change into another room','change',true,'alt',i)}</div>`;
  return h+`<div class="btns">${up}${btn('Move','move',!r.work,'alt',i)}${btn('Pet','pet',team.length>0,'alt',i)}</div>`;
}
// a time in words that fits on a line: 45 s, 12 min, 3 h 20 min
const roughly=s=>s<90?Math.round(s)+' s':s<3600?Math.round(s/60)+' min':Math.floor(s/3600)+' h'+(Math.round(s%3600/60)?' '+Math.round(s%3600/60)+' min':'');
const workBar=i=>`<p class="sub"><span data-time="work"></span> left. It carries on while you are away. ${spent(S.rooms[i].work)?'You have done your share, but golden guests can still help.':'Hammer to finish sooner.'}</p><div class="bar gold"><i data-live="work"></i></div>`;
function roomRow(i,t,act,c){const R=ROOMS[t],ok=wouldSuit(i,t);return`<div class="row"><div class="t">${R.name} ${R.makes?food(R.makes):''}${R.from&&!has(S,t)?' <b class="tag">New!</b>':''}<small>${R.job}</small><small class="${ok?'good':''}">${ok?'Great spot for it, right here!':'Best '+R.spot+'.'}</small></div>${btn(big(c)+COIN,act,S.coins>=c&&!site(S),'',i+':'+t)}</div>`}
function remodelView(i){const c=remodelCost(S,i);return`<div class="head"><div class="t"><h2>Change room</h2><span class="sub">Turns the ${esc(roomName(S.rooms[i]))} into something else. It starts again at level 1, and its workers go to rest.</span></div><button class="x" data-act="unpick">Back</button></div>`+couldBe(S,i).map(t=>roomRow(i,t,'remodel',c)).join('')}
// would this room be in a great spot on this empty lot?
function wouldSuit(i,t){const old=S.rooms[i];S.rooms[i]={type:t,lv:1,w:[]};const ok=inSpot(S,i);S.rooms[i]=old;return ok}
function bossView(n){const B=bossAt(n),wait=60-(S.time-(S.bossPet[n]??-99));return`<div class="head"><div class="t"><h2>${B.name}</h2><span class="sub">Keeper of ${placeName(n)}</span></div>${closeB}</div><p class="good">${B.perk}</p><p class="sub">It looks after the floors below, so animals there never get sleepy.</p><div class="btns">${btn('Pet for '+(10+5*n)+' <i class="ic heart"></i><span class="sr">hearts</span>','petboss',wait<=0,'',n)}</div>`}
function placingView(){
  const a=byId(S,S.placing),open=S.rooms.map((r,i)=>i).filter(i=>ready(S.rooms[i])&&S.rooms[i].w.length<2&&!S.rooms[i].w.includes(a.id)).sort((x,y)=>score(a,y)-score(a,x)).slice(0,4);
  return`<div class="row">${face(a.sp)}<div class="t">${who1(a)}<small>Dream job: ${ROOMS[a.dream].name}</small></div>${btn('Rest for now','rest',true,'alt',a.id)}</div>`+
    open.map(i=>`<div class="row"><div class="t">${esc(roomName(S.rooms[i]))}<small>${suits(a,S.rooms[i].type)}${S.bosses?' '+placeName(region(i)):''}</small></div>${btn(S.rooms[i].w.length?'Join':'Start','put',true,'',i)}</div>`).join('');
}
const score=(a,i)=>fit(a,S.rooms[i].type)+(S.rooms[i].w.length?0:.7);
function mealView(){
  if(S.phase==='eagle'){const o=bossOrder(S),p=mealPies(S),ok=!orderLeft(S).length&&S.food.pie>=p;return`<div class="order"><h2>${bossAt(S.bosses).name}’s order</h2><ul>${Object.keys(o).map(k=>{const n=Math.min(o[k],S.dishes[k]||0);return`<li class="${n>=o[k]?'good':''}"><button data-act="recipe" data-arg="${k}">${n>=o[k]?'✓':'○'} ${RECIPES[k].name}${o[k]>1?' '+n+'/'+o[k]:''} ›</button></li>`}).join('')}<li class="${S.food.pie>=p?'good':''}">${S.food.pie>=p?'✓':'○'} ${Math.min(p,S.food.pie)}/${p} pies</li></ul>${ok?`<div class="btns">${btn('Start the giant meal!','meal',true)}</div>`:''}</div>`}
  return`<p class="sub">All eight rooms of ${placeName(S.bosses)} cook a part. Tap rooms to stir.</p><div class="dishes">${S.rooms.slice(S.bosses*8).map((r,k)=>`<div>${esc(roomName(r))}<div class="bar gold"><i data-live="dish-${k}"></i></div></div>`).join('')}</div>`;
}
const TABS={gate:['Gate',gateView],kitchen:['Kitchen',kitchenView],animals:['Animals',animalsView],shop:['Shop',shopView]};
const big=n=>n<1e5?n.toLocaleString('en-US'):short(n);
let last='',lastKey='',held=false;const spot={}; // how far each list was scrolled, for the way back
const short=n=>n<1e4?Math.floor(n).toLocaleString('en-US'):n<1e6?Math.floor(n/100)/10+'K':Math.floor(n/1e4)/100+'M'; // 9,999 then 10K, so it fits on a phone
function render(force){
  $('coins').textContent=short(S.coins);$('food').textContent=Math.floor(S.food.pie||0);$('hearts').textContent=short(S.hearts);
  const n=regionInView(S);$('place').textContent=placeName(n);$('up').hidden=view.cam>=camMax(S)-2;$('down').hidden=view.cam<=2;
  ui.cost=Array.from({length:S.bosses+1},(_,k)=>buildCost(S,k));
  let h=`<p class="goal">${esc(goal(S))}</p>`,key='';
  if(ui.moving!=null){const r=S.rooms[ui.moving];h=`<p class="goal">Tap where the ${esc(roomName(r))} should go.</p><p class="sub">Best ${ROOMS[r.type].spot}. Two rooms swap places, workers and all.</p><div class="btns">${btn('Cancel','cancel',true,'alt')}</div>`;key='move'}
  else if(S.placing&&byId(S,S.placing)){h+=placingView();key='placing'}
  else if(ui.pick&&ui.pick.change!=null){h=remodelView(ui.pick.change);key='change'}
  else if(ui.pick){h=pickView();key='pick'}
  else if(ui.sel<=-10){h+=bossView(-10-ui.sel);key='boss'}
  else if(ui.sel>=0){h=roomView(ui.sel);key='room'+ui.sel}
  else if(S.phase==='cook'){h+=mealView();key='cook'}
  else if(S.phase==='feast')h+='<p class="sub">Everyone in the building is watching.</p>';
  else if(ui.path.length){const k=ui.path[ui.path.length-1];h=recipeView(k);key='dish'+k}
  else{const gn=S.gate.length,hot=!S.cooking&&BOOK.some(k=>!S.made[k]&&canLearn(S,k)&&!missing(S,k).length),bench=S.animals.some(a=>roomOf(S,a.id)<0)&&openSpot(S);
    const mark={gate:gn?' '+gn:'',kitchen:hot?' !':'',animals:bench?' !':'',shop:''};key=ui.tab+(ui.who!=null&&ui.tab==='animals'?ui.who:ui.tab==='kitchen'?ui.kf:ui.tab==='animals'?ui.af:'');
    const tabs=S.animals.length?`<div class="tabs">${Object.keys(TABS).map(k=>`<button class="tab ${ui.tab===k?'on':''}" data-act="tab" data-arg="${k}"${ui.tab===k?' aria-current="true"':''}>${TABS[k][0]}${mark[k]}</button>`).join('')}</div>`:'';
    const order=S.phase==='eagle'&&ui.tab==='gate'?mealView():'',first=S.gate.length&&!order.includes('data-act="meal"');
    h=tabs+h+(first?TABS[ui.tab][1]()+order:order+TABS[ui.tab][1]())}
  if(force||(h!==last&&!held)){const p=$('panel'),el=p.contains(document.activeElement)&&document.activeElement,had=el&&el.dataset.act&&`[data-act="${el.dataset.act}"]`+(el.dataset.arg?`[data-arg="${el.dataset.arg}"]`:'');last=h;const at=p.scrollTop;p.innerHTML=h;if(key!==lastKey){spot[lastKey]=at;lastKey=key;p.scrollTop=ui.back&&spot[key]||0}ui.back=false;
    p.querySelectorAll('canvas').forEach(e=>iconCanvas(e,e.dataset.who,e.dataset.kind));if(had){const b=p.querySelector(had);if(b)b.focus({preventScroll:true})}}
  for(const e of $('panel').querySelectorAll('[data-time]')){const w=e.dataset.time==='cook'?S.cooking:ui.sel>=0&&S.rooms[ui.sel].work;e.textContent=clock(w?w.s:0)}
  for(const e of $('panel').querySelectorAll('[data-live]')){const k=e.dataset.live;let v=0;
    if(k==='cook')v=S.cooking?1-S.cooking.s/S.cooking.of:1;else if(k==='work'){const w=ui.sel>=0&&S.rooms[ui.sel].work;v=w?1-w.s/w.of:1}else v=(S.meal&&S.meal[k.slice(5)]||0)/dishCycles(S);
    e.style.width=Math.max(0,Math.min(1,v))*100+'%'}
}
function did(r){if(r!==true&&r){toast(r);sfx('denied',.3)}return r===true}
const TIRED='That is all the stirring it needs. It cooks on by itself, even while you are away.';
function act(a,arg){
  const i=+arg,[x,y]=String(arg).split(':');
  switch(a){
    case'feed':did(feed(S,i));break;case'cook':did(cook(S,arg));break;case'stir':if(!stir(S)&&S.cooking)did(TIRED);break;case'setout':if(did(setOut(S,arg)))toast('The smell drifts over the hills...');break;
    case'more':ui.more=true;break;case'tab':ui.more=false;ui.tab=arg;ui.who=null;ui.path=[];break;case'recipe':ui.path.push(arg);break;case'toroom':ui.sel=i;lookAt(region(i));break;case'kf':ui.more=false;ui.kf=arg;break;case'af':ui.more=false;ui.af=arg;break;case'close':ui.back=true;if(ui.sel===-1&&ui.path.length)ui.path.pop();else if(ui.who!=null&&ui.sel===-1)ui.who=null;else ui.sel=-1;break;
    case'build':did(build(S,+x,y));break;case'hurry':did(hurry(S,i));break;case'up':did(upgrade(S,i));break;
    case'move':ui.moving=i;break;case'cancel':ui.moving=null;break;case'pet':pet(S,i);break;case'petboss':did(petBoss(S,i));break;case'meal':did(startMeal(S));break;case'help':help(i);break;
    case'who':ui.who=i;break;case'place':S.placing=i;ui.who=null;break;case'rest':rest(S,i);break;case'put':did(assign(S,S.placing,i));break;
    case'rename':askName(x,+y);return;
    case'askhome':{const n=byId(S,i);modal('Find '+esc(n.name)+' a new home?','<p>'+esc(n.name)+' will move in with a kind family and won’t live here any more. You get 10 hearts.</p>',[['Stay here','close'],['Say goodbye','home'+i,'alt']]);break}
    case'change':ui.pick={change:i};break;case'remodel':if(did(remodel(S,+x,y)))ui.pick=null;break;
    case'pick':ui.pick={i:+x,out:+y};break;case'unpick':ui.pick=null;break;
    case'choose':{const p=ui.pick;if(did(p.out?exchange(S,i,p.out):assign(S,i,p.i)))ui.pick=null;break}
    case'liftup':did(liftUp(S));break;case'operator':did(hireOperator(S));break;
    case'decor':did(buyDecor(S,arg));break;case'wear':did(wear(S,x,y));break;
  }
  render(true);
}
const helped={};function help(i){const now=performance.now();if(now-(helped[i]||0)<180)return;helped[i]=now;addDish(S,i,.5);float(i,'STIR','coins');sfx('swap',.25)}
function why(b){ // a greyed-out button still says why
  const a=b.dataset.act,arg=b.dataset.arg,g=S.gate.find(o=>o.id===+arg);
  if((a==='build'||a==='remodel')&&site(S))return'The builders are busy. One new room at a time.';if(a==='stir')return TIRED;if(a==='hurry')return'You have done your share. A golden guest can still help.';if(a==='remodel')return'You need '+big(remodelCost(S,parseInt(arg)))+' coins.';if(a==='build')return'You need '+big(buildCost(S,region(parseInt(arg))))+' coins.';if(a==='up')return'You need '+big(upCost(S,+arg))+' coins.';if(a==='liftup')return'You need '+big(LIFT.cost[S.lift.lv])+' coins.';if(a==='operator')return'You need '+big(LIFT.op)+' coins.';if(a==='decor')return'You need '+DECOR[arg][1]+' coins.';if(a==='wear')return'You need '+WEAR_COST[arg.split(':')[1]]+' hearts.';
  if(a==='feed')return g&&g.want?'Cook '+low(RECIPES[g.want].name)+' in the kitchen first.':'Not enough pies yet.';
  if(a==='cook'){if(S.cooking)return'One dish at a time.';const m=missing(S,arg)[0];return m?'You need more '+low(FOODS[m]||RECIPES[m].name)+'.':''}
  if(a==='petboss')return petBoss(S,+arg);if(a==='help')return'This room has done its part!';if(a==='move')return'Finish the upgrade first.';if(a==='pet')return'Nobody works here yet.';if(a==='askhome')return'You need at least one helper.';return'';
}
$('panel').addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;wake();if(b.getAttribute('aria-disabled')){did(why(b));return}act(b.dataset.act,b.dataset.arg)});
$('panel').addEventListener('pointerdown',()=>{held=true});for(const n of['pointerup','pointercancel'])addEventListener(n,()=>setTimeout(()=>{held=false},60));

// ---------- tapping the picture ----------
function tapRoom(i){
  const r=S.rooms[i];if(!r)return;ui.pick=null;ui.who=null;ui.path=[];
  if(ui.moving!=null){const a=ui.moving;if(region(a)!==region(i)){did('Rooms can only move within '+placeName(region(a))+'.')}else if(did(swap(S,a,i))){ui.moving=null;ui.sel=i}else if(a===i)ui.moving=null}
  else if(S.placing)did(assign(S,S.placing,i));
  else if(r.work&&(r.work.new||ui.sel===i)){did(hurry(S,i));ui.sel=i}
  else if(S.phase==='cook'&&r.type){help(i);ui.sel=-1}
  else{if(ready(r)&&(ui.sel===i||crew(S,i).some(a=>a.energy<60)))pet(S,i);ui.sel=i}
  render(true);
}
function tapAt(x,y){
  const inside=q=>x>=q.x-1&&x<=q.x+q.w+1&&y>=q.y-2&&y<=q.y+q.h+2;
  if(ui.moving==null&&!S.placing){let best=null,bd=121;for(const d of S.drops){const[a,q]=dropAt(d),k=(a+2-x)**2+(q+2-y)**2;if(k<bd){bd=k;best=d}}if(best){grab(S,best.id);render(true);return}}
  if(ui.moving==null&&!S.placing){const v=S.visitors.find(v=>{if(!v.gold)return 0;const[a,q]=visitorAt(v);return Math.abs(a+6-x)<16&&y>q-38&&y<q+6});if(v){goldTap(S,v.id);render(true);return}}
  if(S.ride&&S.ride.s==='wait'&&ui.moving==null&&!S.placing&&Math.abs(x-LAY.shaft-7)<16&&y>LAY.ground-34&&y<LAY.ground+6){goRide();return}
  const i=LAY.rooms.findIndex(inside);if(i>=0){tapRoom(i);return}
  if(ui.moving!=null||S.placing)return;
  const n=LAY.boss.findIndex(inside);if(n>=0){clear();ui.sel=-10-n;render(true);return}
  if(S.cooking&&y>LAY.ground-26&&y<LAY.ground+6&&x>56&&x<96){act('stir');return}
  clear();if(y>LAY.ground-42&&x<64)ui.tab='gate';render(true);
}
// drag to climb, tap to choose
let drag=null,glide=0;
cv.addEventListener('pointerdown',e=>{if(e.button)return;wake();drag={id:e.pointerId,x:e.clientX,y:e.clientY,cam:view.cam,on:false,ly:e.clientY,lt:performance.now()};glide=0;try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const d=e.clientY-drag.y,k=cv.getBoundingClientRect().height/H;if(!drag.on&&Math.abs(d)>9)drag.on=true;
  if(drag.on){view.to=null;view.cam=drag.cam+d/k;const now=performance.now(),dt=Math.max(1,now-drag.lt);glide=glide*.6+(e.clientY-drag.ly)/k/dt*1000*.4;drag.ly=e.clientY;drag.lt=now}});
cv.addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.id)return;const was=drag;drag=null;if(was.on){if(performance.now()-was.lt>90)glide=0;return}glide=0;const b=cv.getBoundingClientRect();tapAt((e.clientX-b.left)/b.width*W,(e.clientY-b.top)/b.height*H)});
cv.addEventListener('pointercancel',()=>{drag=null});
$('stage').addEventListener('wheel',e=>{e.preventDefault();view.to=null;glide=0;view.cam-=Math.max(-60,Math.min(60,e.deltaY*(e.deltaMode?20:1)))*.5},{passive:false});
const climb=d=>{const n=regionInView(S);if(d>0)lookAt(n<S.bosses?n+1:'top');else lookAt(n>0?n-1:'ground')};
$('up').addEventListener('click',()=>{wake();glide=0;climb(1)});$('down').addEventListener('click',()=>{wake();glide=0;climb(-1)});
addEventListener('keydown',e=>{if(ui.open){if(e.key==='Escape')closeModal();return}if(bookOpen){if(e.key==='Escape')openBook(false);return}if(feedOpen){if(e.key==='Escape')openFeed(false);return}
  if(S.ride&&S.ride.s==='ride'&&(e.key==='ArrowUp'||e.key==='ArrowDown')){e.preventDefault();steer(e.key==='ArrowUp'?1:-1);return}if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(/^[1-8]$/.test(e.key)){wake();tapRoom(regionInView(S)*8+ +e.key-1)}else if(e.key==='ArrowUp'||e.key==='ArrowDown'){if($('panel').contains(document.activeElement))return;e.preventDefault();climb(e.key==='ArrowUp'?1:-1)}else if(e.key==='Escape'){if(S.placing)rest(S,S.placing);clear();render(true)}});

// ---------- driving the lift ----------
const steer=d=>{if(S.ride)S.ride.dir=d};
function goRide(){wake();if(board(S)===true){clear();view.to=null;glide=0;render(true);drawRide()}}
let rideKey='';
function rideText(r){
  const G=GUESTS[r.kind].name,q=S.rooms[r.to],n=roomName(q).replace(/^the /i,''),m=byId(S,r.mum);
  return{guest:`${G} would like to visit the <b>${esc(n)}</b>`,critic:`A food critic wants to see who works in the <b>${esc(n)}</b>`,builder:`A builder can speed up the <b>${esc(n)}</b>`,delivery:`A delivery for the <b>${esc(n)}</b>: ${low(FOODS[r.f]||'')}`,spender:`A big spender is off to the <b>${esc(n)}</b>`,baby:`A lost little ${G.toLowerCase()} is looking for <b>${esc(m?m.name:'someone')}</b> in the ${esc(n)}`,hire:r.a?`${esc(r.a.name)} the ${SPECIES[r.a.sp][0]} dreams of the <b>${esc(n)}</b>`:''}[r.who];
}
function drawRide(){ // waiting: a bar over the ground floor. Driving: the controls take the panel's place, so nothing covers the lift
  const r=S.ride,on=!!r&&r.s==='ride',show=!!r&&!S.placing&&ui.moving==null&&S.phase!=='feast',key=show?r.id+r.s:'';$('drive').hidden=!on;$('panel').inert=on;$('climb').hidden=on;if(key===rideKey)return;rideKey=key;$('ride').hidden=!show||on;$('climb').classList.toggle('lift',show&&!on);if(!show)return;
  const el=$(on?'driveT':'ride');el.innerHTML=(r.a?face(r.a.sp):face('',r.kind))+`<span>${rideText(r)}${S.bosses?'<small>'+placeName(region(r.to))+'</small>':''}</span>`+(on?'':'<button id="rideGo">Drive</button><button id="rideNo" aria-label="Not now">✕</button>');
  el.querySelectorAll('canvas').forEach(e=>iconCanvas(e,e.dataset.who,e.dataset.kind));if(!on){$('ride').style.maxWidth=Math.min(430,LAY.shaft*cv.clientWidth/W-12)+'px';$('climb').style.setProperty('--bar',$('ride').offsetHeight+12+'px')}
}
$('ride').addEventListener('click',e=>{if(e.target.closest('#rideGo'))goRide();else if(e.target.closest('#rideNo')){wake();noRide(S);drawRide()}});
for(const[id,d]of[['goUp',1],['goDown',-1]]){const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();wake();try{b.setPointerCapture(e.pointerId)}catch(_){}steer(d)});for(const n of['pointerup','pointercancel','lostpointercapture','blur'])b.addEventListener(n,()=>steer(0));b.addEventListener('contextmenu',e=>e.preventDefault());b.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();steer(d)}});b.addEventListener('keyup',()=>steer(0))}
addEventListener('keyup',e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown')steer(0)});addEventListener('blur',()=>steer(0));

// ---------- the scrapbook ----------
let bookOpen=false;
function drawBook(){
  const due=pagesDue(S),done=Object.keys(S.book).length,order=PAGES.slice().sort((a,b)=>due.includes(b)-due.includes(a)||!!S.book[a.id]-!!S.book[b.id]);
  $('pages').innerHTML=`<p class="sub">${done} of ${PAGES.length} pages finished. Every finished page makes guests pay 2% more, for good.</p>`+order.map(p=>{
    const n=pageCount(S,p),g=pageGift(p),got=S.book[p.id],hid=p.kind==='animal'&&p.n>S.bosses;
    return`<section class="page ${got?'got':''}"><div class="ph"><h3>${p.name}</h3><span>${n}/${p.list.length}</span></div>${hid?'<p class="sub">Climb higher to open this page.</p>':`<div class="grid">${p.list.map(x=>{
      const has=inBook(S,p,x),R=RECIPES[x],dish=p.kind==='animal'&&BOOK.find(k=>RECIPES[k].loves.includes(x)),nm=p.kind==='animal'?SPECIES[x][0]:p.kind==='dish'?R.name:bossAt(BOSSES.findIndex(b=>b.id===x)).name;
      const pic=p.kind==='animal'?face(x):p.kind==='dish'?`<canvas class="face" data-food="${Object.keys(R.need).filter(f=>f!=='pie').pop()||'pie'}" aria-hidden="true"></canvas>`:`<canvas class="face" data-boss="${x}" aria-hidden="true"></canvas>`;
      return`<div class="it ${has?'':'no'}">${pic}<span>${has?nm:'???'}</span>${!has&&dish?`<small>${S.made[dish]?'Loves '+low(RECIPES[dish].name):'Loves a dish you have not cooked'}</small>`:''}</div>`}).join('')}</div>`}
    ${got?'<p class="good">Finished!</p>':due.includes(p)?`<button class="btn" data-page="${p.id}">Collect ${big(g.coins)}${COIN} and ${g.hearts} <i class="ic heart"></i><span class="sr">hearts</span></button>`:hid?'':`<p class="sub">Reward: ${big(g.coins)}${COIN} and ${g.hearts} <i class="ic heart"></i><span class="sr">hearts</span></p>`}</section>`}).join('');
  $('pages').querySelectorAll('canvas').forEach(e=>iconCanvas(e,e.dataset.who,e.dataset.kind));
}
function openBook(on){bookOpen=on;$('book').hidden=!on;if(on){drawBook();$('pages').scrollTop=0;$('bookX').focus()}else $('bookBtn').focus();badge()}
$('bookBtn').addEventListener('click',()=>{wake();openBook(true)});$('bookX').addEventListener('click',()=>openBook(false));
$('book').addEventListener('click',e=>{const b=e.target.closest('[data-page]');if(b){if(claimPage(S,b.dataset.page)===true){save();drawBook();$('bookX').focus({preventScroll:true});badge()}}else if(e.target===$('book'))openBook(false)});

// ---------- PawBook ----------
let feedOpen=false,feedKey='',gossip=25;
const ago=t=>{const m=Math.floor((Date.now()-t)/60000);return m<1?'just now':m<60?m+'m':m<1440?Math.floor(m/60)+'h':Math.floor(m/1440)+'d'};
const poster=b=>{const live=b.a&&byId(S,b.a);return live?{...b,n:live.name}:b}; // a renamed animal's old posts use the new name
const pfp=b=>b.boss?`<canvas class="face" data-boss="${b.boss}" aria-hidden="true"></canvas>`:face(b.sp,b.kind);
const handle=b=>'@'+(b.n.toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'')||'mystery')+(b.sp&&b.n!==SPECIES[b.sp][0]?'_the_'+SPECIES[b.sp][0].toLowerCase().replace(/[^a-z]+/g,'_').replace(/_$/,''):b.boss?'_official':'');
function drawFeed(){
  const L=S.feed||[];const key=JSON.stringify(L.map(p=>[p.id,p.likes,p.liked,p.gift,ago(p.at),poster(p.by).n]));if(key===feedKey)return;feedKey=key;
  $('posts').innerHTML=L.map(p=>{const b=poster(p.by);return`<article class="post">${pfp(b)}<div class="t"><div class="by"><b>${esc(b.n)}</b> <span>${esc(handle(b))} · ${ago(p.at)}</span></div><p>${esc(p.text)}</p>${p.re.map(q=>{const w=poster(q);return`<div class="re">${face(w.sp)}<div><b>${esc(w.n)}</b> ${esc(q.t)}</div></div>`}).join('')}${p.gift?`<button class="btn gift" data-gift="${p.id}">Take ${big(p.gift)}${COIN}</button>`:p.gift===0?'<p class="good">Thank you!</p>':''}<button class="like ${p.liked?'on':''}" data-like="${p.id}" aria-pressed="${!!p.liked}"><i class="ic heart"></i> ${p.likes}<span class="sr"> likes</span></button></div></article>`}).join('')||'<p class="sub">Nobody has posted yet. Feed someone at the gate first!</p>';
  $('posts').querySelectorAll('canvas').forEach(e=>iconCanvas(e,e.dataset.who,e.dataset.kind));
}
function openFeed(on){feedOpen=on;$('feed').hidden=!on;S.unread=0;feedKey='';if(on){drawFeed();$('posts').scrollTop=0;$('feedX').focus()}else $('pawBtn').focus();badge()}
function badge(){const n=S.unread||0;$('pawN').textContent=n>9?'9+':n;$('pawN').hidden=!n;const early=!S.animals.length||guiding();$('pawBtn').hidden=early;const d=pagesDue(S).length;$('bookN').textContent=d;$('bookN').hidden=!d;$('bookBtn').hidden=early;$('bookBtn').setAttribute('aria-label','Scrapbook'+(d?', '+d+' finished pages to collect':''));$('pawBtn').setAttribute('aria-label','PawBook'+(n?', '+n+' new posts':''))}
$('pawBtn').addEventListener('click',()=>{wake();openFeed(true)});$('feedX').addEventListener('click',()=>openFeed(false));
$('feed').addEventListener('click',e=>{const q=e.target.closest('[data-gift]');if(q){wake();const c=takeGift(S,+q.dataset.gift);if(c){sfx('coin');toast('+'+big(c)+' coins');drawFeed();$('feedX').focus({preventScroll:true})}return}const b=e.target.closest('[data-like]');if(b){wake();if(likePost(S,+b.dataset.like)===true){sfx('swap',.25);drawFeed();const n=$('posts').querySelector(`[data-like="${b.dataset.like}"]`);if(n)n.focus({preventScroll:true})}}else if(e.target===$('feed'))openFeed(false)});

// ---------- windows ----------
let back=null;
function modal(title,html,buttons){back=document.activeElement;ui.open=true;$('card').innerHTML=`<h2>${title}</h2>${html}<div class="btns">${buttons.map(([t,a,c])=>`<button class="btn ${c||''}" data-m="${a}">${t}</button>`).join('')}</div>`;$('modal').hidden=false;$('card').querySelector('button').focus()}
// type a new name for an animal or a room
function askName(kind,id){
  const a=kind==='animal'&&byId(S,id),r=kind==='room'&&S.rooms[id];if(!a&&!(r&&r.type))return;const now=a?a.name:roomName(r),usual=a?SPECIES[a.sp][0]:ROOMS[r.type].name;
  modal('New name','<label class="nm"><span class="sr">New name</span><input id="nameIn" maxlength="'+NAME_MAX+'" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done"></label><p class="sub">Leave it empty to go back to '+esc(usual)+'.</p>',[['Save','name:'+kind+':'+id],['Cancel','close','alt']]);
  const f=$('nameIn');f.value=now;f.focus();f.select();
}
function saveName(kind,id){const v=$('nameIn').value;if(kind==='animal'){const a=byId(S,id),was=a.name;renameAnimal(S,id,v);if(a.name!==was)newsPost(S,{type:'named',a})}else renameRoom(S,id,v);closeModal();sfx('swap',.3);save();render(true)}
function closeModal(){ui.open=false;$('modal').hidden=true;if(back&&back.focus)back.focus()}
$('modal').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b)return;wake();const m=b.dataset.m;
  if(m==='close')closeModal();if(m==='sound'){setQuiet(!quiet);menu()}if(m==='song'){clearTimeout(music.wait);music.next().catch(()=>{});menu()}if(m==='guide'){S.guide.off=S.guide.off?0:1;if(!S.guide.off)S.guide.seen=S.animals.length>1?{coin:1}:{};save();menu();badge()}if(m==='ask')modal('Start over?','<p>This empties the building and begins again from the first day.</p>',[['Keep my sanctuary','close'],['Start over','reset','alt']]);
  if(m==='code')codeWindow();if(m==='copy')copyCode();if(m==='paste')pasteWindow();if(m==='read')readCode();if(m==='menu')menu();
  if(m==='swapin'&&incoming){const d=incoming;incoming=null;try{localStorage.setItem(OLD,JSON.stringify({S,at:Date.now()}))}catch(e){modal('Nothing was changed','<p>This browser has no room to keep your old tower safe, so the code was not loaded.</p>',[['Close','close']]);return}useSave(d)}
  if(m==='undo'){const d=oldSave();if(d){try{localStorage.removeItem(OLD)}catch(e){}useSave(d)}}
  if(m.startsWith('name:')){const[,k,id]=m.split(':');saveName(k,+id)}
  if(m.startsWith('home')){rehome(S,+m.slice(4));ui.who=null;closeModal();render(true)}
  if(m==='reset'){S=newGame();fresh();closeModal();render(true)}});
$('modal').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='nameIn'){e.preventDefault();$('card').querySelector('[data-m^="name:"]').click()}});
$('bubble').addEventListener('click',()=>{const id=+$('bubble').dataset.id;if(!byId(S,id)){if(waiting(id)){wake();clear();ui.tab='gate';render(true)}return}wake();clear();ui.tab='animals';ui.who=id;render(true)});
function menu(){modal('Rescue Tycoon','<p>Every room makes an ingredient. Cook new recipes to attract new animals, and give each one a job that suits it.</p><p>Tap coins to grab them for a bonus. Tap a sleepy worker to wake it up, and tap a golden guest for a big helping hand. Drag the picture to climb the tower.</p><p class="sub">The sanctuary keeps earning slowly while you are away, however long that is. It is saved in this browser only, so copy a save code now and then to keep it safe or to move it.</p>'+(!quiet&&music.now?`<p class="sub">Now playing: ${music.now[1]}. ${music.list().length} of ${SONGS.length} songs unlocked. New regions add more.</p>`:''),[['Play','close'],['Save code','code','alt'],[quiet?'Sound on':'Sound off','sound','alt'],...(quiet||!music.now?[]:[['Next song','song','alt']]),[S.guide.off?'Guide on':'Guide off','guide','alt'],['Start over','ask','alt']])}
$('menuBtn').addEventListener('click',()=>{wake();menu()});
// ---------- save codes ----------
const OLD=KEY+'-before-load';let incoming=null,code='';
const oldSave=()=>{try{const d=JSON.parse(localStorage.getItem(OLD));if(d&&d.S){d.S=upgradeSave(d.S);return d.S?d:null}}catch(e){}return null};
const about=(T,at)=>`<ul class="about"><li>${placeName(T.bosses)}</li><li>${T.animals.length} animal${T.animals.length===1?'':'s'} and ${T.rooms.filter(r=>r.type).length} room${T.rooms.filter(r=>r.type).length===1?'':'s'}</li><li>${Math.floor(T.coins).toLocaleString('en-US')} coins</li>${at?`<li>Saved ${esc(new Date(at).toLocaleString([],{dateStyle:'medium',timeStyle:'short'}))}</li>`:''}</ul>`;
function fresh(){for(const k in minds)delete minds[k];event.length=0;clear();ui.tab='gate';ui.kf=ui.af='all';view.cam=S.phase==='play'?camFor(S,S.bosses):camMax(S);view.to=null;floats.length=0;feedKey='';save()}
async function codeWindow(){
  code='';const at=Date.now();try{code=await packSave(S,at)}catch(e){}if(!ui.open)return;
  modal('Save code',`<p>This text is your whole tower as it is right now. Copy it and keep it somewhere safe, or paste it into the game on another device.</p><label class="nm"><span class="sr">Your save code</span><textarea id="codeOut" readonly rows="4"></textarea></label><p class="sub" id="codeSay" role="status">It is a snapshot. Copy a new one after you have played more.</p>`,[['Copy save code','copy'],['Load a save code','paste','alt'],...(oldSave()?[['Undo last load','undo','alt']]:[]),['Close','close','alt']]);
  $('codeOut').value=code;$('codeOut').addEventListener('focus',e=>e.target.select());
}
function copyCode(){const f=$('codeOut'),say=t=>{if($('codeSay'))$('codeSay').textContent=t},hand=()=>{f.focus();f.select();let ok=false;try{ok=document.execCommand('copy')}catch(e){}say(ok?'Copied! Now paste it somewhere safe.':'The code is selected. Copy it with your device\'s own Copy.')};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(code).then(()=>say('Copied! Now paste it somewhere safe.'),hand);else hand()}
function pasteWindow(){modal('Load a save code','<label class="nm">Paste your save code here<textarea id="codeIn" rows="4" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea></label><p class="sub" id="codeSay" role="status">You will see what is in it before anything changes.</p>',[['Check the code','read'],['Back','code','alt']]);$('codeIn').focus()}
async function readCode(){const f=$('codeIn'),d=await openSave(f.value,Date.now());if(!$('codeIn'))return;if(typeof d==='string'){$('codeSay').textContent=d;$('codeSay').className='bad';return}
  incoming=d;modal('Load this tower?','<p>In the code:</p>'+about(d.S,d.at)+'<p>It replaces the tower you have now:</p>'+about(S)+'<p class="sub">You can undo this from the Save code window.</p>',[['Load it','swapin'],['Keep my tower','close','alt']])}
function useSave(d){S=d.S;const q=Math.max(0,(Date.now()-d.at)/1000);catchUp(S,q);const a=awayPay(S,q);fresh();place(S,0);closeModal();render(true);toast('Your tower is loaded.');welcome(a)}
function movedIn(n){lookAt('top');const B=bossAt(n);modal('The '+B.name+' moved in!',`<p>It has taken a big floor of its own above ${placeName(n)}.</p><p class="good">${B.perk}</p><p>There is room to build above it now. Welcome to ${placeName(n+1)}!</p>${newRoom(n+1)?`<p class="good">New room: ${ROOMS[newRoom(n+1)].name}. ${ROOMS[newRoom(n+1)].job}</p>`:''}`,[['Keep building','close']])}

// ---------- the guided start ----------
const guiding=()=>!S.guide.off&&S.guide.n<GUIDE.length;let guideKey='',looked=null;
function drawGuide(){
  const g=ui.open||feedOpen||bookOpen||ui.moving!=null?null:guideNow(S),el=$('guide'),key=g?g.id+g.text+(g.ok||''):'';ui.hint=g&&g.spot||null;
  if(key!==guideKey){guideKey=key;el.hidden=!g;if(g){el.classList.toggle('tip',!!g.tip);$('guideN').textContent=g.tip?'Tip':'Guide, step '+g.n+' of '+g.of;$('guideT').textContent=g.text;$('guideOk').hidden=!g.ok;$('guideNo').hidden=!!g.tip||g.ok}
    $('toast').style.setProperty('--say',g?el.offsetTop+el.offsetHeight+6+'px':'')}
  let to=null;if(g)for(const a of g.at){to=a.id?$(a.id):$('panel').querySelector(`[data-act="${a.act}"]${a.arg!=null?`[data-arg="${a.arg}"]`:''}:not([aria-disabled])`);if(to&&to.dataset.act==='tab'&&to.classList.contains('on'))to=null;if(to)break}
  if(to!==looked){if(looked)looked.classList.remove('look');looked=to;if(to){to.classList.add('look');const p=$('panel');if(p.contains(to)){const a=to.getBoundingClientRect(),b=p.getBoundingClientRect();if(a.bottom>b.bottom||a.top<b.top)to.scrollIntoView({block:'center'})}}}
}
$('guideOk').addEventListener('click',()=>{wake();const g=guideNow(S);if(g)S.guide.seen[g.id]=1;save();drawGuide();badge()});
$('guideNo').addEventListener('click',()=>{wake();S.guide.off=1;save();drawGuide();badge();toast('You can turn the guide back on in the Menu.')});

// ---------- run ----------
function resize(){rideKey="";const b=$('stage').getBoundingClientRect();if(b.width<10||b.height<10)return;layout(b.width,b.height,Math.min(3,devicePixelRatio||1));$('climb').style.right=Math.round(b.width-LAY.shaft*cv.clientWidth/W+6)+'px';if(S)place(S,0)}
let then=0,saveT=0,uiT=0;
function step(dt){if(!ui.open)for(let left=dt;left>0;left-=.05)tick(S,Math.min(.05,left));while(event.length)react(event.shift())}
function frameLoop(now){
  const dt=Math.min(.1,(now-then)/1000||0);then=now;step(dt);if(ui.landing>0&&!ui.open)ui.landing=Math.max(0,ui.landing-dt/1.1);if(!drag&&glide){view.cam+=glide*dt;glide*=Math.exp(-dt*4);if(Math.abs(glide)<4)glide=0}
  if(S.ride&&S.ride.s==='ride'){view.to=null;glide=0;view.cam+=(S.ride.y+H*.55-LAY.g0-view.cam)*Math.min(1,dt*9)}
  drawAll(S,ui,dt);drawRide();chatter(dt);if(toastT>0&&(toastT-=dt)<=0)$('toast').classList.remove('on');
  uiT+=dt;if(uiT>.12){uiT=0;render();drawGuide();if(feedOpen){S.unread=0;drawFeed()}badge()}if(!ui.open&&(gossip-=dt)<=0){gossip=40+Math.random()*40;smallTalk(S)}saveT+=dt;if(saveT>4){saveT=0;save()}
  requestAnimationFrame(frameLoop);
}
function welcome(a){if(!a||(!a.coins&&!a.food))return;const h=a.s/3600,m=Math.round(a.s/60),d=Math.floor(h/24),n=(k,w)=>k+' '+w+(k===1?'':'s');
  modal('Welcome back!',`<p>While you were away for ${d?n(d,'day'):h>=1?n(Math.round(h),'hour'):n(m,'minute')}, the sanctuary earned ${a.coins.toLocaleString('en-US')} coins and gathered ${n(a.food,'ingredient')}.</p>`,[['Thank you, everyone','close']])}
document.addEventListener('visibilitychange',()=>{if(document.hidden){save();awaySince=Date.now();music.pause()}else{if(awaySince){const q=(Date.now()-awaySince)/1000;catchUp(S,q);welcome(awayPay(S,q))};awaySince=0;if(awake&&!quiet)music.play().catch(()=>{})}});
addEventListener('pagehide',save);
function start(){
  const d=load();S=d?d.S:newGame();if(d){const q=(Date.now()-d.at)/1000;catchUp(S,q);away=awayPay(S,q)}
  resize();view.cam=S.phase==='play'?camFor(S,S.bosses):camMax(S);place(S,0);new ResizeObserver(resize).observe($('stage'));render(true);welcome(away);requestAnimationFrame(t=>{then=t;frameLoop(t)});
}
try{document.fonts.load('8px "Press Start 2P"').catch(()=>{})}catch(e){}
window.__game={talk:()=>{talk={id:0,t:0}},get S(){return S},set S(v){S=v;place(S,0)},ui,view,tapRoom,act,step,render,lookAt};
start();
