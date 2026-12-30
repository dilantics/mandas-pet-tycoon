// The rules of the sanctuary. No drawing in here, so the whole game can also be played by a script.
// The tower goes up forever, in regions of 8 rooms with a two-room boss floor on top of each.
// Room i is in region i>>3, and i&7 is its place there, top left to bottom right: even = left column, odd = right column.

// ---------- ingredients. Each room makes one, and a second, rarer one from level 3 ----------
const FOODS={pie:'Pie',truffle:'Truffle',egg:'Egg',syrup:'Maple syrup',honey:'Honey',carrot:'Carrot',seed:'Seeds',
  butter:'Butter',salt:'Rock salt',cream:'Fresh cream',nut:'Walnut',petal:'Petals',pumpkin:'Pumpkin',berry:'Berries',
  flour:'Flour',oats:'Oats',tea:'Tea leaves',rice:'Rice',cress:'Watercress',lotus:'Lotus root',cheese:'Cheese',pickle:'Pickles',jam:'Jam',royal:'Royal jelly',
  seaweed:'Seaweed',pearl:'Pearl sugar',mushroom:'Mushrooms',juniper:'Juniper berries',ice:'Clear ice',snowberry:'Snowberries',star:'Star candy',moon:'Moon milk',pepper:'Hot peppers',spice:'Smoky spice'};
const CAP=20,PIE_CAP=80,RARE_LV=3;
// ---------- rooms ----------
const ROOMS={
  oven:{name:'Pie Oven',skill:'cook',t:3,makes:'pie',rare:'butter',job:'Bakes pies to feed guests.',spot:'next door to the Coop'},
  dig:{name:'Dig Site',skill:'dig',t:9,makes:'truffle',rare:'salt',job:'Digs up truffles, and 3 coins each time.',spot:'on the bottom floor of a region'},
  coop:{name:'Coop',skill:'care',t:8.5,makes:'egg',rare:'cream',job:'Gathers fresh eggs.',spot:'next door to the Pie Oven'},
  shop:{name:'Workshop',skill:'build',t:9,makes:'syrup',rare:'nut',job:'Taps maple trees. Building and upgrades take half the time and cost 15% less.',spot:'on the bottom floor of a region'},
  hive:{name:'Hive',skill:'care',t:8.5,makes:'honey',rare:'petal',job:'Fills jars of honey.',spot:'next door to the Garden'},
  garden:{name:'Garden',skill:'grow',t:8.5,makes:'carrot',rare:'pumpkin',job:'Grows carrots.',spot:'next door to the Hive, away from the Dig Site'},
  stage:{name:'Stage',skill:'show',t:9,makes:'seed',rare:'berry',job:'Earns seeds and 1 heart a song. Guests stay longer and leave extra hearts.',spot:'on the top floor of a region, away from the Workshop'},
  copy:{name:'Copycat',skill:'show',t:5,makes:null,rare:null,job:'Makes whatever the room to its right makes.',spot:'in the left column, beside a working room'},
  // one more kind of room opens with every new region. from = the first region it can be built in
  mill:{from:1,name:'Flour Mill',sign:'MILL',skill:'build',t:9,makes:'flour',rare:'oats',job:'Grinds flour. Every Pie Oven works 20% faster.',spot:'next door to a Pie Oven'},
  tea:{from:2,name:'Tea House',sign:'TEA',skill:'cook',t:9,makes:'tea',rare:'rice',job:'Dries tea leaves. Rooms next door stay awake longer.',spot:'next door to a Stage or on the top floor of a region'},
  pond:{from:3,name:'Lily Pond',sign:'POND',skill:'care',t:9,makes:'cress',rare:'lotus',job:'Grows watercress. Visitors here leave 3 hearts.',spot:'on the bottom floor of a region'},
  cellar:{from:4,name:'Cheese Cellar',sign:'CHEESE',skill:'cook',t:9.5,makes:'cheese',rare:'pickle',job:'Ages cheese. Dishes cook 25% faster.',spot:'on the bottom floor of a region'},
  jam:{from:5,name:'Jam Kitchen',sign:'JAM',skill:'grow',t:9.5,makes:'jam',rare:'royal',job:'Boils jam. Guests with a craving pay 50% more.',spot:'next door to a Hive'},
  tide:{from:6,name:'Tide Pool',sign:'TIDE',skill:'dig',t:9.5,makes:'seaweed',rare:'pearl',job:'Gathers seaweed, and coins that wash up each time.',spot:'on the bottom floor of a region'},
  den:{from:7,name:'Shroom Den',sign:'SHROOMS',skill:'grow',t:9.5,makes:'mushroom',rare:'juniper',job:'Grows mushrooms. Rooms next door work 15% faster.',spot:'next door to a Dig Site'},
  ice:{from:8,name:'Ice House',sign:'ICE',skill:'build',t:10,makes:'ice',rare:'snowberry',job:'Cuts clear ice. Shelves hold 10 more of everything.',spot:'on the top floor of a region'},
  stars:{from:9,name:'Star Deck',sign:'STARS',skill:'show',t:10,makes:'star',rare:'moon',job:'Catches star candy, and 3 hearts each time.',spot:'on the top floor of a region'},
  grill:{from:10,name:'Grill Pit',sign:'GRILL',skill:'cook',t:10,makes:'pepper',rare:'spice',job:'Roasts hot peppers. Visitors here pay double.',spot:'next door to a Garden'},
};
const TYPES=Object.keys(ROOMS);
const unlocked=S=>TYPES.filter(t=>(ROOMS[t].from||0)<=S.bosses),newRoom=n=>TYPES.find(t=>ROOMS[t].from===n);
const SKILLS={cook:'Cooking',dig:'Digging',care:'Caring',build:'Building',grow:'Growing',show:'Performing'};
// ---------- animals: species -> [name, the job most of them dream of, rarity 0-4] ----------
const SPECIES={
  piper:['Piper','oven',0],pipaw:['Pipaw','oven',2],fox:['Fox','oven',2],raccoon:['Raccoon','oven',2],crab:['Crab','oven',0],macpeng:['Mac-Peng','oven',1],orangutan:['Orangutan','oven',2],pelican:['Pelican','oven',2],phoenix:['Baby Phoenix','oven',4],
  dex:['Dex','dig',0],hedgehog:['Hedgehog','dig',1],armadillo:['Armadillo','dig',1],wolf:['Wolf','dig',2],dungbeetle:['Dung Beetle','dig',1],scorpion:['Scorpion','dig',1],anglerfish:['Anglerfish','dig',3],shrimp:['Mantis Shrimp','dig',2],slug:['Slug','dig',1],
  chicken:['Chicken','coop',2],rooster:['Rooster','coop',0],goose:['Goose','coop',1],mamaduck:['Mama Duck','coop',4],seaturtle:['Sea Turtle','coop',1],pigeon:['Pigeon','coop',1],kangaroo:['Kangaroo','coop',3],bearcub:['Bear Cub','coop',3],owl:['Owl','coop',3],
  beaver:['Beaver','shop',1],woodpecker:['Woodpecker','shop',0],rhino:['Rhino Beetle','shop',1],gorilla:['Gorilla','shop',2],mantis:['Mantis','shop',2],hammerhead:['Hammerhead','shop',3],swordfish:['Swordfish','shop',2],goat:['Goat','shop',0],tiger:['Tiger','shop',3],
  hive:['Honeybees','hive',2],hummingbird:['Hummingbird','hive',1],caterpillar:['Caterpillar','hive',3],dragonfly:['Dragonfly','hive',1],frog:['Frog','hive',0],axolotl:['Axolotl','hive',2],pufferfish:['Pufferfish','hive',1],cobra:['Cobra','hive',1],
  elephant:['Elephant','garden',3],snail:['Snail','garden',1],spitllama:['Llama','garden',1],porcupine:['Porcupine','garden',0],redsquirrel:['Red Squirrel','garden',1],archerfish:['Archerfish','garden',0],squid:['Squid','garden',0],penguin:['Penguin','garden',1],otter:['Otter','garden',1],goldfish:['Goldfish','garden',4],dolphin:['Dolphin','garden',3],
  songbird:['Songbird','stage',2],peacock:['Peacock','stage',2],toucan:['Toucan','stage',2],falcon:['Falcon','stage',3],jellyfish:['Jellyfish','stage',2],eel:['Electric Eel','stage',3],bat:['Bat','stage',3],goldeagle:['Golden Eagle','stage',4],orca:['Orca','stage',3],mrfreeze:['Mr. Freeze','stage',2],
  parrot:['Parrot','copy',1],chameleon:['Chameleon','copy',3],octopus:['Octopus','copy',2],glassfrog:['Glass Frog','copy',3],luckycat:['Lucky Cat','copy',4],hermit:['Hermit Crab','copy',2],cat:['Cat','copy',2],
  // the wild ones from Legend of Manda. Each comes for a dish from the region it lives in
  badger:['Badger','dig',1],shrew:['Pinecone Shrew','garden',1],flyingsquirrel:['Flying Squirrel','mill',2],redpanda:['Red Panda','tea',3],partridge:['Bamboo Partridge','coop',1],myna:['Crested Myna','stage',2],
  pangolin:['Pangolin','dig',3],muntjac:['Muntjac','tea',1],bamboorat:['Bamboo Rat','shop',1],civet:['Civet','cellar',2],oilbird:['Oilbird','cellar',2],cavegecko:['Cave Gecko','copy',2],
  crystalbat:['Crystal Bat','stage',4],glowbeetle:['Glow Beetle','hive',1],cloudfinch:['Cloud Finch','jam',2],bullfrog:['Bullfrog','pond',1],mudskipper:['Mudskipper','pond',1],heron:['Heron','pond',2],
  catfish:['Whisker Catfish','oven',1],flyingfish:['Flying Fish','stage',1],seaurchin:['Sea Urchin','tide',1],combjelly:['Comb Jelly','tide',3],morayeel:['Moray Eel','dig',2],barreleye:['Barreleye','tide',3],
  vampiresquid:['Vampire Squid','stage',3],pinemarten:['Pine Marten','den',1],wolverine:['Wolverine','shop',3],capercaillie:['Capercaillie','stage',2],lynx:['Lynx','den',3],lemming:['Lemming','dig',0],
  snowshoehare:['Snowshoe Hare','garden',1],emperorpenguin:['Emperor Penguin','ice',3],walruspup:['Walrus Pup','ice',2],weddellseal:['Weddell Seal','den',1],krill:['Krill','tide',0],narwhal:['Narwhal','ice',4],
  arcticfox:['Arctic Fox','ice',2],snowpetrel:['Snow Petrel','coop',1],pika:['Pika','garden',1],ibex:['Ibex','shop',2],alpinechough:['Alpine Chough','stars',1],snowleopard:['Snow Leopard','stars',4],
  yak:['Yak','cellar',2],condor:['Andean Condor','stars',3],cloudmanta:['Cloud Manta','stars',3],roadrunner:['Roadrunner','grill',2],warthog:['Warthog','dig',1],jackal:['Jackal','grill',1],
  komodo:['Komodo Dragon','grill',3],gilamonster:['Gila Monster','den',1],honeybadger:['Honey Badger','hive',3],magmatoad:['Magma Toad','grill',2],embersalamander:['Ember Salamander','oven',2],ashpanther:['Ash Panther','copy',3],
  vulture:['Cinereous Vulture','cellar',1],giraffe:['Giraffe','garden',3],
};
const TRAITS={
  lively:['Lively','Gets sleepy half as fast.'],cuddly:['Cuddly','Gives 3 hearts when you wake them.'],lucky:['Lucky','Sometimes makes double.'],
  social:['Friendly','25% faster with a roommate.'],loner:['Quiet','25% faster working alone.'],messy:['Messy','Works 30% faster, but slows a roommate by 15%.'],
};
const NICK='Biscuit Maple Pepper Juniper Waffles Clover Nugget Pickle Hazel Mochi Bramble Olive Peanut Sunny Ziggy Willow Tater Ginger Button Marble Acorn Dumpling Fern Noodle Pumpkin Skipper Beans Cricket Honey Rusty Poppy Moss Tofu Bandit Daisy Fig Gus Ollie Pip Sage Toast Winnie Cocoa Domino'.split(' ');
// ---------- recipes, simple to complicated. need = ingredients, dish = finished dishes that go in too, loves = who comes running for it ----------
const RECIPES={
  platter:{name:'Pie platter',tier:1,s:5,need:{pie:4},loves:'dex piper crab goat frog'},
  eggs:{name:'Scrambled eggs',tier:1,s:5,need:{egg:2,pie:1},loves:'chicken rooster pigeon'},
  toast:{name:'Truffle toast',tier:1,s:5,need:{truffle:2,pie:1},loves:'hedgehog armadillo'},
  soup:{name:'Carrot soup',tier:1,s:6,need:{carrot:3},loves:'spitllama archerfish'},
  buns:{name:'Honey buns',tier:1,s:6,need:{honey:2,pie:2},loves:'hive hummingbird'},
  twists:{name:'Maple twists',tier:1,s:6,need:{syrup:2,pie:2},loves:'beaver woodpecker'},
  crackers:{name:'Seed crackers',tier:1,s:6,need:{seed:3,pie:1},loves:'songbird goose'},
  custard:{name:'Honey custard',tier:2,s:9,need:{egg:3,honey:2},loves:'fox axolotl'},
  pancakes:{name:'Maple pancakes',tier:2,s:9,need:{egg:2,syrup:3,pie:2},loves:'otter seaturtle'},
  cake:{name:'Carrot cake',tier:2,s:10,need:{carrot:3,egg:2,honey:2},loves:'elephant toucan'},
  omelette:{name:'Truffle omelette',tier:2,s:9,need:{truffle:3,egg:3,pie:1},loves:'owl wolf'},
  granola:{name:'Toasted granola',tier:2,s:9,need:{seed:3,honey:2,syrup:2},loves:'redsquirrel cat'},
  tart:{name:'Berry tart',tier:3,s:13,need:{berry:3,butter:1,honey:2,egg:2},loves:'parrot peacock'},
  brittle:{name:'Salted walnut brittle',tier:3,s:13,need:{nut:3,salt:2,syrup:3,butter:1},loves:'raccoon gorilla'},
  pumpkin:{name:'Spiced pumpkin pie',tier:3,s:14,need:{pumpkin:2,cream:2,egg:2,syrup:2,pie:3},loves:'kangaroo bat'},
  potpie:{name:'Garden pot pie',tier:3,s:14,need:{pumpkin:1,carrot:4,truffle:3,salt:1,butter:1,pie:4},loves:'falcon hammerhead'},
  sundae:{name:'Meadow sundae',tier:4,s:18,need:{cream:3,petal:3,berry:2,nut:2},dish:{granola:1},loves:'orca eel'},
  layer:{name:'Hill Country layer cake',tier:4,s:20,need:{cream:2,butter:2,petal:2,berry:2},dish:{custard:1,cake:1},loves:'goldeagle'},
  // ---- the later rooms bring these
  bread:{name:'Honey bread',tier:2,s:9,need:{flour:3,honey:2},loves:'porcupine rhino badger shrew'},
  muffins:{name:'Berry oat muffins',tier:3,s:13,need:{oats:3,flour:2,berry:2,egg:2},loves:'macpeng bearcub flyingsquirrel'},
  teacake:{name:'Tea cakes',tier:2,s:10,need:{tea:3,flour:2,egg:2},loves:'pipaw snail redpanda partridge myna'},
  ricebowl:{name:'Truffle rice bowl',tier:3,s:13,need:{rice:3,truffle:3,tea:2},loves:'luckycat orangutan pangolin muntjac bamboorat'},
  salad:{name:'Marsh salad',tier:2,s:9,need:{cress:3,carrot:2,seed:2},loves:'glassfrog slug bullfrog mudskipper'},
  lotus:{name:'Lotus pancakes',tier:3,s:13,need:{lotus:2,flour:3,syrup:2},loves:'dragonfly mamaduck heron catfish'},
  toastie:{name:'Cheese toastie',tier:3,s:12,need:{cheese:3,butter:1},dish:{bread:1},loves:'dungbeetle hermit civet'},
  pizza:{name:'Midnight pizza',tier:4,s:17,need:{cheese:4,flour:3,pickle:2,truffle:2},loves:'cobra chameleon oilbird cavegecko crystalbat'},
  scones:{name:'Jam scones',tier:3,s:12,need:{jam:3,flour:2,cream:1},loves:'caterpillar glowbeetle cloudfinch'},
  trifle:{name:'Royal trifle',tier:4,s:19,need:{royal:2,jam:3,cream:2},dish:{teacake:1},loves:'tiger goldfish'},
  rolls:{name:'Seaweed rolls',tier:3,s:13,need:{seaweed:4,rice:2},loves:'penguin squid pelican flyingfish seaurchin combjelly'},
  pearl:{name:'Pearl pudding',tier:4,s:18,need:{pearl:2,rice:2,cream:2},loves:'octopus dolphin morayeel barreleye vampiresquid'},
  risotto:{name:'Wild mushroom risotto',tier:3,s:14,need:{mushroom:4,rice:2,cheese:2},loves:'mantis pinemarten wolverine capercaillie'},
  stew:{name:'Taiga stew',tier:4,s:19,need:{juniper:2,mushroom:3,carrot:4},dish:{bread:1},loves:'anglerfish lynx lemming snowshoehare'},
  float:{name:'Iceberg float',tier:3,s:13,need:{ice:4,berry:2,syrup:2},loves:'pufferfish shrimp emperorpenguin walruspup weddellseal krill'},
  sorbet:{name:'Snowberry sorbet',tier:4,s:18,need:{snowberry:2,ice:3,petal:2},loves:'mrfreeze narwhal arcticfox snowpetrel'},
  comet:{name:'Comet cookies',tier:3,s:14,need:{star:4,oats:2,butter:1},loves:'jellyfish pika ibex alpinechough'},
  mooncake:{name:'Moon cake',tier:4,s:20,need:{moon:2,star:2,flour:2},dish:{cake:1},loves:'swordfish snowleopard yak condor cloudmanta'},
  chili:{name:'Badlands chili',tier:3,s:14,need:{pepper:4,pumpkin:1,cheese:2},loves:'scorpion roadrunner warthog jackal komodo gilamonster'},
  sunset:{name:'Smoky sunset platter',tier:4,s:20,need:{spice:2,pepper:3,mushroom:2,cheese:2},dish:{potpie:1},loves:'phoenix honeybadger magmatoad embersalamander ashpanther vulture giraffe'},
};
const BOOK=Object.keys(RECIPES);
for(const k of BOOK)RECIPES[k].loves=RECIPES[k].loves.split(' ');
const GUESTS={
  bunny:{name:'Bunny',eat:2,pay:1},squirrel:{name:'Squirrel',eat:2,pay:1},turtle:{name:'Turtle',eat:3,pay:1.2},bird:{name:'Bluebird',eat:3,pay:1.2},
  llama:{name:'Wild Llama',eat:5,pay:1.5},skunk:{name:'Skunk',eat:5,pay:1.5},mole:{name:'Mole',eat:6,pay:1.6},boar:{name:'Boar',eat:8,pay:2},bear:{name:'Bear',eat:10,pay:2.6},
};
const GUEST_ORDER=Object.keys(GUESTS);
// what each guest comes up for. They ride to a room that makes it and take one off the shelf
const LIKES={bunny:'carrot cress petal berry',squirrel:'seed nut tea',turtle:'carrot cress seaweed lotus',bird:'seed berry star',llama:'carrot flour oats tea',skunk:'egg cheese pepper',mole:'truffle mushroom ice',boar:'truffle pumpkin mushroom pepper',bear:'honey jam syrup ice'};
for(const k in LIKES)LIKES[k]=LIKES[k].split(' ');
const KEEP=8; // guests never take the last few: those are for the kitchen
// ---------- things to buy ----------
const DECOR={flowers:['Flower boxes',150],lights:['String lights',300],flag:['Bunting',450],fountain:['Fountain',800],statue:['Eagle statue',1500]};
const WEAR_COST={cap:20,straw:30,beanie:40,ranger:55,frog:70,redbeaver:85,crown:150,stripes:20,hearts:30,purple:40,flannel:55,overalls:70,royal:150};
// ---------- pace. Everything that decides how long the climb takes is here ----------
const PACE={
  build0:[40,140,320,600,1000,1600,2400],             // coins for each new room in the first region
  build:n=>2500*Math.pow(1.5,n-1),                     // coins for the first new room of region n; each one after costs 22% more
  buildSecs0:[8,15,30,60,100,150,220],
  buildSecs:(n,k)=>60*(4+2*k)*(.7+.3*n),               // 4 minutes for the first room of region 1, up to about an hour in region 10
  up:[0,150,600,1800,4500,9000,16000,28000,45000,70000],upScale:n=>Math.pow(1.35,n),
  upSecs:[0,15,60,240,600,1200,2400,3600,5400,7200],
  cook:[0,1.5,5,12,20],                               // how much longer than its basic time a dish of each tier takes
  hearts:n=>1000*Math.pow(1.36,n),
  order:n=>1+Math.floor(n/5),
  byHand:.3,                                          // tapping can do this much of any job; golden guests can do more
};
const MAX_LV=10,DISH_CYCLES=14,AWAY_RATE=.05;
// ---------- the bosses. Each stops the tower growing until it is fed a giant meal, then moves in on a floor of its own and helps out for good ----------
const BOSSES=[
  {id:'eagle',name:'Bald Eagle',place:'Hill Country',order:'potpie brittle layer',perk:'Everyone works 25% faster.'},
  {id:'redbeaver',name:'Redwood Beaver',place:'Redwood Burrows',order:'bread muffins potpie',perk:'Building and upgrades cost 20% less.'},
  {id:'giantpanda',name:'Giant Panda',place:'Bamboo Grove',order:'teacake ricebowl omelette',perk:'Animals stay awake twice as long.'},
  {id:'gator',name:'Marsh Gator',place:'Whispering Marsh',order:'salad lotus tart',perk:'Visitors pay 25% more.'},
  {id:'alleyraccoon',name:'Alley Raccoon',place:'Back Alleys',order:'toastie pizza sundae',perk:'Finds a random ingredient every 20 seconds.'},
  {id:'queenbee',name:'Hornet Queen',place:'Hornet Hollow',order:'scones trifle brittle',perk:'Visitors leave 1 extra heart.'},
  {id:'octopus',name:'Giant Octopus',place:'Coral Shallows',order:'rolls pearl pumpkin',perk:'Dishes cook twice as fast.'},
  {id:'wolfalpha',name:'Grey Wolf Alpha',place:'Night Taiga',order:'risotto stew granola',perk:'Rare ingredients turn up more often.'},
  {id:'polarbear',name:'Giant Polar Bear',place:'Polar Shelf',order:'float sorbet muffins',perk:'Shelves hold 20 more of everything.'},
  {id:'lion',name:'Mountain Lion',place:'Mountain Peak',order:'comet mooncake risotto',perk:'Visitors come 25% more often.'},
  {id:'ironram',name:'Ironhorn Ram',place:'Iron Badlands',order:'chili sunset trifle',perk:'Every hammer tap counts double.'},
];
const region=i=>i>>3,bossAt=n=>BOSSES[n%BOSSES.length],lap=n=>Math.floor(n/BOSSES.length);
const placeName=n=>bossAt(n).place+(lap(n)?' '+(lap(n)+1):''); // after all eleven, the regions come round again with bigger orders
const perk=(S,id)=>{const k=BOSSES.findIndex(b=>b.id===id);return S.bosses>k?1+Math.floor((S.bosses-k-1)/BOSSES.length):0};
const bossOrder=S=>{const o={};for(const k of bossAt(S.bosses).order.split(' '))o[k]=PACE.order(S.bosses);return o};
const mealPies=S=>Math.min(80,30+5*S.bosses),dishCycles=S=>Math.round(DISH_CYCLES*(1+.6*S.bosses)),heartsNeeded=S=>Math.round(PACE.hearts(S.bosses)/50)*50,heartsHere=S=>S.love-S.loveAt;
const capOf=(S,f)=>(f==='pie'?PIE_CAP:CAP)+5*S.bosses+20*perk(S,'polarbear')+(has(S,'ice')?10:0),homeOf=S=>40+16*S.bosses;

