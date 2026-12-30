const test=require('node:test'),assert=require('node:assert');
const R=require('../rules.js');

test('the game can be played from Piper to the Bald Eagle moving in',()=>{
  const S=R.newGame();let next=0;
  for(let t=0;t<3600&&S.phase!=='done';t+=.1){
    R.tick(S,.1);R.event.length=0;assert(S.food>=0&&S.coins>=0,'pies and coins never go below zero');
    if(t<next)continue;next=t+1;
    if(S.placing){R.place(S,R.freeRoom(S));continue}
    if(S.phase==='cook'){for(let i=0;i<8;i++)R.addDish(S,i,.1);continue}
    const z=S.rooms.findIndex(r=>r.who&&r.energy<25);if(z>=0){R.pet(S,z);continue}
    if(S.phase==='eagle'&&R.startMeal(S)===true)continue;
    if(S.gate[0]&&S.phase!=='eagle'&&R.feed(S,S.gate[0].id)===true)continue;
    if(S.cooking){R.stir(S);continue}
    const c=R.recipes(S)[0];if(c&&R.cook(S,c)===true)continue;
    const b=S.rooms.findIndex(r=>!r.built&&!r.work);if(R.freeRoom(S)<0&&b>=0)R.build(S,b);
  }
  assert.equal(S.phase,'done');assert.equal(S.recruited,8);
});
test('all eight animals can be in their dream spot at once',()=>{
  const S=R.newGame();['parrot','songbird','piper','chicken','hive','elephant','dex','beaver'].forEach((w,i)=>{S.rooms[i]={built:1,who:w,lv:1,energy:100,p:0,n:0}});
  assert.equal(R.dreams(S),8);
});
test('the giant meal finishes even when the Parrot has nobody to copy',()=>{
  const S=R.newGame();['piper','parrot','dex','chicken','beaver','hive','elephant','songbird'].forEach((w,i)=>{S.rooms[i]={built:1,who:w,lv:1,energy:100,p:0,n:0}});
  S.recruited=8;S.phase='cook';S.dish={};for(let t=0;t<900&&S.phase==='cook';t+=.1)R.tick(S,.1);
  assert.equal(S.phase,'feast');
});
