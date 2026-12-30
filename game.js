// Ties the rules to the picture, the buttons, the sound and the save.
const $=id=>document.getElementById(id),KEY='rescue-tycoon-1';
let S=null,away=null,awaySince=0;
// sel: -1 nothing, 0 and up a room, -10 and down a boss floor. pick: choosing a worker for a room. who: one animal's page
const ui={sel:-1,moving:null,tab:'gate',cost:[],open:false,pick:null,who:null,landing:0};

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
function load(){try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.S){d.S=upgradeSave(d.S);if(d.S)return d}}catch(e){}return null}

// ---------- messages ----------
let toastT=0;function toast(m){if(!m)return;const t=$('toast');t.textContent=m;t.classList.add('on');toastT=2.6}
const COL={coins:'#ffd84a',food:'#ffc890',hearts:'#ff8fc0'};
const low=t=>t.charAt(0).toLowerCase()+t.slice(1);
function float(i,s,k,x){const q=LAY.rooms[i];if(!q||!inView(q))return;const o={t:0,g:LAY.ground};
  if(k==='heart')Object.assign(o,{k,x:q.x+q.w/2+(x||0),y:q.y+16});else if(k==='food')Object.assign(o,{k,f:s,n:x,x:q.x+q.w*.55,y:q.y+14});else Object.assign(o,{s,col:COL[k]||'#fff',x:q.x+q.w*(k==='coins'?.62:.4),y:q.y+22});floats.push(o)}
