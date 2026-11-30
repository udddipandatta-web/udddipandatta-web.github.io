/* Operator app: kitchen display, floor team auto-assignment, payments, voice announcements */
{
const {$,$$,esc,byId,ALL,inr,bill,alNames,mk,now,load,save,subscribe,nextNo,heartbeat,payLabel,send,listen,validOrder,validUpd,STATUS_RANK}=window.T;
heartbeat();

let orders=load();
const SIX_H=6*3600e3;
if(!orders.some(o=>Date.now()-o.t0<SIX_H)){
 const n=nextNo();
 orders=[
  {no:n,table:4,items:[{id:'indian8',q:2},{id:'indian13',q:3}],note:'',al:[],pay:{m:'upi',st:'paid',by:'ra•••@okicici',ref:'TRD7Q2KX'},t0:Date.now()-7*60e3,tc:Date.now()-3e3,st:'cook',src:'seed'},
  {no:n+1,table:9,items:[{id:'pizza0',q:1},{id:'app3',q:1}],note:'No jalapeño',al:['N'],pay:{m:'table',st:'due'},t0:Date.now()-2*60e3,st:'new',src:'seed'}];
 save(orders);orders=load()}
const seen=new Set(orders.map(o=>o.no));
const commit=()=>{save(orders);orders=load();render()};
/* tell the guest's phone what happened to their order */
function pub(o){if(!o||o.src!=='guest')return;send({k:'upd',no:o.no,st:o.st,waiter:o.waiter,pay:{st:o.pay.st,ref:o.pay.ref,by:o.pay.m==='table'&&o.pay.st==='paid'?'Card at table':''}})}

/* ---------- voice: one calm recorded voice for every announcement ----------
   Browsers block sound until someone taps the page, which is why the very first announcement used to fall
   back to the robotic device voice. Now the clips are decoded up front, one tap on "Start service" unlocks
   sound, and announcements are built only from recorded clips: the device voice is never used. */
const SEG='../voice/seg-',TEAM_CLIPS=['ravi','meera','arjun','sana'];
const CLIP_FILES={newOrder:SEG+'new-order.mp3',ready:SEG+'ready.mp3'};
for(let t=1;t<=16;t++)CLIP_FILES['t'+t]=SEG+'table-'+t+'.mp3';
TEAM_CLIPS.forEach(n=>CLIP_FILES['c-'+n]=SEG+'collect-'+n+'.mp3');
let annOn=true,actx=null;const buf={},queue=[];let playing=false;
function ctx(){if(!actx){const AC=window.AudioContext||window.webkitAudioContext;if(AC)actx=new AC()}return actx}
/* the earlier whole-sentence recordings (same calm voice) stand in until the per-table clips are in place */
const OLD_CLIPS={newOrder:'../voice/new-order.mp3','old-meera':'../voice/ready-meera.mp3','old-arjun':'../voice/ready-arjun.mp3'};
async function decode(c,u){const r=await fetch(u);if(!r.ok)throw 0;const ab=await r.arrayBuffer();return new Promise((res,rej)=>c.decodeAudioData(ab,res,rej))}
async function loadClips(){const c=ctx();if(!c)return;await Promise.all(Object.entries(CLIP_FILES).map(async([k,u])=>{
 try{buf[k]=await decode(c,u)}catch(e){if(OLD_CLIPS[k])try{buf[k]=await decode(c,OLD_CLIPS[k])}catch(e2){}}}));
 if(!buf.ready)await Promise.all(['old-meera','old-arjun'].map(async k=>{try{buf[k]=await decode(c,OLD_CLIPS[k])}catch(e){}}))}
const clipsReady=loadClips();
function playNext(){if(playing||!queue.length)return;const c=ctx();if(!c||c.state!=='running'){soundHint(true);return}
 const keys=queue.shift().filter(k=>buf[k]);if(!keys.length){playNext();return}
 playing=true;let t=c.currentTime+0.05;
 keys.forEach((k,i)=>{const s=c.createBufferSource();s.buffer=buf[k];s.connect(c.destination);s.start(t);t+=buf[k].duration-(i<keys.length-1?0.08:0)+0.12});
 setTimeout(()=>{playing=false;playNext()},(t-c.currentTime)*1000+150)}
function say(keys){if(!annOn)return;queue.push(keys);if(queue.length>6)queue.shift();clipsReady.then(playNext)}
const tableKey=n=>n>=1&&n<=16?'t'+n:null;
const sayNew=o=>say(['newOrder',tableKey(o.table)].filter(Boolean));
const sayReady=(o,name)=>{const n=name.toLowerCase(),k='c-'+n;clipsReady.then(()=>{if(buf.ready)say([tableKey(o.table),'ready',k]);else say([buf['old-'+n]?'old-'+n:'old-meera'])})};
const annBtn=$('#annBtn');
function syncAnn(){annBtn.classList.toggle('on',annOn);annBtn.setAttribute('aria-pressed',annOn);annBtn.querySelector('b').textContent=annOn?'On':'Off'}
function soundHint(show){const u=$('#unlock');if(u&&show&&annOn)u.hidden=false}
async function unlock(){const c=ctx();if(c&&c.state!=='running'){try{await c.resume()}catch(e){}}
 /* a near-silent blip inside the tap gesture keeps Safari's audio unlocked */
 if(c){const g=c.createGain();g.gain.value=0.0001;const o=c.createOscillator();o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+0.05)}
 $('#unlock').hidden=true;playNext()}