const lots=()=>Array.from({length:8},()=>({}));
function newGame(){
  const S={v:3,coins:55,hearts:0,love:0,time:0,food:{pie:6},dishes:{},made:{},met:{},rooms:lots(),bosses:0,loveAt:0,bossPet:{},
    animals:[],regulars:[],gate:[],cooking:null,coming:[],guestIn:20,visitIn:6,nextIn:1,drops:[],visitors:[],id:1,fed:0,cooked:0,
    dreamt:{},spots:{},decor:{},wear:{hat:'',shirt:'',own:{}},placing:null,phase:'play',meal:null,rate:0,book:{},lift:{lv:0,op:0,own:0},ride:null,riderIn:45,guide:{n:0,seen:{},off:0}};
  S.rooms[6]={type:'oven',lv:1,w:[],p:0,n:0};return S;
}
const event=[];const say=(type,o)=>event.push(Object.assign({type},o)); // things the picture and sound react to
const pick=a=>a[Math.floor(Math.random()*a.length)];
const openRooms=S=>S.rooms.map((r,i)=>ready(r)&&r.w.length?i:-1).filter(i=>i>=0);
const gives=(S,i,f)=>{const j=jobAt(S,i);return!!j&&(ROOMS[j].makes===f||ROOMS[j].rare===f&&S.rooms[i].lv>=RARE_LV)};
const love=(S,n)=>{S.hearts+=n;S.love+=n}; // hearts can be spent; love only grows, and it is what brings the eagle

// ---------- one animal ----------
// the harder the dish that brings an animal, the better it works. These are the fewest stars it can have:
// [in what its kind is best at, in its dream job, in everything else], for dishes of 1 to 4 stars
const FEWEST=[,[3,3,1],[3,3,1],[4,4,2],[5,5,3]],LUCKY=[,.08,.2] /* how often a common animal has a 4 */,GRADE=['','','','Skilled worker','Expert worker'];
const GRADES={};for(const k in RECIPES)for(const s of RECIPES[k].loves)GRADES[s]=RECIPES[k].tier;
const gradeOf=sp=>GRADES[sp]||1;
function atLeast(a){const[b,d,o]=FEWEST[gradeOf(a.sp)],best=ROOMS[SPECIES[a.sp][1]].skill,dream=ROOMS[a.dream].skill;for(const k in SKILLS)a.sk[k]=Math.max(a.sk[k]||1,k===best?b:0,k===dream?d:0,o);return a}
function born(S,sp,first){
  const[name,job]=SPECIES[sp],t=gradeOf(sp),best=ROOMS[job].skill,sk={};
  for(const k in SKILLS)sk[k]=1+Math.floor(Math.random()*3);           // 1-3 stars in everything...
  sk[best]=t>2?4+Math.floor(Math.random()*2):Math.random()<LUCKY[t]?4:3; // ...more in what this species is good at
  const other=pick(Object.keys(SKILLS).filter(k=>k!==best));sk[other]=Math.max(sk[other],2+Math.floor(Math.random()*(t>2?3:2))); // ...and one surprise
  const later=TYPES.filter(t=>ROOMS[t].from&&ROOMS[t].from<=S.bosses),dream=first||Math.random()<.6?job:pick(later.length&&Math.random()<.7?later:unlocked(S)); // the later rooms need dreamers too
  const used=S.animals.map(a=>a.name);
  return atLeast({id:S.id++,sp,name:first?name:pick(NICK.filter(n=>!used.includes(n)).concat(used.length>30?[name]:[])),sk,dream,trait:pick(Object.keys(TRAITS)),energy:100});
}
const byId=(S,id)=>S.animals.find(a=>a.id===id);
const roomOf=(S,id)=>S.rooms.findIndex(r=>r.w&&r.w.includes(id));
const crew=(S,i)=>(S.rooms[i].w||[]).map(id=>byId(S,id)).filter(Boolean);
const tired=a=>a.energy<25;
// how well an animal suits a room, as a speed: 1 is an average worker
const fit=(a,type)=>(.4+.2*a.sk[ROOMS[type].skill])*(a.dream===type?1.5:1);

