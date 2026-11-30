{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const deepFreeze=o=>{Object.values(o).forEach(v=>v&&typeof v==='object'&&deepFreeze(v));return Object.freeze(o)};
const MENU=deepFreeze(window.MENU),ALL=MENU.flatMap(c=>c.items),byId=Object.fromEntries(ALL.map(d=>[d.id,d]));
const catOf=id=>MENU.find(c=>c.id===id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const img=k=>`img/${k}.webp`;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* inlay icons (24x24 line art, drawn by stroke animation) */
const ICON={
 leaf:'M5 19C5 10 11 5 19 5c0 8-5 14-14 14zM5 19l8-8',
 bowl:'M3 11h18c0 5-4 8-9 8s-9-3-9-8zM8 7c0-1.5 1-2 1-3M12 7c0-1.5 1-2 1-3M16 7c0-1.5 1-2 1-3',
 grain:'M12 3c3 3 3 7 0 10-3-3-3-7 0-10zM12 13v8M7 9c2 2 3 4 5 6M17 9c-2 2-3 4-5 6',
 swirl:'M12 12m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0M12 12c0-2 2-3 3-2s1 4-2 5-6-1-6-4 3-6 6-6',
 pizza:'M12 3l8 17H4zM9 12h.01M14 15h.01M11 16h.01M6 15c4 1 8 1 12 0',
 stack:'M4 9c0-3 4-5 8-5s8 2 8 5zM4 12h16M5 15h14c0 3-3 5-7 5s-7-2-7-5z',
 cloche:'M3 18h18M5 18a7 7 0 0 1 14 0M12 9V7M10 7h4',
 lotus:'M12 20c-4 0-7-3-8-7 3 0 6 2 8 7zM12 20c4 0 7-3 8-7-3 0-6 2-8 7zM12 20c-2-4-2-9 0-13 2 4 2 9 0 13z',
 drop:'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11zM9 15a3 3 0 0 0 3 3'
};
const icon=(k,c='')=>`<svg viewBox="0 0 24 24" class="${c}" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;

/* rosette: pietra dura style petals */
const petal=(r1,r2,w)=>`M0 ${-r1}C${w} ${-(r1+r2)/2} ${w} ${-r2} 0 ${-r2}C${-w} ${-r2} ${-w} ${-(r1+r2)/2} 0 ${-r1}Z`;
function rosette(g,rings,draw){
  let h='';
  rings.forEach((r,ri)=>{for(let i=0;i<r.n;i++){const a=360/r.n*i+(r.off||0);
    h+=`<path class="${r.c||''}" transform="rotate(${a})" d="${r.d}" style="--l:${r.l};--d:${(draw?ri*.35+i*.03:0).toFixed(2)}s"/>`}});
  g.innerHTML=h;
}
const bigRings=[
 {n:1,d:'M-180 0a180 180 0 1 0 360 0a180 180 0 1 0-360 0',l:1140,c:'grey'},
 {n:1,d:'M-150 0a150 150 0 1 0 300 0a150 150 0 1 0-300 0',l:950},
 {n:8,d:petal(20,120,30),l:300,c:''},{n:8,d:petal(20,120,30),l:300,c:'fillp'},
 {n:8,d:petal(40,100,18),l:200,off:22.5,c:'grey'},
 {n:16,d:petal(122,148,8),l:70},
 {n:32,d:'M0 -160l4 8-4 8-4-8z',l:40,c:'grey'},
 {n:1,d:'M-14 0a14 14 0 1 0 28 0a14 14 0 1 0-28 0',l:90}
];
rosette($('#rosette'),bigRings,true);
const small=g=>rosette(g,[{n:8,d:petal(6,50,13),l:200},{n:8,d:petal(14,40,7),l:120,off:22.5},{n:1,d:'M-56 0a56 56 0 1 0 112 0a56 56 0 1 0-112 0',l:360}],false);
$$('.petals').forEach(small);

/* decorative QR pattern (illustrative) */
{let s='',seed=7;const rnd=()=>(seed=(seed*9301+49297)%233280)/233280;
 const finder=(x,y)=>`<path d="M${x} ${y}h7v7h-7zM${x+1} ${y+1}v5h5v-5z" fill-rule="evenodd"/><rect x="${x+2}" y="${y+2}" width="3" height="3"/>`;
 for(let y=0;y<29;y++)for(let x=0;x<29;x++){const f=(x<8&&y<8)||(x>20&&y<8)||(x<8&&y>20);if(!f&&rnd()>.52)s+=`<rect x="${x}" y="${y}" width="1" height="1"/>`}
 $('#qr').innerHTML=s+finder(0,0)+finder(22,0)+finder(0,22);}

/* QR card follows pointer */
const card=$('#qrCard');
addEventListener('pointermove',e=>{if(reduce||document.body.dataset.in)return;const x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5;card.style.transform=`rotateY(${x*30}deg) rotateX(${-y*22}deg)`},{passive:true});

/* ---------- state ---------- */
const MAX_PER_DISH=20,MAX_ITEMS=60,ORDER_GAP=8000;let lastOrder=0;
let cur=MENU[0].id;const cart=new Map();let orderNo=148;const orders=[];
const waiters=[
 {n:'Ravi',z:'Tables 1–8',load:1},{n:'Meera',z:'Tables 9–16',load:0},{n:'Arjun',z:'Tables 9–16',load:2},{n:'Sana',z:'Private dining',load:1}];

/* ---------- guest menu ---------- */
const cats=$('#cats');
cats.innerHTML=MENU.map(c=>`<button class="cat" role="tab" data-c="${c.id}">${icon(c.icon)}${esc(c.name)}</button>`).join('');
cats.addEventListener('click',e=>{const b=e.target.closest('.cat');if(b)setCat(b.dataset.c,true)});

function mk(d){return `<span class="mk ${d.veg?'v':'n'}" title="${d.veg?'Vegetarian':'Non-vegetarian'}"></span>`}
function meta(d){return [d.kcal&&d.kcal+' kcal',d.g&&d.g+' g'].filter(Boolean).join(' · ')}
function rowHTML(d,i,hl){const q=cart.get(d.id)||0;let nm=esc(d.name);
 if(hl){const k=nm.toLowerCase().indexOf(hl.toLowerCase());if(k>-1)nm=nm.slice(0,k)+'<mark>'+nm.slice(k,k+hl.length)+'</mark>'+nm.slice(k+hl.length)}
 return `<li class="row" data-id="${d.id}" style="--d:${Math.min(i,10)*45}ms">
  <div class="th">${d.img?`<img src="${img(d.img)}" alt="" loading="lazy" decoding="async">`:icon(catOf(d.cat).icon)}</div>
  <div>${hl?`<div class="res-cat">${esc(catOf(d.cat).name)}</div>`:''}<div class="nm">${mk(d)}${nm}${d.spicy?'<span class="chili">●</span>':''}</div>
  <div class="ds">${esc(d.desc)}</div><div class="kc">${meta(d)}</div></div>
  <button class="add ${q?'has':''}" data-add="${d.id}" aria-label="Add ${esc(d.name)}">${q||'+'}</button></li>`}

function setCat(id,scroll){cur=id;const c=catOf(id);
 $$('.cat').forEach(b=>b.classList.toggle('on',b.dataset.c===id));
 const b=$(`.cat[data-c="${id}"]`);if(scroll&&b)cats.scrollTo({left:b.offsetLeft-18,behavior:'smooth'});
 $('#secHead').innerHTML=`<svg viewBox="-24 -24 48 48"><g>${[0,45,90,135,180,225,270,315].map(a=>`<path transform="rotate(${a})" d="${petal(3,20,6)}"/>`).join('')}</g></svg><div><h3>${esc(c.name)}</h3><span class="n">${c.items.length} dishes</span></div>`;
 const feat=c.items.filter(d=>d.img);
 $('#flow').innerHTML=feat.length?feat.map(d=>`<div class="fc" data-id="${d.id}"><div class="ph"><img src="${img(d.img)}" alt="${esc(d.name)}" decoding="async">${mk(d)}<button class="plus" data-add="${d.id}" aria-label="Add ${esc(d.name)}">+</button><div class="fn"><b>${esc(d.name)}</b><span>${meta(d)}</span></div></div></div>`).join(''):'';
 $('#flowDots').innerHTML=feat.map(()=>'<i></i>').join('');
 $('#listCat').textContent=c.name;
 $('#list').innerHTML=c.items.map((d,i)=>rowHTML(d,i)).join('');
 const f=$('#flow');f.scrollLeft=0;requestAnimationFrame(flowFx);
}
/* 3D cover-flow driven by scroll position */
const flow=$('#flow');let fq=0;
function flowFx(){fq=0;const mid=flow.scrollLeft+flow.clientWidth/2;let best=0,bd=1e9;
 [...flow.children].forEach((el,i)=>{const o=(el.offsetLeft+el.offsetWidth/2-mid)/130,a=Math.max(-1.8,Math.min(1.8,o)),A=Math.abs(a);
  el.style.transform=`perspective(700px) translateX(${a*-18}px) rotateY(${-a*40}deg) translateZ(${-A*120}px) scale(${1-A*.06})`;
  el.style.zIndex=100-Math.round(A*10);el.style.filter=A>.5?'brightness(.96)':'';el.classList.toggle('c',A<.5);
  if(A<bd){bd=A;best=i}});
 $$('#flowDots i').forEach((d,i)=>d.classList.toggle('on',i===best));}
flow.addEventListener('scroll',()=>{if(!fq)fq=requestAnimationFrame(flowFx)},{passive:true});
addEventListener('resize',()=>requestAnimationFrame(flowFx));

/* add / open */
$('#screen').addEventListener('click',e=>{
 const a=e.target.closest('[data-add]');if(a){e.stopPropagation();addItem(a.dataset.add,1,a);return}
 const r=e.target.closest('.row,.fc');if(r&&!e.target.closest('.review'))openSheet(r.dataset.id);
});
const cartTotal=()=>[...cart.values()].reduce((a,b)=>a+b,0);
function addItem(id,n,from){if(!byId[id])return;const have=cart.get(id)||0;
 if(n>0)n=Math.min(n,MAX_PER_DISH-have,MAX_ITEMS-cartTotal());
 if(n>0||n<0){cart.set(id,have+n);if(cart.get(id)<=0)cart.delete(id)}
 else if(from){from.animate([{transform:'translateX(0)'},{transform:'translateX(-4px)'},{transform:'translateX(4px)'},{transform:'translateX(0)'}],{duration:260});return}
 syncCart();
 if(from){from.animate([{transform:'scale(1)'},{transform:'scale(1.25)'},{transform:'scale(1)'}],{duration:350,easing:'ease-out'})}
 $$(`[data-add="${id}"].add`).forEach(b=>{const q=cart.get(id)||0;b.classList.toggle('has',!!q);b.textContent=q||'+'});}
function syncCart(){const n=[...cart.values()].reduce((a,b)=>a+b,0),cb=$('#cartbar');
 cb.hidden=false;cb.classList.toggle('show',n>0);$('#cartCount').textContent=`${n} item${n===1?'':'s'}`;
 cb.classList.remove('bump');void cb.offsetWidth;cb.classList.add('bump');}

/* dish sheet */
let sheetId=null,sheetQ=1;
function openSheet(id){const d=byId[id];sheetId=id;sheetQ=1;$('#sheetQty').textContent=1;
 const w=$('#sheetImgWrap');w.classList.toggle('noimg',!d.img);
 if(d.img){$('#sheetImg').src=img(d.img);$('#sheetImg').alt=d.name;$('#sheetImg').style.display=''}else{$('#sheetImg').style.display='none'}
 $('#sheetCat').textContent=catOf(d.cat).name;$('#sheetName').textContent=d.name;$('#sheetDesc').textContent=d.desc;
 $('#sheetMeta').innerHTML=`${mk(d)} ${d.veg?'Vegetarian':'Non-vegetarian'}${d.spicy?' · <span class="chili">●</span> Spicy':''}${meta(d)?' · '+meta(d):''}`;
 $('#sheet').setAttribute('aria-hidden','false');}
const closeSheet=()=>$('#sheet').setAttribute('aria-hidden','true');
$('#sheet').addEventListener('click',e=>{if(e.target.closest('[data-close]'))closeSheet();const q=e.target.closest('[data-q]');if(q){sheetQ=Math.max(1,Math.min(MAX_PER_DISH-(cart.get(sheetId)||0)||1,sheetQ+ +q.dataset.q));$('#sheetQty').textContent=sheetQ}});
$('#sheetAdd').addEventListener('click',()=>{addItem(sheetId,sheetQ);closeSheet()});
/* tilt the sheet image with pointer */
$('#sheetImgWrap').addEventListener('pointermove',e=>{const r=e.currentTarget.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;$('#sheetImg').style.transform=`scale(1.08) translate(${x*-14}px,${y*-10}px)`});
$('#sheetImgWrap').addEventListener('pointerleave',()=>$('#sheetImg').style.transform='');

/* search */
const sv=$('#search'),qi=$('#q');
function openSearch(){sv.setAttribute('aria-hidden','false');qi.value='';doSearch();setTimeout(()=>qi.focus(),250)}
function doSearch(){const t=qi.value.trim();const res=t?ALL.filter(d=>(d.name+' '+d.desc).toLowerCase().includes(t.toLowerCase())):ALL.filter(d=>d.img);
 $('#results').innerHTML=(t?'':'<li class="empty" style="padding-top:6px">Popular tonight</li>')+(res.length?res.slice(0,40).map((d,i)=>rowHTML(d,i,t)).join(''):`<li class="empty">No dish called “${esc(t)}”. Try paneer, prawn or chocolate.</li>`)}
$('#openSearch').addEventListener('click',openSearch);
$('#closeSearch').addEventListener('click',()=>sv.setAttribute('aria-hidden','true'));
qi.addEventListener('input',doSearch);
$('#results').addEventListener('click',e=>{const a=e.target.closest('[data-add]');if(a){e.stopPropagation();addItem(a.dataset.add,1,a);doSearch();return}
 const r=e.target.closest('.row');if(r){e.stopPropagation();sv.setAttribute('aria-hidden','true');openSheet(r.dataset.id)}});

/* review */
function renderReview(){$('#rvList').innerHTML=[...cart].map(([id,q])=>{const d=byId[id];return `<li><div class="th">${d.img?`<img src="${img(d.img)}" alt="">`:''}</div><div><div class="nm" style="display:flex;gap:6px;align-items:center">${mk(d)}${esc(d.name)}</div><div class="kc" style="font:400 12px var(--fc);color:#8b8584">${meta(d)}</div></div><div class="q"><button data-rq="${id}" data-n="-1" aria-label="Less">−</button>${q}<button data-rq="${id}" data-n="1" aria-label="More">+</button></div></li>`}).join('')}
$('#cartbar').addEventListener('click',()=>{renderReview();$('#review').setAttribute('aria-hidden','false')});
$('#rvBack').addEventListener('click',()=>$('#review').setAttribute('aria-hidden','true'));
$('#rvList').addEventListener('click',e=>{const b=e.target.closest('[data-rq]');if(!b)return;addItem(b.dataset.rq,+b.dataset.n);if(!cart.size)$('#review').setAttribute('aria-hidden','true');renderReview()});
$('#placeOrder').addEventListener('click',placeOrder);
$('#orderMore').addEventListener('click',()=>{$('#status').setAttribute('aria-hidden','true')});

/* overlays: mark the screen covered, close with Escape */
const OVL=['#sheet','#search','#review','#status'].map(s=>$(s));
new MutationObserver(()=>{$('#screen').classList.toggle('covered',OVL.slice(1).some(o=>o.getAttribute('aria-hidden')==='false'))})
 .observe($('#screen'),{subtree:true,attributes:true,attributeFilter:['aria-hidden']});
addEventListener('keydown',e=>{if(e.key!=='Escape')return;const top=[...OVL].reverse().find(o=>o.getAttribute('aria-hidden')==='false'&&o.id!=='status');if(top){top.setAttribute('aria-hidden','true');if(top.id==='review')rvErr('')}});

/* ---------- order announcements: deep male voice ---------- */
const VOICE_OK='speechSynthesis' in window;
const MALE=['rishi','ravi','google uk english male','daniel','arthur','oliver','microsoft guy','microsoft ryan','microsoft david','microsoft mark','alex','aaron','gordon','fred','thomas','tom','ralph','male'];
const FEMALE=['female','samantha','victoria','karen','moira','tessa','veena','zira','susan','heera','neerja','kalpana','fiona','serena','kate','google us english'];
let annOn=true,annVoice=null;
function pickVoice(){if(!VOICE_OK)return;const all=speechSynthesis.getVoices(),en=all.filter(v=>/^en/i.test(v.lang)),pool=en.length?en:all;
 const sc=v=>{const n=v.name.toLowerCase();if(FEMALE.some(h=>n.includes(h)))return -1;const i=MALE.findIndex(h=>n.includes(h));return i<0?0:MALE.length-i};
 annVoice=pool.slice().sort((a,b)=>sc(b)-sc(a))[0]||null}
if(VOICE_OK){pickVoice();speechSynthesis.addEventListener('voiceschanged',pickVoice)}
/* recorded human voice clips (calm male voice), device voice only as a fallback */
const CLIPS={newOrder:'voice/new-order.mp3',meera:'voice/ready-meera.mp3',arjun:'voice/ready-arjun.mp3'};
const clipCache={};
function playClip(key,fallback){if(!annOn)return;const src=CLIPS[key];if(!src){announce(fallback);return}
 const a=clipCache[key]||(clipCache[key]=new Audio(src));a.currentTime=0;a.volume=1;a.play().catch(()=>announce(fallback))}
function announce(text){if(!VOICE_OK||!annOn)return;const u=new SpeechSynthesisUtterance(String(text).slice(0,300));
 if(annVoice){u.voice=annVoice;u.lang=annVoice.lang}else u.lang='en-IN';u.pitch=.62;u.rate=.9;speechSynthesis.speak(u)}
const annBtn=$('#annBtn');
function syncAnn(){annBtn.classList.toggle('on',annOn);annBtn.setAttribute('aria-pressed',annOn);annBtn.querySelector('b').textContent=annOn?'On':'Off'}
if(!VOICE_OK)annBtn.hidden=true;else{syncAnn();annBtn.addEventListener('click',()=>{annOn=!annOn;speechSynthesis.cancel();syncAnn();if(annOn)Object.keys(CLIPS).forEach(k=>{const a=clipCache[k]||(clipCache[k]=new Audio(CLIPS[k]));a.load()})})}
const sayOrder=o=>`New order. Table ${o.table}. ${o.items.reduce((a,i)=>a+i.q,0)} items. ${o.items.map(i=>`${i.q} ${byId[i.id].name}`).join(', ')}.${o.note?` Guest note: ${o.note}.`:''}`;

/* ---------- kitchen ---------- */
const now=()=>new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});
function log(t,bold){const li=document.createElement('li'),tm=document.createElement('time'),sp=document.createElement('span');tm.textContent=now();
 if(bold){const b=document.createElement('b');b.textContent=bold;sp.append(b)}sp.append(document.createTextNode(t));li.append(tm,sp);$('#feed').prepend(li);
 while($('#feed').children.length>40)$('#feed').lastElementChild.remove()}
function mkOrder(table,items,note,mine){const o={no:orderNo++,table,items,note,t0:Date.now(),st:'new',mine};orders.push(o);return o}
function tkHTML(o){const age=Math.floor((Date.now()-o.t0)/1000),mm=String(Math.floor(age/60)).padStart(2,'0'),ss=String(age%60).padStart(2,'0');
 const btn={new:'Start cooking',cook:'Mark ready',ready:o.waiter?`With ${esc(o.waiter)}`:'Assigning…'}[o.st];
 return `<div class="tk ${o.st} ${o.hot?'hot':''}" data-o="${o.no}" ${o.st==='cook'?`style="--p:${o.p||0}%"`:''}>
  <div class="tk-h"><b>Table ${o.table}</b><span data-age>${mm}:${ss}</span></div>
  <p class="tk-t">#${o.no} · ${o.items.reduce((a,i)=>a+i.q,0)} items</p>
  <ul>${o.items.map(i=>`<li><span class="x">${i.q}×</span>${mk(byId[i.id])}${esc(byId[i.id].name)}</li>`).join('')}</ul>
  ${o.note?`<p class="nt">“${esc(o.note)}”</p>`:''}
  ${o.st==='ready'&&o.waiter?`<p class="who">Waiter ${esc(o.waiter)} is on the way</p>`:''}
  <button class="tk-b" data-act="${o.no}">${btn}</button></div>`}
function renderKDS(){const g={new:[],cook:[],ready:[]};orders.filter(o=>o.st!=='served').forEach(o=>g[o.st].push(o));
 $('#kNew').innerHTML=g.new.map(tkHTML).join('');$('#kCook').innerHTML=g.cook.map(tkHTML).join('');$('#kReady').innerHTML=g.ready.map(tkHTML).join('');
 $('#cNew').textContent=g.new.length;$('#cCook').textContent=g.cook.length;$('#cReady').textContent=g.ready.length;
 $('#kdsCount').textContent=g.new.length+g.cook.length+g.ready.length;orders.forEach(o=>o.hot=false)}
$('.kds').addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b)advance(+b.dataset.act)});
function advance(no){const o=orders.find(x=>x.no===no);if(!o)return;
 if(o.st==='new'){o.st='cook';o.p=0;o.tc=Date.now();log(`Chef started table ${o.table} (#${o.no})`);if(o.mine)guest(1)}
 else if(o.st==='cook'){o.st='ready';log(`Table ${o.table} ready at the pass`);if(o.mine)guest(2);setTimeout(()=>assign(o),700)}
 renderKDS();}
/* cooking progress + timers (1 tick/sec, cheap) */
setInterval(()=>{orders.forEach(o=>{if(o.st==='cook'){o.p=Math.min(100,(Date.now()-o.tc)/90);const el=$(`.tk[data-o="${o.no}"]`);if(el)el.style.setProperty('--p',o.p+'%')}
 const el=$(`.tk[data-o="${o.no}"] [data-age]`);if(el){const a=Math.floor((Date.now()-o.t0)/1000);el.textContent=String(Math.floor(a/60)).padStart(2,'0')+':'+String(a%60).padStart(2,'0')}});
 $('#clock').textContent=now()},1000);
$('#clock').textContent=now();

/* ---------- waiter auto-assignment ---------- */
function renderWaiters(pick){$('#waiters').innerHTML=waiters.map(w=>`<div class="wt ${pick===w.n?'pick':''}"><div class="av">${w.n[0]}</div><div><b>${w.n}</b><span>${w.z}</span></div><div class="ld" title="${w.load} active tables">${[0,1,2,3].map(i=>`<i class="${i<w.load?'on':''}"></i>`).join('')}</div></div>`).join('')}
function assign(o){const zone=o.table<=8?'Tables 1–8':'Tables 9–16';
 const pool=waiters.filter(w=>w.z===zone);const w=(pool.length?pool:waiters).slice().sort((a,b)=>a.load-b.load)[0];
 w.load++;o.waiter=w.n;renderWaiters(w.n);renderKDS();
 if(o.mine){const k=w.n.toLowerCase();playClip(CLIPS[k]?k:'',`Table ${o.table} is ready at the pass. ${w.n}, please collect.`)}
 log(` auto-assigned to table ${o.table}: covers ${w.z.toLowerCase()}, least busy`,w.n);
 if(o.mine){showAlert();$('#stWaiter').textContent=`${w.n} is bringing it over`;guest(2)}
 else setTimeout(()=>served(o.no),6000);}
function showAlert(){const o=orders.find(x=>x.mine&&x.st==='ready'&&x.waiter);if(!o){$('#alert').hidden=true;return}
 $('#alert').hidden=false;$('#alT').textContent=`Table ${o.table} · #${o.no}`;$('#alS').textContent=`${o.waiter}, please collect ${o.items.reduce((a,i)=>a+i.q,0)} items from the pass.`;$('#served').dataset.o=o.no}
function served(no){const o=orders.find(x=>x.no===no);if(!o||o.st==='served')return;const el=$(`.tk[data-o="${no}"]`);
 const fin=()=>{o.st='served';const w=waiters.find(x=>x.n===o.waiter);if(w)w.load=Math.max(0,w.load-1);renderKDS();renderWaiters();log(`Table ${o.table} served by ${o.waiter}`);
  if(o.mine){guest(3);showAlert();$('#stTitle').textContent='Enjoy your meal';$('#stSub').textContent='Served at your table. Tap below to order more.';$('#stWaiter').textContent=`Served by ${o.waiter}`}};
 if(el){el.classList.add('out');setTimeout(fin,450)}else fin();}
$('#served').addEventListener('click',e=>served(+e.currentTarget.dataset.o));

/* ---------- place order: ticket flies to the pass ---------- */
function guest(s){$$('#steps li').forEach(li=>li.classList.toggle('done',+li.dataset.s<=s));
 const T=['Order received','Being cooked','On its way','Enjoy your meal'],S=['The chef has your order on screen.','Your dishes are on the stove.','Ready at the pass. A waiter is on the way.','Served at your table.'];
 $('#stTitle').textContent=T[s];$('#stSub').textContent=S[s];$('.st-rose').classList.toggle('spin',s===1)}
const cleanNote=s=>String(s).replace(/[\u0000-\u001f\u007f<>]/g,'').replace(/\s+/g,' ').trim().slice(0,120);
function rvErr(t){const e=$('#rvErr');e.textContent=t||'';e.hidden=!t}
function placeOrder(){if(!cart.size)return;
 const wait=ORDER_GAP-(Date.now()-lastOrder);
 if(wait>0&&!playing){rvErr(`Your last order is on its way. You can send another in ${Math.ceil(wait/1000)} s.`);return}
 const items=[...cart].filter(([id,q])=>byId[id]&&Number.isInteger(q)&&q>0&&q<=MAX_PER_DISH).map(([id,q])=>({id,q}));
 if(!items.length){cart.clear();syncCart();return}
 rvErr('');lastOrder=Date.now();const note=cleanNote($('#rvNote').value);
 const o=mkOrder(12,items,note,true);o.hot=true;cart.clear();syncCart();$$('.add.has').forEach(b=>{b.classList.remove('has');b.textContent='+'});$('#rvNote').value='';
 $('#review').setAttribute('aria-hidden','true');$('#status').setAttribute('aria-hidden','false');guest(-1);$('#stTitle').textContent='Sending…';$('#stSub').textContent='Straight to the kitchen screen.';
 log(`Table 12 placed order #${o.no} from their phone`);
 const from=$('#placeOrder').getBoundingClientRect(),toEl=$('#kNew'),vis=toEl.offsetParent!==null;
 const fin=()=>{renderKDS();guest(0);playClip('newOrder',sayOrder(o))};
 if(!vis||reduce){fin();return}
 const to=toEl.getBoundingClientRect(),f=document.createElement('div');f.className='flyer';f.textContent=`Table 12 · #${o.no}`;document.body.appendChild(f);
 const x0=from.left+from.width/2-60,y0=from.top,x1=to.left+20,y1=to.top+10;
 f.animate([{transform:`translate(${x0}px,${y0}px) scale(.7) rotate(-6deg)`,opacity:0},{transform:`translate(${(x0+x1)/2}px,${Math.min(y0,y1)-140}px) scale(1.1) rotate(8deg)`,opacity:1,offset:.5},{transform:`translate(${x1}px,${y1}px) scale(1) rotate(0)`,opacity:1}],{duration:1100,easing:'cubic-bezier(.5,0,.2,1)'}).onfinish=()=>{f.remove();fin()};}

/* ---------- seed a lively pass ---------- */
{const a=mkOrder(4,[{id:'indian0',q:2},{id:'indian22',q:3}],'',false),b=mkOrder(9,[{id:'pizza0',q:1},{id:'app6',q:1}],'No jalapeño',false);
 a.t0-=7*60e3;b.t0-=2*60e3;a.st='cook';a.tc=Date.now()-3e3;renderKDS();renderWaiters();log('Pass opened for dinner service');}

/* ---------- intro → stage ---------- */
function enter(){if(document.body.dataset.in)return;document.body.dataset.in=1;card.classList.add('fly');
 setTimeout(()=>{$('#intro').classList.add('gone');$('#stage').classList.add('in');requestAnimationFrame(flowFx)},reduce?0:650)}
$('#scan').addEventListener('click',enter);
setCat(cur);

/* ---------- mobile tabs ---------- */
function showCol(v){$$('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.view===v));$$('.col').forEach(c=>c.classList.toggle('show',c.dataset.col===v));if(v==='guest')requestAnimationFrame(flowFx)}
$('.tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b)showCol(b.dataset.view)});showCol('guest');
const mobile=()=>matchMedia('(max-width:820px)').matches;

/* ---------- autoplay for presenting ---------- */
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function tap(el){if(!el)return;const r=el.getBoundingClientRect();const t=document.createElement('div');t.className='tap';t.style.left=r.left+r.width/2+'px';t.style.top=r.top+r.height/2+'px';document.body.appendChild(t);setTimeout(()=>t.remove(),700);await wait(260);el.click()}
let playing=false;
$('#play').addEventListener('click',async()=>{if(playing)return;playing=true;$('#play').classList.add('on');
 try{
  if(!document.body.dataset.in){await tap($('#scan'));await wait(1600)}
  ['#sheet','#search','#review','#status'].forEach(s=>$(s).setAttribute('aria-hidden','true'));
  if(mobile())showCol('guest');
  await tap($('.cat[data-c="indian"]'));await wait(900);
  flow.scrollTo({left:130,behavior:'smooth'});await wait(900);flow.scrollTo({left:0,behavior:'smooth'});await wait(700);
  await tap($('.fc[data-id="indian0"]'));await wait(1200);await tap($('#sheetAdd'));await wait(700);
  await tap($('#openSearch'));await wait(500);
  for(const ch of 'naan'){qi.value+=ch;doSearch();await wait(160)}await wait(500);
  await tap($('#results [data-add="indian24"]'));await wait(600);await tap($('#closeSearch'));await wait(500);
  await tap($('.cat[data-c="dessert"]'));await wait(900);await tap($('.fc[data-id="dessert4"] .plus'));await wait(700);
  await tap($('#cartbar'));await wait(900);$('#rvNote').value='Medium spicy, please';await wait(600);
  await tap($('#placeOrder'));await wait(2200);
  const mine=orders.filter(o=>o.mine).pop();if(!mine||mine.st!=='new')return;
  if(mobile()){showCol('kitchen');await wait(800)}
  await tap($(`[data-act="${mine.no}"]`));await wait(2600);
  await tap($(`[data-act="${mine.no}"]`));await wait(1800);
  if(mobile()){showCol('waiter');await wait(900)}
  await wait(1200);await tap($('#served'));await wait(800);
  if(mobile())showCol('guest');
 }finally{playing=false;$('#play').classList.remove('on')}
});
}