$('#unlockBtn').addEventListener('click',unlock);
addEventListener('pointerdown',()=>{const c=ctx();if(c&&c.state!=='running')unlock()},{passive:true});
syncAnn();annBtn.addEventListener('click',()=>{annOn=!annOn;queue.length=0;syncAnn();if(annOn)unlock()});

/* ---------- activity feed ---------- */
function log(t,bold){const li=document.createElement('li'),tm=document.createElement('time'),sp=document.createElement('span');tm.textContent=now();
 if(bold){const b=document.createElement('b');b.textContent=bold;sp.append(b)}sp.append(document.createTextNode(t));li.append(tm,sp);$('#feed').prepend(li);
 while($('#feed').children.length>40)$('#feed').lastElementChild.remove()}

/* ---------- kitchen ---------- */
const hot=new Set();
const age=o=>{const a=Math.max(0,Math.floor((Date.now()-o.t0)/1000));return String(Math.floor(a/60)).padStart(2,'0')+':'+String(a%60).padStart(2,'0')};
const payBadge=o=>o.pay.st==='paid'?`<span class="pb paid">Paid · ${esc(payLabel(o.pay))}</span>`:`<span class="pb due">${esc(payLabel(o.pay))}</span>`;
function tkHTML(o){const btn={new:'Start cooking',cook:'Mark ready',ready:o.waiter?`With ${esc(o.waiter)}`:'Assigning…'}[o.st];
 const p=o.st==='cook'?Math.min(100,(Date.now()-o.tc)/90):0;
 return `<div class="tk ${o.st} ${hot.has(o.no)?'hot':''}" data-o="${o.no}" style="--p:${p}%">
  <div class="tk-h"><b>Table ${o.table}</b><span data-age>${age(o)}</span></div>
  <p class="tk-t">#${o.no} · ${o.items.reduce((a,i)=>a+i.q,0)} items ${payBadge(o)}</p>
  ${o.al.length?`<p class="tk-al">Allergy: ${esc(alNames(o.al).join(', '))}</p>`:''}
  <ul>${o.items.map(i=>{const d=byId[i.id],bad=d.al.some(c=>o.al.includes(c));return `<li class="${bad?'bad':''}"><span class="x">${i.q}×</span>${mk(d)}${esc(d.name)}${bad?'<em>check allergen</em>':''}</li>`}).join('')}</ul>
  ${o.note?`<p class="nt">“${esc(o.note)}”</p>`:''}
  ${o.st==='ready'&&o.waiter?`<p class="who">Waiter ${esc(o.waiter)} is on the way</p>`:''}
  <button class="tk-b" data-act="${o.no}">${btn}</button></div>`}
function renderKDS(){const g={new:[],cook:[],ready:[]};orders.filter(o=>o.st!=='served').forEach(o=>g[o.st].push(o));
 $('#kNew').innerHTML=g.new.map(tkHTML).join('');$('#kCook').innerHTML=g.cook.map(tkHTML).join('');$('#kReady').innerHTML=g.ready.map(tkHTML).join('');
 $('#cNew').textContent=g.new.length;$('#cCook').textContent=g.cook.length;$('#cReady').textContent=g.ready.length;
 $('#kdsCount').textContent=g.new.length+g.cook.length+g.ready.length;hot.clear()}
