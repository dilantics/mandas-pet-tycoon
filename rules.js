// The rules of the sanctuary. No drawing in here, so the whole game can also be played by a script.
// Slots are numbered 0-7, top left to bottom right: even = left column, odd = right column.
const ANIMALS={
  piper:{dream:'next door to Chicken',name:'Piper',kind:'black dog',room:'PIE OVEN',t:3.2,feed:2,job:'Bakes 1 pie at a time.',dish:'Pie crust'},
  dex:{dream:'on the bottom floor',treat:'Marrow bone pie',needs:'piper',cook:5,hint:'a digger',name:'Dex',kind:'sausage dog',room:'DIG SITE',t:4.5,feed:3,job:'Digs up 4 coins, and sometimes a 25-coin treasure.',dish:'Buried truffles'},
  chicken:{dream:'next door to Piper',treat:'Corn pie',needs:'piper',cook:6,hint:'an early riser',name:'Chicken',kind:'hen',room:'EGGS',t:5,feed:6,job:'Lays eggs worth 4 coins.',dish:'Scrambled eggs'},
  beaver:{dream:'on the bottom floor',treat:'Bark crumble',needs:'dex',cook:8,hint:'a builder',name:'Beaver',kind:'builder',room:'WORKSHOP',t:6,feed:10,job:'Building and upgrades take half the time and cost 15% less. Sells a stool for 4 coins.',dish:'A very big table'},
  hive:{dream:'next door to Elephant',treat:'Flower tart',needs:'chicken',cook:9,hint:'a whole swarm',name:'Honeybees',kind:'hive',room:'HONEY',t:5,feed:14,job:'Fills honey jars, up to 6. Each guest who visits buys one for 16 coins.',dish:'Honey glaze'},
  elephant:{dream:'next door to the Honeybees, away from Dex',treat:'Honey peanuts',needs:'hive',cook:11,hint:'someone very large',name:'Elephant',kind:'gardener',room:'GARDEN',t:4,feed:20,job:'Grows vegetables: 1 pie filling and 2 coins at a time.',dish:'Roast vegetables'},
  songbird:{dream:'on the top floor, away from Beaver',treat:'Seed cake',needs:'chicken',cook:10,hint:'a singer',name:'Songbird',kind:'singer',room:'STAGE',t:8,feed:24,job:'Sings for 1 heart. Guests who visit stay longer and leave extra hearts.',dish:'Dinner music'},
  parrot:{dream:'in the left column, beside someone to copy',treat:'Fruit salad',needs:'elephant',cook:12,hint:'a copycat',name:'Parrot',kind:'copycat',room:'COPYCAT',t:5,feed:30,job:'Does the same job as the room to its right.',dish:'Second helpings'},
};
const ORDER=['piper','dex','chicken','beaver','hive','elephant','songbird','parrot'];
const GUESTS={
  bunny:{name:'Bunny',eat:2,pay:1},squirrel:{name:'Squirrel',eat:2,pay:1},turtle:{name:'Turtle',eat:3,pay:1.2},bird:{name:'Bluebird',eat:3,pay:1.2},
  llama:{name:'Llama',eat:5,pay:1.5},skunk:{name:'Skunk',eat:5,pay:1.5},mole:{name:'Mole',eat:6,pay:1.6},boar:{name:'Boar',eat:8,pay:2},bear:{name:'Bear',eat:12,pay:2.6},
};
const GUEST_ORDER=['bunny','squirrel','turtle','bird','llama','skunk','mole','boar','bear'];
const BUILD_COST=[30,120,260,450,700,1000],HEARTS_FOR_EAGLE=200,PANTRY=80,MAX_LV=5,MEAL_PIES=50,DISH_CYCLES=14,AWAY_H=8,AWAY_RATE=.05;

function newGame(){return{v:1,coins:0,food:6,hearts:0,time:0,rooms:Array.from({length:8},(_,i)=>i>5?{built:1}:{}),
  regulars:[],gate:[],cooking:null,coming:null,nextIn:1,dreamt:{},guestIn:22,visitIn:6,drops:[],visitors:[],id:1,recruited:0,fed:0,phase:'play',dish:null,rate:0}}
