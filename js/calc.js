// อัตราค่าไฟบ้าน (กฟน. และ กฟภ. ใช้อัตราเดียวกัน) และสูตรคำนวณ
// เมื่อประกาศอัตราหรือค่า Ft ใหม่ แก้ที่ RATES ที่เดียว
(function(root){
const RATES={
  // [ถึงหน่วยที่, บาทต่อหน่วย] เริ่มใช้บิลเดือนกันยายน 2569
  // https://www.pea.co.th/news/corporate-news/2412
  // https://www.mea.or.th/our-services/tariff-calculation/other/D5xEaEwgU (รวมค่าบริการรายเดือน)
  types:{
    '1.1':{service:8.19, tiers:[[15,2.3488],[25,2.9882],[200,3.0000],[400,4.1584],[Infinity,4.3583]]},
    '1.2':{service:24.62,tiers:[[200,3.0000],[400,4.1584],[Infinity,4.3583]]},
  },
  autoLimit:150,          // ไม่เกิน 150 หน่วยต่อเดือน = ประเภท 1.1
  ft:0.1623,              // บาทต่อหน่วย
  ftUntil:'2027-04-30',   // งวด ม.ค.-เม.ย. 2570
  ftLabel:'ถึง เม.ย. 2570',
  vat:0.07,
};
const r2=x=>Math.round(x*100+1e-6)/100;
const typeFor=units=>units<=RATES.autoLimit?'1.1':'1.2';

// units: จำนวนเต็ม >= 0, type: 'auto' | '1.1' | '1.2', ft: บาทต่อหน่วย
function bill(units,{type='auto',ft=RATES.ft}={}){
  const t=type==='auto'?typeFor(units):type, T=RATES.types[t], tiers=[];
  let from=0, energy=0;
  for(const [to,rate] of T.tiers){
    if(units<=from)break;
    const n=Math.min(units,to)-from;
    tiers.push({from:from+1,to:from+n,units:n,rate,cost:r2(n*rate)});
    energy+=n*rate; from=to;
  }
  energy=r2(energy);
  const ftCost=r2(units*ft), before=r2(energy+T.service+ftCost), vat=r2(before*RATES.vat);
  return{units,type:t,tiers,energy,service:T.service,ft,ftCost,before,vat,total:r2(before+vat)};
}
// หน่วยไฟต่อเดือน (30 วัน) ของเครื่องใช้ไฟฟ้าหนึ่งรายการ
const applianceUnits=a=>(a.w||0)*(a.q||0)*Math.min(24,a.h||0)*30/1000;

const api={RATES,bill,applianceUnits};
if(typeof module!=='undefined'&&module.exports)module.exports=api; else root.CALC=api;
})(typeof self!=='undefined'?self:this);
