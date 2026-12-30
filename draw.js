// Everything on the canvas. Sizes are in game pixels; the canvas is scaled up by a whole number so pixels stay square.
const cv=document.getElementById('g'),c=cv.getContext('2d');
let W=187,H=250,Z=1,LAY=null,blink=0;
const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
const FACE='"Press Start 2P",ui-monospace,monospace';
function txt(s,x,y,col,al,edge){c.font='8px '+FACE;c.textAlign=al||'left';c.textBaseline='top';if(edge){c.fillStyle=edge;for(const[a,b]of[[-1,0],[1,0],[0,-1],[0,1]])c.fillText(s,x+a,y+b)}c.fillStyle=col;c.fillText(s,x,y)}

function layout(cssW,cssH,dpr){
  const pw=Math.round(cssW*dpr),ph=Math.round(cssH*dpr);
  Z=Math.max(1,Math.floor(Math.min(pw/172,ph/242)));W=Math.ceil(pw/Z);H=Math.ceil(ph/Z);
  cv.width=W*Z;cv.height=H*Z;cv.style.width=cv.width/dpr+'px';cv.style.height=cv.height/dpr+'px';scenery=null;
  const bw=Math.min(W-8,236),roomW=Math.floor((bw-18-9)/2),bw2=roomW*2+27,x=Math.round((W-bw2)/2),ground=H-10,fh=36,top=ground-31-fh*4;
  LAY={x,bw:bw2,roomW,ground,fh,top,shaft:x+roomW*2+9,rooms:Array.from({length:8},(_,i)=>({x:x+3+(i%2)*(roomW+3),y:top+Math.floor(i/2)*fh,w:roomW,h:fh-4}))};
}
// ---------- sprites ----------
function rows(b,r,p,x,y,s,flip,over){const n=r[0].length;
  r.forEach((row,j)=>{for(let i=0;i<n;){let m=i+1;while(m<n&&row[m]===row[i])m++;if(row[i]!=='.'){b.fillStyle=over||p[row[i]];b.fillRect(x+(flip?n-m:i)*s,y+j*s,(m-i)*s,s)}i=m}})}
const sprite=(id,x,y,flip)=>rows(c,SPR[id].r,SPR[id].p,Math.round(x),Math.round(y),1,flip);
function iconCanvas(el,who,kind){const b=el.getContext('2d');el.width=el.height=who?16:20;b.clearRect(0,0,20,20);
  if(who)rows(b,SPR[who+'_icon'].r,SPR[who+'_icon'].p,0,0,1);else{const S0=c.canvas;wild(kind,kind==='bear'?1:5,18,false,0,b)}}
// the wild animals are Legend of Manda's own block drawings. They face left; flip turns them right
function wild(kind,x,y,flip,t,ctx){
  const D='#14111f',g=ctx||c,w={bunny:10,turtle:14,squirrel:8,llama:10,bird:10,boar:14,skunk:13,bear:18,mole:8}[kind];
  x=Math.round(x);y=Math.round(y);
  const b=(a,j,m,h,col)=>{g.fillStyle=col;g.fillRect(flip?x+w-a-m:x+a,y+j,m,h)};
  const step=t&&Math.floor(t*6)%2;if(step)y-=1;
  switch(kind){
    case'bunny':{const k='#f1ece2';b(0,-6,9,6,k);b(1,-10,2,4,k);b(4,-10,2,4,k);b(8,-5,2,2,'#fff');b(1,-5,1,1,D);break}
    case'turtle':{const k='#4f9a5a';b(3,-7,10,5,k);b(5,-9,6,2,k);b(0,-6,3,3,'#b6d77a');b(4,-2,2,2,'#b6d77a');b(10,-2,2,2,'#b6d77a');b(0,-6,1,1,D);break}
    case'squirrel':{const k='#d07a35';b(5,-10,3,8,'#f0a060');b(0,-6,6,6,k);b(-1,-8,4,3,k);b(-1,-7,1,1,D);break}
    case'llama':{const k='#e6d3a3';b(2,-7,8,4,k);b(2,-3,2,3,k);b(8,-3,2,3,k);b(1,-13,3,6,k);b(-1,-14,4,3,k);b(2,-16,1,2,k);b(0,-13,1,1,D);break}
    case'bird':{const k='#5b8cff';b(1,-5,8,4,k);b(0,-6,3,3,k);b(-2,-5,2,1,'#ffd84a');b(3,step?-8:-2,4,3,'#9fbaff');b(0,-6,1,1,D);break}
    case'boar':{const k='#9a6650';b(2,-9,12,7,k);b(3,-2,2,2,k);b(11,-2,2,2,k);b(0,-8,4,5,k);b(-1,-5,2,1,'#fff');b(1,-7,1,1,D);break}
    case'skunk':{const k='#4a4458';b(9,-11,4,8,k);b(10,-11,1,6,'#fff');b(1,-6,9,5,k);b(2,-7,8,1,'#fff');b(-1,-5,3,3,k);b(0,-4,1,1,D);break}
    case'bear':{const k='#7a4a2a';b(0,-14,18,14,k);b(1,-17,4,3,k);b(12,-17,4,3,k);b(-2,-9,4,4,'#c89a6a');b(2,-12,2,2,D);break}
    case'mole':b(0,-8,8,8,'#8a7a9a');b(-1,-5,2,2,'#ff9ab5');b(1,-2,2,2,'#e8d8c8');b(1,-7,1,1,D);break;
  }
}
function manda(x,y,flip){const b=(a,j,w,h,col)=>box(flip?x+8-a-w:x+a,y+j,w,h,col);
  b(-1,-16,3,10,'#6b3f22');b(0,-19,8,4,'#6b3f22');b(2,-15,6,4,'#f1c27d');b(6,-14,1,1,'#14111f');b(1,-11,7,6,'#5ee6c8');b(2,-5,2,5,'#2d2a4a');b(5,-5,2,5,'#2d2a4a')}
