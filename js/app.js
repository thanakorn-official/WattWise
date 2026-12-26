(function(){
const {RATES,bill,applianceUnits}=CALC;
const $=s=>document.querySelector(s);
const KEY='wattwise';
const baht=n=>n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const int=n=>n.toLocaleString('en-US');

// สีของแต่ละราคา: สีเดียวกันคือราคาเดียวกันเสมอ
const COLOR={2.3488:'#4fb8b0',2.9882:'#5fb0ea',3:'#84c225',4.1584:'#f5c400',4.3583:'#ee7fb5'};
const QUICK=[100,200,300,500];
// [ชื่อ, วัตต์, ชั่วโมงต่อวัน] ค่าประมาณ (แอร์กับตู้เย็นเป็นค่าเฉลี่ยเพราะเครื่องตัดต่อเอง)
const APPS=[['แอร์',900,8],['พัดลม',50,8],['ตู้เย็น',50,24],['ทีวี',100,4],['หลอดไฟ LED',10,6],['เครื่องทำน้ำอุ่น',3500,0.5],['หม้อหุงข้าว',700,0.5],
  ['เครื่องซักผ้า',400,1],['คอมพิวเตอร์',150,6],['ไมโครเวฟ',1200,0.25],['เตารีด',1200,0.5],['อื่นๆ',100,1]];
const TYPES=[['1.2','ประเภท 1.2','บ้านที่ใช้ไฟเกิน 150 หน่วยต่อเดือน (กฟภ. เรียก 1.1.2)'],
  ['1.1','ประเภท 1.1','บ้านที่ใช้ไฟไม่เกิน 150 หน่วยต่อเดือน (กฟภ. เรียก 1.1.1)']];

/* ---------- ข้อมูลที่กรอก จำไว้ในเครื่อง ---------- */
const S={tab:'units',units:'',prev:'',now:'',apps:[],type:RATES.defaultType,ft:null};   // ft null = ค่าปัจจุบันใน calc.js
try{
  const o=JSON.parse(localStorage.getItem(KEY))||{};
  if(['units','meter','apps'].includes(o.tab))S.tab=o.tab;
  for(const k of['units','prev','now'])if(/^\d{0,7}$/.test(o[k]))S[k]=o[k];
  if(TYPES.some(t=>t[0]===o.type))S.type=o.type;
  if(typeof o.ft==='number'&&isFinite(o.ft))S.ft=o.ft;
  if(Array.isArray(o.apps))S.apps=o.apps.filter(a=>a&&APPS.some(p=>p[0]===a.n)).map(a=>({n:a.n,w:+a.w||0,h:+a.h||0,q:Math.max(1,+a.q||1)}));
}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}};
const ftNow=()=>S.ft==null?RATES.ft:S.ft;

// หน่วยไฟจากแท็บที่เปิดอยู่, null = ยังกรอกไม่ครบ
function units(){
  if(S.tab==='units')return S.units===''?null:+S.units;
  if(S.tab==='meter')return S.prev===''||S.now===''||+S.now<+S.prev?null:S.now-S.prev;
  return S.apps.length?Math.round(S.apps.reduce((t,a)=>t+applianceUnits(a),0)):null;
}