$('.kds').addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b)advance(+b.dataset.act)});
function advance(no){const o=orders.find(x=>x.no===no);if(!o)return;
 if(o.st==='new'){o.st='cook';o.tc=Date.now();log(`Chef started table ${o.table} (#${o.no})`);commit();pub(o)}
 else if(o.st==='cook'){o.st='ready';log(`Table ${o.table} ready at the pass`);commit();setTimeout(()=>assign(no),700)}}
setInterval(()=>{orders.forEach(o=>{const el=$(`.tk[data-o="${o.no}"]`);if(!el)return;
  if(o.st==='cook')el.style.setProperty('--p',Math.min(100,(Date.now()-o.tc)/90)+'%');
  const a=el.querySelector('[data-age]');if(a)a.textContent=age(o)});
 $('#clock').textContent=now()},1000);
$('#clock').textContent=now();

/* ---------- floor: waiter auto-assignment ---------- */
const TEAM=[{n:'Ravi',z:'Tables 1–8',base:1},{n:'Meera',z:'Tables 9–16',base:0},{n:'Arjun',z:'Tables 9–16',base:2},{n:'Sana',z:'Private dining',base:1}];
const loadOf=w=>w.base+orders.filter(o=>o.waiter===w.n&&o.st==='ready').length;
let pick='';
function renderWaiters(){$('#waiters').innerHTML=TEAM.map(w=>{const l=Math.min(4,loadOf(w));return `<div class="wt ${pick===w.n?'pick':''}"><div class="av">${w.n[0]}</div><div><b>${w.n}</b><span>${w.z}</span></div><div class="ld" title="${l} active tables">${[0,1,2,3].map(i=>`<i class="${i<l?'on':''}"></i>`).join('')}</div></div>`}).join('')}
function assign(no){const o=orders.find(x=>x.no===no);if(!o||o.st!=='ready'||o.waiter)return;
 const zone=o.table<=8?'Tables 1–8':o.table<=16?'Tables 9–16':'Private dining';
 const pool=TEAM.filter(w=>w.z===zone);const w=(pool.length?pool:TEAM).slice().sort((a,b)=>loadOf(a)-loadOf(b))[0];
 o.waiter=w.n;pick=w.n;log(` auto-assigned to table ${o.table}: covers ${w.z.toLowerCase()}, least busy`,w.n);commit();pub(orders.find(x=>x.no===no));
 sayReady(o,w.n);
 if(o.src==='seed')setTimeout(()=>served(no),6000)}
function renderAlerts(){const list=orders.filter(o=>o.st==='ready'&&o.waiter&&o.src!=='seed');
 $('#alerts').innerHTML=list.map(o=>`<div class="alert"><p class="al-k">New pickup</p><p class="al-t">Table ${o.table} · #${o.no}</p><p class="al-s">${esc(o.waiter)}, please collect ${o.items.reduce((a,i)=>a+i.q,0)} items from the pass.${o.al.length?` Allergy: ${esc(alNames(o.al).join(', '))}.`:''}</p><button class="add-big" data-served="${o.no}">Mark served</button></div>`).join('')}
$('#alerts').addEventListener('click',e=>{const b=e.target.closest('[data-served]');if(b)served(+b.dataset.served)});
function served(no){const o=orders.find(x=>x.no===no);if(!o||o.st==='served')return;const el=$(`.tk[data-o="${no}"]`);
 const fin=()=>{o.st='served';pick='';log(`Table ${o.table} served by ${o.waiter}`);commit();pub(orders.find(x=>x.no===no))};
 if(el){el.classList.add('out');setTimeout(fin,450)}else fin()}

/* ---------- payments ---------- */
function renderPay(){const today=orders.filter(o=>Date.now()-o.t0<SIX_H*4);
 let paid=0,due=0;today.forEach(o=>{const t=bill(o.items).total;if(o.pay.st==='paid')paid+=t;else due+=t});
 $('#kPaid').textContent=inr(paid);$('#kDue').textContent=inr(due);$('#kCount').textContent=today.length;
 $('#payList').innerHTML=today.slice().reverse().map(o=>{const b=bill(o.items);return `<li><div><b>Table ${o.table}</b><span>#${o.no} · ${esc(o.pay.by||payLabel(o.pay))}${o.pay.ref?' · '+esc(o.pay.ref):''}</span></div><div class="amt">${inr(b.total)}${o.pay.st==='paid'?'<em class="pb paid">Paid</em>':`<button class="pb due" data-paid="${o.no}">Mark paid</button>`}</div></li>`}).join('')||'<li class="empty">No orders yet.</li>'}
