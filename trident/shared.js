/* Shared by the guest app (/trident/) and the operator app (/trident/operator/).
   No server: orders travel between the two apps through this browser's storage
   (BroadcastChannel + localStorage), so both must be open in the same browser. */
(function(){
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const deepFreeze=o=>{Object.values(o).forEach(v=>v&&typeof v==='object'&&deepFreeze(v));return Object.freeze(o)};
const MENU=deepFreeze(window.MENU),ALL=MENU.flatMap(c=>c.items),byId=Object.fromEntries(ALL.map(d=>[d.id,d]));
const catOf=id=>MENU.find(c=>c.id===id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const BASE=document.body.dataset.base||'';
const img=k=>`${BASE}img/${k}.webp`;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* money: sample prices, GST for a restaurant inside a five-star hotel */
const TAX=0.18;
const inr=n=>'₹'+Math.round(n).toLocaleString('en-IN');
function bill(items){const sub=items.reduce((a,i)=>a+(byId[i.id]?byId[i.id].price*i.q:0),0),tax=Math.round(sub*TAX);return{sub,tax,total:sub+tax}}

/* allergens */
const ALLERGENS={G:'Gluten',D:'Dairy',E:'Egg',P:'Peanut',N:'Tree nuts',F:'Fish',S:'Shellfish',Y:'Soy',Se:'Sesame',M:'Mustard'};
const alNames=codes=>codes.filter(c=>ALLERGENS[c]).map(c=>ALLERGENS[c]);

/* inlay icons */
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
const petal=(r1,r2,w)=>`M0 ${-r1}C${w} ${-(r1+r2)/2} ${w} ${-r2} 0 ${-r2}C${-w} ${-r2} ${-w} ${-(r1+r2)/2} 0 ${-r1}Z`;
function rosette(g,rings,draw){let h='';
 rings.forEach((r,ri)=>{for(let i=0;i<r.n;i++){const a=360/r.n*i+(r.off||0);
  h+=`<path class="${r.c||''}" transform="rotate(${a})" d="${r.d}" style="--l:${r.l};--d:${(draw?ri*.35+i*.03:0).toFixed(2)}s"/>`}});
 g.innerHTML=h}
const smallRosette=g=>rosette(g,[{n:8,d:petal(6,50,13),l:200},{n:8,d:petal(14,40,7),l:120,off:22.5},{n:1,d:'M-56 0a56 56 0 1 0 112 0a56 56 0 1 0-112 0',l:360}],false);

const mk=d=>`<span class="mk ${d.veg?'v':'n'}" title="${d.veg?'Vegetarian':'Non-vegetarian'}"></span>`;
const meta=d=>[d.kcal&&d.kcal+' kcal',d.g&&d.g+' g'].filter(Boolean).join(' · ');
const now=()=>new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});

/* ---------- order store shared by the two apps ---------- */
const KEY='trident.orders.v2',ALIVE='trident.operator.alive';
const MAX_PER_DISH=20,MAX_ITEMS=60;
const ST=['new','cook','ready','served'],PAY=['upi','card','room','table'];
const clean=(s,n)=>String(s||'').replace(/[\u0000-\u001f\u007f<>]/g,'').replace(/\s+/g,' ').trim().slice(0,n);
/* everything read back from storage is re-checked, so a tampered entry can't inject markup or break the screens */
function validOrder(o){
 if(!o||typeof o!=='object'||!Number.isInteger(o.no)||o.no<1||o.no>1e7)return null;
 const table=Number.isInteger(o.table)&&o.table>=1&&o.table<=60?o.table:null;if(!table)return null;
 const items=(Array.isArray(o.items)?o.items:[]).filter(i=>i&&byId[i.id]&&Number.isInteger(i.q)&&i.q>0&&i.q<=MAX_PER_DISH).slice(0,MAX_ITEMS).map(i=>({id:i.id,q:i.q}));
 if(!items.length)return null;
 const p=o.pay||{};
 return{no:o.no,table,items,note:clean(o.note,120),al:(Array.isArray(o.al)?o.al:[]).filter(c=>ALLERGENS[c]),
  pay:{m:PAY.includes(p.m)?p.m:'table',st:p.st==='paid'?'paid':'due',ref:clean(p.ref,40),by:clean(p.by,40)},
  t0:Number(o.t0)||Date.now(),tc:Number(o.tc)||0,st:ST.includes(o.st)?o.st:'new',waiter:clean(o.waiter,20),src:['guest','sim','seed'].includes(o.src)?o.src:'seed'}}
function load(){try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(a)?a.map(validOrder).filter(Boolean).slice(-80):[]}catch(e){return[]}}
let ch=null;try{ch=new BroadcastChannel('trident-orders')}catch(e){}
function save(orders){const list=orders.map(validOrder).filter(Boolean).slice(-80);
 try{localStorage.setItem(KEY,JSON.stringify(list))}catch(e){}
 if(ch)ch.postMessage({t:'orders'})}