/* ---------- ผลลัพธ์ ---------- */
const EMPTY={units:'ใส่จำนวนหน่วย แล้วค่าไฟจะขึ้นตรงนี้',meter:'ใส่เลขมิเตอร์ทั้งสองช่อง แล้วค่าไฟจะขึ้นตรงนี้',apps:'เพิ่มเครื่องใช้ไฟฟ้าที่มี แล้วค่าไฟจะขึ้นตรงนี้'};
const line=(name,sub,num,cls='')=>`<div class="fr ${cls}"><span>${name}${sub?`<small>${sub}</small>`:''}</span><span class="num">${num}</span></div>`;
let ticketSeen=true, liveT;
function render(){
  const u=units(), has=u!=null;
  $('#merr').hidden=!(S.prev!==''&&S.now!==''&&+S.now<+S.prev);
  $('#quick').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.u===S.units));
  $('#r-body').hidden=!has; $('#r-empty').hidden=has; $('#r-empty').textContent=S.tab==='meter'&&!$('#merr').hidden?'แก้เลขมิเตอร์ให้ถูก แล้วค่าไฟจะขึ้นตรงนี้':EMPTY[S.tab];
  $('#r-set').textContent=`ประเภท ${S.type} · Ft ${ftNow().toFixed(4)}`;
  $('#bar').hidden=!has||ticketSeen;
  clearTimeout(liveT);
  if(!has){$('#r-units').textContent='– หน่วย';$('#r-type').textContent='';$('#r-total').textContent='–';$('#r-total').className='fare-n';$('#live').textContent='';save();return;}

  const b=bill(u,{type:S.type,ft:ftNow()}), total=baht(b.total), [whole,dec]=total.split('.');
  $('#r-units').textContent=`${int(u)} หน่วย`;
  $('#r-type').textContent=`บ้านประเภท ${b.type}`;
  $('#r-total').innerHTML=`${whole}<small>.${dec}</small>`;
  $('#r-total').className='fare-n'+(whole.length>5?' long':'');
  $('#r-avg').innerHTML=u?`เฉลี่ยหน่วยละ <b>${baht(b.total/u)}</b> บาท`:'ไม่ได้ใช้ไฟก็มีค่าบริการรายเดือน';
  $('#r-day').innerHTML=u?`ตกวันละ <b>${int(Math.round(b.total/30))}</b> บาท`:'';
  // ใช้น้อยและคิดแบบ 1.2 อยู่: บอกยอดแบบ 1.1 ไว้ด้วย เผื่อบิลเป็นประเภทนั้น
  const alt=S.type==='1.2'&&u<=RATES.smallLimit; $('#alt').hidden=!alt;
  if(alt)$('#alt-t').textContent=`ถ้าบิลเขียนว่าประเภท 1.1 จะเป็น ${baht(bill(u,{type:'1.1',ft:ftNow()}).total)} บาท`;
  $('#strip').innerHTML=b.tiers.map(t=>`<li style="--c:${COLOR[t.rate]}"><i class="node"></i><span class="st"><b>หน่วยที่ ${int(t.from)}–${int(t.to)}</b><span class="lp">${int(t.units)} หน่วย × ${t.rate.toFixed(4)}</span></span><span class="sp">${baht(t.cost)}</span></li>`).join('')+
    `<li class="end" style="--c:${b.tiers.length?COLOR[b.tiers[b.tiers.length-1].rate]:'var(--ink)'}"><i class="node"></i><span class="st"><b>รวมค่าพลังงาน</b></span><span class="sp">${baht(b.energy)}</span></li>`;
  $('#lines').innerHTML=line('ค่าบริการรายเดือน','',baht(b.service))+line('ค่า Ft',`${int(u)} หน่วย × ${b.ft.toFixed(4)}`,baht(b.ftCost))+line('VAT 7%','',baht(b.vat))+line('รวมทั้งหมด','',baht(b.total),'tot');
  $('#b-units').textContent=`${int(u)} หน่วย`; $('#b-total').textContent=`${total} บาท`;
  liveT=setTimeout(()=>{$('#live').textContent=`${int(u)} หน่วย ค่าไฟ ${total} บาท`;},700);
  save();
}

/* ---------- แท็บและช่องกรอก ---------- */
function showTab(){
  for(const t of['units','meter','apps'])$('#p-'+t).hidden=t!==S.tab;
  document.querySelector(`[name=tab][value=${S.tab}]`).checked=true;
}
document.querySelectorAll('[name=tab]').forEach(r=>r.addEventListener('change',()=>{S.tab=r.value;showTab();render();}));
for(const k of['units','prev','now']){
  const el=$('#'+k); el.value=S[k];
  el.addEventListener('input',()=>{const v=el.value.replace(/\D/g,'');if(v!==el.value)el.value=v;S[k]=v;render();});
}
$('#quick').innerHTML=QUICK.map(n=>`<button type="button" data-u="${n}">${n}</button>`).join('');
$('#quick').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.units=$('#units').value=b.dataset.u;render();});
$('#swap').addEventListener('click',()=>{[S.prev,S.now]=[S.now,S.prev];$('#prev').value=S.prev;$('#now').value=S.now;render();});