$('#payList').addEventListener('click',e=>{const b=e.target.closest('[data-paid]');if(!b)return;const o=orders.find(x=>x.no===+b.dataset.paid);if(!o)return;
 o.pay.st='paid';o.pay.by=o.pay.m==='table'?'Card at table':o.pay.by;o.pay.ref='TRD'+Math.random().toString(36).slice(2,8).toUpperCase();log(`Table ${o.table} paid ${inr(bill(o.items).total)}`);commit();pub(orders.find(x=>x.no===o.no))});

function render(){renderKDS();renderWaiters();renderAlerts();renderPay()}

/* ---------- orders arriving from the guest app ---------- */
function intake(list){orders=list;
 list.filter(o=>!seen.has(o.no)).forEach(o=>{seen.add(o.no);hot.add(o.no);
  log(` placed order #${o.no} from their phone${o.pay.st==='paid'?`, paid ${inr(bill(o.items).total)} by ${payLabel(o.pay)}`:''}`,`Table ${o.table}`);
  sayNew(o)});
 render()}
subscribe(intake);

/* ---------- live relay: orders from guests' own phones ---------- */
const LOADED=Date.now();
let resetAt=+localStorage.getItem('trident.resetAt')||0;
const liveEl=$('.live');
function fromRelay(m,t){
 if(m.k==='reset'){if(t>resetAt){resetAt=t;try{localStorage.setItem('trident.resetAt',String(t))}catch(e){}save([]);orders=[];render()}return}
 if(m.k==='order'){const o=validOrder({...(m.o||{}),src:'guest',st:'new',waiter:''});if(!o||t<resetAt||Math.abs(o.t0-t)>36e5)return;
  if(orders.some(x=>x.no===o.no))return;
  const fresh=t>LOADED-5000;
  orders.push(o);save(orders);orders=load();
  if(fresh)intake(orders);else{seen.add(o.no);render()}
  return}
 if(m.k==='upd'){const u=validUpd(m);if(!u||t<resetAt)return;const o=orders.find(x=>x.no===u.no&&x.src==='guest');if(!o)return;
  let changed=false;
  if(STATUS_RANK[u.st]>STATUS_RANK[o.st]){o.st=u.st;if(u.st==='cook'&&!o.tc)o.tc=t;changed=true}
  if(u.waiter&&!o.waiter){o.waiter=u.waiter;changed=true}
  if(u.pay&&u.pay.st==='paid'&&o.pay.st!=='paid'){o.pay.st='paid';o.pay.ref=u.pay.ref;if(u.pay.by)o.pay.by=u.pay.by;changed=true}
  if(changed){save(orders);orders=load();render()}}}
listen('12h',fromRelay,ok=>{liveEl.textContent=ok?'Live · phones connected':'Reconnecting…';liveEl.classList.toggle('off',!ok)});

/* simulate a guest when presenting without a phone */
const PICKS=ALL.filter(d=>d.img);
$('#sim').addEventListener('click',()=>{const n=1+Math.floor(Math.random()*3),items=[];
 for(let i=0;i<n;i++){const d=PICKS[Math.floor(Math.random()*PICKS.length)];if(!items.some(x=>x.id===d.id))items.push({id:d.id,q:1+Math.floor(Math.random()*2)})}
 const m=['upi','card','table','room'][Math.floor(Math.random()*4)];
 const o={no:nextNo(),table:9+Math.floor(Math.random()*8),items,note:'',al:Math.random()<.3?['N']:[],pay:{m,st:m==='table'?'due':'paid',by:m==='card'?'Visa ···· 1111':m==='room'?'Room 412':m==='upi'?'gu•••@oksbi':'',ref:m==='table'?'':'TRD'+Math.random().toString(36).slice(2,8).toUpperCase()},t0:Date.now(),st:'new',src:'sim'};
 orders.push(o);save(orders);intake(load())});

$('#reset').addEventListener('click',async()=>{const t=Date.now();resetAt=t;try{localStorage.setItem('trident.resetAt',String(t))}catch(e){}save([]);await send({k:'reset'});location.reload()});

/* mobile tabs */
function showCol(v){$$('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.view===v));$$('.col').forEach(c=>c.classList.toggle('show',c.dataset.col===v))}
$('.tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b)showCol(b.dataset.view)});

log('Pass opened for dinner service');render();
}