function subscribe(fn){
 addEventListener('storage',e=>{if(e.key===KEY)fn(load())});
 if(ch)ch.onmessage=e=>{if(e.data&&e.data.t==='orders')fn(load())}}
function nextNo(){return load().reduce((m,o)=>Math.max(m,o.no),147)+1}
const operatorAlive=()=>{const t=+localStorage.getItem(ALIVE)||0;return Date.now()-t<5000};
function heartbeat(){const beat=()=>{try{localStorage.setItem(ALIVE,String(Date.now()))}catch(e){}};beat();setInterval(beat,2000)}


/* ---------- live relay between devices ----------
   A guest's phone and the operator screen are different devices, so orders also travel through ntfy.sh,
   a free public message relay. Only dish ids, quantities, table, allergies, the kitchen note and the
   payment method go through it: never card numbers, UPI IDs or names. Everything received is re-validated. */
const RELAY=window.__RELAY||'https://ntfy.sh',TOPIC='trident-agra-demo-2ec40bed4b749ab6';
const STATUS_RANK={new:0,cook:1,ready:2,served:3};
function send(obj){try{const body=JSON.stringify({v:1,...obj});if(body.length>3500)return Promise.resolve(false);
 return fetch(`${RELAY}/${TOPIC}`,{method:'POST',body,mode:'cors',credentials:'omit',referrerPolicy:'no-referrer'}).then(r=>r.ok).catch(()=>false)}catch(e){return Promise.resolve(false)}}
function listen(since,fn,onState){if(!('EventSource' in window))return null;
 let es,dead=false,retry=2000;
 const open=()=>{es=new EventSource(`${RELAY}/${TOPIC}/sse?since=${encodeURIComponent(since)}`);
  es.onopen=()=>{retry=2000;onState&&onState(true)};
  es.onmessage=e=>{try{const j=JSON.parse(e.data);if(j.event!=='message'||typeof j.message!=='string'||j.message.length>3600)return;
   const m=JSON.parse(j.message);if(m&&m.v===1&&typeof m.k==='string')fn(m,(+j.time||0)*1000)}catch(err){}};
  es.onerror=()=>{onState&&onState(false);if(es.readyState===2&&!dead){setTimeout(open,retry);retry=Math.min(retry*2,30000)}}};
 open();return{close(){dead=true;es&&es.close()}}}
/* the public parts of an order that are safe to relay */
const forRelay=o=>({no:o.no,table:o.table,items:o.items,note:o.note,al:o.al,pay:{m:o.pay.m,st:o.pay.st,ref:o.pay.ref},t0:o.t0,st:o.st,src:'guest'});
const validUpd=u=>u&&Number.isInteger(u.no)&&(STATUS_RANK[u.st]!==undefined)?{no:u.no,st:u.st,waiter:clean(u.waiter,20),pay:u.pay&&{st:u.pay.st==='paid'?'paid':'due',ref:clean(u.pay.ref,40),by:clean(u.pay.by,40)}}:null;

const payLabel=p=>({upi:'UPI',card:'Card',room:'Room charge',table:'Pay at table'}[p.m]);

window.T=Object.freeze({$,$$,esc,MENU,ALL,byId,catOf,img,reduce,TAX,inr,bill,ALLERGENS,alNames,ICON,icon,petal,rosette,smallRosette,mk,meta,now,
 MAX_PER_DISH,MAX_ITEMS,clean,load,save,subscribe,nextNo,operatorAlive,heartbeat,validOrder,payLabel,
 send,listen,forRelay,validUpd,STATUS_RANK});
})();