function react(e){
  const a=e.a,near=e.i==null||(LAY.rooms[e.i]&&inView(LAY.rooms[e.i]));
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
    case'gold':sfx('reward');toast(e.k==='build'?'The golden guest pushed the building work along!':e.k==='cook'?'The golden guest helped in the kitchen!':'The golden guest left '+e.c.toLocaleString('en-US')+' coins!');break;
    case'spot':toast(roomName(S.rooms[e.i])+' is in a great spot! +8 hearts');break;
    case'home':sfx('befriended');toast(a.name+' found a new home! +10 hearts');break;
    case'built':sfx('buy');toast('New room ready!');break;case'up':sfx('buy');float(e.i,'LEVEL '+S.rooms[e.i].lv,'coins');if(S.rooms[e.i].lv===RARE_LV&&ROOMS[S.rooms[e.i].type].rare)toast('This room can now find '+low(FOODS[ROOMS[S.rooms[e.i].type].rare])+'!');break;
    case'gate':if(e.a){sfx('reward',.25);if(ui.sel===-1&&ui.who==null)ui.tab='gate';if(e.k)toast('Someone followed the smell of '+low(RECIPES[e.k].name)+'!')}break;
    case'cooked':sfx('reward');toast(RECIPES[e.k].name+(RECIPES[e.k].name.endsWith('s')&&!RECIPES[e.k].name.endsWith('ss')?' are':' is')+' ready!');break;
    case'dish':sfx('reward',.3);if(near)toast(roomName(S.rooms[e.i])+' has done its part!');break;
    case'eagle':{const B=bossAt(S.bosses);sfx('eagle');clear();ui.landing=1;lookAt('top');save();const o=bossOrder(S);
      modal('The '+B.name+' is here',`<p>It has settled on the roof, and nobody can build any higher until it is fed.</p><p>It wants ${list(Object.keys(o).map(k=>(o[k]>1?o[k]+' × ':'')+low(RECIPES[k].name)))}, and ${mealPies(S)} pies.</p>`,[['Let’s cook','close']]);break}
    case'mealstart':sfx('feed');clear();lookAt(S.bosses);break;
    case'feast':sfx('eagle');clear();lookAt('top');setTimeout(()=>sfx('feed'),1500);break;
    case'done':sfx('finale');clear();ui.tab='gate';save();movedIn(e.n);break;
  }
}
const clear=()=>{ui.sel=-1;ui.moving=null;ui.pick=null;ui.who=null};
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
function gateView(){
  let h='';
  h=S.gate.map(g=>{
    if(g.a){const a=g.a,first=!S.animals.length;return`<div class="row">${face(a.sp)}<div class="t">${who1(a)}<small>Dreams of the ${ROOMS[a.dream].name}. ${TRAITS[a.trait][0]}.</small></div>${btn(first?'Feed 2'+PIE:'Welcome!','feed',!first||S.food.pie>=2,'',g.id)}</div>`}
    const G=GUESTS[g.kind];if(g.want){const have=S.dishes[g.want]>0;return`<div class="row">${face('',g.kind)}<div class="t">${G.name}<small>Craving ${low(RECIPES[g.want].name)}</small></div>${btn(have?'Serve it':'Not cooked yet','feed',have,'',g.id)}</div>`}
    return`<div class="row">${face('',g.kind)}<div class="t">${G.name}<small>${g.t>40?'Napping until there is food':'Hungry, will visit again'}</small></div>${btn('Feed '+G.eat+PIE,'feed',S.food.pie>=G.eat,'',g.id)}</div>`}).join('');
  return h||'<p class="sub">Nobody is waiting right now. Tap a room to look after it, or drag the picture to climb the tower.</p>';
}
function kitchenView(){
  const m=known(S),o=S.phase==='eagle'?bossOrder(S):{};let h='';
  if(S.cooking)h+=`<div class="row"><div class="t">${RECIPES[S.cooking.k].name}<small><span data-time="cook"></span> left</small><div class="bar gold"><i data-live="cook"></i></div></div>${btn('Stir!','stir',!spent(S.cooking))}</div>`;
  const shelf=BOOK.filter(k=>S.dishes[k]>0);
  if(shelf.length)h+='<h3>Ready to serve</h3>'+shelf.map(k=>`<div class="row"><div class="t">${RECIPES[k].name}${S.dishes[k]>1?' × '+S.dishes[k]:''}<small>${o[k]?'The '+bossAt(S.bosses).name+' ordered this':S.coming.some(c=>c.k===k)?'Somebody is on the way':'Put it outside and see who comes'}</small></div>${btn('Set out','setout',true,'alt',k)}</div>`).join('');
  h+='<h3>Recipes</h3>';
  const can=BOOK.filter(k=>canLearn(S,k,m)),rank=k=>(o[k]&&!(S.dishes[k]>=o[k])?-20:0)+(S.made[k]?10:0)+RECIPES[k].tier;
  h+=can.sort((a,b)=>rank(a)-rank(b)).map(k=>{const R=RECIPES[k],ok=!missing(S,k).length,ask=o[k]&&!(S.dishes[k]>=o[k]);
    return`<div class="row"><div class="t">${R.name} ${stars(R.tier,4)}<small class="need">${Object.keys(R.need).map(f=>`<span class="${(S.food[f]||0)<R.need[f]?'no':''}">${food(f,Math.min(S.food[f]||0,99)+'/'+R.need[f])}</span>`).join('')}${Object.keys(R.dish||{}).map(d=>`<span class="${S.dishes[d]>0?'':'no'}">+ ${low(RECIPES[d].name)}</span>`).join('')}</small>${ask?`<small class="tag">Ordered by the ${bossAt(S.bosses).name}</small>`:S.made[k]?'':'<small class="tag">New! Attracts a new animal</small>'}<small>Takes ${roughly(cookTime(S,k))}</small></div>${btn('Cook','cook',ok&&!S.cooking,'',k)}</div>`}).join('');
  const hid=BOOK.filter(k=>!can.includes(k)),near=hid.find(k=>within(S,k));
  if(hid.length)h+=`<p class="sub">${hid.length} more to discover. ${near?'Next: '+low(RECIPES[near].name)+'. '+lacking(S,near,m):nextUp()}</p>`;
  h+='<h3>Pantry</h3><div class="pantry">'+Object.keys(FOODS).filter(f=>m.has(f)).map(f=>`<span title="${FOODS[f]}">${food(f,S.food[f]||0)}</span>`).join('')+'</div>';
  return h;
}
// what opens next, and when
function nextUp(){const t=TYPES.find(t=>ROOMS[t].from>S.bosses);return t?'The '+ROOMS[t].name+' opens in '+placeName(ROOMS[t].from)+'.':''}
const pen=(k,id)=>`<button class="pen" data-act="rename" data-arg="${k}:${id}">Rename</button>`;
// ---------- thoughts: now and then somebody working in view says something ----------
const minds={};let feed3=[],talk={id:0,t:6};
const mind=a=>minds[a.id]||(minds[a.id]=think(S,a));
function chatter(dt){
  const b=$('bubble');talk.t-=dt;
  if(talk.id){const p=heads[talk.id],off=!p||talk.t<=0||S.placing||ui.moving!=null||S.phase==='feast'||!byId(S,talk.id);
    if(off){b.classList.remove('on');b.tabIndex=-1;talk={id:0,t:9+Math.random()*8};return}
    const r=cv.getBoundingClientRect(),st=$('stage').getBoundingClientRect(),w=b.offsetWidth,x=p[0]/W*r.width,y=(p[1]-3)/H*r.height,l=Math.max(6,Math.min(st.width-w-6,x-w/2)),under=y-b.offsetHeight<4;
    b.style.transform=`translate(${Math.round(l)}px,${Math.round(under?y+22/H*r.height:y-b.offsetHeight-6)}px)`;b.style.setProperty('--tip',Math.round(x-l)+'px');b.classList.toggle('under',under);return}
  if(talk.t>0||ui.open||S.placing||ui.moving!=null||S.phase==='feast')return;
  const ids=Object.keys(heads).filter(k=>heads[k][1]>24&&heads[k][1]<H-12);if(!ids.length){talk.t=3;return}
  const a=byId(S,+pick(ids));if(!a){talk.t=1;return}
  const s=minds[a.id]=think(S,a);feed3=[{id:a.id,s},...feed3.filter(o=>o.id!==a.id)].slice(0,3);b.innerHTML='<b>'+esc(a.name)+':</b> '+esc(s);b.dataset.id=a.id;b.tabIndex=0;b.classList.add('on');talk={id:a.id,t:4+s.length*.05};
}
function animalsView(){
  if(ui.who!=null){const a=byId(S,ui.who);if(a)return animalView(a);ui.who=null}
  const idle=a=>roomOf(S,a.id)<0?0:1,L=S.animals.slice().sort((a,b)=>idle(a)-idle(b)||a.id-b.id);
  return`<p class="sub">You have met ${Object.keys(S.met).length} of ${Object.keys(SPECIES).length} kinds. Room for ${homeOf(S)-L.length} more.</p>`+feed3.filter(o=>byId(S,o.id)).map(o=>`<p class="say"><b>${esc(byId(S,o.id).name)}:</b> “${esc(o.s)}”</p>`).join('')+L.map(a=>{const i=roomOf(S,a.id),d=i>=0&&S.rooms[i].type===a.dream;return`<button class="row tapr" data-act="who" data-arg="${a.id}">${face(a.sp)}<span class="t">${who1(a)}<small>${esc(jobOf(a))}${d?'':'. Dreams of the '+ROOMS[a.dream].name}</small></span>${d?'<b class="dj">Dream job</b>':''}</button>`}).join('');
}
function animalView(a){
  const i=roomOf(S,a.id);
  return`<div class="head">${face(a.sp)}<div class="t"><h2>${esc(a.name)} ${pen('animal',a.id)}</h2><span class="sub">${a.name===SPECIES[a.sp][0]?'':SPECIES[a.sp][0]+'. '}${esc(jobOf(a))}</span></div>${closeB}</div>
  <p class="say">“${esc(mind(a))}”</p>
  <p>Dream job: <b class="gold">${ROOMS[a.dream].name}</b>, 50% faster there. ${TRAITS[a.trait][0]}: ${low(TRAITS[a.trait][1])}</p>
  <div class="skills">${Object.keys(SKILLS).map(k=>`<span>${SKILLS[k]} ${stars(a.sk[k])}</span>`).join('')}</div>
  <div class="btns">${btn(i<0?'Give a job':'New job','place',true,'',a.id)}${i<0?'':btn('Rest','rest',true,'alt',a.id)}${btn('New home','askhome',S.animals.length>1,'alt',a.id)}</div>`;
}
function shopView(){
  let h='<h3>For the tower</h3>'+Object.keys(DECOR).map(k=>`<div class="row"><div class="t">${DECOR[k][0]}<small>Visitors pay 10% more</small></div>${S.decor[k]?'<span class="good">Yours</span>':btn(DECOR[k][1]+COIN,'decor',S.coins>=DECOR[k][1],'',k)}</div>`).join('');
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
  if(S.phase==='eagle'){const o=bossOrder(S),p=mealPies(S),ok=!orderLeft(S).length&&S.food.pie>=p;return`<div class="order"><h2>${bossAt(S.bosses).name}’s order</h2><ul>${Object.keys(o).map(k=>{const n=Math.min(o[k],S.dishes[k]||0);return`<li class="${n>=o[k]?'good':''}">${n>=o[k]?'✓':'○'} ${RECIPES[k].name}${o[k]>1?' '+n+'/'+o[k]:''}</li>`}).join('')}<li class="${S.food.pie>=p?'good':''}">${S.food.pie>=p?'✓':'○'} ${Math.min(p,S.food.pie)}/${p} pies</li></ul>${ok?`<div class="btns">${btn('Start the giant meal!','meal',true)}</div>`:''}</div>`}
  return`<p class="sub">All eight rooms of ${placeName(S.bosses)} cook a part. Tap rooms to stir.</p><div class="dishes">${S.rooms.slice(S.bosses*8).map((r,k)=>`<div>${esc(roomName(r))}<div class="bar gold"><i data-live="dish-${k}"></i></div></div>`).join('')}</div>`;
}
const TABS={gate:['Gate',gateView],kitchen:['Kitchen',kitchenView],animals:['Animals',animalsView],shop:['Shop',shopView]};
const big=n=>n<1e5?n.toLocaleString('en-US'):short(n);
let last='',lastKey='',held=false;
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
  else{const gn=S.gate.length,hot=!S.cooking&&BOOK.some(k=>!S.made[k]&&canLearn(S,k)&&!missing(S,k).length),bench=S.animals.some(a=>roomOf(S,a.id)<0)&&openSpot(S);
    const mark={gate:gn?' '+gn:'',kitchen:hot?' !':'',animals:bench?' !':'',shop:''};key=ui.tab+(ui.who!=null&&ui.tab==='animals'?ui.who:'');
    const tabs=S.animals.length?`<div class="tabs">${Object.keys(TABS).map(k=>`<button class="tab ${ui.tab===k?'on':''}" data-act="tab" data-arg="${k}"${ui.tab===k?' aria-current="true"':''}>${TABS[k][0]}${mark[k]}</button>`).join('')}</div>`:'';
    if(S.phase==='eagle'&&(ui.tab==='gate'||ui.tab==='kitchen'))h+=ui.tab==='gate'?mealView():'';
    h=tabs+h+TABS[ui.tab][1]()}
  if(force||(h!==last&&!held)){const p=$('panel'),el=p.contains(document.activeElement)&&document.activeElement,had=el&&el.dataset.act&&`[data-act="${el.dataset.act}"]`+(el.dataset.arg?`[data-arg="${el.dataset.arg}"]`:'');last=h;p.innerHTML=h;if(key!==lastKey){lastKey=key;p.scrollTop=0}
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
    case'tab':ui.tab=arg;ui.who=null;break;case'close':if(ui.who!=null&&ui.sel===-1)ui.who=null;else ui.sel=-1;break;
    case'build':did(build(S,+x,y));break;case'hurry':did(hurry(S,i));break;case'up':did(upgrade(S,i));break;
    case'move':ui.moving=i;break;case'cancel':ui.moving=null;break;case'pet':pet(S,i);break;case'petboss':did(petBoss(S,i));break;case'meal':did(startMeal(S));break;case'help':help(i);break;
    case'who':ui.who=i;break;case'place':S.placing=i;ui.who=null;break;case'rest':rest(S,i);break;case'put':did(assign(S,S.placing,i));break;
    case'rename':askName(x,+y);return;
    case'askhome':{const n=byId(S,i);modal('Find '+esc(n.name)+' a new home?','<p>'+esc(n.name)+' will move in with a kind family and won’t live here any more. You get 10 hearts.</p>',[['Stay here','close'],['Say goodbye','home'+i,'alt']]);break}
    case'change':ui.pick={change:i};break;case'remodel':if(did(remodel(S,+x,y)))ui.pick=null;break;
    case'pick':ui.pick={i:+x,out:+y};break;case'unpick':ui.pick=null;break;
    case'choose':{const p=ui.pick;if(did(p.out?exchange(S,i,p.out):assign(S,i,p.i)))ui.pick=null;break}
    case'decor':did(buyDecor(S,arg));break;case'wear':did(wear(S,x,y));break;
  }
  render(true);
}
const helped={};function help(i){const now=performance.now();if(now-(helped[i]||0)<180)return;helped[i]=now;addDish(S,i,.5);float(i,'STIR','coins');sfx('swap',.25)}
function why(b){ // a greyed-out button still says why
  const a=b.dataset.act,arg=b.dataset.arg,g=S.gate.find(o=>o.id===+arg);
  if((a==='build'||a==='remodel')&&site(S))return'The builders are busy. One new room at a time.';if(a==='stir')return TIRED;if(a==='hurry')return'You have done your share. A golden guest can still help.';if(a==='remodel')return'You need '+big(remodelCost(S,parseInt(arg)))+' coins.';if(a==='build')return'You need '+big(buildCost(S,region(parseInt(arg))))+' coins.';if(a==='up')return'You need '+big(upCost(S,+arg))+' coins.';if(a==='decor')return'You need '+DECOR[arg][1]+' coins.';if(a==='wear')return'You need '+WEAR_COST[arg.split(':')[1]]+' hearts.';
  if(a==='feed')return g&&g.want?'Cook '+low(RECIPES[g.want].name)+' in the kitchen first.':'Not enough pies yet.';
  if(a==='cook'){if(S.cooking)return'One dish at a time.';const m=missing(S,arg)[0];return m?'You need more '+low(FOODS[m]||RECIPES[m].name)+'.':''}
  if(a==='petboss')return petBoss(S,+arg);if(a==='help')return'This room has done its part!';if(a==='move')return'Finish the upgrade first.';if(a==='pet')return'Nobody works here yet.';if(a==='askhome')return'You need at least one helper.';return'';
}
$('panel').addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;wake();if(b.getAttribute('aria-disabled')){did(why(b));return}act(b.dataset.act,b.dataset.arg)});
$('panel').addEventListener('pointerdown',()=>{held=true});for(const n of['pointerup','pointercancel'])addEventListener(n,()=>setTimeout(()=>{held=false},60));