// ---------- the building ----------
const left=i=>i%2===0;
function neighbors(i){const n=[left(i)?i+1:i-1],l=i&7;if(l>1)n.push(i-2);if(l<6)n.push(i+2);return n}
const nextDoor=(S,i,t)=>neighbors(i).some(n=>S.rooms[n].type===t&&!S.rooms[n].work?.new);
const slotOf=(S,t)=>S.rooms.findIndex(r=>r.type===t&&!r.work?.new);
const has=(S,t)=>slotOf(S,t)>=0;
const ready=r=>!!r.type&&!(r.work&&r.work.new);
// the job a room is doing: its own, or for the Copycat the one to its right
function jobAt(S,i){const r=S.rooms[i];if(!ready(r))return null;if(r.type!=='copy')return r.type;const n=left(i)&&S.rooms[i+1];return n&&ready(n)&&n.type!=='copy'?n.type:null}
function inSpot(S,i){
  return{oven:()=>nextDoor(S,i,'coop'),coop:()=>nextDoor(S,i,'oven'),dig:()=>(i&7)>5,shop:()=>(i&7)>5,hive:()=>nextDoor(S,i,'garden'),
    mill:()=>nextDoor(S,i,'oven'),tea:()=>(i&7)<2||nextDoor(S,i,'stage'),pond:()=>(i&7)>5,cellar:()=>(i&7)>5,jam:()=>nextDoor(S,i,'hive'),tide:()=>(i&7)>5,den:()=>nextDoor(S,i,'dig'),ice:()=>(i&7)<2,stars:()=>(i&7)<2,grill:()=>nextDoor(S,i,'garden'),
    garden:()=>nextDoor(S,i,'hive')&&!nextDoor(S,i,'dig'),stage:()=>(i&7)<2&&!nextDoor(S,i,'shop'),copy:()=>!!jobAt(S,i)}[S.rooms[i].type]?.()||false;
}
function bonuses(S,i){
  const t=S.rooms[i].type,b=[];
  if(inSpot(S,i))b.push(t==='copy'?{k:1,t:'Great spot! Someone to copy.'}:{k:1.4,t:'Great spot! 40% faster.'});
  if(t==='garden'&&nextDoor(S,i,'dig'))b.push({k:.75,t:'The Dig Site keeps digging up the carrots: 25% slower.'});
  if(t==='stage'&&nextDoor(S,i,'shop'))b.push({k:.75,t:'Hammering next door: 25% slower.'});
  if(nextDoor(S,i,'stage'))b.push({k:1,t:'Music next door keeps everyone awake longer.'});
  if(nextDoor(S,i,'tea'))b.push({k:1,t:'Tea from next door keeps everyone awake longer.'});
  if(nextDoor(S,i,'den'))b.push({k:1.15,t:'The Shroom Den next door helps: 15% faster.'});
  if(t==='oven'&&has(S,'mill'))b.push({k:1.2,t:'Fresh flour from the mill: 20% faster.'});
  return b;
}
function workerSpeed(S,a,i){
  const c=crew(S,i),mate=c.length>1&&c.find(o=>o!==a);let k=fit(a,S.rooms[i].type);
  if(a.trait==='social'&&mate)k*=1.25;if(a.trait==='loner'&&!mate)k*=1.25;if(a.trait==='messy')k*=1.3;if(mate&&mate.trait==='messy')k*=.85;
  return k*(tired(a)?.5:1);
}
const speed=(S,i)=>crew(S,i).reduce((n,a)=>n+workerSpeed(S,a,i),0)*(1+.3*(S.rooms[i].lv-1))*bonuses(S,i).reduce((a,b)=>a*b.k,1)*(1+.25*perk(S,'eagle'));
const deal=(S,c)=>Math.ceil(c*(slotOf(S,'shop')>=0?.85:1)*Math.pow(.8,perk(S,'redbeaver')));
const builtN=(S,n)=>S.rooms.slice(n*8,n*8+8).filter(r=>r.type).length;
// higher regions cost more, and visitors pay more there
const neat=c=>{const u=c<1000?10:c<1e4?50:100;return Math.round(c/u)*u};
const buildCost=(S,n=S.bosses)=>deal(S,neat(n?PACE.build(n)*Math.pow(1.22,builtN(S,n)):PACE.build0[Math.max(0,builtN(S,0)-1)]||0));
// in the very first region the kinds open one by one: how many rooms you need before each
const EARLY={garden:2,hive:3,shop:4,stage:5,copy:6};
// what can go on an empty lot in region n: one of each kind. The newest kind always keeps a place, because its boss will ask for it
const unbuilt=(S,n=S.bosses)=>{const here=S.rooms.slice(n*8,n*8+8),free=here.filter(r=>!r.type).length,k=newRoom(n);
  if(!free)return[];if(free===1&&k&&!here.some(r=>r.type===k))return[k];
  return unlocked(S).filter(t=>!here.some(r=>r.type===t)&&!(n===0&&(EARLY[t]||0)>8-free)).sort((a,b)=>(ROOMS[b].from||0)-(ROOMS[a].from||0))};
// above the first region a room can be turned into another kind, for the price of a new one
const remodelCost=(S,i)=>deal(S,neat(PACE.build(region(i))*1.5));
const couldBe=(S,i)=>region(i)<1?[]:unlocked(S).filter(t=>!S.rooms.slice(region(i)*8,region(i)*8+8).some(r=>r.type===t)).sort((a,b)=>(ROOMS[b].from||0)-(ROOMS[a].from||0));
const upCost=(S,i)=>deal(S,neat((PACE.up[S.rooms[i].lv]||0)*PACE.upScale(region(i))));
const jobSecs=(S,s)=>s*(slotOf(S,'shop')>=0?.5:1);
const openSpot=S=>S.rooms.some(r=>ready(r)&&r.w.length<2);

function gain(S,f,n){
  const cap=capOf(S,f),had=S.food[f]||0,add=Math.min(n,cap-had);S.food[f]=had+add;
  const over=n-add;if(over>0&&f!=='pie')S.coins+=over*2; // a full shelf sells the rest
  return over>0&&f!=='pie'?over*2:0;
}
function produce(S,i){
  const r=S.rooms[i],j=jobAt(S,i);r.n=(r.n||0)+1;
  if(S.phase==='cook'){addDish(S,i,1);return}
  if(!j)return;
  const R=ROOMS[j],f=r.lv>=RARE_LV&&r.n%(perk(S,'wolfalpha')?2:3)===0?R.rare:R.makes,dbl=crew(S,i).some(a=>a.trait==='lucky')&&Math.random()<.15?2:1;
  const sold=gain(S,f,dbl);say('made',{i,f,n:dbl,sold});
  if(j==='dig')S.coins+=3;if(j==='tide')S.coins+=10+5*region(i);
  if(j==='stage')love(S,1);if(j==='stars')love(S,3);
}
function addDish(S,i,n){
  const t=S.rooms[i].type,D=dishCycles(S),m=S.meal;if(!t||S.phase!=='cook')return;
  // the eight rooms of the newest region each cook one part. Rooms further down help the same kind of room, or whichever is furthest behind
  const base=S.bosses*8;let k=i-base;
  if(k<0){k=S.rooms.slice(base).findIndex(r=>r.type===t);if(k<0||(m[k]||0)>=D){k=0;for(let q=1;q<8;q++)if((m[q]||0)<(m[k]||0))k=q}n*=.7}
  const was=m[k]||0;if(was>=D)return;
  m[k]=Math.min(D,was+n);
  if(m[k]>=D)say('dish',{i:base+k,t:S.rooms[base+k].type});
  if([0,1,2,3,4,5,6,7].every(q=>(m[q]||0)>=D)){S.phase='feast';S.feast=0;say('feast')}
}

// ---------- the kitchen ----------
// can every room this recipe needs be built yet?
const roomFor=f=>TYPES.find(t=>ROOMS[t].makes===f||ROOMS[t].rare===f);
const within=(S,k)=>Object.keys(RECIPES[k].need).every(f=>(ROOMS[roomFor(f)].from||0)<=S.bosses)&&Object.keys(RECIPES[k].dish||{}).every(d=>within(S,d));
const known=S=>{const m=new Set();S.rooms.forEach((r,i)=>{const j=jobAt(S,i);if(j){m.add(ROOMS[j].makes);if(r.lv>=RARE_LV)m.add(ROOMS[j].rare)}});for(const f in S.food)m.add(f);return m};
// a recipe is in the book once you know where to get everything in it
const canLearn=(S,k,m=known(S))=>Object.keys(RECIPES[k].need).every(f=>m.has(f))&&Object.keys(RECIPES[k].dish||{}).every(d=>canLearn(S,d,m));
function missing(S,k){const R=RECIPES[k],m=[];for(const f in R.need)if((S.food[f]||0)<R.need[f])m.push(f);for(const d in R.dish||{})if((S.dishes[d]||0)<R.dish[d])m.push(d);return m}
function cook(S,k){
  if(S.cooking)return'One dish at a time.';if(!canLearn(S,k))return'You don’t know where to find everything yet.';if(missing(S,k).length)return'You need more ingredients.';
  const R=RECIPES[k];for(const f in R.need)S.food[f]-=R.need[f];for(const d in R.dish||{})S.dishes[d]-=R.dish[d];
  const s=cookTime(S,k);S.cooking={k,s,of:s};say('stir');return true;
}
// one tap of help. It counts for more on long jobs, up to a share of the whole job
function byHand(S,w,k){if(!w)return false;const max=w.of*PACE.byHand;if(w.of>30&&(w.hand||0)>=max)return false;const n=(w.of>30?Math.max(1,w.of*.006):1)*k;w.hand=(w.hand||0)+n;w.s-=n;return true}
const spent=w=>w&&w.of>30&&(w.hand||0)>=w.of*PACE.byHand;
function stir(S){return byHand(S,S.cooking,1)&&(say('stir'),true)}
// put a finished dish outside: somebody who loves it turns up, most likely somebody you have not met
function setOut(S,k){
  if(!(S.dishes[k]>0))return'';if(S.coming.length+S.gate.filter(g=>g.a).length>=2)return'Look after the animals at the gate first.';
  if(S.animals.length>=homeOf(S))return'The meadow is full. Find someone a new home first.';
  S.dishes[k]--;attract(S,k);return true;
}
function attract(S,k){const L=RECIPES[k].loves,fresh=L.filter(s=>!S.met[s]),sp=fresh.length?(S.made[k]>1?pick(fresh):fresh[0]):pick(L);S.coming.push({sp,k,s:2.5});say('smell',{k})}

// ---------- what the player can do. Each returns true, or a short reason why not ----------
function feed(S,id){
  const g=S.gate.find(a=>a.id===id);if(!g)return'They already left.';
  if(g.a){
    if(!S.animals.length){if((S.food.pie||0)<2)return'Not enough pies yet.';S.food.pie-=2}
    S.gate=S.gate.filter(a=>a!==g);S.animals.push(g.a);const isNew=!S.met[g.a.sp];S.met[g.a.sp]=1;S.fed++;love(S,isNew?6:3);
    say('welcome',{a:g.a,isNew});if(openSpot(S))S.placing=g.a.id;return true;
  }
  const G=GUESTS[g.kind];
  if(g.want){if(!(S.dishes[g.want]>0))return'They are hoping for '+RECIPES[g.want].name.toLowerCase()+'.';S.dishes[g.want]--;const t=RECIPES[g.want].tier;S.coins+=Math.round((t*t*20+20)*(has(S,'jam')?1.5:1));love(S,t*5)}
  else{if((S.food.pie||0)<G.eat)return'Not enough pies yet.';S.food.pie-=G.eat;love(S,3);S.coins+=G.eat+2}
  S.gate=S.gate.filter(a=>a!==g);S.fed++;S.regulars.push(g.kind);if(S.regulars.length>14)S.regulars.shift();
  S.visitIn=Math.min(S.visitIn,2);say('fed',{kind:g.kind,want:g.want});return true;
}
function assign(S,id,i){ // put an animal to work in room i. With both spots taken, use exchange
  const r=S.rooms[i],a=byId(S,id);if(!a)return'';if(!r.type)return'Build a room there first.';if(!ready(r))return'That room is still being built.';
  if(r.w.includes(id))return'';if(r.w.length>1)return'That room already has two workers.';
  const old=roomOf(S,id);if(old>=0)S.rooms[old].w=S.rooms[old].w.filter(x=>x!==id);
  r.w.push(id);if(S.placing===id)S.placing=null;say('moved',{i,a});
  if(a.dream===r.type&&!S.dreamt[id]){S.dreamt[id]=1;love(S,8);say('dream',{i,a})}
  return true;
}
function rest(S,id){const i=roomOf(S,id);if(i>=0)S.rooms[i].w=S.rooms[i].w.filter(x=>x!==id);if(S.placing===id)S.placing=null;return true}
function exchange(S,inId,outId){ // the two animals trade places
  const i=roomOf(S,outId),o=roomOf(S,inId);if(i<0)return'';rest(S,outId);const r=assign(S,inId,i);if(r!==true)return r;if(o>=0&&o!==i)assign(S,outId,o);return true;
}
function rehome(S,id){const a=byId(S,id);if(!a)return'';if(S.animals.length<2)return'You need at least one helper.';rest(S,id);S.animals=S.animals.filter(x=>x!==a);love(S,10);say('home',{a});return true}
const site=S=>S.rooms.find(r=>r.work&&r.work.new);
function build(S,i,t){
  const r=S.rooms[i],n=region(i),c=buildCost(S,n);if(r.type||!unbuilt(S,n).includes(t))return'';if(site(S))return'The builders are busy. One new room at a time.';if(S.coins<c)return'You need '+c+' coins.';
  S.coins-=c;const s=buildTime(S,n);S.rooms[i]={type:t,lv:1,w:[],p:0,n:0,work:{new:1,s,of:s}};say('hammer',{i});return true;
}
// how long each job will take, for the buttons
const buildTime=(S,n)=>jobSecs(S,n?PACE.buildSecs(n,builtN(S,n)):PACE.buildSecs0[Math.max(0,builtN(S,0)-1)]||10),upTime=(S,i)=>jobSecs(S,PACE.upSecs[S.rooms[i].lv]*(1+region(i)*.15)),cookTime=(S,k)=>RECIPES[k].s*PACE.cook[RECIPES[k].tier]/(1+perk(S,'octopus'))/(has(S,'cellar')?1.25:1);
function remodel(S,i,t){
  const r=S.rooms[i],c=remodelCost(S,i);if(site(S))return'The builders are busy. One new room at a time.';if(!ready(r)||r.work||S.phase==='cook'||!couldBe(S,i).includes(t))return'';if(S.coins<c)return'You need '+c+' coins.';
  S.coins-=c;const s=jobSecs(S,PACE.buildSecs(region(i),0));S.rooms[i]={type:t,lv:1,w:[],p:0,n:0,work:{new:1,s,of:s}};say('hammer',{i});return true;
}
function upgrade(S,i){
  const r=S.rooms[i];if(!ready(r)||r.work)return'';if(r.lv>=MAX_LV)return'Already at the top level.';const c=upCost(S,i);if(S.coins<c)return'You need '+c+' coins.';
  S.coins-=c;const s=upTime(S,i);r.work={s,of:s};say('hammer',{i});return true;
}
function swap(S,a,b){ // whole rooms change places, workers and all
  const A=S.rooms[a],B=S.rooms[b];if(a===b)return'';if(A.work||B.work)return'Wait until the building work is done.';
  S.rooms[a]=B;S.rooms[b]=A;say('swap',{i:b});checkSpots(S);return true;
}
function checkSpots(S){S.rooms.forEach((r,i)=>{if(ready(r)&&!S.spots[r.type+(region(i)||'')]&&inSpot(S,i)){S.spots[r.type+(region(i)||'')]=1;love(S,8);say('spot',{i,t:r.type})}})}
function pet(S,i){const c=crew(S,i);if(!c.length)return'';let woke=0;for(const a of c){if(a.energy<60){woke++;love(S,a.trait==='cuddly'?3:1)}a.energy=100}say('pet',{i,woke});return true}
function hurry(S,i){const r=S.rooms[i];if(!r.work)return'';if(!byHand(S,r.work,1+perk(S,'ironram')))return'Your arms are tired! The builders will finish it, or a golden guest can help.';say('hammer',{i});return true}
function grab(S,id){const d=S.drops.find(o=>o.id===id);if(!d)return'';const v=Math.ceil(d.v*1.25);S.coins+=v;S.drops=S.drops.filter(o=>o!==d);S.guide.seen.coin=1;say('coin',{i:d.i,t:'+'+v});return true}
function buyDecor(S,k){const c=DECOR[k][1];if(S.decor[k])return'';if(S.coins<c)return'You need '+c+' coins.';S.coins-=c;S.decor[k]=1;say('bought');return true}
function wear(S,kind,id){const key=kind+':'+id,W=S.wear;if(id&&!W.own[key]){const c=WEAR_COST[id];if(S.hearts<c)return'You need '+c+' hearts.';S.hearts-=c;W.own[key]=1;say('bought')}W[kind]=W[kind]===id?'':id;return true}
function petBoss(S,n){if(!(n<S.bosses))return'';if(S.time-(S.bossPet[n]??-99)<60)return'The '+bossAt(n).name+' is happy already. Try again in a minute.';S.bossPet[n]=S.time;love(S,10+5*n);say('petboss',{n,h:10+5*n});return true}
const orderLeft=(S,o=bossOrder(S))=>Object.keys(o).filter(k=>(S.dishes[k]||0)<o[k]);
function startMeal(S){
  if(S.phase!=='eagle')return'';if(orderLeft(S).length)return'Cook the dishes on the order first.';if((S.food.pie||0)<mealPies(S))return'You need '+mealPies(S)+' pies as well.';
  const o=bossOrder(S);for(const k in o)S.dishes[k]-=o[k];S.food.pie-=mealPies(S);S.phase='cook';S.meal={};say('mealstart');return true;
}

