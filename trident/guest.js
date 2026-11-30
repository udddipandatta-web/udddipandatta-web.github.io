/* Guest app: menu, allergies, cart, payment (demo), live order status */
{
const {$,$$,esc,MENU,ALL,byId,catOf,img,reduce,TAX,inr,bill,ALLERGENS,alNames,icon,petal,smallRosette,mk,meta,MAX_PER_DISH,MAX_ITEMS,clean}=window.T;
$$('.petals').forEach(smallRosette);

/* table number comes from the QR link (?t=12) */
const tParam=parseInt(new URLSearchParams(location.search).get('t'),10);
/* without ?t= in the link (the presentation QR), each phone gets its own table so orders are easy to tell apart */
let TABLE=Number.isInteger(tParam)&&tParam>=1&&tParam<=60?tParam:+sessionStorage.getItem('trident.table');
if(!(TABLE>=1&&TABLE<=60)){TABLE=1+Math.floor(Math.random()*16);try{sessionStorage.setItem('trident.table',String(TABLE))}catch(e){}}
$('#phTable').textContent='Table '+TABLE;
const h=new Date().getHours();$('#greet').textContent=h<12?'Good morning.':h<17?'Good afternoon.':'Good evening.';

/* ---------- state ---------- */
const ORDER_GAP=8000;let lastOrder=0;
let cur=MENU[0].id;const cart=new Map();
let myAl=[];try{myAl=JSON.parse(sessionStorage.getItem('trident.al')||'[]').filter(c=>ALLERGENS[c])}catch(e){}
const clash=d=>d.al.filter(c=>myAl.includes(c));

/* ---------- menu ---------- */
const cats=$('#cats');
cats.innerHTML=MENU.map(c=>`<button class="cat" role="tab" data-c="${c.id}">${icon(c.icon)}${esc(c.name)}</button>`).join('');
cats.addEventListener('click',e=>{const b=e.target.closest('.cat');if(b)setCat(b.dataset.c,true)});

function warnTag(d){const c=clash(d);return c.length?`<span class="al-warn" title="Contains ${esc(alNames(c).join(', '))}">Contains ${esc(alNames(c).join(', ').toLowerCase())}</span>`:''}
function rowHTML(d,i,hl){const q=cart.get(d.id)||0;let nm=esc(d.name);
 if(hl){const k=nm.toLowerCase().indexOf(hl.toLowerCase());if(k>-1)nm=nm.slice(0,k)+'<mark>'+nm.slice(k,k+hl.length)+'</mark>'+nm.slice(k+hl.length)}
 return `<li class="row ${clash(d).length?'clash':''}" data-id="${d.id}" style="--d:${Math.min(i,10)*45}ms">
  <div class="th">${d.img?`<img src="${img(d.img)}" alt="" loading="lazy" decoding="async">`:icon(catOf(d.cat).icon)}</div>
  <div>${hl?`<div class="res-cat">${esc(catOf(d.cat).name)}</div>`:''}<div class="nm">${mk(d)}${nm}${d.spicy?'<span class="chili">●</span>':''}</div>
  <div class="ds">${esc(d.desc)}</div><div class="kc"><b class="pr">${inr(d.price)}</b>${meta(d)?' · '+meta(d):''}</div>${warnTag(d)}</div>
  <button class="add ${q?'has':''}" data-add="${d.id}" aria-label="Add ${esc(d.name)}">${q||'+'}</button></li>`}

function setCat(id,scroll){cur=id;const c=catOf(id);
 $$('.cat').forEach(b=>b.classList.toggle('on',b.dataset.c===id));
 const b=$(`.cat[data-c="${id}"]`);if(scroll&&b)cats.scrollTo({left:b.offsetLeft-18,behavior:'smooth'});
 $('#secHead').innerHTML=`<svg viewBox="-24 -24 48 48"><g>${[0,45,90,135,180,225,270,315].map(a=>`<path transform="rotate(${a})" d="${petal(3,20,6)}"/>`).join('')}</g></svg><div><h3>${esc(c.name)}</h3><span class="n">${c.items.length} dishes</span></div>`;
 const feat=c.items.filter(d=>d.img);
 $('#flow').innerHTML=feat.map(d=>`<div class="fc" data-id="${d.id}"><div class="ph"><img src="${img(d.img)}" alt="${esc(d.name)}" decoding="async">${mk(d)}${clash(d).length?'<span class="fc-al">Allergen</span>':''}<button class="plus" data-add="${d.id}" aria-label="Add ${esc(d.name)}">+</button><div class="fn"><b>${esc(d.name)}</b><span>${inr(d.price)}${meta(d)?' · '+meta(d):''}</span></div></div></div>`).join('');
 $('#flowDots').innerHTML=feat.map(()=>'<i></i>').join('');
 $('#listCat').textContent=c.name;
 $('#list').innerHTML=c.items.map((d,i)=>rowHTML(d,i)).join('');
 flow.scrollLeft=0;requestAnimationFrame(flowFx)}
/* 3D cover-flow */
const flow=$('#flow');let fq=0;
function flowFx(){fq=0;const mid=flow.scrollLeft+flow.clientWidth/2;let best=0,bd=1e9;
 [...flow.children].forEach((el,i)=>{const o=(el.offsetLeft+el.offsetWidth/2-mid)/130,a=Math.max(-1.8,Math.min(1.8,o)),A=Math.abs(a);
  el.style.transform=`perspective(700px) translateX(${a*-18}px) rotateY(${-a*40}deg) translateZ(${-A*120}px) scale(${1-A*.06})`;
  el.style.zIndex=100-Math.round(A*10);el.style.filter=A>.5?'brightness(.96)':'';el.classList.toggle('c',A<.5);
  if(A<bd){bd=A;best=i}});
 $$('#flowDots i').forEach((d,i)=>d.classList.toggle('on',i===best))}
flow.addEventListener('scroll',()=>{if(!fq)fq=requestAnimationFrame(flowFx)},{passive:true});
addEventListener('resize',()=>requestAnimationFrame(flowFx));

/* add / open */
$('#screen').addEventListener('click',e=>{
 if(e.target.closest('.review,.status,.search,.sheet'))return;
 const a=e.target.closest('[data-add]');if(a){e.stopPropagation();addItem(a.dataset.add,1,a);return}
 const r=e.target.closest('.row,.fc');if(r)openSheet(r.dataset.id)});
const cartCount=()=>[...cart.values()].reduce((a,b)=>a+b,0);
const cartItems=()=>[...cart].map(([id,q])=>({id,q}));
function addItem(id,n,from){if(!byId[id])return;const have=cart.get(id)||0;
 if(n>0)n=Math.min(n,MAX_PER_DISH-have,MAX_ITEMS-cartCount());
 if(n!==0){cart.set(id,have+n);if(cart.get(id)<=0)cart.delete(id)}
 else if(from){from.animate([{transform:'translateX(0)'},{transform:'translateX(-4px)'},{transform:'translateX(4px)'},{transform:'translateX(0)'}],{duration:260});return}
 syncCart();
 if(from)from.animate([{transform:'scale(1)'},{transform:'scale(1.25)'},{transform:'scale(1)'}],{duration:350,easing:'ease-out'});
 $$(`[data-add="${id}"].add`).forEach(b=>{const q=cart.get(id)||0;b.classList.toggle('has',!!q);b.textContent=q||'+'})}
function syncCart(){const n=cartCount(),cb=$('#cartbar');
 cb.hidden=false;cb.classList.toggle('show',n>0);$('#cartCount').textContent=`${n} item${n===1?'':'s'}`;
 $('#cartSum').textContent=n?'· '+inr(bill(cartItems()).sub):'';
 cb.classList.remove('bump');void cb.offsetWidth;cb.classList.add('bump')}

/* dish sheet */
let sheetId=null,sheetQ=1;
function openSheet(id){const d=byId[id];if(!d)return;sheetId=id;sheetQ=1;$('#sheetQty').textContent=1;
 const w=$('#sheetImgWrap');w.classList.toggle('noimg',!d.img);
 if(d.img){$('#sheetImg').src=img(d.img);$('#sheetImg').alt=d.name;$('#sheetImg').style.display=''}else $('#sheetImg').style.display='none';
 $('#sheetCat').textContent=catOf(d.cat).name;$('#sheetName').textContent=d.name;$('#sheetDesc').textContent=d.desc;
 $('#sheetPrice').textContent=inr(d.price);
 $('#sheetMeta').innerHTML=`${mk(d)} ${d.vegan?'Vegan':d.veg?'Vegetarian':'Non-vegetarian'}${d.spicy?' · <span class="chili">●</span> Spicy':''}${meta(d)?' · '+meta(d):''}`;
 const c=clash(d),box=$('#sheetAl');
 box.className='al-box'+(c.length?' bad':'');
 box.innerHTML=c.length?`<b>Contains ${esc(alNames(c).join(', ').toLowerCase())}</b>, which you asked us to avoid.`:
  d.al.length?`<b>Allergens</b> ${d.al.map(x=>`<span>${esc(ALLERGENS[x])}</span>`).join('')}`:'<b>Allergens</b> None of the major allergens listed';
 $('#sheetAdd').textContent=`Add to order · ${inr(d.price)}`;
 $('#sheet').setAttribute('aria-hidden','false')}
const closeSheet=()=>$('#sheet').setAttribute('aria-hidden','true');
$('#sheet').addEventListener('click',e=>{if(e.target.closest('[data-close]'))closeSheet();const q=e.target.closest('[data-q]');
 if(q){sheetQ=Math.max(1,Math.min(Math.max(1,MAX_PER_DISH-(cart.get(sheetId)||0)),sheetQ+ +q.dataset.q));$('#sheetQty').textContent=sheetQ;$('#sheetAdd').textContent=`Add to order · ${inr(byId[sheetId].price*sheetQ)}`}});
$('#sheetAdd').addEventListener('click',()=>{addItem(sheetId,sheetQ);closeSheet()});

/* ---------- dish guide ---------- */
const E=window.Explain,exChat=$('#exChat');let exId=null,exTimer=0;
function bubble(cls,text,typed){const p=document.createElement('p');p.className='ex-msg '+cls;exChat.append(p);
 if(!typed||reduce){p.textContent=text;exChat.scrollTop=exChat.scrollHeight;return Promise.resolve()}
 $('#explain').classList.add('talking');const words=text.split(' ');let i=0;
 return new Promise(res=>{clearInterval(exTimer);exTimer=setInterval(()=>{p.textContent=words.slice(0,++i).join(' ');exChat.scrollTop=exChat.scrollHeight;
  if(i>=words.length){clearInterval(exTimer);$('#explain').classList.remove('talking');res()}},70)})}
const CHIPS=['Is it spicy?','What goes with it?','Portion size?','Any allergens?'];
function chips(){const d=byId[exId],p=E.pairing(d);
 $('#exChips').innerHTML=CHIPS.map(c=>`<button data-ask="${esc(c)}">${esc(c)}</button>`).join('')+p.ids.filter(id=>byId[id]&&id!==exId).map(id=>`<button class="pair" data-pair="${id}">+ ${esc(byId[id].name)}</button>`).join('')}
async function openExplain(id){const d=byId[id];if(!d)return;exId=id;exChat.innerHTML='';
 $('#exName').textContent=d.name;$('#exAdd').textContent=`Add to order · ${inr(d.price)}`;chips();
 $('#explain').setAttribute('aria-hidden','false');
 await bubble('bot',E.describe(d),true);
 const t=document.createElement('div');t.className='ex-tags';t.innerHTML=E.tags(d).map(x=>`<span>${esc(x)}</span>`).join('');exChat.append(t);
 if(clash(d).length)await bubble('bot warn',E.allergenText(d,myAl),true)}
async function ask(q){q=clean(q,80);if(!q||!exId)return;bubble('me',q);await new Promise(r=>setTimeout(r,350));await bubble('bot',E.answer(byId[exId],q,myAl),true)}
$('#sheetExplain').addEventListener('click',()=>{const id=sheetId;closeSheet();setTimeout(()=>openExplain(id),reduce?0:250)});
$('#exChips').addEventListener('click',e=>{const a=e.target.closest('[data-ask]');if(a){ask(a.dataset.ask);return}
 const p=e.target.closest('[data-pair]');if(p){addItem(p.dataset.pair,1,p);bubble('bot',`Added ${byId[p.dataset.pair].name} to your order.`)}});
$('#exAsk').addEventListener('submit',e=>{e.preventDefault();const v=$('#exQ').value;$('#exQ').value='';ask(v)});
$('#exAdd').addEventListener('click',()=>{addItem(exId,1);$('#explain').setAttribute('aria-hidden','true')});
$('#explain').addEventListener('click',e=>{if(e.target.closest('[data-close]')){clearInterval(exTimer);$('#explain').classList.remove('talking');$('#explain').setAttribute('aria-hidden','true')}});
$('#sheetImgWrap').addEventListener('pointermove',e=>{const r=e.currentTarget.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;$('#sheetImg').style.transform=`scale(1.08) translate(${x*-14}px,${y*-10}px)`});
$('#sheetImgWrap').addEventListener('pointerleave',()=>$('#sheetImg').style.transform='');

/* allergies */
function renderAl(){
 $('#alPick').innerHTML=Object.entries(ALLERGENS).map(([c,n])=>`<button role="switch" aria-checked="${myAl.includes(c)}" data-al="${c}">${esc(n)}</button>`).join('');
 const n=myAl.length;$('#alCount').hidden=!n;$('#alCount').textContent=n;
 const s=$('#alStrip');s.hidden=!n;s.textContent=n?`Avoiding ${alNames(myAl).join(', ').toLowerCase()}. Dishes that contain them are marked.`:'';
 try{sessionStorage.setItem('trident.al',JSON.stringify(myAl))}catch(e){}}
$('#alPick').addEventListener('click',e=>{const b=e.target.closest('[data-al]');if(!b)return;const c=b.dataset.al;
 myAl=myAl.includes(c)?myAl.filter(x=>x!==c):[...myAl,c];renderAl();setCat(cur)});
$('#openAllergy').addEventListener('click',()=>$('#allergy').setAttribute('aria-hidden','false'));
$('#alStrip').addEventListener('click',()=>$('#allergy').setAttribute('aria-hidden','false'));
$('#allergy').addEventListener('click',e=>{if(e.target.closest('[data-close]'))$('#allergy').setAttribute('aria-hidden','true')});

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
const billHTML=b=>`<div><dt>Subtotal</dt><dd>${inr(b.sub)}</dd></div><div><dt>GST ${Math.round(TAX*100)}%</dt><dd>${inr(b.tax)}</dd></div><div class="tot"><dt>Total</dt><dd>${inr(b.total)}</dd></div>`;
function renderReview(){
 $('#rvList').innerHTML=[...cart].map(([id,q])=>{const d=byId[id];return `<li><div class="th">${d.img?`<img src="${img(d.img)}" alt="">`:''}</div><div><div class="nm" style="display:flex;gap:6px;align-items:center">${mk(d)}${esc(d.name)}</div><div class="kc">${inr(d.price)} each${clash(d).length?` · <span class="al-warn">Contains ${esc(alNames(clash(d)).join(', ').toLowerCase())}</span>`:''}</div></div><div class="q"><button data-rq="${id}" data-n="-1" aria-label="Less">−</button>${q}<button data-rq="${id}" data-n="1" aria-label="More">+</button></div></li>`}).join('');
 $('#rvAl').hidden=!myAl.length;$('#rvAl').textContent=myAl.length?`The chef will see your allergies: ${alNames(myAl).join(', ')}.`:'';
 $('#rvBill').innerHTML=billHTML(bill(cartItems()))}
$('#cartbar').addEventListener('click',()=>{if(!cart.size)return;renderReview();$('#review').setAttribute('aria-hidden','false')});
$('#rvBack').addEventListener('click',()=>{$('#review').setAttribute('aria-hidden','true');rvErr('')});
$('#rvList').addEventListener('click',e=>{const b=e.target.closest('[data-rq]');if(!b)return;addItem(b.dataset.rq,+b.dataset.n);if(!cart.size){$('#review').setAttribute('aria-hidden','true');return}renderReview()});
function rvErr(t,el='#rvErr'){const e=$(el);e.textContent=t||'';e.hidden=!t}
$('#toPay').addEventListener('click',()=>{if(!cart.size)return;
 const wait=ORDER_GAP-(Date.now()-lastOrder);
 if(wait>0){rvErr(`Your last order is on its way. You can send another in ${Math.ceil(wait/1000)} s.`);return}
 rvErr('');openPay()});

/* ---------- payment (demo: no gateway, nothing stored) ---------- */
let method='upi';
function openPay(){$('#payBill').innerHTML=billHTML(bill(cartItems()));setMethod(method);rvErr('','#payErr');$('#pay').setAttribute('aria-hidden','false')}
function setMethod(m){method=m;$$('#methods [data-m]').forEach(b=>b.setAttribute('aria-checked',b.dataset.m===m));
 $$('.mform').forEach(f=>f.hidden=f.dataset.f!==m);const t=inr(bill(cartItems()).total);
 $('#payBtn').textContent={upi:`Pay ${t} by UPI`,card:`Pay ${t}`,room:`Charge ${t} to my room`,table:'Send order, pay later'}[m];rvErr('','#payErr')}
$('#methods').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(b)setMethod(b.dataset.m)});
$('#payBack').addEventListener('click',()=>$('#pay').setAttribute('aria-hidden','true'));
/* card input helpers */
$('#cNum').addEventListener('input',e=>{const v=e.target.value.replace(/\D/g,'').slice(0,19);e.target.value=v.replace(/(.{4})/g,'$1 ').trim()});
$('#cExp').addEventListener('input',e=>{let v=e.target.value.replace(/\D/g,'').slice(0,4);if(v.length>2)v=v.slice(0,2)+'/'+v.slice(2);e.target.value=v});
$$('#cCvv,#rNo').forEach(i=>i.addEventListener('input',e=>e.target.value=e.target.value.replace(/\D/g,'').slice(0,4)));
const luhn=n=>{let s=0,alt=false;for(let i=n.length-1;i>=0;i--){let d=+n[i];if(alt){d*=2;if(d>9)d-=9}s+=d;alt=!alt}return s%10===0};
const brand=n=>/^4/.test(n)?'Visa':/^(5[1-5]|2[2-7])/.test(n)?'Mastercard':/^3[47]/.test(n)?'Amex':/^(60|65|81|82|508)/.test(n)?'RuPay':'Card';
function checkPay(){
 if(method==='upi'){const v=$('#upiId').value.trim();if(!/^[a-zA-Z0-9._-]{2,50}@[a-zA-Z]{2,30}$/.test(v))return{err:'Enter a UPI ID like name@okhdfcbank.'};return{by:v.replace(/^(.{2}).*(@.*)$/,'$1•••$2')}}
 if(method==='card'){const n=$('#cNum').value.replace(/\D/g,''),[mm,yy]=$('#cExp').value.split('/').map(Number),cv=$('#cCvv').value;
  if(n.length<12||!luhn(n))return{err:'That card number does not look right.'};
  const d=new Date(),exp=new Date(2000+(yy||0),(mm||0));if(!(mm>=1&&mm<=12)||exp<=d)return{err:'Check the expiry date.'};
  if(!/^\d{3,4}$/.test(cv))return{err:'Enter the 3 or 4 digit CVV.'};
  return{by:`${brand(n)} ···· ${n.slice(-4)}`}}
 if(method==='room'){const r=$('#rNo').value,nm=clean($('#rName').value,30);if(!/^\d{3,4}$/.test(r)||nm.length<2)return{err:'Enter your room number and last name.'};return{by:`Room ${r}`}}
 return{by:''}}