/* ---------- เครื่องใช้ไฟฟ้า ---------- */
const PLUS='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
const CLOSE='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const appUnits=a=>{const n=applianceUnits(a);return`${n<10?+n.toFixed(1):int(Math.round(n))} หน่วย/เดือน`;};
function drawApps(){
  $('#apps').innerHTML=S.apps.map((a,i)=>`<li data-i="${i}"><div class="ap-h"><b>${a.n}</b><output>${appUnits(a)}</output><button type="button" class="x" data-do="del" aria-label="ลบ${a.n}">${CLOSE}</button></div>
    <div class="ap-f"><div class="f">จำนวน<div class="step"><button type="button" data-do="dec" aria-label="ลดจำนวน${a.n}">−</button><span>${a.q}</span><button type="button" data-do="inc" aria-label="เพิ่มจำนวน${a.n}">+</button></div></div>
    <label class="f">ชม. ต่อวัน<input type="text" inputmode="decimal" maxlength="5" data-f="h" value="${a.h}"></label><label class="f">วัตต์<input type="text" inputmode="numeric" maxlength="5" data-f="w" value="${a.w}"></label></div></li>`).join('');
}
const paintApp=(li,a)=>{li.querySelector('output').textContent=appUnits(a);li.querySelector('.step span').textContent=a.q;render();};
$('#add').innerHTML=APPS.map((p,i)=>`<button type="button" data-p="${i}">${PLUS}${p[0]}</button>`).join('');
$('#add').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  const [n,w,h]=APPS[b.dataset.p]; S.apps.push({n,w,h,q:1}); drawApps(); render();});
$('#apps').addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(!b)return;
  const li=b.closest('li'), i=+li.dataset.i, a=S.apps[i];
  if(b.dataset.do==='del'){S.apps.splice(i,1);drawApps();render();($('#apps').querySelectorAll('.x')[Math.min(i,S.apps.length-1)]||$('#add button')).focus();return;}
  a.q=Math.min(99,Math.max(1,a.q+(b.dataset.do==='inc'?1:-1))); paintApp(li,a);});
$('#apps').addEventListener('input',e=>{const f=e.target.dataset.f;if(!f)return;
  const li=e.target.closest('li'), a=S.apps[li.dataset.i];
  a[f]=Math.max(0,parseFloat(e.target.value.replace(',','.'))||0); if(f==='h')a.h=Math.min(24,a.h); paintApp(li,a);});
$('#apps').addEventListener('change',e=>{const f=e.target.dataset.f;if(f)e.target.value=S.apps[e.target.closest('li').dataset.i][f];});

/* ---------- ตั้งค่า ---------- */
const dlg=$('#dlg');
$('#alt-b').addEventListener('click',()=>{S.type='1.1';render();$('#setbtn').focus({preventScroll:true});});
$('#types').innerHTML=TYPES.map(([v,n,d])=>`<label class="opt"><b>${n}</b><small>${d}</small><input type="radio" name="type" value="${v}"></label>`).join('');
$('#ftnote').textContent=`ค่าปัจจุบัน ${RATES.ft} ใช้${RATES.ftLabel} เปลี่ยนทุก 4 เดือน`;
$('#setbtn').addEventListener('click',()=>{$('#types').querySelector(`[value="${S.type}"]`).checked=true;$('#ft').value=ftNow();dlg.showModal();});
$('#types').addEventListener('change',e=>{S.type=e.target.value;render();});
$('#ft').addEventListener('input',e=>{const v=parseFloat(e.target.value.replace(',','.'));S.ft=isFinite(v)&&v!==RATES.ft?v:null;stale();render();});
$('#ftreset').addEventListener('click',()=>{S.ft=null;$('#ft').value=RATES.ft;stale();render();});
dlg.addEventListener('click',e=>{if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right)dlg.close();}});
// เลยงวดของค่า Ft ที่มากับแอปแล้ว และยังไม่ได้ใส่ค่าใหม่เอง
function stale(){
  const el=$('#stale'); el.hidden=S.ft!=null||new Date()<=new Date(RATES.ftUntil+'T23:59:59');
  el.textContent=`ค่า Ft ในแอปใช้${RATES.ftLabel} ดูค่าใหม่ในบิล แล้วกด "เปลี่ยน" ด้านล่างเพื่อแก้`;
}

/* ---------- ธีม ---------- */
const root=document.documentElement, box=$('#theme');
const paintTheme=d=>{root.dataset.theme=d?'dark':'light';box.checked=d;$('meta[name=theme-color]').content=d?'#111a2e':'#eef2f7';};
paintTheme(root.dataset.theme==='dark');
box.addEventListener('change',()=>{const d=box.checked;try{localStorage.setItem('wattwise-theme',d?'dark':'light');}catch(e){}
  if(document.startViewTransition&&!matchMedia('(prefers-reduced-motion: reduce)').matches)document.startViewTransition(()=>paintTheme(d));else paintTheme(d);});

/* ---------- แถบยอดเงินล่างจอ ---------- */
$('#bar').addEventListener('click',()=>$('#result').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
new IntersectionObserver(es=>{ticketSeen=es[es.length-1].isIntersecting;$('#bar').hidden=ticketSeen||units()==null;}).observe($('.ticket'));

showTab(); drawApps(); stale(); render();
if(S.tab==='units'&&matchMedia('(hover: hover) and (min-width:800px)').matches)$('#units').focus();
})();