// ---------- time ----------
function tick(S,dt){
  S.time+=dt;const c0=S.coins;
  for(let i=0;i<S.rooms.length;i++){const r=S.rooms[i];if(!r.type)continue;
    if(r.work){r.work.s-=dt;if(r.work.s<=0){const n=r.work.new;r.work=null;if(n){say('built',{i});checkSpots(S)}else{r.lv++;say('up',{i})}}}
    if(!ready(r)||!r.w.length)continue;
    const calm=(nextDoor(S,i,'stage')||nextDoor(S,i,'tea')?.5:1)/(1+perk(S,'giantpanda'));for(const a of crew(S,i))if(region(i)<S.bosses)a.energy=100;else a.energy=Math.max(0,a.energy-dt/1.8*calm*(a.trait==='lively'?.5:1));
    const own=jobAt(S,i),j=own||(S.phase==='cook'?r.type:null); // a Copycat with nobody to copy still helps with the giant meal, slowly
    if(j){r.p=(r.p||0)+dt*speed(S,i)*(own?1:.5)/ROOMS[j].t;if(r.p>=1){r.p=Math.min(r.p-1,.9);produce(S,i)}}
  }
  if(perk(S,'alleyraccoon')){S.snoop=(S.snoop||0)+dt*perk(S,'alleyraccoon');if(S.snoop>20){S.snoop=0;gain(S,pick([...known(S)]),1)}}
  // the gate
  if(!S.animals.length&&!S.gate.length){S.nextIn-=dt;if(S.nextIn<=0){const a=born(S,'piper',1);a.trait='lively';S.gate.push({id:S.id++,a,t:0});say('gate',{a})}}
  if(S.cooking){S.cooking.s-=dt;if(S.cooking.s<=0){const k=S.cooking.k;S.cooking=null;S.cooked++;S.made[k]=(S.made[k]||0)+1;S.dishes[k]=(S.dishes[k]||0)+1;love(S,RECIPES[k].tier);
    const first=S.made[k]===1;say('cooked',{k,first});if(first&&S.animals.length<homeOf(S))attract(S,k)}} // the first time you cook something, the smell brings a new friend for free
  for(const c of S.coming){c.s-=dt;if(c.s<=0){const a=born(S,c.sp,!S.met[c.sp]);S.gate.unshift({id:S.id++,a,k:c.k,t:0});say('gate',{a,k:c.k})}}
  S.coming=S.coming.filter(c=>c.s>0);
  if(S.animals.length>1){S.guestIn-=dt;if(S.guestIn<=0){S.guestIn=15;if(S.gate.filter(g=>g.kind).length<3&&S.phase!=='feast'){
    const top=Math.min(GUEST_ORDER.length,2+S.animals.length),kind=GUEST_ORDER[(S.fed*5+S.id*3)%top],menu=BOOK.filter(k=>S.made[k]&&RECIPES[k].tier<4);
    S.gate.push({id:S.id++,kind,want:menu.length>1&&Math.random()<.45&&!S.gate.some(g=>g.want)?pick(menu):null,t:0});say('gate',{})}}}
  for(const g of S.gate)g.t+=dt;S.gate=S.gate.filter(g=>!(g.want&&g.t>120)); // a guest with a craving tries again another day
  // visitors walk in, ride the lift, enjoy one room, pay and go home
  const open=openRooms(S);
  if(S.regulars.length&&open.length){S.goldIn=(S.goldIn??90)-dt;S.visitIn-=dt;if(S.visitIn<=0){
    S.visitIn=Math.max(3.2,10-S.regulars.length*.5)/((1+.6*S.bosses)*(1+.25*perk(S,'lion')));
    S.goldIn=S.goldIn??90;const gold=S.goldIn<=0?1:0;if(gold)S.goldIn=150+Math.random()*120;if(S.visitors.length<Math.min(26,7+5*S.bosses)||gold){const kind=pick(S.regulars),w=!gold&&Math.random()<.8&&wish(S,kind,open);S.visitors.push({gold,id:S.id++,kind,to:w?w.i:pick(open),f:w?w.f:null,s:'in',t:0})}}}
  liftTick(S,dt);
  for(const v of S.visitors){v.t+=dt;
    const up=region(v.to)*5+3-((v.to&7)>>1),ride=Math.min(5,.7+up*.45),walk=left(v.to)?3.2:1.4;
    const len={in:2.2,up:ride,go:walk,stay:jobAt(S,v.to)==='stage'?7:4,back:walk,down:ride,out:2.2}[v.s];
    v.k=Math.min(1,v.t/len);
    if(v.t>=len){v.t=0;v.k=0;if(v.s==='stay')pay(S,v);v.s={in:'up',up:'go',go:'stay',stay:'back',back:'down',down:'out',out:'gone'}[v.s]}
  }
  S.visitors=S.visitors.filter(v=>v.s!=='gone');
  for(const d of S.drops){d.t+=dt;if(d.t>7){S.coins+=d.v;d.got=1;say('coin',{i:d.i,t:'+'+d.v,quiet:1})}}
  S.drops=S.drops.filter(d=>!d.got);
  if(S.phase==='play'&&heartsHere(S)>=heartsNeeded(S)&&S.rooms.every(ready)){S.phase='eagle';say('eagle')}
  if(S.phase==='feast'){S.feast+=dt;if(S.feast>9){const n=S.bosses++;S.loveAt=S.love;S.rooms.push(...lots());S.phase='play';S.meal=null;say('done',{n})}}
  S.rate+=(Math.max(0,S.coins-c0)/dt-S.rate)*Math.min(1,dt/60); // coins a second, smoothed over a minute
}
// every few minutes a golden guest walks in. Tap them for a hand: they push the longest job along, finish a dish, or tip well
function goldTap(S,id){
  const v=S.visitors.find(o=>o.id===id);if(!v||!v.gold)return'';v.gold=0;
  const jobs=S.rooms.filter(r=>r.work).map(r=>r.work).sort((a,b)=>b.s-a.s),can=[];if(jobs[0]&&jobs[0].s>20)can.push('build','build');if(S.cooking&&S.cooking.s>10)can.push('cook');if(!can.length)can.push('tip');
  const k=pick(can);let c=0;if(k==='build')jobs[0].s-=jobs[0].of*.2;if(k==='cook')S.cooking.s-=S.cooking.of*.6;if(k==='tip'){c=Math.round(60+S.rate*90);S.coins+=c}
  love(S,5);say('gold',{k,c});return true;
}
const tips=S=>(1+.1*Object.keys(S.decor).length)*(1+.02*Object.keys(S.book).length)*(1+.25*perk(S,'gator')); // every decoration makes guests 10% more generous
function pay(S,v){
  const r=S.rooms[v.to];if(!ready(r)||v.paid)return;let k=1;
  if(v.f){if((S.food[v.f]||0)>KEEP){S.food[v.f]--;k=1.25}else{k=.5;v.sad=1;say('soldout',{i:v.to,f:v.f})}}
  const h=({stage:3,pond:3,stars:3}[jobAt(S,v.to)]||1)+perk(S,'queenbee');if(!v.sad){love(S,h);say('love',{i:v.to,h})}
  S.drops.push({id:S.id++,i:v.to,x:Math.random(),v:Math.round((5+2*r.lv)*(1+.5*region(v.to))*GUESTS[v.kind].pay*tips(S)*k*(r.type==='grill'?2:1)),t:0});
}
function wish(S,kind,open){const L=LIKES[kind].map(f=>({f,at:open.filter(i=>gives(S,i,f))})).filter(o=>o.at.length);if(!L.length)return null;const o=pick(L);return{f:o.f,i:pick(o.at)}}

// ---------- the lift. About once a minute somebody would like a ride, and the player can drive ----------
const LIFT={v:[80,130,200,290,400],cost:[500,6000,60000,400000],op:20000,floor:36,region:202,near:12,spot:3};
const floorH=i=>region(i)*LIFT.region+(3-((i&7)>>1))*LIFT.floor+LIFT.floor-1; // how high a room's floor is above the ground, in game pixels
const later=()=>50+Math.random()*30;
function newRide(S){
  const open=openRooms(S);if(open.length<2||S.animals.length<3||!S.regulars.length||S.phase==='feast')return null;
  const v=LIFT.v[S.lift.lv],near=open.filter(i=>floorH(i)<=v*11),L=near.length>1?near:open,to=pick(L),kind=pick(S.regulars),R={id:S.id++,kind,who:'guest',to,y:0,v:0,dir:0,s:'wait',t:0,idle:0},can=['guest','guest','guest','critic','critic','baby'];
  const busy=S.rooms.map((r,i)=>r.work&&r.work.s>30?i:-1).filter(i=>i>=0),low=L.filter(i=>{const j=jobAt(S,i);return j&&ROOMS[j].makes!=='pie'&&(S.food[ROOMS[j].makes]||0)<capOf(S,ROOMS[j].makes)*.6}),rich=L.filter(i=>{const j=jobAt(S,i);return j&&ROOMS[j].makes!=='pie'&&(S.food[ROOMS[j].makes]||0)>=KEEP+10});
  if(busy.length)can.push('builder','builder');if(low.length)can.push('delivery','delivery');if(rich.length)can.push('spender');
  const dishes=BOOK.filter(k=>S.made[k]);if(dishes.length&&S.animals.length<homeOf(S)&&!S.gate.some(g=>g.a)&&!S.coming.length)can.push('hire');
  const who=R.who=pick(can);
  if(who==='builder')R.to=pick(busy);if(who==='delivery'){R.to=pick(low);R.f=ROOMS[jobAt(S,R.to)].makes}if(who==='spender'){R.to=pick(rich);R.f=ROOMS[jobAt(S,R.to)].makes}
  if(who==='baby')R.mum=pick(S.rooms[to].w);
  if(who==='hire'){const a=R.a=born(S,pick(RECIPES[pick(dishes)].loves)),t=S.rooms[to].type;a.dream=t;atLeast(a)}
  return R;
}
function liftTick(S,dt){
  const r=S.ride;if(!r){S.riderIn-=dt;if(S.riderIn<=0){S.riderIn=later();S.ride=newRide(S);if(S.ride)say('rider')}return}
  const v=LIFT.v[S.lift.lv],top=floorH(S.rooms.length-8),goal=floorH(r.to);r.t+=dt;
  if(!S.rooms[r.to].type){S.ride=null;return}
  if(r.s==='wait'){if(S.lift.op&&r.t>8)r.s='auto';else if(r.t>40)S.ride=null;return}
  if(r.s==='auto'){const d=goal-r.y,q=v*.7*dt;if(Math.abs(d)<=q){r.y=goal;deliver(S,'auto')}else r.y+=Math.sign(d)*q;return}
  const want=r.dir*v,q=v*(r.dir?1.5:7)*dt;r.v+=Math.max(-q,Math.min(q,want-r.v));r.y=Math.max(0,Math.min(top,r.y+r.v*dt));if(r.y===0||r.y===top)r.v=0;
  if(r.dir){r.idle=0;return}r.idle+=dt;if(Math.abs(r.v)>1)return;
  const off=Math.abs(goal-r.y);if(off<=LIFT.near)deliver(S,off<=LIFT.spot?'spot':'ok');else if(r.idle>25)S.ride=null; // they give up and take the stairs
}
function board(S){const r=S.ride;if(!r||r.s!=='wait')return'';r.s='ride';r.idle=0;return true}
function noRide(S){if(!S.ride)return'';S.ride=null;return true}
function deliver(S,how){
  const r=S.ride,room=S.rooms[r.to];S.ride=null;S.riderIn=later();const k={spot:1.5,ok:1,auto:.5}[how];let c=(20+S.rate*10)*(1+floorH(r.to)/800)*k,h=how==='spot'?3:1,note='';
  if(r.who==='critic'){const t=crew(S,r.to);if(t.length>1&&t.every(a=>fit(a,room.type)>=1)){c*=3;note='good'}else note='bad'}
  if(r.who==='builder'){const w=room.work;if(w)w.s-=w.of*(how==='auto'?.08:.15);c=0}
  if(r.who==='delivery'){S.food[r.f]=Math.max(S.food[r.f]||0,capOf(S,r.f));c=0}
  if(r.who==='spender'){const n=Math.max(0,(S.food[r.f]||0)-KEEP);S.food[r.f]=(S.food[r.f]||0)-n;c+=n*(4+region(r.to)*4)*tips(S)*k;note=n}
  if(r.who==='baby'){h+=8+4*S.bosses;c=0}
  if(r.who==='hire'){S.gate.unshift({id:S.id++,a:r.a,t:0});c=0}else S.visitors.push({id:S.id++,kind:r.kind,to:r.to,paid:1,s:'go',t:0,k:0});
  c=Math.round(c);S.coins+=c;love(S,h);say('ride',{i:r.to,who:r.who,how,c,h,note,f:r.f,mum:r.mum,rider:r.a,kind:r.kind});
}
function liftUp(S){const L=S.lift,c=LIFT.cost[L.lv];if(c==null)return'';if(S.coins<c)return'You need '+c.toLocaleString('en-US')+' coins.';S.coins-=c;L.lv++;say('bought');return true}
function hireOperator(S){const L=S.lift;if(L.own){L.op=L.op?0:1;return true}if(S.coins<LIFT.op)return'You need '+LIFT.op.toLocaleString('en-US')+' coins.';S.coins-=LIFT.op;L.own=L.op=1;say('bought');return true}