function wipeCard(){['#cNum','#cExp','#cCvv','#upiId','#rNo','#rName'].forEach(s=>$(s).value='')}
let busy=false;
$('#payBtn').addEventListener('click',async()=>{if(busy||!cart.size)return;
 const c=checkPay();if(c.err){rvErr(c.err,'#payErr');return}
 busy=true;rvErr('','#payErr');wipeCard();
 const paid=method==='upi'||method==='card'||method==='room';
 if(paid){$('#paying').hidden=false;$('#payingT').textContent=method==='upi'?'Waiting for your UPI app…':method==='card'?'Confirming with your bank…':'Adding to your room bill…';
  await new Promise(r=>setTimeout(r,reduce?300:1800));$('#payingT').textContent='Payment confirmed';await new Promise(r=>setTimeout(r,reduce?100:700));$('#paying').hidden=true}
 placeOrder({m:method,st:method==='table'?'due':'paid',by:c.by,ref:paid?'TRD'+Math.random().toString(36).slice(2,8).toUpperCase():''});busy=false});

/* ---------- place order + live status ---------- */
let mine=null,simTimers=[],rank=-1,live=null,gotLive=false;
function placeOrder(pay){
 const items=cartItems().filter(i=>byId[i.id]&&Number.isInteger(i.q)&&i.q>0&&i.q<=MAX_PER_DISH);if(!items.length)return;
 lastOrder=Date.now();
 /* random order number, so orders from many phones never clash */
 const o={no:10000+Math.floor(Math.random()*90000),table:TABLE,items,note:clean($('#rvNote').value,120),al:[...myAl],pay,t0:Date.now(),st:'new',src:'guest'};
 const orders=window.T.load();orders.push(o);window.T.save(orders);mine=o.no;rank=-1;gotLive=false;
 const b=bill(items);
 $('#receipt').innerHTML=(pay.st==='paid'?`Paid <b>${inr(b.total)}</b> · ${esc(pay.by||window.T.payLabel(pay))}<br><span>Ref ${esc(pay.ref)} · Order #${o.no} · Table ${o.table}</span>`:`To pay at the table <b>${inr(b.total)}</b><br><span>Order #${o.no} · Table ${o.table}</span>`)+'<br><span id="liveNote">Sending to the kitchen screen…</span>';
 cart.clear();syncCart();$$('.add.has').forEach(x=>{x.classList.remove('has');x.textContent='+'});$('#rvNote').value='';
 $('#pay').setAttribute('aria-hidden','true');$('#review').setAttribute('aria-hidden','true');$('#status').setAttribute('aria-hidden','false');
 show({st:'new'});
 /* send to the operator screen on any device, then follow the kitchen's updates live */
 window.T.send({k:'order',o:window.T.forRelay(o)}).then(ok=>{const n=$('#liveNote');if(n)n.textContent=ok?'On the kitchen screen now.':'Could not reach the kitchen screen. Please tell your server.'});
 if(live)live.close();
 live=window.T.listen(String(Math.floor(o.t0/1000)-5),m=>{if(m.k!=='upd')return;const u=window.T.validUpd(m);if(!u||u.no!==mine)return;gotLive=true;simTimers.forEach(clearTimeout);show(u)});
 /* nobody at the operator screen? after a while, play the kitchen's part so the guest still sees the whole journey */
 simTimers.forEach(clearTimeout);simTimers=[];
 const steps=[[90000,{st:'cook'}],[100000,{st:'ready',waiter:'Meera'}],[108000,{st:'served',waiter:'Meera'}]];
 steps.forEach(([t,st])=>simTimers.push(setTimeout(()=>{if(!gotLive&&!window.T.operatorAlive())show(st)},t)))}