function eagle(pose,x,y,flip){const A=BOSS_ART.eagle,a=A.f[pose];rows(c,a.r,A.p,Math.round(x),Math.round(y-a.r.length),1,flip)}
const heart=(x,y,col)=>{x=Math.round(x);y=Math.round(y);box(x,y,2,2,col);box(x+3,y,2,2,col);box(x,y+1,5,2,col);box(x+1,y+3,3,1,col);box(x+2,y+4,1,1,col)};
const coin=(x,y)=>{x=Math.round(x);y=Math.round(y);box(x+1,y,3,5,'#ffd84a');box(x,y+1,5,3,'#ffd84a');box(x+2,y+1,1,3,'#b8860b')};
const pie=(x,y)=>{box(x+1,y-4,7,2,'#ffe0ac');box(x,y-2,9,2,'#c07c3c')};

// ---------- Hill Country, painted once per size ----------
let scenery=null;
function paintHills(){
  scenery=document.createElement('canvas');scenery.width=W;scenery.height=H;const g=scenery.getContext('2d'),K=HILL_COL,hold=H,dy=hold-226;
  const b=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y+dy,w,h)};
  for(let i=0;i<4;i++)b(0,i?20+i*22:-dy,W,hold,K.sky[i]);
  const sx=W-46;b(sx,16,14,14,K.sun);b(sx-2,19,18,8,K.sun);b(sx+3,13,8,20,K.sun);
  for(let i=0;i<6;i++){const x=i*96+(i%2)*30-20,y=26+(i*17)%34-Math.round(dy*.5);b(x,y,34,4,K.cloud);b(x+6,y-3,18,3,K.cloud);b(x+11,y-5,8,2,K.cloud)}
  for(const art of[hillFarArt,hillMidArt,hillNearArt])for(let o=0;o<W;o+=480)art((x,y,w,h,col)=>b(o+x,y,w,h+20,col),K);
  g.fillStyle='#24485a55';g.fillRect(0,0,W,H);
}
// ---------- rooms ----------
const PAINT={piper:'#6b3b2c',dex:'#4b3425',chicken:'#5f5b38',beaver:'#4e4030',hive:'#6e5424',elephant:'#2c5a3a',songbird:'#563f66',parrot:'#6b3838'};
function props(j,x,y,t,r,busy){ // furniture, standing on y, right side of the room starting at x
  const on=busy&&Math.floor(t*5)%2;
  if(j==='piper'){box(x,y-18,24,18,'#8a4a38');box(x+3,y-12,18,9,'#1c1410');box(x+4,y-5,16,2,'#ff8a3a');box(x+(on?7:9),y-8,7,3,'#ffcf4a');box(x+15,y-21,5,3,'#6e3628');if(busy){const k=t*.8%1;c.globalAlpha=1-k;box(x+16,Math.round(y-22-k*6),3,2,'#d8c8b8');c.globalAlpha=1}}
  if(j==='dex'){box(x-2,y-3,28,3,'#7a5230');box(x+3,y-7,18,4,'#7a5230');box(x+8,y-10,9,3,'#8c6238');box(x+9,y-15,8,2,'#fff4dc');box(x+8,y-16,2,4,'#fff4dc');box(x+16,y-16,2,4,'#fff4dc');if(on){box(x-5,y-7,2,2,'#8c6238');box(x-2,y-11,1,1,'#8c6238')}}
  if(j==='chicken'){box(x,y-4,24,4,'#b8944a');box(x+2,y-5,20,1,'#d8b868');for(let i=0;i<3;i++)box(x+3+i*7,y-9,4,5,'#fff8ea')}
  if(j==='beaver'){for(const[a,b]of[[0,0],[9,0],[18,0],[4,1],[13,1]]){box(x+a,y-7-b*7,8,7,'#a8713c');box(x+a+2,y-5-b*7,4,3,'#d8a868')}if(on)box(x-5,y-9,2,2,'#ffe08a')}
  if(j==='hive'){const n=r.jars||0;for(let i=0;i<6;i++){const a=x+(i%3)*8,b=y-(i>2?9:0);box(a,b-7,6,7,i<n?'#ffc428':'#8a7038');box(a,b-8,6,1,'#fff0b8');if(i<n)box(a+2,b-4,2,2,'#fff0b8')}box(x-1,y-9,24,1,'#3c2c14')}
  if(j==='elephant')for(let i=0;i<4;i++){const a=x+i*6;box(a+1,y-6,1,6,'#8fdc6a');box(a-1,y-4,5,1,'#6cc050');box(a,y-9,3,3,['#ff6a4a','#ffb03a'][i%2]);if(on)box(a,y-12,1,1,'#9fd8ff')}
  if(j==='songbird'){box(x-26,y-3,50,3,'#a8743a');box(x+4,y-13,2,10,'#d8c8a0');box(x+8,y-17,2,14,'#d8c8a0');box(x+12,y-11,2,8,'#d8c8a0');if(busy){const k=t%1.4;box(Math.round(x-6+k*5),Math.round(y-16-k*7),1,5,'#ffe08a');box(Math.round(x-8+k*5),Math.round(y-12-k*7),3,2,'#ffe08a')}}
  if(j==='parrot'){box(x+2,y-17,20,15,'#a8683a');box(x+4,y-15,16,11,'#cfe8f8');box(x+6+(on?2:0),y-12,5,2,'#fff')}
}
function drawRoom(S,i,ui){
  const q=LAY.rooms[i],r=S.rooms[i],fy=q.y+q.h,t=S.time+i*.37;
  if(!r.built){
    box(q.x,q.y,q.w,q.h,'#221c33');const col=r.work?'#c98d4a':'#6a5f94';
    for(let x=0;x<q.w;x+=8){box(q.x+x,q.y+1,4,1,col);box(q.x+x,fy-2,4,1,col)}
    if(r.work){const k=1-r.work.s/r.work.of;for(let a=6;a<q.w-4;a+=18)box(q.x+a,q.y+4,2,q.h-6,'#8a6238');box(q.x+3,q.y+14,q.w-6,2,'#a8743a');box(q.x+6,fy-9,q.w-12,4,'#120f24');box(q.x+6,fy-9,Math.round((q.w-12)*k),4,'#ffd84a')}
    else{txt('BUILD',q.x+q.w/2,q.y+7,'#d8ccff','center');const cost=String(ui.cost);coin(q.x+q.w/2-cost.length*4-5,q.y+19);txt(cost,q.x+q.w/2+4,q.y+18,S.coins>=ui.cost?'#ffd84a':'#9a8fc4','center')}
    if(ui.sel===i)frame(q,'#ffd84a');return}
  const j=r.who&&jobAt(S,i)||r.who,col=PAINT[r.who]||'#453a5c';
  box(q.x,q.y,q.w,q.h,col);c.fillStyle='rgba(0,0,0,.13)';for(let x=9;x<q.w;x+=12)c.fillRect(q.x+x,q.y,1,q.h);c.fillStyle='rgba(0,0,0,.22)';c.fillRect(q.x,q.y,q.w,10);
  if(!r.who){txt(S.placing?'HERE?':'EMPTY',q.x+q.w/2,q.y+13,S.placing&&Math.floor(blink*3)%2?'#ffd84a':'#b8a8dc','center');if(S.placing||ui.sel===i)frame(q,'#ffd84a');return}
  txt(ANIMALS[r.who].room,q.x+3,q.y+1,'#fff4dc');
  const sleepy=tired(r),busy=!sleepy&&(!!jobAt(S,i)||S.phase==='cook');
  props(r.who==='parrot'&&jobAt(S,i)?j:r.who,q.x+q.w-27,fy,t,r,busy);
  const bob=busy?Math.floor(t*4)%2:0,ax=q.x+8+(busy?Math.round(Math.sin(t*1.3)*4):0),ay=fy-SPR[r.who].r.length+(r.who==='hive'?-3:0)-bob;
  sprite(r.who,ax,ay);
  if(sleepy){const k=t*.7%1;txt('z',ax+15,Math.round(ay-4-k*4),'#d8e8ff')}
  if(inDream(S,i)){const a=q.x+q.w-9,b=q.y+1;box(a+3,b,1,7,'#ffd84a');box(a,b+3,7,1,'#ffd84a');box(a+2,b+1,3,5,'#ffd84a');box(a+1,b+2,5,3,'#ffd84a')}
  for(let k=1;k<(r.lv||1);k++)box(q.x+q.w-3-k*4,q.y+11,3,3,'#ffd84a');
  // the thin bar along the floor is this job's progress
  box(q.x,fy-1,Math.round(q.w*(r.p||0)),1,S.phase==='cook'?'#ff9a4a':'#fff4dc');
  if(S.phase==='cook'){const k=(S.dish[r.who]||0)/DISH_CYCLES;box(q.x+26,q.y+12,q.w-56,3,'#120f24');box(q.x+26,q.y+12,Math.round((q.w-56)*k),3,k>=1?'#9fe08a':'#ffd84a')}
  if(r.work){const k=1-r.work.s/r.work.of;box(q.x+3,q.y+11,20,3,'#120f24');box(q.x+3,q.y+11,Math.round(20*k),3,'#6fd0ff')}
  if(ui.sel===i||(ui.moving!=null&&ui.moving!==i&&Math.floor(blink*3)%2))frame(q,'#ffd84a');
}
function frame(q,col){box(q.x,q.y,q.w,1,col);box(q.x,q.y+q.h-1,q.w,1,col);box(q.x,q.y,1,q.h,col);box(q.x+q.w-1,q.y,1,q.h,col)}
// where a visitor is right now
function visitorAt(v){
  const q=LAY.rooms[v.to],fy=q.y+q.h,lift=LAY.shaft+1,g=LAY.ground,tx=q.x+Math.round(q.w*.42)+(v.id%3)*5,m=(a,b)=>a+(b-a)*v.k;
  switch(v.s){case'in':return[m(W+4,lift),g,0];case'up':return[lift,m(g,fy),0,1];case'go':return[m(lift,tx),fy,0];case'stay':return[tx,fy,0,1];case'back':return[m(tx,lift),fy,1];case'down':return[lift,m(fy,g),1,1];default:return[m(lift,W+4),g,1]}
}
const floats=[];
function drawAll(S,ui,dt){
  blink+=dt;c.setTransform(Z,0,0,Z,0,0);c.imageSmoothingEnabled=false;
  if(!scenery)paintHills();c.drawImage(scenery,0,0);
  const L=LAY,b=L.x+L.bw,bot=L.top+L.fh*4,g=L.ground;
  // posts, walls, roof
  for(const x of[L.x+4,L.x+Math.round(L.bw/2)-3,b-22])box(x,bot,5,g-bot,'#3a2a1e');
  box(L.x,L.top-3,L.bw,L.fh*4+3,'#33241c');
  box(L.x-4,L.top-7,L.bw+8,5,'#96382c');box(L.x,L.top-10,L.bw,3,'#b84a3a');
  // lift shaft
  box(L.shaft,L.top,15,g-L.top,'#1c1626');for(let y=L.top+3;y<g;y+=6)box(L.shaft+7,y,1,3,'#4a4060');
  for(let i=0;i<8;i++)drawRoom(S,i,ui);
  for(let f=0;f<4;f++){const y=L.top+f*L.fh+L.fh-4;box(L.x,y,L.shaft-L.x,4,'#6b5232');box(L.x,y+3,L.shaft-L.x,1,'#33241c');for(let x=L.x+2;x<L.shaft-6;x+=12)box(x,y,5,1,'#8fbf5a')}
  // the path
  box(0,g,W,4,'#6b5232');for(let x=0;x<W;x+=16)box(x,g,6,1,'#8fbf5a');box(0,g+4,W,H,'#16261c');
  // rescue sign, Manda and the gate
  const s0=2;box(s0+2,g-27,2,27,'#5b3f25');box(s0+50,g-27,2,27,'#5b3f25');const call=S.gate.length&&S.phase!=='feast'&&Math.floor(blink*1.2)%2;box(s0,g-29,54,11,call?'#fff4dc':'#8a6538');txt(call?'HUNGRY':'RESCUE',s0+3,g-27,call?'#8a1c34':'#fff4dc');
  let gx=4;const gs=S.gate.slice(0,3),mx=66;
  gs.forEach((a,n)=>{const nap=a.t>40,hop=!nap&&Math.floor(blink*4+n)%6===0?2:0;
    if(a.who)sprite(a.who,gx,g-10-hop);else wild(a.kind,gx+2,g-hop,true);
    if(nap)txt('z',gx+11,Math.round(g-17-blink*.7%1*3),'#d8e8ff');gx+=a.kind==='bear'?21:17});
  manda(mx,g,true);if(ui.sel===-1&&gs.length&&S.food>=2)pie(mx-10,g-5);
  if(S.cooking||S.coming){const x=mx+12,k=blink*1.2%1;box(x,g-3,11,3,'#ff8a3a');box(x+(Math.floor(blink*8)%2?2:5),g-4,3,2,'#ffcf4a');box(x-1,g-11,13,8,'#4a4e62');box(x-2,g-12,15,2,'#7a8098');
    for(const o of[0,.5]){const q=(k+o)%1;c.globalAlpha=1-q;box(Math.round(x+3+o*8),Math.round(g-15-q*10),3,2,'#fff4dc');c.globalAlpha=1}}
  // visitors
  for(const v of S.visitors){const[x,y,f,still]=visitorAt(v);if(v.s==='up'||v.s==='down'){box(L.shaft,Math.round(y),15,2,'#c98d4a')}wild(v.kind,x,y,!!f,still?0:v.t);if(v.s==='stay'&&v.t>1)heart(x+3,y-20-Math.floor(blink*3)%2,'#ff8fc0')}
  for(const d of S.drops){const[x,y]=dropAt(d);coin(x,y-(d.t<.4?Math.sin(d.t/.4*Math.PI)*7:Math.floor(blink*3+d.id)%2))}
  drawBoss(S,L,g);
  for(const f of floats){f.t+=dt;c.globalAlpha=Math.min(1,(1.3-f.t)*3);const y=Math.round(f.y-f.t*13);if(f.k==='heart')heart(f.x,y,'#ff8fc0');else txt(f.s,Math.round(f.x),y,f.col,'center','#17132c');c.globalAlpha=1}
  for(let i=floats.length;i--;)if(floats[i].t>1.25)floats.splice(i,1);
}
const dropAt=d=>{const q=LAY.rooms[d.i];return[q.x+30+Math.round(d.x*Math.max(4,q.w-66)),q.y+q.h-6]};
const perch=L=>L.x+Math.round(L.bw/2)-14;
function drawBoss(S,L,g){
  if(S.phase==='play'||!S.phase)return;
  const px=perch(L),py=L.top-9,mid=Math.round(W/2)-6;
  const flap=Math.floor(blink*6)%2?'fly2':'fly',still=Math.floor(blink*1.6)%2?'idle2':'idle';
  if(S.phase==='feast'){
    const t=S.feast,fx=mid+22;
    if(t<7.2){const left=Math.ceil((1-Math.max(0,t-2.2)/5)*6);for(let i=0;i<left;i++){pie(mid-14+(i%3)*9,g-(i>2?5:0))}if(left>3){box(mid-6,g-15,11,5,'#c07c3c');box(mid-5,g-17,9,2,'#ffe0ac')}}
    if(t<2){const k=t/2;eagle(flap,px+(fx-px)*k,py+(g-py)*k,false)}
    else if(t<7.2){eagle(still,fx,g+(Math.floor(blink*5)%2?1:0),false);for(let i=0;i<3;i++)heart(fx+4+i*9,g-52-((blink*12+i*7)%14),'#ff8fc0')}
    else{const k=Math.min(1,(t-7.2)/1.6);eagle(flap,fx+(px-fx)*k,g+(py-g)*k,true)}
    return}
  eagle(still,px,py,false);
  if(S.phase==='eagle'||S.phase==='cook'){const y=py-58;if(y>1){box(px-22,y,57,11,'#fff4dc');box(px+4,y+11,4,2,'#fff4dc');txt('HUNGRY',px-18,y+2,'#8a1c34')}}
  if(S.phase==='done'&&Math.floor(blink)%3===0)heart(px+12,py-54,'#ff8fc0');
}