// ---------- the scrapbook ----------
const foodFrom=f=>f==='pie'?0:ROOMS[TYPES.find(t=>ROOMS[t].makes===f||ROOMS[t].rare===f)].from||0;
const dishFrom=k=>Math.max(...Object.keys(RECIPES[k].need).map(foodFrom),...Object.keys(RECIPES[k].dish||{}).map(dishFrom));
const PAGES=[];
for(const[a,b,t]of[[1,1,'First friends'],[2,2,'Good neighbors'],[3,4,'Hill Country stars']])PAGES.push({id:'a0'+a,kind:'animal',name:t,n:0,list:BOOK.filter(k=>!dishFrom(k)&&RECIPES[k].tier>=a&&RECIPES[k].tier<=b).flatMap(k=>RECIPES[k].loves)});
for(let n=1;n<BOSSES.length;n++)PAGES.push({id:'a'+n+'x',kind:'animal',name:'Friends from '+BOSSES[n].place,n,list:BOOK.filter(k=>dishFrom(k)===n).flatMap(k=>RECIPES[k].loves)});
['Simple dishes','Home cooking','Fancy dishes','Grand dishes'].forEach((t,i)=>PAGES.push({id:'d'+(i+1),kind:'dish',name:t,n:[0,3,7,10][i],list:BOOK.filter(k=>RECIPES[k].tier===i+1)}));
PAGES.push({id:'boss',kind:'boss',name:'Giants of the tower',n:10,list:BOSSES.map(b=>b.id)});
const inBook=(S,p,x)=>p.kind==='animal'?!!S.met[x]:p.kind==='dish'?!!S.made[x]:BOSSES.findIndex(b=>b.id===x)<S.bosses;
const pageCount=(S,p)=>p.list.filter(x=>inBook(S,p,x)).length;
const pageGift=p=>({coins:p.n?Math.round(PACE.build(p.n)*.6/100)*100:300,hearts:20+5*p.list.length});
const pagesDue=S=>PAGES.filter(p=>!S.book[p.id]&&pageCount(S,p)===p.list.length);
function claimPage(S,id){const p=PAGES.find(o=>o.id===id);if(!p||S.book[id]||pageCount(S,p)<p.list.length)return'';const g=pageGift(p);S.book[id]=1;S.coins+=g.coins;S.hearts+=g.hearts;say('page',{p,...g});return true}
function awayPay(S,secs){ // slow earnings while the game is closed, for as long as it is closed
  S.ride=null;const s=secs;if(s<120||!S.animals.length)return null;
  const coins=Math.round(S.rate*s*AWAY_RATE),got={};S.coins+=coins;
  S.rooms.forEach((r,i)=>{const j=ready(r)&&r.w.length&&jobAt(S,i);if(j){const f=ROOMS[j].makes,cap=capOf(S,f),n=Math.max(0,Math.min(cap-(S.food[f]||0),Math.floor(s/120)));if(n){S.food[f]=(S.food[f]||0)+n;got[f]=(got[f]||0)+n}}});
  for(const r of S.rooms)if(r.work)r.work.s=Math.min(r.work.s,Math.max(.1,r.work.s-s));if(S.cooking)S.cooking.s=Math.max(.1,S.cooking.s-s); // building and cooking carry on too
  for(const a of S.animals)a.energy=100;return{coins,food:Object.values(got).reduce((a,b)=>a+b,0),s};
}
// the first thing in the way of a recipe: a room that is missing, or one that is still too small
function lacking(S,k,m=known(S)){
  for(const f in RECIPES[k].need)if(!m.has(f)){const t=TYPES.find(t=>ROOMS[t].makes===f||ROOMS[t].rare===f);return has(S,t)?'Upgrade the '+ROOMS[t].name+' to level 3 for '+FOODS[f].toLowerCase()+'.':S.rooms.some(r=>!r.type)?'Build the '+ROOMS[t].name+' for '+FOODS[f].toLowerCase()+'.':'Turn a room into the '+ROOMS[t].name+' for '+FOODS[f].toLowerCase()+'.'}
  for(const d in RECIPES[k].dish||{}){const q=lacking(S,d,m);if(q)return q}return'';
}
function goal(S){
  if(S.placing){const a=byId(S,S.placing);return'Tap a room for '+a.name+'. More stars means a better fit.'}
  if(S.phase==='eagle'){const l=orderLeft(S),b=bossAt(S.bosses).name,p=mealPies(S),lack=l.map(k=>lacking(S,k)).find(Boolean);if(lack)return lack;return l.length?'The '+b+' wants '+RECIPES[l[0]].name.toLowerCase()+'.':(S.food.pie||0)<p?'Save up '+p+' pies for the giant meal.':'Start the giant meal!'}
  if(S.phase==='cook')return'Tap the rooms to help cook!';
  if(S.phase==='feast')return'The '+bossAt(S.bosses).name+' is eating...';
  const n=S.animals.length,g=S.gate.find(o=>o.a);
  if(g)return n?g.a.name+' would like to move in!':g.a.name+' is hungry. Feed them!';
  if(!n)return'Someone is coming to the gate...';
  if(S.cooking&&!spent(S.cooking))return'Tap Stir to cook faster.';
  if(S.coming.length)return'Something smells good. Who is that?';
  const w=site(S);if(w&&!spent(w.work))return'Tap the scaffolding to build faster.';
  const m=known(S),fresh=BOOK.filter(k=>!S.made[k]&&canLearn(S,k,m));
  if(!S.cooking&&fresh.some(k=>!missing(S,k).length))return'Cook a new recipe to attract a new animal.';
  if(!w&&unbuilt(S).length&&S.coins>=buildCost(S))return S.bosses?'Build a room in '+placeName(S.bosses)+'.':'Build a room to get a new ingredient.';
  if(fresh.length)return'Gather ingredients for '+RECIPES[fresh[0]].name.toLowerCase()+'.';
  if(w)return'Building the '+roomName(w)+'. It carries on while you are away.';
  if(unbuilt(S).length)return'Earn '+buildCost(S)+' coins for the next room.';
  {const q=BOOK.filter(k=>!canLearn(S,k,m)&&within(S,k)).map(k=>lacking(S,k,m)).find(Boolean);if(q)return q}
  return'Earn hearts: '+heartsHere(S)+' of '+heartsNeeded(S)+'. Something big is coming closer.';
}

// ---------- what animals say while they wait to move in. {job} is the room they dream of ----------
const WAITING=['lalala, i’m unemployed','I brought my own pillow.','Is this the line? I am good at lines.','My resume is mostly snacks.','I can start now. Or after lunch.','I heard there was pie. I ran.',
  'I told everyone I already live here.','I practiced my wave all morning.','Do you validate parking?','My last job was sitting. I was excellent.','I have one suitcase. It is all blankets.','Pick me! I can count to four.',
  'I am not lost. I am early.','I dressed up for this. Can you tell?','I would like one job, please.','I dream about the {job}. Every night.','Ask me about the {job}. Please ask me.','My references are all my mom.',
  'I can hear the {job} from here.','I am very calm. This is my calm face.','I will work for snacks. And friends.','I knocked, but softly, to be polite.','I already picked my favorite window.','No rush. I have been humming.',
  'My last job was napping. I was very good at it.','I brought my own spoon.','I practiced my handshake on a tree.','I have no experience and a lot of feelings.','I followed the smell. I regret nothing.','I wore my good fur for this.','My strengths are snacks. My weakness is also snacks.','Do I look employed yet? How about now?'];
// Piper, and anyone who turns up during the guided start, always sings the first one, and so does 1 in 6 of the rest. Everybody else keeps a line of their own
const waitLine=(S,a)=>a.sp==='piper'||S.guide&&!S.guide.off&&S.guide.n<GUIDE.length||a.id%6===0?WAITING[0]:WAITING[1+a.id*7%(WAITING.length-1)].replace('{job}',ROOMS[a.dream].name);

// ---------- the guided start ----------
// Each step knows when it is done, so doing things early or in another order never gets anyone stuck.
// at = what to point to: buttons by data-act (the first one on screen wins), and a room or a coin in the picture
const feedAt=[{act:'feed'},{act:'tab',arg:'gate'},{act:'close'}],lotFor=S=>[7,5,4,3,2,1,0].find(i=>!S.rooms[i].type)??-1;
const GUIDE=[
  {id:'meet',done:S=>S.animals.length>0,say:S=>S.gate.some(g=>g.a)?['“'+WAITING[0]+'” Somebody hungry is singing at the gate. Tap Feed to say hello.',feedAt]:['Welcome! This tower takes in animals who need a home. Somebody is on the way.']},
  {id:'job',done:S=>S.animals.some(a=>roomOf(S,a.id)>=0),say:S=>{const a=S.animals[0];return['Everyone here gets a job. Give '+a.name+' one in the Pie Oven.',[{act:'place',arg:a.id},{act:'who',arg:a.id},{act:'tab',arg:'animals'},{act:'close'}]]}},
  {id:'cook',done:S=>!!S.cooking||Object.keys(S.made).length>0,say:S=>missing(S,'platter').length?['Next is your first dish. It needs 4 pies, and the Pie Oven is baking them now.']:['A new dish brings a new animal. Open the Kitchen and cook a pie platter.',[{act:'cook',arg:'platter'},{act:'tab',arg:'kitchen'},{act:'close'}]]},
  {id:'build',done:S=>builtN(S,0)>1,say:S=>{const c=buildCost(S,0),i=lotFor(S);return S.coins<c?['Save up '+c+' coins for a second room. Guests bring them, and tapping a coin makes it worth more.',null,{drop:1}]:['You can afford a second room. Tap the glowing lot, then pick what to build.',[{act:'build'}],{room:i}]}},
  {id:'friend',done:S=>S.animals.length>1,say:S=>S.gate.some(g=>g.a)?['It worked, somebody smelled your cooking! Tap Welcome.',feedAt]:S.cooking?['Tap Stir to finish the dish faster.',[{act:'stir'},{act:'tab',arg:'kitchen'},{act:'close'}]]:S.coming.length?['Something smells good. Somebody is on the way.']:['Cook another dish in the Kitchen to bring somebody new.',[{act:'cook'},{act:'tab',arg:'kitchen'},{act:'close'}]]},
  {id:'crew',done:S=>S.animals.filter(a=>roomOf(S,a.id)>=0).length>1,say:S=>{const w=site(S),a=S.animals.find(a=>roomOf(S,a.id)<0);if(w)return['The new room is almost ready. Tap the scaffolding to help the builders.',null,{room:S.rooms.indexOf(w)}];return['Find a job for '+(a?a.name:'the newcomer')+' too.',a?[{act:'place',arg:a.id},{act:'who',arg:a.id},{act:'tab',arg:'animals'},{act:'close'}]:null]}},
  {id:'guest',done:S=>S.regulars.length>0,say:S=>{const g=S.gate.find(g=>g.kind);if(!g)return['Wild guests come by too. Feed one and it returns to spend coins in your rooms.'];
    const ok=g.want?S.dishes[g.want]>0:S.food.pie>=GUESTS[g.kind].eat,n=GUESTS[g.kind].name;return ok?[n+' is hungry. Feed your first guest and it will come back to spend coins.',[{act:'feed',arg:g.id},{act:'tab',arg:'gate'},{act:'close'}]]:[n+' is hungry. '+(g.want?'Cook '+low1(RECIPES[g.want].name)+' to serve it.':'Wait for '+GUESTS[g.kind].eat+' pies, then feed it.')]}},
  {id:'coin',done:S=>!!S.guide.seen.coin,say:S=>S.drops.length?['Guests leave coins behind. Tap one to pocket it for a bonus.',null,{drop:1}]:['Guests pay for what your rooms make. Watch for the first coin.']},
  {id:'loop',ok:1,done:S=>!!S.guide.seen.loop,say:()=>['That is the whole idea: build rooms, cook new dishes, and welcome whoever turns up. The yellow line in the panel always says what to do next.']},
];
// one-time tips, each shown the first time it matters
const TIPS=[
  {id:'ride',when:S=>S.ride&&(S.ride.s==='wait'||S.ride.s==='ride'),say:S=>S.ride.s==='ride'?['Hold ▲ or ▼. Let go just before the flashing room. The lift rolls on a little.']:['Somebody needs a lift! Tap Drive. You get a tip for the ride.',[{id:'rideGo'}]]},
  {id:'gold',when:S=>S.visitors.some(v=>v.gold),say:()=>['A golden guest! Tap it before it leaves for a big helping hand.']},
  {id:'sleepy',when:S=>S.animals.some(a=>a.energy<60&&roomOf(S,a.id)>=0),say:S=>{const a=S.animals.find(a=>a.energy<60&&roomOf(S,a.id)>=0);return[a.name+' is sleepy and working slowly. Tap the room to wake everyone up.',null,{room:roomOf(S,a.id)}]}},
  {id:'page',when:S=>pagesDue(S).length>0,say:()=>['You filled a page of the Scrapbook. Open it to collect your reward.',[{id:'bookBtn'}]]},
  {id:'dream',when:S=>S.animals.length>2,say:()=>['Every animal has a dream job, and works 50% faster there. More stars also means a better fit.']},
  {id:'save',when:S=>S.bosses>0,say:()=>['Your tower is saved in this browser only. Copy a save code from the Menu now and then.']},
];
// what the guide says right now, or null. Moves past every step that is already done
function guideNow(S){
  const g=S.guide;if(!g||g.off)return null;while(g.n<GUIDE.length&&GUIDE[g.n].done(S))g.n++;
  const step=GUIDE[g.n];
  if(S.placing&&byId(S,S.placing)&&(step||!g.seen.dream)){const a=byId(S,S.placing),w=site(S),good=i=>fit(a,S.rooms[i].type)+(S.rooms[i].w.length?0:.7),L=S.rooms.map((r,i)=>i).filter(i=>S.rooms[i].type&&ready(S.rooms[i])&&S.rooms[i].w.length<2).sort((x,y)=>good(y)-good(x));
    if(step&&w&&w.type===a.dream)return{id:step.id,n:g.n+1,of:GUIDE.length,text:a.name+' dreams of working in the '+ROOMS[a.dream].name+'. It is nearly built, so wait a moment.',at:[],spot:{room:S.rooms.indexOf(w)}}
    if(step&&L.length)return{id:step.id,n:g.n+1,of:GUIDE.length,text:'Everyone here gets a job. Tap the glowing room to start '+a.name+' there. More stars means a better fit.',at:[{act:'put',arg:L[0]}],spot:{room:L[0]}}}
  if(step){const[text,at,spot]=step.say(S);return{id:step.id,n:g.n+1,of:GUIDE.length,text,at:at||[],spot:spot||null,ok:!!step.ok}}
  if(S.placing||S.phase==='feast')return null;
  const t=TIPS.find(t=>!g.seen[t.id]&&t.when(S));if(!t)return null;const[text,at,spot]=t.say(S);return{id:t.id,tip:1,ok:t.id!=='ride'||S.ride.s==='wait',text,at:at||[],spot:spot||null};
}