function show(o){const s=window.T.STATUS_RANK[o.st];if(s===undefined||s<rank)return;rank=s;
 $$('#steps li').forEach(li=>li.classList.toggle('done',+li.dataset.s<=s));
 const T=['Order received','Being cooked','On its way','Enjoy your meal'],S=['The chef has your order on screen.','Your dishes are on the stove.','Ready at the pass. Your server is on the way.','Served at your table.'];
 $('#stTitle').textContent=T[s];$('#stSub').textContent=S[s];$('.status .st-rose').classList.toggle('spin',s===1);
 $('#stWaiter').textContent=o.waiter?(s>=3?`Served by ${o.waiter}`:`${o.waiter} is bringing it over`):'Served to your table'}
window.T.subscribe(list=>{if(mine==null)return;const o=list.find(x=>x.no===mine);if(o){gotLive=true;show(o)}});
$('#orderMore').addEventListener('click',()=>$('#status').setAttribute('aria-hidden','true'));

/* overlays: mark the screen covered, close with Escape */
const OVL=['#sheet','#explain','#allergy','#search','#review','#pay','#status'].map(s=>$(s));
new MutationObserver(()=>{$('#screen').classList.toggle('covered',OVL.slice(3).some(o=>o.getAttribute('aria-hidden')==='false'))})
 .observe($('#screen'),{subtree:true,attributes:true,attributeFilter:['aria-hidden']});
addEventListener('keydown',e=>{if(e.key!=='Escape'||busy)return;const top=[...OVL].reverse().find(o=>o.getAttribute('aria-hidden')==='false'&&o.id!=='status');if(top)top.setAttribute('aria-hidden','true')});

const scr=$('#screen');scr.addEventListener('scroll',()=>{scr.scrollTop=0;scr.scrollLeft=0});
renderAl();setCat(cur);
}
