// node --test
const test=require('node:test'), eq=require('node:assert').strictEqual;
const {bill,applianceUnits}=require('../js/calc.js');

test('100 หน่วย ประเภท 1.1',()=>{const b=bill(100,{type:'1.1'});
  eq(b.type,'1.1');eq(b.energy,290.11);eq(b.ftCost,16.23);eq(b.vat,22.02);eq(b.total,336.55);});
test('300 หน่วย ประเภท 1.2',()=>{const b=bill(300);
  eq(b.type,'1.2');eq(b.energy,1015.84);eq(b.before,1089.15);eq(b.total,1165.39);});
test('500 หน่วยแตะครบ 3 ขั้น',()=>{const b=bill(500);
  eq(b.tiers.length,3);eq(b.energy,1867.51);eq(b.tiers[2].from,401);eq(b.tiers[2].units,100);});
test('ขอบของแต่ละขั้น',()=>{
  eq(bill(15,{type:'1.1'}).tiers.length,1);eq(bill(16,{type:'1.1'}).tiers.length,2);eq(bill(26,{type:'1.1'}).tiers.length,3);
  eq(bill(200).tiers.length,1);eq(bill(201).tiers.length,2);eq(bill(400).tiers.length,2);eq(bill(401).tiers.length,3);});
test('0 หน่วยยังเสียค่าบริการ',()=>{const b=bill(0);eq(b.tiers.length,0);eq(b.total,26.34);});
test('ใช้ไม่ถึง 150 หน่วยก็ยังคิดแบบ 1.2 ถ้าไม่ได้เลือก 1.1',()=>{const b=bill(100);eq(b.type,'1.2');eq(b.total,364.71);});
test('เลือกประเภทและค่า Ft เอง',()=>{const b=bill(100,{type:'1.2',ft:0});
  eq(b.energy,300);eq(b.ftCost,0);eq(b.total,347.34);});
test('เครื่องใช้ไฟฟ้า',()=>{eq(applianceUnits({w:1000,q:1,h:8}),240);eq(applianceUnits({w:1000,q:1,h:99}),720);eq(applianceUnits({}),0);});