// ---------- names ----------
const NAME_MAX=14;
const tidy=t=>Array.from(String(t).replace(/\s+/g,' ').trim()).slice(0,NAME_MAX).join('').trim();
const roomName=r=>r.name||ROOMS[r.type].name;
// an empty name gives the usual one back
function renameAnimal(S,id,t){const a=byId(S,id);if(!a)return'';a.name=tidy(t)||SPECIES[a.sp][0];return true}
function renameRoom(S,i,t){const r=S.rooms[i];if(!r||!r.type)return'';const n=tidy(t);if(n&&n!==ROOMS[r.type].name)r.name=n;else delete r.name;return true}

// ---------- what the animals are thinking. Some of it is a hint, the rest is just them ----------
const QUIPS={
  piper:["Everything smells like pie. I have never been happier.", "I barked at the oven. It started it."],
  pipaw:["Grandpa rules: naps first, pies second.", "I have been baking since before you were a puppy."],
  fox:["I did not eat the missing pie. It was already missing.", "I have a plan. It is mostly pie."],
  raccoon:["I washed my hands twice. And the pie.", "One person's trash is my lunch."],
  crab:["I walked to work sideways again. Still on time.", "Free hugs. Careful, though."],
  macpeng:["I am dressed for a party and nobody has invited me.", "Slid down the hall. Would do it again."],
  orangutan:["I can stir four bowls at once. Watch.", "Long arms, short breaks."],
  pelican:["Yes, I am saving that for later. In my mouth.", "I can fit nine pies in here. We checked."],
  phoenix:["The oven asked me for advice today.", "I sneezed and toasted the bread. You are welcome."],
  dex:["I can hear the ground from here.", "I buried something important. I forget what."],
  hedgehog:["I give very careful hugs.", "A leaf is stuck on me. I think it suits me."],
  armadillo:["Rolled to work. Did not stop in time.", "If it gets scary I simply become a ball."],
  wolf:["I only howl on my lunch break.", "Everyone thinks I am tough. I cried at the song."],
  dungbeetle:["I pushed something very big today. Ask me about it.", "Round things are the best things."],
  scorpion:["I wave with my tail. People keep leaving.", "I am sweet once you get to know me."],
  anglerfish:["I brought my own light.", "It is so bright up here. Who turned on the sky?"],
  shrimp:["I can see twelve kinds of colors. This wall is two of them.", "I punched a rock. The rock lost."],
  slug:["I left home on Monday. I am nearly at work.", "Do not rush me. This is me rushing."],
  chicken:["I crossed the hall. Do not ask why.", "I laid an egg and nobody clapped."],
  rooster:["I woke everyone up. You are welcome.", "I practiced my morning song. All night."],
  goose:["I honked at a guest. They deserved it.", "This hallway is mine now."],
  mamaduck:["Everyone stay in a line, please.", "Have you eaten? You look like you have not eaten."],
  seaturtle:["I am 90 and this is my first job.", "Slow and steady wins the pie."],
  pigeon:["I found a crumb. Best day ever.", "I know this city. This is not a city. I still know it."],
  kangaroo:["I keep my lunch in my pocket. And my hat.", "Took the stairs. All of them. At once."],
  bearcub:["I am not sleepy. You are sleepy.", "I got honey on the ceiling. Do not look up."],
  owl:["Who? No, really, who took my pencil?", "I read the whole recipe book. Twice."],
  beaver:["I fixed the shelf. Then I ate it.", "This wall could use more wood. So could that one."],
  woodpecker:["Knock knock. No, really, I love knocking.", "I have a headache and no regrets."],
  rhino:["I moved the piano. We did not need it moved.", "Small, but have you seen my horn?"],
  gorilla:["I am very gentle. I only broke two chairs.", "I picked you a flower. It was a tree."],
  mantis:["I stand like this because it looks wise.", "Every nail is a small meditation."],
  hammerhead:["Yes, I have heard the joke. I AM the hammer.", "I can see both ends of the hall at once."],
  swordfish:["Opened a letter today. Then a door.", "Please stop handing me fruit to slice."],
  goat:["The blueprints were delicious.", "I stood on the roof. It was right there."],
  tiger:["Told a joke. Everyone laughed very fast.", "I am practicing my indoor roar."],
  hive:["We took a vote. We love it here.", "Buzz means yes. Buzz also means no."],
  hummingbird:["I had six breakfasts and it is only nine.", "SorryIcannotstoptotalk."],
  caterpillar:["Big plans. I am going to change completely.", "I bought forty shoes. Two were the wrong size."],
  dragonfly:["I am not a dragon. I checked.", "I flew backwards by accident and everyone cheered."],
  frog:["I sat very still for an hour. Great meeting.", "There is a fly in here. Leave it to me."],
  axolotl:["I am always smiling. It is just my face. But also yes.", "I stubbed my toe. I will grow another."],
  pufferfish:["I am calm. I am calm. I am NOT calm.", "I held my breath in the lift and got stuck."],
  cobra:["I bought a scarf. It is all scarf.", "I am only hissing the tune."],
  elephant:["I remember everyone's birthday. Everyone's.", "I sneezed. Sorry about the window."],
  snail:["I live at work. I also live at home.", "Somebody passed me on the stairs. A plant, I think."],
  spitllama:["I only spit when I am excited. I am often excited.", "My hair took no time at all."],
  porcupine:["I lost a needle in the carrots. Chew slowly.", "I popped the birthday balloon. Again."],
  redsquirrel:["I hid 300 nuts and remember four of them.", "Is anyone using that acorn?"],
  archerfish:["I watered the plants from across the room.", "I got the bug. And the lamp."],
  squid:["I wrote a letter. I am the pen.", "Oops. Ink."],
  penguin:["I waddled 40 floors in my dreams.", "I brought you a pebble. It is a very good pebble."],
  otter:["I have a favorite rock. Want to meet it?", "I held hands with my roommate so we would not float off."],
  goldfish:["What a nice castle. What a nice castle!", "I had something to tell you. It is gone now."],
  dolphin:["I did a flip. Nobody was looking. I did it again.", "I know a joke, but it is very high-pitched."],
  songbird:["I have a song stuck in my head. I put it there.", "La la la. That one is about soup."],
  peacock:["I am not showing off. This is my resting tail.", "I took one look in the mirror. It took an hour."],
  toucan:["My nose got here before I did.", "I can taste all the colors on my beak."],
  falcon:["I arrived before I left.", "I spotted a crumb from three floors up."],
  jellyfish:["I went with the flow. The flow went to the lift.", "No bones, no worries."],
  eel:["I shook hands with the new worker. Oops.", "I fixed the light. I was the light."],
  bat:["I read the sign upside down. It makes more sense.", "Good evening. Is it still evening?"],
  goldeagle:["The view from here is acceptable.", "The boss and I are cousins. We do not discuss it."],
  orca:["I took a bath and now the hall has a bath.", "I am wearing black and white. It goes with everything."],
  mrfreeze:["Is it hot in here, or is it everyone but me?", "I left my snack out and it is still frozen."],
  parrot:["Is it hot in here? Is it hot in here?", "I never repeat gossip. I never repeat gossip."],
  chameleon:["I have been in this room for an hour. Nobody noticed.", "I tried plaid today. I need to lie down."],
  octopus:["I gave eight high fives. It was one person.", "I would help, but my hands are full. Six of them."],
  glassfrog:["You can see what I had for lunch. It was good.", "I have nothing to hide. Really."],
  luckycat:["I waved at everyone today. Everyone.", "Found a coin. Then another. It just happens."],
  hermit:["I moved house this morning. Same address.", "Knock before you lift my roof."],
  cat:["I pushed a cup off the table. It had to be done.", "I sat on the plans. They are my plans now."],
  badger:["My tunnel has a hallway now. And a guest room.", "I do not hold grudges. I bury them."],
  shrew:["I ate my weight in seeds. It took nine minutes.", "This is not a pinecone. This is my coat."],
  flyingsquirrel:["Stairs are for animals without a plan.", "I jumped off the roof again. For work."],
  redpanda:["I stand up tall when I am scared. It is very scary.", "I was a panda before it was popular."],
  partridge:["I yelled good morning at everyone. Twice.", "I walk everywhere. Yes, I have wings. No, I do not want to talk about it."],
  myna:["I do a perfect doorbell. Nobody trusts the door anymore.", "I can do your voice. You will not like it."],
  pangolin:["I rolled into a ball at the meeting. It went better after that.", "My coat is all buttons."],
  muntjac:["I bark, but I am a deer. Please do not make it weird.", "Someone stepped on a twig in 2019. I still think about it."],
  bamboorat:["I chewed one table leg. The table is shorter now, that is all.", "Bamboo for lunch. Bamboo for the lunchbox, too."],
  civet:["I only come out at night. The rent is cheaper.", "People ask about my coffee. I change the subject."],
  oilbird:["I click in the dark to find the fridge.", "I live in a cave, but a nice one."],
  cavegecko:["I have been on the ceiling this whole time.", "I licked my own eye today. No big deal."],
  crystalbat:["I sparkle. It is not a choice.", "My echo has a better voice than I do."],
  glowbeetle:["I am my own night light.", "I tried to turn off my light. It is my back."],
  cloudfinch:["I flew through a cloud. It was mostly wet.", "My nest has a view of another nest."],
  bullfrog:["I have one song. It is one note. It is a hit.", "I skipped leg day once. Never again."],
  mudskipper:["I am a fish who walks. Ask me anything.", "Bath time is mud time."],
  heron:["I stood on one leg all day. The other one had a day off.", "I am not staring. I am fishing."],
  catfish:["I am not a cat. Stop throwing yarn.", "My whiskers say it will rain. My whiskers are under water."],
  flyingfish:["I left the water for one second and missed everything.", "I have been called a show-off by a regular fish."],
  seaurchin:["Free hugs. Nobody? Okay.", "I am all points and no arguments."],
  combjelly:["I bring my own disco.", "I do not have a brain, and I still got the job."],
  morayeel:["I only wanted to say hello from my hole. Everyone screamed.", "My mouth is always open. It is how I breathe. Relax."],
  barreleye:["My head is see-through. I still lost my glasses.", "I look up a lot. It is a lifestyle."],
  vampiresquid:["I am neither a vampire nor a squid. I kept the name for parties.", "The cape is attached."],
  pinemarten:["I took the tree instead of the stairs.", "I hid a snack for winter. I found it by lunch."],
  wolverine:["I moved the sofa by myself. Nobody asked me to.", "I am small, but my opinions are not."],
  capercaillie:["I practiced my big walk all morning.", "My tail opens like a fan. I am my own biggest fan."],
  lynx:["My ears have hats.", "I heard you open the snacks from two floors away."],
  lemming:["The cliff story is not true. Please stop asking.", "I follow the crowd. Today the crowd went to lunch."],
  snowshoehare:["I wore the white coat too early. It is still fall.", "My feet are the shoes."],
  emperorpenguin:["I have been holding this egg since Tuesday. It is a potato.", "Bow if you like. I cannot bend."],
  walruspup:["My teeth came in! Both of them!", "I took a nap on somebody. They were very comfy."],
  weddellseal:["I am not lazy. I am streamlined.", "I woke up, rolled over, and called it exercise."],
  krill:["I am very small, but there are a lot of us.", "Whales make me nervous. No reason."],
  narwhal:["Yes, it is real. Yes, you may touch it once.", "I popped every balloon at the party. I am so sorry."],
  arcticfox:["I dove head first into the snow. The snow was a pillow.", "You did not see me. That is the coat working."],
  snowpetrel:["I am the same color as my house. I keep losing it.", "Cold? I had not noticed."],
  pika:["I collected flowers all day. It is hay now. I love it.", "I squeaked at a mountain. It squeaked back."],
  ibex:["I ate lunch on the side of the building.", "There is no wall. There is only a steep floor."],
  alpinechough:["I found the highest spot in the tower. It is mine.", "I followed a hiker for three hours. Good sandwiches."],
  snowleopard:["I use my tail as a scarf. And a pillow. And a friend.", "I was behind you the whole time. Nice hat."],
  yak:["I had one haircut in my life. I did not care for it.", "I am mostly blanket."],
  condor:["I have not flapped since breakfast.", "From up here you all look like snacks. I mean friends."],
  cloudmanta:["I am looking for the sea. Somebody left it down there.", "I flew past the window. You waved. That was nice."],
  roadrunner:["I was early. I am always early. Hurry up.", "Beep? Who says beep? I have never said beep."],
  warthog:["I think I look great.", "I walk backward into my room. It is safer that way."],
  jackal:["I laughed at my own joke for an hour. It was that good.", "I share my food. After I am done."],
  komodo:["I am technically a dragon. It is in the name.", "I smell with my tongue. This is how I know about your lunch."],
  gilamonster:["Monster is my last name. Gila is fine.", "I eat five times a year. Today is the day."],
  honeybadger:["I was told not to. I did.", "The bees and I have an understanding. They sting me, and I eat."],
  magmatoad:["I sat on the bread. It is toast now.", "Is anyone else warm? No? Just me?"],
  embersalamander:["I nap in the oven. Check before you preheat.", "I sneezed and lit the candles. You are welcome."],
  ashpanther:["I left paw prints on everything. It is my brand.", "I am very hard to see and very easy to smell."],
  vulture:["Are you going to finish that?", "I am not circling you. I am circling near you."],
  giraffe:["I read the upstairs neighbor’s newspaper.", "I need the ceiling to be a little higher. Everywhere."]
};
// everything this animal might say right now: [things it wants or notices], [things it would say any day]
function thoughts(S,a){
  const i=roomOf(S,a.id),r=i>=0&&S.rooms[i],mate=r&&crew(S,i).find(o=>o!==a),D=ROOMS[a.dream].name,want=[],any=QUIPS[a.sp].slice();
  const free=S.rooms.some(o=>ready(o)&&o.type===a.dream&&o.w.length<2),exists=has(S,a.dream),best=Object.keys(a.sk).sort((x,y)=>a.sk[y]-a.sk[x])[0];
  if(!r)want.push(free?'Is there a spot free in the '+D+'? Asking for me.':exists?'I keep dreaming about the '+D+'.':'Someone should build a '+D+'. Just saying.');
  else{
    const here=roomName(r).replace(/^the /i,'');
    if(tired(a))return[['Five more minutes...','Is it nap o’clock yet?','I am just resting my eyes. Pet me if it is urgent.'],[]];
    if(r.type===a.dream)any.push('I get paid for this? I would do it for free.','The '+here+' is everything I dreamed of.');
    else want.push(exists?'The '+here+' is nice. The '+D+' is nicer.':'One day there will be a '+D+' here, and I will be ready.');
    if(a.sk[ROOMS[r.type].skill]<2)want.push('I have no idea what I am doing, and it shows.','I am better at '+SKILLS[best].toLowerCase()+', you know.');
    if(a.trait==='loner')mate?want.push(mate.name+' breathes so loudly.','I do my best work alone.'):any.push('Nobody here but me. Perfect.');
    if(a.trait==='social')mate?any.push(mate.name+' and I have a secret handshake now.'):want.push('It is quiet in here. Too quiet.');
    if(a.trait==='messy'&&mate)want.push(mate.name+' says I am messy. I say creative.');
    if(mate&&mate.trait==='messy')want.push('I found '+mate.name+'’s lunch in my hat.');
    if(r.type==='garden'&&nextDoor(S,i,'dig'))want.push('Who keeps digging up my carrots?');
    if(r.type==='stage'&&nextDoor(S,i,'shop'))want.push('I cannot hear myself sing over all that hammering.');
    if(nextDoor(S,i,'stage')&&r.type!=='stage')any.push('I love the music next door.');
    if(inSpot(S,i))any.push('Best spot in the building.');else want.push('This room would be happier '+ROOMS[r.type].spot+'.');
    const f=ROOMS[r.type].makes;if(f&&f!=='pie'&&(S.food[f]||0)>=capOf(S,f))want.push('The '+FOODS[f].toLowerCase()+' shelf is full. Can somebody cook something?');
  }
  if(a.trait==='lucky')any.push('I found a coin in my shoe. I do not wear shoes.');if(a.trait==='cuddly')any.push('I could use a cuddle. No reason.');if(a.trait==='lively')any.push('I ran up the stairs. Twice. For fun.');
  if(S.phase==='eagle'){const l=orderLeft(S);want.push('There is a '+bossAt(S.bosses).name+' on the roof. Is nobody else worried?');if(l.length)want.push('The boss wants '+RECIPES[l[0]].name.toLowerCase()+'. I would share mine, but no.')}
  const dish=BOOK.find(k=>RECIPES[k].loves.includes(a.sp));if(dish)any.push('I would go anywhere for '+RECIPES[dish].name.toLowerCase()+'.');
  if(S.bosses)any.push('The '+bossAt(S.bosses-1).name+' waved at me in the lift.');
  return[want,any];
}
function think(S,a){const[w,y]=thoughts(S,a);return pick(w.length&&(!y.length||Math.random()<.45)?w:y)}

