// Offline logic tests. Minimal DOM stubs, no browser required.
const fs=require('fs'),vm=require('vm'),assert=require('assert');
class NodeStub{
 constructor(){this.style={setProperty(){}};this.dataset={};this.classList={toggle(){}};this.items=[];this.clientHeight=800;this.scrollHeight=1200}
 get firstElementChild(){return this.child??=new NodeStub()}
 get firstChild(){return this.firstElementChild}
 setAttribute(){} append(n){this.items.push(n)} replaceChildren(){} close(){} focus(){}
 getBoundingClientRect(){return {left:0,top:200,width:600,height:150}}
 querySelector(){return new NodeStub()} addEventListener(){} animate(){}
}
const nodes={},find=s=>nodes[s]??=new NodeStub();
const context={assert,document:{createElement:()=>new NodeStub(),createDocumentFragment:()=>new NodeStub(),body:new NodeStub(),documentElement:new NodeStub(),querySelector:find,querySelectorAll:s=>s==='#pips button'?find('#pips').items:[],addEventListener(){}},window:{addEventListener(){}},matchMedia:()=>({matches:false}),Image:class{decode(){return new Promise(()=>{})}},innerWidth:1440,innerHeight:900,setInterval(){},performance:{now:()=>0},requestAnimationFrame:cb=>cb(3000)};
const test=`(async()=>{
 assert.equal(state,'intro');
 await start();await Promise.resolve();assert.equal(state,'deck');
 for(let i=0;i<4;i++){
   await go(i);assert.equal(index,i);turnFrame(.5);
   assert(slots[i].firstElementChild.style.transform.includes('90deg'));
   await openCard();assert.equal(state,'page');assert($('#pageBody').innerHTML.includes(names[i]));
   en=!en;localize();await back();assert.equal(state,'deck');assert.equal(index,i);
 }
 await go(4);assert.equal(index,0);await go(-1);assert.equal(index,3);
 direct(0);assert(!$('#pageBody').innerHTML.includes('undefined'));
 showDeck(0);motion.matches=true;await openCard();await back();assert.equal(state,'deck')
})()`;
(async()=>{
for(const source of [fs.readFileSync('app.js','utf8'),fs.readFileSync('Ryan-Liang.html','utf8').split('<script>')[1].split('</script>')[0]]){
 await vm.runInNewContext(source+'\n'+test,{...context});
 console.log('PASS: spring, menu, 4 flips, language, return, wraparound, reduced motion')
}
})()
