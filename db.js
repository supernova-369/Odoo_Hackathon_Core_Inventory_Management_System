/* ManageIt IMS — Database (localStorage) & Seed Data */
/* ================================================== */

// ═══════════════════════════════════════════════════
//  APP DATABASE  (localStorage-backed)
// ═══════════════════════════════════════════════════
const DB = {
  _k: k => 'ci_' + k,
  get: k => { try { return JSON.parse(localStorage.getItem(DB._k(k))) || null; } catch(e){ return null; } },
  set: (k,v) => localStorage.setItem(DB._k(k), JSON.stringify(v)),
  seed(){
    if(DB.get('seeded')) return;
    DB.set('products', [
      {id:'p1',name:'Steel Rods',sku:'STL-001',cat:'Raw Materials',uom:'kg',wh:'main',stock:450,reorder:50,reorderQty:200,status:'normal'},
      {id:'p2',name:'Copper Wire',sku:'COP-002',cat:'Raw Materials',uom:'m',wh:'main',stock:820,reorder:100,reorderQty:500,status:'normal'},
      {id:'p3',name:'Aluminum Sheets',sku:'ALU-003',cat:'Raw Materials',uom:'kg',wh:'main',stock:180,reorder:60,reorderQty:150,status:'normal'},
      {id:'p4',name:'Finished Panels',sku:'FIN-101',cat:'Finished Goods',uom:'units',wh:'production',stock:340,reorder:50,reorderQty:100,status:'normal'},
      {id:'p5',name:'Motor Assembly',sku:'MOT-201',cat:'Finished Goods',uom:'units',wh:'production',stock:45,reorder:20,reorderQty:50,status:'normal'},
      {id:'p6',name:'Hydraulic Pump',sku:'HYD-202',cat:'Spare Parts',uom:'units',wh:'main',stock:12,reorder:15,reorderQty:30,status:'low'},
      {id:'p7',name:'Bolt Kit',sku:'BLT-301',cat:'Consumables',uom:'units',wh:'main',stock:560,reorder:100,reorderQty:300,status:'normal'},
      {id:'p8',name:'Gasket Set',sku:'GSK-302',cat:'Spare Parts',uom:'units',wh:'cold',stock:25,reorder:30,reorderQty:60,status:'low'},
      {id:'p9',name:'PVC Pipe',sku:'PVC-008',cat:'Raw Materials',uom:'units',wh:'main',stock:30,reorder:40,reorderQty:100,status:'low'},
      {id:'p10',name:'Bearing Set',sku:'BRN-004',cat:'Spare Parts',uom:'units',wh:'main',stock:10,reorder:20,reorderQty:50,status:'low'},
      {id:'p11',name:'Hydraulic Oil',sku:'HYD-003',cat:'Consumables',uom:'liters',wh:'main',stock:0,reorder:20,reorderQty:60,status:'out'},
      {id:'p12',name:'Spring Kit',sku:'SPR-801',cat:'Spare Parts',uom:'units',wh:'production',stock:0,reorder:30,reorderQty:80,status:'out'},
      {id:'p13',name:'Thermal Paste',sku:'THM-901',cat:'Consumables',uom:'tubes',wh:'cold',stock:0,reorder:10,reorderQty:30,status:'out'},
      {id:'p14',name:'Cable Ties',sku:'CBL-401',cat:'Consumables',uom:'packs',wh:'main',stock:45,reorder:60,reorderQty:200,status:'low'},
      {id:'p15',name:'Lubricant Oil',sku:'LUB-701',cat:'Consumables',uom:'liters',wh:'main',stock:15,reorder:20,reorderQty:60,status:'low'},
      {id:'p16',name:'Rubber Seal',sku:'RUB-501',cat:'Spare Parts',uom:'units',wh:'cold',stock:18,reorder:25,reorderQty:50,status:'low'},
      {id:'p17',name:'Filter Cartridge',sku:'FLT-601',cat:'Spare Parts',uom:'units',wh:'production',stock:22,reorder:25,reorderQty:50,status:'low'}
    ]);
    DB.set('receipts', [
      {id:'r1',ref:'REC-001',supplier:'Steel Co.',date:'2025-03-08',lines:[{prod:'p1',qty:100,uom:'kg'}],status:'Done',note:''},
      {id:'r2',ref:'REC-002',supplier:'Wire Supplies',date:'2025-03-10',lines:[{prod:'p2',qty:200,uom:'m'}],status:'Waiting',note:''},
      {id:'r3',ref:'REC-003',supplier:'Alumex',date:'2025-03-12',lines:[{prod:'p3',qty:80,uom:'kg'}],status:'Draft',note:''},
      {id:'r4',ref:'REC-004',supplier:'Springs Ltd',date:'2025-03-15',lines:[{prod:'p12',qty:120,uom:'units'}],status:'Ready',note:'urgent'},
    ]);
    DB.set('deliveries', [
      {id:'d1',ref:'DEL-089',customer:'Acme Corp',date:'2025-03-09',lines:[{prod:'p4',qty:50,uom:'units'}],status:'Ready',note:''},
      {id:'d2',ref:'DEL-090',customer:'BuildRight',date:'2025-03-11',lines:[{prod:'p6',qty:3,uom:'units'}],status:'Waiting',note:''},
      {id:'d3',ref:'DEL-091',customer:'Mfg Solutions',date:'2025-03-13',lines:[{prod:'p5',qty:8,uom:'units'}],status:'Ready',note:''},
      {id:'d4',ref:'DEL-092',customer:'Fast Track',date:'2025-03-14',lines:[{prod:'p7',qty:150,uom:'units'}],status:'Draft',note:''},
      {id:'d5',ref:'DEL-093',customer:'Acme Corp',date:'2025-03-16',lines:[{prod:'p8',qty:20,uom:'units'}],status:'Ready',note:''},
    ]);
    DB.set('adjustments', [
      {id:'a1',ref:'ADJ-034',wh:'main',date:'2025-03-07',lines:[{prod:'p7',system:548,counted:560,diff:12}],status:'Done',note:'Physical count correction'},
      {id:'a2',ref:'ADJ-035',wh:'cold',date:'2025-03-09',lines:[{prod:'p8',system:30,counted:25,diff:-5}],status:'Done',note:'Damaged goods'},
      {id:'a3',ref:'ADJ-036',wh:'main',date:'2025-03-12',lines:[{prod:'p9',system:33,counted:30,diff:-3}],status:'Draft',note:''},
    ]);
    DB.set('warehouses', [
      {id:'w1',name:'Main Warehouse',code:'M',color:'#378ADD',loc:'Building A, Ground Floor',cap:1200,used:72},
      {id:'w2',name:'Production Floor',code:'P',color:'#BA7517',loc:'Building B, Floor 2',cap:500,used:58},
      {id:'w3',name:'Cold Storage',code:'C',color:'#6158AB',loc:'Annex C',cap:300,used:34},
    ]);
    DB.set('history', [
      {id:'h1',ts:'2025-03-14 09:15',type:'IN',ref:'REC-001',prod:'Steel Rods',from:'—',to:'main',qty:'+100 kg',note:''},
      {id:'h2',ts:'2025-03-14 10:30',type:'OUT',ref:'DEL-089',prod:'Finished Panels',from:'production',to:'—',qty:'−50 units',note:''},
      {id:'h3',ts:'2025-03-13 14:00',type:'ADJ',ref:'ADJ-034',prod:'Bolt Kit',from:'main',to:'main',qty:'+12 units',note:'Physical count'},
      {id:'h4',ts:'2025-03-13 11:00',type:'TRF',ref:'TRF-010',prod:'Steel Rods',from:'main',to:'production',qty:'30 kg',note:''},
      {id:'h5',ts:'2025-03-12 16:45',type:'OUT',ref:'DEL-090',prod:'Hydraulic Pump',from:'main',to:'—',qty:'−3 units',note:''},
      {id:'h6',ts:'2025-03-12 09:00',type:'IN',ref:'REC-002',prod:'Copper Wire',from:'—',to:'main',qty:'+200 m',note:'Partial receipt'},
      {id:'h7',ts:'2025-03-11 13:20',type:'ADJ',ref:'ADJ-035',prod:'Gasket Set',from:'cold',to:'cold',qty:'−5 units',note:'Damaged'},
      {id:'h8',ts:'2025-03-10 08:30',type:'TRF',ref:'TRF-009',prod:'Finished Panels',from:'production',to:'main',qty:'50 units',note:''},
    ]);
    DB.set('seeded', true);
  }
};