// ---------- PawBook: what the tower is posting about ----------
const FEED_MAX=40;
const BOSS_POSTS={
  eagle:['I can see your house from here. It needs a new roof.','Somebody saluted me in the lift. I liked it.'],
  redbeaver:['Who built this staircase? I have notes. I have so many notes.','Hard hats are not a fashion choice. They are also a fashion choice.'],
  giantpanda:['Fell off the sofa. Stayed on the floor. It is nice down here.','Day 9 of eating bamboo. Going well.'],
  gator:['Smiled at a guest. They left very quickly. Was it something I said?','I am not lurking. This is how I relax.'],
  alleyraccoon:['Found a perfectly good sandwich. Do not ask where.','One of you threw out a lamp. It is my lamp now.'],
  queenbee:['Bow. Or do not. But I will remember.','My schedule is full until spring. Buzz off, with love.'],
  octopus:['Knitted eight mittens. Finally, one full set.','I hugged the whole third floor at once.'],
  wolfalpha:['Full moon tonight. Rehearsal at nine. Bring your own howl.','I am the leader of the pack. The pack is me and a very brave snail.'],
  polarbear:['Turned the heating off. You are all welcome.','Someone wrote my name on a snowball. I have kept it in the freezer.'],
  lion:['I napped for 19 hours. A personal worst.','Do not turn your back on me. I will only follow you to the kitchen.'],
  ironram:['The door said push. So I did. I will pay for the door.','Head feels great. Wall does not.'],
};
const REVIEWS=['Would hop in again.','Came for the snack, stayed for the lift music.','Nobody tried to sell me anything. Suspicious, but nice.','The staff has fur. I respect that.','I got lost and it was the best part.','One star off, because I had to leave.','My kids will not stop talking about it.','I licked the wall. Nobody minded.','Very clean. I left some mud to help.','I cried a little. In a good way.'];
const REPLIES=['Same.','This made my day.','Is there pie?','So proud of you.','Who is posting this late?','I have so many questions.','Delete this.','Can confirm, I was the wall.','Ha!','Tell me more at lunch.','I read this out loud to everyone.','First!','You are my favorite.','Wait, we have a lift?'];
const animalBy=a=>({a:a.id,n:a.name,sp:a.sp}),anyone=(S,not)=>{const L=S.animals.filter(a=>!not.includes(a.id));return L.length?pick(L):null};
// the everyday ones. {me} is their room, {job} what they do, {mate} a roommate, {near} somebody else in the tower, {boss} a boss who moved in
const CHAT={
  work:['Day 3 in the {me}. I have become part of the {me}.','My job interview was one question. The question was "can you start now?"','Employee of the month again. It is only me and a chair in there, but still.','If anyone asks, I was in the {me} all day.','I put "{me}" on my business card. I do not have a business card. I have a leaf.','Took my lunch break at 9. Took it again at 10.','A guest asked me for directions. We are both lost now.','I love my job. I love my job. The boss is standing behind me. I love my job.','Work is going great. Please ignore the smoke.','They gave me a name tag. It says "hello". So now everyone calls me Hello.'],
  misfit:['They put me in the {me}. I wanted the {dream}. I am being very brave about it.','Day 40 in the {me}. Still practicing for the {dream} in the mirror.','Does anyone want to trade? I have the {me}. I am looking for the {dream}. And maybe a sandwich.'],
  mate:['{mate} snores in two languages.','{mate} labeled everything in our room. I am labeled "do not touch".','Me and {mate} are not talking. We are humming.','{mate} said "make yourself at home". So I ate {mate}’s cereal.'],
  borrow:['Can anybody lend me some {food}? I will give it back. I will not give it back.','{near}, do you still have my ladder?','Whoever borrowed my good spoon: I know. The spoon told me.','Looking for a cup of sugar, an egg, and somebody to bake the cake.','Free to a good home: one sock. Slightly chewed.'],
  tower:['Whoever keeps riding the lift for fun: it was me.','The {boss} sneezed and my picture fell off the wall.','Somebody upstairs is bowling. Or it is the {boss}. Either way, good score.','I pressed every button in the lift. Best day of my life.','To whoever sings in the stairwell: the second verse needs work.','I can see the clouds from my window. One of them looks like a pie.','The lift stopped between floors, so we made friends. We still meet on Tuesdays.'],
  odd:['Does a bubble know when it is round enough?','I tried yoga. I am stuck. Please send {near}.','If I sit in the box, I own the box. That is the law.','I was going to clean my room, but then I found a very interesting stick.','Today I am going to be on time. Correction: tomorrow.','Is it still breakfast if you never stopped eating?','I waved at someone who was waving at somebody else. I live in the garden now.','My horoscope said "snack". It always says snack. I write it myself.'],
};
const RIDDLES=[['What do you call a bear with no job?','Asleep.'],['Why did the chicken take the lift?','To get to the other slide.'],['What has four legs and flies?','A picnic table. I have seen it.'],['What do you get if you cross a snail and a hedgehog?','A very slow hairbrush.'],['Why do bees hum?','They forgot the words.'],['What is orange and sounds like a parrot?','A carrot.'],['Why was the baker so tired?','He kneaded a break.'],['What do penguins wear on their heads?','Ice caps.'],['Where do sheep get a haircut?','At the baa-baa shop.'],['What did the lift say to the stairs?','I think I am coming down with something.']];
const RIDDLE_RE=['I give up.','Is it me?','Please, not again.','Forty-two?','I know this one! No, I do not.'];
const GIFTS=['Found {c} coins behind the oven. Leaving them here for you.','Rent is due, so here is {c} coins. Also a drawing of you.','I sold my first painting! Half is yours: {c} coins.','A guest tipped me {c} coins for doing nothing. You taught me that. Take it.'];
function chat(S,at){
  const a=pick(S.animals),i=roomOf(S,a.id),r=i>=0&&S.rooms[i],mate=r&&crew(S,i).find(o=>o!==a),near=anyone(S,[a.id,mate&&mate.id]),q=Math.random(),by=animalBy(a),plain=t=>t.replace(/^the /i,'');
  if(q<.09){const c=Math.round((15+S.rate*12)/5)*5,p=post(S,by,pick(GIFTS).replace('{c}',c.toLocaleString('en-US')),at);p.gift=c;return p}
  if(q<.2&&near){const[t,x]=pick(RIDDLES),p=post(S,by,t,at);p.re=[{...animalBy(near),t:pick(RIDDLE_RE)},{...by,t:x}];return p}
  const can=['odd','borrow','tower'];if(r)can.push('work','work');if(r&&r.type!==a.dream)can.push('misfit');if(mate)can.push('mate','mate');
  const boss=S.bosses&&bossAt(Math.floor(Math.random()*S.bosses)).name,L=CHAT[pick(can)].filter(t=>(near||!t.includes('{near}'))&&(boss||!t.includes('{boss}'))&&!(S.feed||[]).slice(0,20).some(p=>p.key===t));if(!L.length)return null;
  const t=pick(L),p=post(S,by,t.replace(/\{(\w+)\}/g,(_,k)=>({me:r&&plain(roomName(r)),dream:ROOMS[a.dream].name,mate:mate&&mate.name,near:near&&near.name,boss,food:FOODS[pick([...known(S)])].toLowerCase()})[k]),at);return p;
}
function takeGift(S,id){const p=(S.feed||[]).find(o=>o.id===id);if(!p||!p.gift)return'';const c=p.gift;S.coins+=c;p.gift=0;return c}
function post(S,by,text,at){
  const p={id:S.id++,by,text,at:at||Date.now(),likes:1+Math.floor(Math.random()*(4+S.animals.length/2)),re:[]};
  // anybody mentioned by name gets to answer
  const named=S.animals.find(a=>a.id!==by.a&&text.includes(a.name)&&a.name.length>2);
  if(named)p.re.push({...animalBy(named),t:pick(['I can see this, you know.','We talked about this.','Hey! That is me!'])});
  else if(Math.random()<.55){const o=anyone(S,[by.a]);if(o)p.re.push({...animalBy(o),t:pick(REPLIES)})}
  if(p.re.length&&by.a&&Math.random()<.3)p.re.push({...by,t:pick(['Thank you!','No comment.','I stand by it.','You had to be there.'])});
  S.feed=[p,...(S.feed||[])].sort((x,y)=>y.at-x.at).slice(0,FEED_MAX);S.unread=Math.min(FEED_MAX,(S.unread||0)+1);return p;
}
function smallTalk(S,at){ // a post about nothing much
  if(!S.animals.length)return null;const q=Math.random(),rooms=S.rooms.filter(r=>ready(r)&&r.w.length);
  if(q<.18&&S.bosses){const b=bossAt(Math.floor(Math.random()*S.bosses));return post(S,{boss:b.id,n:b.name},pick(BOSS_POSTS[b.id]),at)}
  if(q<.36&&S.regulars.length&&rooms.length){const k=pick(S.regulars);return post(S,{kind:k,n:GUESTS[k].name},'Visited the '+roomName(pick(rooms)).replace(/^the /i,'')+'. '+pick(['★★★★★','★★★★★','★★★★'])+' '+pick(REVIEWS),at)}
  if(q<.8){const p=chat(S,at);if(p)return p}
  const recent=(S.feed||[]).slice(0,12).map(p=>p.text);for(let k=0;k<6;k++){const a=pick(S.animals),t=think(S,a);if(!recent.includes(t))return post(S,animalBy(a),t,at)}return null;
}
// news: somebody posts about what just happened
function newsPost(S,e){
  const a=e.a,crewOf=i=>{const c=crew(S,i);return c.length?animalBy(pick(c)):null},any=()=>{const o=anyone(S,[]);return o&&animalBy(o)};let by,t;
  switch(e.type){
    case'welcome':by=animalBy(a);t=pick(['First day! Where do I put my bag?','Hello everyone! I followed a smell and now I live here.','New home, new me. Same snacks.']);break;
    case'dream':by=animalBy(a);t='I GOT THE JOB! You are looking at the newest member of the '+roomName(S.rooms[e.i]).replace(/^the /i,'')+' team.';break;
    case'cooked':if(!e.first)return null;by=any();t=pick(['Today I tried '+low1(RECIPES[e.k].name)+'. I have forgotten all other food.','Has everybody tried the '+low1(RECIPES[e.k].name)+'? There is none left. Sorry.']);break;
    case'built':by=any();t='The '+ROOMS[S.rooms[e.i].type].name+' is open! I was first in line. The line was me.';break;
    case'up':by=crewOf(e.i);t=pick(['Our room got bigger. My desk did not.','Level '+S.rooms[e.i].lv+'! We have a second window now. It looks at the first window.']);break;
    case'eagle':by=any();t='DO NOT PANIC but there is a '+bossAt(S.bosses).name+' on the roof.';break;
    case'done':{const b=bossAt(e.n);by={boss:b.id,n:b.name};t='I came for lunch and I am never leaving. Hello, neighbors.';break}
    case'home':by={a:a.id,n:a.name,sp:a.sp};t='My new family has a garden and a very slow dog. I miss you all. Come visit!';break;
    case'ride':if(Math.random()<.6)return null;if(e.who==='critic')return post(S,{kind:e.kind,n:'Food Critic'},(e.note==='good'?'★★★★★ ':'★★★ ')+roomName(S.rooms[e.i])+'. '+(e.note==='good'?'The staff was born for this.':'The room was fine. The staff was guessing.'));by=e.rider?animalBy(e.rider):{kind:e.kind,n:GUESTS[e.kind].name};t=e.how==='spot'?'Smoothest lift ride of my life. I did not even spill my soup.':'I rode the lift! We stopped a little early, but so do I.';break;
    case'soldout':if(Math.random()<.93)return null;by=any();t='Bad news, everyone. We are out of '+FOODS[e.f].toLowerCase()+'.';break;
    case'gold':by=any();t='A golden guest shook my hand and now my hand is a bit shiny.';break;
    case'named':by=animalBy(a);t='It is '+a.name+' now. Please update your books.';break;
  }
  return by?post(S,by,t):null;
}
const low1=t=>t.charAt(0).toLowerCase()+t.slice(1);
// what you missed while the game was closed
function catchUp(S,secs){const n=Math.min(6,Math.floor(secs/1200)),now=Date.now();for(let k=n;k>0;k--)smallTalk(S,now-secs*1000*(k-.5)/n)}
function likePost(S,id){const p=(S.feed||[]).find(o=>o.id===id);if(!p||p.liked)return'';p.liked=1;p.likes++;love(S,1);return true}