// ---------- tapping the picture ----------
function tapRoom(i){
  const r=S.rooms[i];if(!r)return;ui.pick=null;ui.who=null;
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
addEventListener('keydown',e=>{if(ui.open){if(e.key==='Escape')closeModal();return}if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(/^[1-8]$/.test(e.key)){wake();tapRoom(regionInView(S)*8+ +e.key-1)}else if(e.key==='ArrowUp'||e.key==='ArrowDown'){if($('panel').contains(document.activeElement))return;e.preventDefault();climb(e.key==='ArrowUp'?1:-1)}else if(e.key==='Escape'){if(S.placing)rest(S,S.placing);clear();render(true)}});

// ---------- windows ----------
let back=null;
function modal(title,html,buttons){back=document.activeElement;ui.open=true;$('card').innerHTML=`<h2>${title}</h2>${html}<div class="btns">${buttons.map(([t,a,c])=>`<button class="btn ${c||''}" data-m="${a}">${t}</button>`).join('')}</div>`;$('modal').hidden=false;$('card').querySelector('button').focus()}
// type a new name for an animal or a room
function askName(kind,id){
  const a=kind==='animal'&&byId(S,id),r=kind==='room'&&S.rooms[id];if(!a&&!(r&&r.type))return;const now=a?a.name:roomName(r),usual=a?SPECIES[a.sp][0]:ROOMS[r.type].name;
  modal('New name','<label class="nm"><span class="sr">New name</span><input id="nameIn" maxlength="'+NAME_MAX+'" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done"></label><p class="sub">Leave it empty to go back to '+esc(usual)+'.</p>',[['Save','name:'+kind+':'+id],['Cancel','close','alt']]);
  const f=$('nameIn');f.value=now;f.focus();f.select();
}
function saveName(kind,id){const v=$('nameIn').value;if(kind==='animal')renameAnimal(S,id,v);else renameRoom(S,id,v);closeModal();sfx('swap',.3);save();render(true)}
function closeModal(){ui.open=false;$('modal').hidden=true;if(back&&back.focus)back.focus()}
$('modal').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b)return;wake();const m=b.dataset.m;
  if(m==='close')closeModal();if(m==='sound'){setQuiet(!quiet);menu()}if(m==='ask')modal('Start over?','<p>This empties the building and begins again from the first day.</p>',[['Keep my sanctuary','close'],['Start over','reset','alt']]);
  if(m.startsWith('name:')){const[,k,id]=m.split(':');saveName(k,+id)}
  if(m.startsWith('home')){rehome(S,+m.slice(4));ui.who=null;closeModal();render(true)}
  if(m==='reset'){S=newGame();feed3=[];for(const k in minds)delete minds[k];clear();ui.tab='gate';view.cam=0;view.to=null;floats.length=0;save();closeModal();render(true)}});
