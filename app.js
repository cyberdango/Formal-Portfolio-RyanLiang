'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const intro=$('#intro'), deck=$('#deck'), rail=$('#rail'), page=$('#page'), panel=$('#panel');
const faces=['♠','♥','♣','♦'], names=['About Me','My Skills','My Experience','Gallery'];
const zh=['关于我','我的技能','我的经历','作品集'];
const media=path=>path;
const urls=[0,1,2,3,'back'].map(n=>media('assets/'+n+'.png'));
const assets=urls.map(src=>{const im=new Image();im.src=src;return im});
const ready=Promise.all(assets.map(im=>im.decode())).catch(()=>{});
let en=false,state='intro',index=0,progress=0,run=0,locked=false,drag=null;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const short=()=>motion.matches;
const tr=(a,b)=>en?b:a;
const compact=()=>matchMedia('(max-width:760px),(max-aspect-ratio:4/5)').matches && innerHeight>innerWidth*.85;
const clamp=x=>Math.max(0,Math.min(x,1)), smooth=x=>x*x*(3-2*x);
const ease=t=>1-(1-t)**3;
function animate(ms,fn){
 const id=run,t0=performance.now();
 if(short()){fn(1);return Promise.resolve(true)}
 return new Promise(res=>{
   function frame(t){
     if(run!==id)return res(false);
     const f=clamp((t-t0)/ms);fn(f);
     if(f<1)requestAnimationFrame(frame);else res(true)
   }
   requestAnimationFrame(frame)
 })
}
function mode(s){
 state=s;document.body.dataset.state=s;
 intro.hidden=s!=='intro'&&s!=='opening';deck.hidden=s!=='deck'&&s!=='flip';
 page.hidden=s!=='page';$('#skip').hidden=!['intro','opening'].includes(s);
 $('#again').hidden=s!=='deck';$('#spring').hidden=s!=='opening';
 $('#start').disabled=s==='opening';deck.inert=s==='flip'
}
function reset(){
 ++run;locked=false;drag=null;rail.style.pointerEvents='';$('#spring').replaceChildren();
 intro.style.opacity='';$('#start').style.transform='';deck.style.opacity='';deck.style.transform='';
 $('#captions').style.opacity='';$('#pips').style.opacity='';$('#deck>.overline').style.opacity='';
 page.style.opacity='';page.style.transform='';panel.close()
}
function clock(){$('time').textContent=new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit'})}
clock();setInterval(clock,15000);
for(let i=0;i<90;i++){
 const dot=document.createElement('i');
 dot.style.cssText='left:'+Math.random()*100+'%;top:'+Math.random()*100+'%;opacity:'+Math.random()*.76;
 $('#dust').append(dot)
}
// Letter strokes are stacks of actual miniature cards. The paths also supply launch points.
const letters={
 R:['M12 102V12H48C82 12 82 56 48 56H21','M43 58L76 101'],
 Y:['M10 11L42 56L74 11','M42 54V102'],
 A:['M9 103L40 12H46L78 103','M22 76H64'],
 N:['M12 103V12H16L71 102H75V11'],
 L:['M12 10V101H68'],I:['M12 10V102'],
 G:['M78 28C66 1 12 4 12 48V68C12 110 71 111 76 87V62H48']
};
const widths={R:87,Y:84,A:88,N:87,L:76,I:24,G:88};
const measure=w=>[...w].reduce((t,c)=>t+(c===' '?34:widths[c])+9,-9);
let launch=[];
function title(){
 const cvs=$('#name'),ctx=cvs.getContext('2d'),lines=compact()?['RYAN','LIANG']:['RYAN LIANG'];
 const w=Math.max(...lines.map(measure))+18,h=lines.length*131-4;
 cvs.width=w*3;cvs.height=h*3;ctx.scale(3,3);launch=[];
 lines.forEach((word,l)=>{
   let x=(w-measure(word))/2;
   for(const c of word){
    if(c===' '){x+=43;continue}
    for(const d of letters[c]){
     const path=document.createElementNS('http://www.w3.org/2000/svg','path');
     path.setAttribute('d',d);
     const len=path.getTotalLength(),steps=Math.ceil(len/3.35);
     for(let k=0;k<=steps;k++){
      const s=k/steps*len,a=path.getPointAtLength(s),b=path.getPointAtLength(Math.min(len,s+.1)),p=path.getPointAtLength(Math.max(0,s-.1));
      const angle=Math.atan2(b.y-p.y,b.x-p.x);
      const X=a.x+x,Y=a.y+l*131+6;
      launch.push([X/w,Y/h,angle]);
      ctx.save();ctx.translate(X,Y);ctx.rotate(angle);
      ctx.fillStyle='#9d878d';ctx.beginPath();ctx.roundRect(-8,-11,16,22,1.1);ctx.fill();
      ctx.fillStyle='#fffdfa';ctx.fillRect(-7.65,-10.75,15.5,21.5);
      const im=assets[(k+word.length)%4];
      if(im.naturalWidth){
       ctx.globalAlpha=k===steps?1:.34;
       ctx.drawImage(im,-7.6,-10.64,15.2,21.28);
      }
      ctx.restore()
     }
    }
    x+=widths[c]+9
   }
 })
}
function decorate(){
 const mobile=compact();
 const poses=mobile?[[0,10,20,24,-23,21],[4,92,19,23,26,-28],[4,7,81,24,20,25],[1,94,81,23,-25,-25]]:
 [[0,12,24,14,-25,24],[4,89,23,14,26,-29],[4,8,78,15,24,31],[1,91,79,15,-22,-25]];
 $('#floaters').innerHTML=poses.map(([n,x,y,w,r,ry],i)=>'<div class="float" style="--x:'+x+'%;--y:'+y+'%;--w:min('+w+'vw,'+(mobile?16:23)+'svh);--r:'+r+'deg;--ry:'+ry+'deg;--delay:-'+i*1.7+'s"><img alt="" src="'+urls[n]+'"></div>').join('');
 title()
}
ready.then(decorate);
function home(){
 reset();mode('intro');decorate();$('#start').focus({preventScroll:true})
}
async function start(){
 if(state!=='intro')return;
 if(short())return showDeck(0);
 mode('opening');
 const rect=$('#name').getBoundingClientRect(),W=innerWidth,H=innerHeight;
 const pile=document.createDocumentFragment();
 const cards=Array.from({length:52},(_,i)=>{
  const el=document.createElement('div');el.className='fly';el.style.backgroundImage='url('+urls[4]+')';pile.append(el);
  const [x,y,r]=launch[Math.floor(i*launch.length/52)]||[.5,.5,0];
  return {el,x:rect.left+x*rect.width-W/2,y:rect.top+y*rect.height-H/2,r:r*57.2958}
 });
 $('#spring').replaceChildren(pile);
 const extent=Math.min(W*.33,H*.57);
 const ok=await animate(2420,f=>{
  const t=f*2.42;
  intro.style.opacity=1-clamp(t/.34);
  $('#start').style.transform='translate(-50%,-50%) scale('+(1-.6*smooth(clamp(t/.55)))+')';
  cards.forEach(({el,x,y,r},i)=>{
    const q=i/51, gather=smooth(clamp((t-.09*q)/.51));
    const a=clamp((t-.6-q*.88)/.62), arc=Math.sin(a*Math.PI);
    const exit=smooth(clamp((t-1.68-.37*q)/.37));
    const tx=x*(1-gather)+extent*(2*a-1)*gather+exit*W*(q-.74)*2;
    const ty=y*(1-gather)+H*(.13-.27*arc-.18*a)*gather+exit*H*(.5-Math.sin(q*7));
    const z=arc*130+exit*500+i*.4;
    const roll=r*(1-gather)+(-23+47*a+exit*(i%2?135:-145))*gather;
    el.style.opacity=clamp(t/.14)*(1-exit);
    el.style.transform='translate(-50%,-50%) translate3d('+tx+'px,'+ty+'px,'+z+'px) rotateZ('+roll+'deg) rotateY('+(22-45*a)+'deg) rotateX('+(36+arc*32)+'deg) scale('+(0.09+gather*.91)+')';
    el.style.zIndex=a===1?i+60:52-i
  })
 });
 if(ok)showDeck(0,true)
}
const slots=faces.map((s,i)=>{
 const slot=document.createElement('button');
 slot.className='slot';slot.setAttribute('aria-label',s+' '+names[i]+' '+zh[i]);
 // The two vertical walls close the gap at 90 degrees. Laminations round off the corners.
 slot.innerHTML='<span class="card">'+[-.4,-.2,0,.2,.4].map(z=>'<i class="core" style="transform:translateZ(calc(var(--t)*'+z+'))"></i>').join('')+
 '<i class="edge"></i><i class="edge right"></i><i class="face"><img draggable="false" alt="" src="'+urls[i]+'"></i><i class="face back"><img draggable="false" alt="" src="'+urls[4]+'"></i></span>';
 rail.append(slot);
 const pip=document.createElement('button');pip.textContent=s;pip.setAttribute('aria-label',names[i]);
 pip.onclick=()=>go(i);$('#pips').append(pip);
 return slot
});
const wrap=n=>(n%4+4)%4;
const delta=n=>wrap(n+2)-2;
function draw(pos,turn=0,entrance=1){
 progress=pos;
 slots.forEach((el,i)=>{
  const d=delta(i-pos),ad=Math.abs(d),focus=1-clamp(ad);
  const active=i===index;
  const spread=compact()?1.17:1.33;
  const alpha=clamp((2-ad)*2.1)*(.65+.35*focus)*(active?1:1-clamp(turn*2));
  const spin=active?turn:0;
  const zoom=1+spin*.26+Math.pow(clamp((spin-.85)/.15),2)*6;
  const pan=d*spread*100*(1+turn*.55);
  el.style.opacity=alpha*entrance;
  el.style.zIndex=String(100-Math.round(ad*25));
  el.style.pointerEvents=alpha>.1?'auto':'none';
  el.tabIndex=active?0:-1;
  el.style.transform='translate3d('+pan+'%,'+(ad*4+(1-entrance)*25)+'%,'+(-ad*170)+'px) rotateZ('+(d*9)+'deg) rotateY('+(-d*25+(1-entrance)*88)+'deg) scale('+(zoom*(1-.085*ad))+')';
  const card=el.firstElementChild;
  card.style.transform='rotateY('+(Math.min(180,spin<=.5?spin*180:90+(spin-.5)*265))+'deg) rotateX('+(-Math.sin(spin*Math.PI)*7)+'deg)';
  card.style.setProperty('--shine',100-spin*110+'%')
 })
}
function label(){
 $('#open strong').textContent=names[index];
 $('#open small').textContent=tr(zh[index]+'　·　翻开','0'+(index+1)+' / 04　·　OPEN');
 $$('#pips button').forEach((b,i)=>{b.classList.toggle('active',i===index);b.setAttribute('aria-pressed',i===index)})
}
function showDeck(n=index,enter=false){
 reset();index=wrap(n);mode('deck');label();draw(index);
 if(enter){locked=true;animate(530,t=>draw(index,0,ease(t))).then(ok=>{if(ok)locked=false})}
}
async function go(n,fromDrag=false){
 if(state!=='deck'||locked||(!fromDrag&&drag))return;
 locked=true;
 const prev=progress,dist=delta(n-prev);
 index=wrap(n);label();
 if(await animate(420,t=>draw(prev+dist*ease(t)))){draw(index);locked=false}
}
// Ease slightly as the edge crosses the camera, then hold the signature before zooming.
function flipTime(t){
 const stops=[[0,0],[.34,.44],[.5,.56],[.72,.84],[.81,.86],[1,1]];
 for(let i=1;i<stops.length;i++){
   const [a,x]=stops[i-1],[b,y]=stops[i];
   if(t<=b){const u=(t-a)/(b-a);return x+(y-x)*(i===1?u*u*(1.75-.75*u):u)}
 }
 return 1
}
function turnFrame(t){
 draw(index,t);
 for(const s of ['#captions','#pips','#deck>.overline'])$(s).style.opacity=1-clamp(t*3);
 deck.style.opacity=1-clamp((t-.87)/.13)
}
async function openCard(n=index){
 if(locked||state!=='deck')return;
 index=n;mode('flip');locked=true;
 if(!await animate(1180,t=>turnFrame(flipTime(t))))return;
 mode('page');renderPage();page.scrollTop=0;page.focus({preventScroll:true});locked=false;
 animate(400,t=>{page.style.opacity=t;page.style.transform='translateY('+(1-ease(t))*32+'px)'})
}
async function back(){
 if(state!=='page')return;
 reset();mode('flip');label();locked=true;
 if(await animate(800,t=>turnFrame(flipTime(1-t)))){
  showDeck();slots[index].focus({preventScroll:true})
 }
}
function direct(n){
 reset();index=n;mode('page');renderPage();page.scrollTop=0;page.focus({preventScroll:true})
}
let wheelTime=-Infinity,acc=0;
rail.onpointerdown=e=>{
 if(locked||drag||state!=='deck'||e.button!==0)return;
 drag={x:e.clientX,id:e.pointerId,el:e.target.closest('.slot'),moved:false};
 rail.setPointerCapture(e.pointerId)
};
rail.onpointermove=e=>{
 if(locked||state!=='deck'||short()&&!drag)return;
 if(drag&&e.pointerId===drag.id){
  const dx=drag.x-e.clientX;
  if(Math.abs(dx)>6)drag.moved=true;
  if(drag.moved)draw(index+Math.max(-1,Math.min(1,dx/(innerWidth*.42))));
 }else if(!drag){
  const el=slots[index],r=el.getBoundingClientRect();
  const x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
  el.firstChild.style.transform=Math.max(Math.abs(x),Math.abs(y))<.5?'rotateY('+x*17+'deg) rotateX('+(-y*16)+'deg) translateZ(8px)':'';
  el.firstChild.style.setProperty('--shine',(x+.5)*100+'%')
 }
};
rail.onpointerup=e=>{
 if(!drag||e.pointerId!==drag.id)return;
 const {el,moved,x}=drag;drag=null;
 if(moved){const dx=x-e.clientX;go(index+(Math.abs(dx)>Math.min(55,innerWidth*.1)?Math.sign(dx):0),true)}
 else if(el){const n=slots.indexOf(el);if(n===index)openCard();else go(n)}
};
rail.onpointercancel=()=>{drag=null;draw(index)};
rail.onpointerleave=()=>{if(!drag&&!locked&&state==='deck')draw(index)};
slots.forEach((slot,i)=>slot.onclick=e=>{if(e.detail===0)i===index?openCard():go(i)});
deck.addEventListener('wheel',e=>{
 if(state!=='deck'||e.ctrlKey)return;
 e.preventDefault();
 const now=performance.now(),dy=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
 if(now-wheelTime>155)acc=0;
 wheelTime=now;
 if(locked||drag||acc===null)return;
 acc+=dy*(e.deltaMode===0?1:24);
 if(Math.abs(acc)>26){go(index+Math.sign(acc));acc=null}
},{passive:false});
// Replace the draft copy independently of the four navigation cards.
function renderPage(){
 const body=$('#pageBody');
 const heading='<div class="eyebrow">'+faces[index]+' A　/　0'+(index+1)+'　'+tr(zh[index],'RYAN LIANG')+'</div><h1>'+names[index]+'</h1>';
 const row=(title,txt,show=false)=>'<details '+(show?'open':'')+'><summary>'+title+'</summary><p>'+txt+'</p></details>';
 let content='';
 if(index===0){
  const bio=tr('我是梁熙泽，Ryan Liang。我在上海长大，曾在温哥华生活一年，即将去悉尼学习人工智能。我喜欢纸牌魔术，尤其喜欢看观众发现牌变了的那一刻。工作中，我用 AI 做网页，也向企业客户演示 AI 产品。','I’m Ryan Liang. I grew up in Shanghai, spent a year in Vancouver, and will study AI in Sydney. My favorite part of card magic is the moment someone notices the card has changed. I also build websites with AI and show business customers how AI tools work.');
  content='<div class="bio">'+[0,4,4,1].map((n,i)=>'<img src="'+urls[n]+'" class="ornament" alt="" style="--angle:'+[-20,21,17,-22][i]+'deg">').join('')+heading+
  '<p aria-label="'+bio+'">'+(en?bio.split(/(\s+)/):[...bio]).map(word=>{
    if(!word.trim())return ' ';
    return '<span aria-hidden="true" style="display:inline-block">'+[...word].map(c=>'<span class="glyph">'+c+'</span>').join('')+'</span>'
  }).join('')+
  '</p><button class="begin" data-contact>'+tr('联系我','Contact me')+' ↗</button><img class="portrait" src="'+media('assets/portrait.jpg')+'" alt="Ryan Liang"></div>'
 }else if(index===1){
  content=heading+row(tr('AI 应用与网页开发','Building with AI'),tr('我会先把一个想法拆成能单独测试的动作。比如这个网站，先让四张牌可以左右切换，再处理翻牌、返回和手机触控。','For this site, I broke the idea into testable interactions. I started with switching cards, then worked through flipping, returning and touch controls.'),true)+
  row(tr('销售与沟通','Sales & communication'),tr('演示招聘工具前，我会先问 HR，筛选简历、联系候选人和后续跟进，哪一步最占时间？再从那一步开始讲。','Before a demo, I ask which part takes the most time for HR — screening, outreach or follow-up. That’s where I start.'))+
  row(tr('英语交流','English communication'),tr('我在温哥华学习生活过一年，也用英语学习技术、介绍自己的项目。','I spent a year studying in Vancouver. I use English to learn new tools and present my projects.'))+
  '<button class="link" data-go="2">'+tr('查看我的经历','My experience')+' →</button>'
 }else if(index===2){
  content=heading+row(tr('菁鸿科技 · AI 产品销售','AI recruitment software sales'),tr('我面向企业 HR 介绍 AI 招聘助手，负责联系潜在客户、了解招聘流程、解答产品问题和邀约演示。','I introduced an AI recruitment assistant to HR teams. My work included reaching out to prospects, learning about their hiring process, answering questions and arranging demos.'),true)+
  row(tr('个人项目 · Dango Code','Project concept · Dango Code'),tr('一个面向初学者的网页创作工具构想。用自然语言描述想法，一边对话，一边预览网页。','A concept for beginners to describe an idea in everyday language and preview a page beside the conversation.'))+
  row(tr('2027 · 悉尼科技大学','2027 · University of Technology Sydney'),tr('已获人工智能本科录取，计划于 2027 年 2 月入学。','Accepted to study Artificial Intelligence, starting in February 2027.'))
 }else{
  content=heading+'<div class="photos">'+[4,5,3].map((n,i)=>'<button data-photo="'+n+'"><img src="'+media('assets/'+n+'.jpg')+'" alt="'+tr(['新疆山谷','林中河流','雾中山峰'][i],['Valley','River','Mist'][i])+'"></button>').join('')+'</div><p class="eyebrow">'+tr('新疆　/　摄影','XINJIANG　/　PHOTOGRAPHY')+'</p>'
 }
 body.innerHTML='<div class="toolbar"><button data-back>←　'+tr('返回选牌','Back to cards')+'</button><button data-go="'+wrap(index+1)+'">'+names[wrap(index+1)]+'　→</button></div><div class="content">'+content+'</div>';
 if(!short())body.querySelector('.content').animate([{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'none'}],{duration:450,easing:'ease-out'});
 reveal()
}
function reveal(){
 if(index!==0||state!=='page')return;
 const p=$('.bio p');if(!p)return;
 const r=p.getBoundingClientRect(),h=page.clientHeight;
 const travel=page.scrollHeight-h;
 const startTop=r.top+page.scrollTop;
 const pct=short()||travel<=1?1:clamp((h*.8-r.top)/Math.min(h*.6+r.height,Math.max(1,h*.8-startTop+travel-10)));
 const glyphs=$$('.glyph');
 glyphs.forEach((el,i)=>{
   const t=i/glyphs.length,from=Math.max(t-.1,0),to=Math.min(1,t+.05);
   el.style.opacity=.24+.76*clamp((pct-from)/(to-from))
 })
}
page.onscroll=reveal;
function dialog(type,n){
 panel.classList.toggle('photo',type==='photo');
 const box=$('#panelBody');
 if(type==='photo')box.innerHTML='<img src="'+media('assets/'+n+'.jpg')+'" alt="Xinjiang">';
 if(type==='contact')box.innerHTML='<h2>'+tr('联系我','Contact me')+'</h2><a href="mailto:ryanliang080403@gmail.com">ryanliang080403@gmail.com ↗</a>';
 if(type==='menu')box.innerHTML='<h2>The Four Aces</h2>'+names.map((s,i)=>'<button class="entry" data-go="'+i+'">'+faces[i]+'　'+tr(zh[i],s)+'</button>').join('')+'<button class="entry" data-deck>'+tr('进入选牌','Pick a card')+' →</button>';
 panel.showModal()
}
$('#panel').onclick=e=>{if(e.target===panel||e.target.closest('#close')||panel.classList.contains('photo'))panel.close()};
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.go!==undefined)direct(+d.go);
 if(d.back!==undefined)back();
 if(d.deck!==undefined)showDeck();
 if(d.photo)dialog('photo',d.photo);
 if(d.contact!==undefined)dialog('contact')
});
function localize(){
 document.documentElement.lang=en?'en':'zh-CN';
 $('#language').textContent=en?'中文':'EN';
 $$('[data-zh]').forEach(el=>el.textContent=en?el.dataset.en:el.dataset.zh);
 label();
 if(state==='page'){const pos=page.scrollTop;renderPage();page.scrollTop=pos;reveal()}
}
$('#language').onclick=()=>{en=!en;localize()};
$('#menu').onclick=()=>dialog('menu');
$('#contact').onclick=()=>dialog('contact');
$('#start').onclick=start;
$('#skip').onclick=()=>showDeck(0);
$('#brand').onclick=home;
$('#again').onclick=home;
$('#prev').onclick=()=>go(index-1);$('#next').onclick=()=>go(index+1);
$('#open').onclick=()=>openCard();
document.addEventListener('keydown',e=>{
 if(panel.open||e.repeat)return;
 if(e.key==='Escape'){if(state==='page')back();else if(state==='opening'||state==='flip')showDeck();else home()}
 if(state==='deck'&&['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault();go(index+(e.key==='ArrowLeft'?-1:1))
 }
 if(e.key==='Enter'&&!e.target.closest('button,a,summary')){
  if(state==='intro')start();else if(state==='deck')openCard()
 }
});
window.addEventListener('resize',()=>{
 if(state==='intro')decorate();
 if(state==='page')reveal()
});
localize();mode('intro');