// ---------- saves from the first version still load ----------
function upgradeSave(O){
  if(O.v===2){O.v=3;if(O.phase==='cook')O.meal={}}
  if(O.v===3){for(const a of[...(O.animals||[]),...(O.gate||[]).map(g=>g&&g.a),O.ride&&O.ride.a])if(a&&a.sk&&Object.hasOwn(SPECIES,a.sp)&&Object.hasOwn(ROOMS,a.dream))atLeast(a); // rare animals from before they were good workers
    O.book=O.book||{};O.lift=O.lift||{lv:0,op:0,own:0};O.riderIn=O.riderIn??45;O.ride=O.ride||null;if(O.ride)O.ride.dir=0;const g=O.guide;O.guide=g&&Number.isInteger(g.n)&&g.n>=0&&g.seen&&typeof g.seen==='object'&&!Array.isArray(g.seen)?g:{n:0,seen:{},off:O.animals&&O.animals.length?1:0};return O}if(O.v!==1)return null;
  const map={piper:'oven',dex:'dig',chicken:'coop',beaver:'shop',hive:'hive',elephant:'garden',songbird:'stage',parrot:'copy'},rec={dex:'platter',chicken:'eggs',beaver:'twists',hive:'buns',elephant:'cake',songbird:'crackers',parrot:'tart'};
  const S=newGame();S.rooms[6]={};S.coins=O.coins;S.hearts=S.love=O.hearts;S.time=O.time;S.fed=O.fed;S.regulars=O.regulars||[];S.food.pie=Math.min(PIE_CAP,Math.floor(O.food));if(O.phase==='done'){S.bosses=1;S.loveAt=S.love;S.rooms.push(...lots())}
  const add=(w,i)=>{const a=born(S,w,1);S.animals.push(a);S.met[w]=1;if(rec[w])S.made[rec[w]]=1;if(i>=0){S.rooms[i]={type:map[w],lv:O.rooms[i].lv||1,w:[a.id],p:0,n:0};S.dreamt[a.id]=1}};
  O.rooms.forEach((r,i)=>{if(r.who)add(r.who,i)});if(O.placing)add(O.placing,-1);
  if(!S.rooms.some(r=>r.type==='oven')){const e=S.rooms.findIndex((r,i)=>i>5&&!r.type);S.rooms[e<0?S.rooms.findIndex(r=>!r.type):e]={type:'oven',lv:1,w:[],p:0,n:0}}
  let paid=O.rooms.filter(r=>r.built&&!r.who).length-(O.rooms.some(r=>r.who==='piper')?0:1);if(paid>0)S.coins+=paid*100; // rooms that stood empty are paid back
  if(S.animals.length)S.guide.off=1;
  return S;
}
// ---------- save codes: a pasted code is not trusted until every part of it makes sense ----------
function checkSave(O){
  try{
    let S=JSON.parse(JSON.stringify(O));if(!S||typeof S!=='object')return null;S=upgradeSave(S);if(!S)return null;
    const own=(T,k)=>typeof k==='string'&&Object.hasOwn(T,k),num=v=>typeof v==='number'&&isFinite(v),need=c=>{if(!c)throw 0},list=(v,max)=>need(Array.isArray(v)&&v.length<=max);
    // free text is only allowed in names and posts, which are always shown as plain text
    const walk=(v,k)=>{if(typeof v==='string')need(k==='text'||k==='name'||k==='n'||k==='t'?v.length<=200:/^[\w -]{0,40}$/.test(v));else if(typeof v==='number')need(isFinite(v));else if(v&&typeof v==='object')for(const q of Object.keys(v)){need(/^[\w]{1,30}$/.test(q)&&q!=='__proto__');walk(v[q],q)}};walk(S,'');
    for(const k of['coins','hearts','love','time','bosses','loveAt','guestIn','visitIn','nextIn','id','fed','cooked'])need(num(S[k]));need(S.coins>=0&&S.hearts>=0&&S.id>0&&Number.isInteger(S.bosses)&&S.bosses>=0&&S.bosses<=500);
    for(const k of['food','dishes','made','met','bossPet','dreamt','spots','decor','wear'])need(S[k]&&typeof S[k]==='object'&&!Array.isArray(S[k]));
    for(const[k,T]of[['food',FOODS],['dishes',RECIPES],['made',RECIPES],['met',SPECIES],['decor',DECOR]])for(const q in S[k])need((k==='food'&&q==='pie'||own(T,q))&&num(S[k][q])&&S[k][q]>=0);
    const fine=a=>{need(a&&num(a.id)&&own(SPECIES,a.sp)&&own(ROOMS,a.dream)&&own(TRAITS,a.trait)&&num(a.energy)&&typeof a.name==='string'&&a.sk);for(const k in SKILLS)need(num(a.sk[k]));a.name=tidy(a.name)||SPECIES[a.sp][0]};
    list(S.animals,2000);S.animals.forEach(fine);const ids=new Set(S.animals.map(a=>a.id));need(ids.size===S.animals.length);
    list(S.rooms,5000);need(S.rooms.length===8*(S.bosses+1));const placed=new Set();
    for(const o of S.rooms){need(o&&typeof o==='object');if(!o.type)continue;need(own(ROOMS,o.type)&&Number.isInteger(o.lv)&&o.lv>0&&o.lv<=20&&num(o.p)&&num(o.n));list(o.w,10);for(const id of o.w){need(ids.has(id)&&!placed.has(id));placed.add(id)}if(o.name!=null)o.name=tidy(o.name)}
    need(['play','cook','eagle','feast'].includes(S.phase)&&(S.phase!=='cook'||S.meal&&typeof S.meal==='object')&&(S.phase!=='feast'||num(S.feast)));
    need(S.placing==null||ids.has(S.placing));list(S.regulars,500);S.regulars.forEach(k=>need(own(GUESTS,k)));
    list(S.gate,50);for(const g of S.gate){need(g&&num(g.id)&&num(g.t)&&(g.a?1:own(GUESTS,g.kind))&&(g.want==null||own(RECIPES,g.want)));if(g.a)fine(g.a)}
    list(S.coming,50);for(const c of S.coming)need(own(SPECIES,c.sp)&&num(c.s)&&(c.k==null||own(RECIPES,c.k)));need(!S.cooking||own(RECIPES,S.cooking.k)&&num(S.cooking.s)&&num(S.cooking.of));
    S.ride=null;need(num(S.riderIn)&&S.lift&&Number.isInteger(S.lift.lv)&&LIFT.v[S.lift.lv]);need(S.book&&typeof S.book==='object');for(const q in S.book)need(PAGES.some(p=>p.id===q));
    S.visitors=[];S.drops=[]; // passers-by and loose coins do not travel
    if(S.feed!=null){list(S.feed,FEED_MAX);const who=b=>need(b&&typeof b.n==='string'&&(b.boss?BOSSES.some(q=>q.id===b.boss):b.kind?own(GUESTS,b.kind):own(SPECIES,b.sp)));for(const q of S.feed){need(num(q.id)&&num(q.at)&&num(q.likes)&&typeof q.text==='string');who(q.by);list(q.re,5);q.re.forEach(w=>{who(w);need(typeof w.t==='string')})}}
    S.unread=num(S.unread)?S.unread:0;
    const T=JSON.parse(JSON.stringify(S)),held=event.length;for(let k=0;k<40;k++)tick(T,.05);event.length=held; // and it has to run
    return S;
  }catch(e){return null}
}
const sum=t=>{let h=2166136261;for(let i=0;i<t.length;i++)h=Math.imul(h^t.charCodeAt(i),16777619);return(h>>>0).toString(36)};
const b64=u=>{let t='';for(let i=0;i<u.length;i+=8192)t+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(t)};
const unb64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
const CODE_MAX=6e6;
async function squash(u,Kind,how){const rd=new Blob([u]).stream().pipeThrough(new Kind(how)).getReader(),L=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;n+=value.length;if(n>CODE_MAX){rd.cancel();throw 0}L.push(value)}const o=new Uint8Array(n);let i=0;for(const c of L){o.set(c,i);i+=c.length}return o}
// RT1z = squeezed, RT1p = plain, for browsers that cannot squeeze
async function packSave(S,at){const u=new TextEncoder().encode(JSON.stringify({S:{...S,visitors:[],drops:[],ride:null},at}));let k='p',o=u;if(typeof CompressionStream!=='undefined')try{o=await squash(u,CompressionStream,'deflate-raw');k='z'}catch(e){}const t=b64(o);return'RT1'+k+'.'+sum(t)+'.'+t}
async function openSave(code,now){
  const t=String(code).replace(/\s+/g,''),m=/^RT1([zp])\.([0-9a-z]+)\.([A-Za-z0-9+/=]+)$/.exec(t);if(!t)return'Paste a save code first.';if(!m)return/^RT\d/.test(t)?'That code is cut off or changed. Copy it again, all of it.':'That is not a Rescue Tycoon save code.';
  if(m[3].length>CODE_MAX||sum(m[3])!==m[2])return'Part of that code is missing. Copy it again, all of it.';
  try{let u=unb64(m[3]);if(m[1]==='z'){if(typeof DecompressionStream==='undefined')return'This browser is too old to read that code. Update it and try again.';u=await squash(u,DecompressionStream,'deflate-raw')}const d=JSON.parse(new TextDecoder().decode(u)),S=checkSave(d.S);if(S&&isFinite(d.at)&&d.at>0)return{S,at:Math.min(d.at,now)}}catch(e){}
  return'That code does not hold a tower this game can read.';
}
if(typeof module!=='undefined')module.exports={gradeOf,GRADE,WAITING,waitLine,GUIDE,TIPS,guideNow,LIKES,KEEP,LIFT,floorH,newRide,liftTick,board,noRide,deliver,liftUp,hireOperator,PAGES,inBook,pageCount,pageGift,pagesDue,claimPage,takeGift,CHAT,RIDDLES,checkSave,packSave,openSave,sum,FOODS,ROOMS,TYPES,SPECIES,TRAITS,SKILLS,RECIPES,BOOK,GUESTS,DECOR,WEAR_COST,BOSSES,newGame,tick,feed,assign,rest,exchange,rehome,build,upgrade,swap,pet,petBoss,hurry,grab,cook,stir,setOut,startMeal,buyDecor,wear,missing,canLearn,known,unbuilt,buildCost,upCost,jobAt,bonuses,speed,fit,born,crew,inSpot,addDish,awayPay,goal,event,slotOf,ready,openSpot,upgradeSave,orderLeft,byId,roomOf,capOf,perk,bossOrder,mealPies,dishCycles,heartsNeeded,heartsHere,placeName,bossAt,unlocked,newRoom,remodel,remodelCost,EARLY,couldBe,within,lacking,site,spent,goldTap,PACE,post,smallTalk,newsPost,catchUp,likePost,BOSS_POSTS,FEED_MAX,NAME_MAX,QUIPS,roomName,renameAnimal,renameRoom,thoughts,think,has,buildTime,upTime,cookTime};