$('modal').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='nameIn'){e.preventDefault();$('card').querySelector('[data-m^="name:"]').click()}});
$('bubble').addEventListener('click',()=>{const id=+$('bubble').dataset.id;if(!byId(S,id))return;wake();clear();ui.tab='animals';ui.who=id;render(true)});
function menu(){modal('Rescue Tycoon','<p>Every room makes an ingredient. Cook new recipes to attract new animals, and give each one a job that suits it.</p><p>Tap coins to grab them for a bonus. Tap a sleepy worker to wake it up, and tap a golden guest for a big helping hand. Drag the picture to climb the tower.</p><p class="sub">The sanctuary keeps earning slowly while you are away, however long that is. It is saved in this browser only.</p>',[['Play','close'],[quiet?'Sound on':'Sound off','sound','alt'],['Start over','ask','alt']])}
$('menuBtn').addEventListener('click',()=>{wake();menu()});
function movedIn(n){lookAt('top');const B=bossAt(n);modal('The '+B.name+' moved in!',`<p>It has taken a big floor of its own above ${placeName(n)}.</p><p class="good">${B.perk}</p><p>There is room to build above it now. Welcome to ${placeName(n+1)}!</p>${newRoom(n+1)?`<p class="good">New room: ${ROOMS[newRoom(n+1)].name}. ${ROOMS[newRoom(n+1)].job}</p>`:''}`,[['Keep building','close']])}