const event=[];const say=(type,o)=>event.push(Object.assign({type},o)); // things the picture and sound react to

const left=i=>i%2===0;
function neighbors(i){const n=[];n.push(left(i)?i+1:i-1);if(i>1)n.push(i-2);if(i<6)n.push(i+2);return n}
const nextDoor=(S,i,who)=>neighbors(i).some(n=>S.rooms[n].who===who);
const slotOf=(S,who)=>S.rooms.findIndex(r=>r.who===who);
// the job a room is doing: its own animal's, or for the Parrot the one to its right
function jobAt(S,i){const w=S.rooms[i].who;if(w!=='parrot')return w||null;return left(i)?S.rooms[i+1].who||null:null}
// every animal has a dream spot: the right floor or the right neighbor
function inDream(S,i){
  const w=S.rooms[i].who;
  return{piper:()=>nextDoor(S,i,'chicken'),chicken:()=>nextDoor(S,i,'piper'),dex:()=>i>5,beaver:()=>i>5,hive:()=>nextDoor(S,i,'elephant'),
    elephant:()=>nextDoor(S,i,'hive')&&!nextDoor(S,i,'dex'),songbird:()=>i<2&&!nextDoor(S,i,'beaver'),parrot:()=>!!jobAt(S,i)}[w]?.()||false;
}
const dreams=S=>S.rooms.filter((r,i)=>r.who&&inDream(S,i)).length;
function bonuses(S,i){
  const w=S.rooms[i].who,b=[];
  if(w&&inDream(S,i))b.push(w==='parrot'?{k:1,t:'Dream spot! Someone to copy.'}:{k:1.5,t:'Dream spot! 50% faster.'});
  if(w==='elephant'&&nextDoor(S,i,'dex'))b.push({k:.75,t:'Dex keeps digging up the garden: 25% slower.'});
  if(w==='songbird'&&nextDoor(S,i,'beaver'))b.push({k:.75,t:'Hammering next door: 25% slower.'});
  return b;
}
function checkDreams(S){S.rooms.forEach((r,i)=>{if(r.who&&!S.dreamt[r.who]&&inDream(S,i)){S.dreamt[r.who]=1;S.hearts+=8;say('dream',{i,who:r.who})}})}
// the kitchen: a new dish smells so good that a new animal turns up for it
const has=(S,w)=>slotOf(S,w)>=0;
const recipes=S=>ORDER.slice(1).filter(w=>!has(S,w)&&has(S,ANIMALS[w].needs)&&S.placing!==w&&!S.gate.some(g=>g.who===w)&&!(S.cooking&&S.cooking.who===w)&&!(S.coming&&S.coming.who===w));
function cook(S,w){
  if(S.cooking||S.coming)return'One dish at a time.';if(S.gate.some(g=>g.who)||S.placing)return'Someone is already at the gate.';if(!recipes(S).includes(w))return'';
  if(S.food<ANIMALS[w].feed)return'Not enough pies yet.';S.food-=ANIMALS[w].feed;S.cooking={who:w,s:ANIMALS[w].cook,of:ANIMALS[w].cook};say('stir');return true;
}
function stir(S){if(!S.cooking)return'';S.cooking.s-=1;say('stir');return true}
const calm=(S,i)=>nextDoor(S,i,'songbird');
const tired=r=>r.energy<25;
function speed(S,i){const r=S.rooms[i];return(1+.4*((r.lv||1)-1))*bonuses(S,i).reduce((a,b)=>a*b.k,1)*(tired(r)?.5:1)*(S.phase==='done'?1.25:1)}
const deal=(S,c)=>Math.round(c*(slotOf(S,'beaver')>=0?.85:1));
const builtN=S=>S.rooms.filter(r=>r.built||r.work).length;
const buildCost=S=>deal(S,BUILD_COST[Math.max(0,builtN(S)-2)]||0);
const upCost=(S,i)=>{const r=S.rooms[i];return deal(S,Math.round(25*Math.pow(r.lv,1.6)*(1+ORDER.indexOf(r.who)*.2)))};
const jobSecs=(S,s)=>s*(slotOf(S,'beaver')>=0?.5:1);
const addFood=(S,n)=>{S.food=Math.min(PANTRY,S.food+n)};
const freeRoom=S=>S.rooms.findIndex(r=>r.built&&!r.who);