// ---------- run ----------
function resize(){const b=$('stage').getBoundingClientRect();if(b.width<10||b.height<10)return;layout(b.width,b.height,Math.min(3,devicePixelRatio||1));if(S)place(S,0)}
let then=0,saveT=0,uiT=0;
function step(dt){if(!ui.open)for(let left=dt;left>0;left-=.05)tick(S,Math.min(.05,left));while(event.length)react(event.shift())}
function frameLoop(now){
  const dt=Math.min(.1,(now-then)/1000||0);then=now;step(dt);if(ui.landing>0&&!ui.open)ui.landing=Math.max(0,ui.landing-dt/1.1);if(!drag&&glide){view.cam+=glide*dt;glide*=Math.exp(-dt*4);if(Math.abs(glide)<4)glide=0}
  drawAll(S,ui,dt);chatter(dt);if(toastT>0&&(toastT-=dt)<=0)$('toast').classList.remove('on');
  uiT+=dt;if(uiT>.12){uiT=0;render()}saveT+=dt;if(saveT>4){saveT=0;save()}
  requestAnimationFrame(frameLoop);
}
function welcome(a){if(!a||(!a.coins&&!a.food))return;const h=a.s/3600,m=Math.round(a.s/60),d=Math.floor(h/24),n=(k,w)=>k+' '+w+(k===1?'':'s');
  modal('Welcome back!',`<p>While you were away for ${d?n(d,'day'):h>=1?n(Math.round(h),'hour'):n(m,'minute')}, the sanctuary earned ${a.coins.toLocaleString('en-US')} coins and gathered ${n(a.food,'ingredient')}.</p>`,[['Thank you, everyone','close']])}
document.addEventListener('visibilitychange',()=>{if(document.hidden){save();awaySince=Date.now();music.pause()}else{if(awaySince)welcome(awayPay(S,(Date.now()-awaySince)/1000));awaySince=0;if(awake&&!quiet)music.play().catch(()=>{})}});
addEventListener('pagehide',save);
function start(){
  const d=load();S=d?d.S:newGame();if(d)away=awayPay(S,(Date.now()-d.at)/1000);
  resize();view.cam=S.phase==='play'?camFor(S,S.bosses):camMax(S);place(S,0);new ResizeObserver(resize).observe($('stage'));render(true);welcome(away);requestAnimationFrame(t=>{then=t;frameLoop(t)});
}
try{document.fonts.load('8px "Press Start 2P"').catch(()=>{})}catch(e){}
window.__game={talk:()=>{talk={id:0,t:0}},get S(){return S},set S(v){S=v;place(S,0)},ui,view,tapRoom,act,step,render,lookAt};
start();