function produce(S,i){
  const r=S.rooms[i],j=jobAt(S,i);r.n=(r.n||0)+1;
  if(S.phase==='cook'){addDish(S,i,1);return}
  let c=0;
  if(j==='piper'){addFood(S,1);say('made',{i,t:'+1',k:'food'})}
  else if(j==='dex')c=r.n%7===0?25:4;
  else if(j==='chicken'||j==='beaver')c=4;
  else if(j==='hive'){if((r.jars||0)<6){r.jars=(r.jars||0)+1;say('made',{i,t:'JAR',k:'coins'})}}
  else if(j==='elephant'){addFood(S,1);c=2}
  else if(j==='songbird'){S.hearts++;say('made',{i,t:'+1',k:'hearts'})}
  if(c){S.coins+=c;say('made',{i,t:'+'+c,k:'coins',big:c>9})}
}
function addDish(S,i,n){
  const w=S.rooms[i].who;if(!w||S.phase!=='cook')return;
  const was=S.dish[w]||0;if(was>=DISH_CYCLES)return;
  S.dish[w]=Math.min(DISH_CYCLES,was+n);say('cook',{i});
  if(S.dish[w]>=DISH_CYCLES)say('dish',{i,who:w});
  if(ORDER.every(a=>(S.dish[a]||0)>=DISH_CYCLES)){S.phase='feast';S.feast=0;say('feast')}
}

// ---------- what the player can do. Each returns true, or a short reason why not ----------
function feed(S,id){
  const g=S.gate.find(a=>a.id===id);if(!g)return'They already left.';
  const need=g.who?(g.who==='piper'?ANIMALS.piper.feed:0):GUESTS[g.kind].eat; // the dish that drew them here is already cooked
  if(g.who&&freeRoom(S)<0)return'Build a room for '+ANIMALS[g.who].name+' first.';
  if(S.food<need)return'Not enough pies yet.';
  S.food-=need;S.fed++;S.gate=S.gate.filter(a=>a!==g);
  if(g.who){S.placing=g.who;say('fed',{who:g.who})}
  else{S.hearts+=3;S.regulars.push(g.kind);if(S.regulars.length>14)S.regulars.shift();S.coins+=need;say('fed',{kind:g.kind});S.visitIn=Math.min(S.visitIn,2)}
  return true;
}
function place(S,i){
  const r=S.rooms[i];if(!S.placing)return'';if(!r.built)return'Build that room first.';if(r.who)return'Pick an empty room.';
  r.who=S.placing;r.lv=1;r.energy=100;r.p=0;r.n=0;S.placing=null;S.recruited++;S.hearts+=5;say('moved',{i,who:r.who});checkDreams(S);return true;
}
function build(S,i){
  const r=S.rooms[i],c=buildCost(S);if(r.built||r.work)return'';if(S.coins<c)return'You need '+c+' coins.';
  S.coins-=c;const s=jobSecs(S,4+builtN(S)*2.5);r.work={k:'build',s,of:s};say('hammer',{i});return true;
}
function upgrade(S,i){
  const r=S.rooms[i];if(!r.who||r.work)return'';if(r.lv>=MAX_LV)return'Already at the top level.';const c=upCost(S,i);if(S.coins<c)return'You need '+c+' coins.';
  S.coins-=c;const s=jobSecs(S,5*r.lv);r.work={k:'up',s,of:s};say('hammer',{i});return true;
}
function swap(S,a,b){
  const A=S.rooms[a],B=S.rooms[b];if(a===b)return'';if(!B.built||A.work||B.work)return'That room is not ready.';
  for(const k of['who','lv','energy','p','n','jars']){const t=A[k];A[k]=B[k];B[k]=t}
  say('swap',{i:b});checkDreams(S);return true;
}
function pet(S,i){const r=S.rooms[i];if(!r.who)return'';if(r.energy<60)S.hearts++;const woke=r.energy<60;r.energy=100;say('pet',{i,woke});return true}
function hurry(S,i){const r=S.rooms[i];if(!r.work)return'';r.work.s-=1;say('hammer',{i});return true}
function grab(S,id){const d=S.drops.find(o=>o.id===id);if(!d)return'';const v=Math.ceil(d.v*1.25);S.coins+=v;S.drops=S.drops.filter(o=>o!==d);say('coin',{i:d.i,x:d.x,t:'+'+v});return true}
function startMeal(S){if(S.phase!=='eagle')return'';if(S.food<MEAL_PIES)return'The meal needs '+MEAL_PIES+' pies to start.';S.food-=MEAL_PIES;S.phase='cook';S.dish={};say('mealstart');return true}

const arrive=(S,w)=>{S.gate.unshift({id:S.id++,who:w,t:0});say('gate',{who:w})};
// ---------- time ----------
function tick(S,dt){
  S.time+=dt;const c0=S.coins;
  for(let i=0;i<8;i++){const r=S.rooms[i];
    if(r.work){r.work.s-=dt;if(r.work.s<=0){if(r.work.k==='build'){r.built=1;say('built',{i})}else{r.lv++;say('up',{i})}r.work=null}}
    if(!r.who)continue;
    r.energy=Math.max(0,r.energy-dt*100/(calm(S,i)?320:160));
    const own=jobAt(S,i),j=own||(S.phase==='cook'?r.who:null); // a Parrot with nobody to copy still helps with the giant meal, slowly
    if(j){r.p=(r.p||0)+dt*speed(S,i)*(own?1:.5)/ANIMALS[j].t;if(r.p>=1){r.p-=1;produce(S,i)}}
  }
  // the gate
  if(!S.recruited&&!S.placing&&!S.gate.length){S.nextIn-=dt;if(S.nextIn<=0)arrive(S,'piper')}
  if(S.cooking){S.cooking.s-=dt;if(S.cooking.s<=0){S.coming={who:S.cooking.who,s:2.5};S.cooking=null;say('cooked')}}
  if(S.coming){S.coming.s-=dt;if(S.coming.s<=0){arrive(S,S.coming.who);S.coming=null}}
  if(S.recruited>0){S.guestIn-=dt;if(S.guestIn<=0){S.guestIn=16;if(S.gate.filter(g=>g.kind).length<2&&S.phase!=='feast'){const top=Math.min(GUEST_ORDER.length,2+S.recruited);S.gate.push({id:S.id++,kind:GUEST_ORDER[(S.fed*5+S.id*3)%top],t:0});say('gate',{})}}}
  for(const g of S.gate)g.t+=dt;
  // visitors walk in, ride the lift, enjoy one room, pay and go home
  const open=S.rooms.map((r,i)=>r.who?i:-1).filter(i=>i>=0);
  if(S.regulars.length&&open.length){S.visitIn-=dt;if(S.visitIn<=0){
    S.visitIn=Math.max(3.2,10-S.regulars.length*.5)/(S.phase==='done'?1.3:1);
    if(S.visitors.length<7){const kind=S.regulars[Math.floor(Math.random()*S.regulars.length)];S.visitors.push({id:S.id++,kind,to:open[Math.floor(Math.random()*open.length)],s:'in',t:0})}}}
  for(const v of S.visitors){v.t+=dt;
    const f=Math.floor(v.to/2),ride=.7+(3-f)*.45,walk=left(v.to)?3.2:1.4;
    const len={in:2.2,up:ride,go:walk,stay:jobAt(S,v.to)==='songbird'?7:4,back:walk,down:ride,out:2.2}[v.s];
    v.k=Math.min(1,v.t/len);
    if(v.t>=len){v.t=0;v.k=0;if(v.s==='stay')pay(S,v);v.s={in:'up',up:'go',go:'stay',stay:'back',back:'down',down:'out',out:'gone'}[v.s]}
  }
  S.visitors=S.visitors.filter(v=>v.s!=='gone');
  for(const d of S.drops){d.t+=dt;if(d.t>7){S.coins+=d.v;d.got=1;say('coin',{i:d.i,x:d.x,t:'+'+d.v,quiet:1})}}
  S.drops=S.drops.filter(d=>!d.got);
  if(S.phase==='play'&&S.recruited===8&&S.hearts>=HEARTS_FOR_EAGLE){S.phase='eagle';say('eagle')}
  if(S.phase==='feast'){S.feast+=dt;if(S.feast>9){S.phase='done';S.doneAt=S.time;say('done')}}
  S.rate+=((S.coins-c0>0?S.coins-c0:0)/dt-S.rate)*Math.min(1,dt/60); // coins a second, smoothed over a minute
}
function pay(S,v){
  const r=S.rooms[v.to],j=jobAt(S,v.to);if(!r.who)return;
  let c=(4+2*r.lv)*GUESTS[v.kind].pay;if(j==='hive'&&r.jars>0){r.jars--;c+=16}
  const h=j==='songbird'?3:1;S.hearts+=h;say('love',{i:v.to,h});
  S.drops.push({id:S.id++,i:v.to,x:Math.random(),v:Math.round(c),t:0});
}
function awayPay(S,secs){ // slow earnings while the game is closed
  const s=Math.min(secs,AWAY_H*3600);if(s<120||!S.recruited)return null;
  const coins=Math.round(S.rate*s*AWAY_RATE),food=Math.min(PANTRY,Math.round(S.food+s/60))-Math.floor(S.food);
  S.coins+=coins;addFood(S,Math.max(0,food));for(const r of S.rooms)if(r.who)r.energy=100;return{coins,food:Math.max(0,food),s};
}
function goal(S){
  const g=S.gate.find(a=>a.who),n=S.recruited;
  if(S.placing)return'Tap an empty room for '+ANIMALS[S.placing].name+'.';
  if(S.phase==='eagle')return S.food<MEAL_PIES?'Save up '+MEAL_PIES+' pies for the giant meal ('+Math.floor(S.food)+' so far).':'Start the giant meal!';
  if(S.phase==='cook')return'Tap the rooms to help cook!';
  if(S.phase==='feast')return'The Bald Eagle is eating...';
  if(S.phase==='done')return'Hill Country is fed. Everyone works 25% faster.';
  if(g){const a=ANIMALS[g.who];if(freeRoom(S)<0)return S.rooms.some(r=>r.work&&r.work.k==='build')?'Tap the scaffolding to build faster.':'Build a room for '+a.name+' ('+buildCost(S)+' coins).';
    return a.name+' is hungry. Feed them!'}
  if(n===8)return'Earn hearts: '+Math.floor(S.hearts)+' of '+HEARTS_FOR_EAGLE+'. Something big is flying closer.';
  if(!n)return'Someone is coming to the gate...';
  if(S.cooking)return'Tap Stir to cook faster.';
  if(S.coming)return'Something smells good. Who is that?';
  return recipes(S).some(w=>S.food>=ANIMALS[w].feed)?'Cook a new dish to attract an animal.':'Save up pies for a new dish.';
}
if(typeof module!=='undefined')module.exports={ANIMALS,ORDER,GUESTS,newGame,tick,feed,place,build,upgrade,swap,pet,hurry,grab,startMeal,freeRoom,buildCost,upCost,jobAt,bonuses,speed,addDish,cook,stir,recipes,inDream,dreams,awayPay,goal,event,slotOf,PANTRY,MEAL_PIES,HEARTS_FOR_EAGLE};
