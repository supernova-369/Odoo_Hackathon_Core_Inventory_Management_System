/* ManageIt IMS — CSV Export */
/* ================================================== */

// ═══════════════════════════════════════════════════
//  EXPORT CSV
// ═══════════════════════════════════════════════════
function doExport(){
  const page = currentPage;
  let rows=[], headers=[], filename='export.csv';
  const prods = DB.get('products')||[];

  if(page==='dashboard'){
    // ── Dashboard summary export ──
    // Build a multi-section CSV: KPI summary + products + receipts + deliveries
    const recs  = DB.get('receipts')||[];
    const dels  = DB.get('deliveries')||[];
    const adjs  = DB.get('adjustments')||[];
    const hist  = DB.get('history')||[];
    const whs   = DB.get('warehouses')||[];

    const low   = prods.filter(p=>p.status==='low').length;
    const out   = prods.filter(p=>p.status==='out').length;
    const pendRec = recs.filter(r=>['Draft','Waiting','Ready'].includes(r.status)).length;
    const pendDel = dels.filter(d=>['Draft','Waiting','Ready'].includes(d.status)).length;
    const exportDate = new Date().toLocaleString();

    // Section 1: KPI Overview
    rows.push(['COREINVENTORY — DASHBOARD EXPORT','','']);
    rows.push(['Generated','',exportDate]);
    rows.push([]);
    rows.push(['=== KPI SUMMARY ===','','']);
    rows.push(['Metric','Value','Note']);
    rows.push(['Total Products', prods.length, 'Active SKUs']);
    rows.push(['Low Stock Items', low, 'Below reorder level']);
    rows.push(['Out of Stock Items', out, 'Zero units']);
    rows.push(['Pending Receipts', pendRec, 'Not yet validated']);
    rows.push(['Pending Deliveries', pendDel, 'Not yet shipped']);
    rows.push(['Total Receipts', recs.length, 'All time']);
    rows.push(['Total Deliveries', dels.length, 'All time']);
    rows.push(['Total Adjustments', adjs.length, 'All time']);
    rows.push(['Total Warehouses', whs.length, '']);
    rows.push([]);

    // Section 2: Products
    rows.push(['=== PRODUCTS ===','','','','','','']);
    rows.push(['Name','SKU','Category','Warehouse','Stock','Reorder Level','Status']);
    prods.forEach(p=>rows.push([p.name,p.sku,p.cat,p.wh,p.stock,p.reorder,p.status]));
    rows.push([]);

    // Section 3: Receipts
    rows.push(['=== RECEIPTS ===','','','','','']);
    rows.push(['Reference','Supplier','Date','Product','Qty','Status']);
    recs.forEach(r=>r.lines.forEach(l=>{
      const p=prods.find(x=>x.id===l.prod)||{name:l.prod};
      rows.push([r.ref,r.supplier,r.date,p.name,l.qty,r.status]);
    }));
    rows.push([]);

    // Section 4: Deliveries
    rows.push(['=== DELIVERIES ===','','','','','']);
    rows.push(['Reference','Customer','Date','Product','Qty','Status']);
    dels.forEach(d=>d.lines.forEach(l=>{
      const p=prods.find(x=>x.id===l.prod)||{name:l.prod};
      rows.push([d.ref,d.customer,d.date,p.name,l.qty,d.status]);
    }));
    rows.push([]);

    // Section 5: Move History (last 50)
    rows.push(['=== RECENT STOCK MOVEMENTS (last 50) ===','','','','','','','']);
    rows.push(['Timestamp','Type','Reference','Product','From','To','Qty','Note']);
    (hist.slice(0,50)).forEach(h=>rows.push([h.ts,h.type,h.ref,h.prod,h.from,h.to,h.qty,h.note||'']));

    filename = 'dashboard_export_'+new Date().toISOString().slice(0,10)+'.csv';

  } else if(page==='products'){
    headers=['name','sku','category','uom','warehouse','stock','reorder_level','reorder_qty','status'];
    rows=prods.map(p=>[p.name,p.sku,p.cat,p.uom,p.wh,p.stock,p.reorder,p.reorderQty||50,p.status]);
    filename='products_export.csv';
  } else if(page==='receipts'){
    headers=['reference','supplier','date','product_name','product_sku','quantity','uom','status','note'];
    const recs=DB.get('receipts')||[];
    recs.forEach(r=>r.lines.forEach(l=>{
      const p=prods.find(x=>x.id===l.prod)||{name:l.prod,sku:''};
      rows.push([r.ref,r.supplier,r.date,p.name,p.sku,l.qty,l.uom,r.status,r.note||'']);
    }));
    filename='receipts_export.csv';
  } else if(page==='deliveries'){
    headers=['reference','customer','date','product_name','product_sku','quantity','uom','status','note'];
    const dels=DB.get('deliveries')||[];
    dels.forEach(d=>d.lines.forEach(l=>{
      const p=prods.find(x=>x.id===l.prod)||{name:l.prod,sku:''};
      rows.push([d.ref,d.customer,d.date,p.name,p.sku,l.qty,l.uom,d.status,d.note||'']);
    }));
    filename='deliveries_export.csv';
  } else if(page==='history'){
    headers=['timestamp','type','reference','product','from','to','quantity','note'];
    rows=(DB.get('history')||[]).map(h=>[h.ts,h.type,h.ref,h.prod,h.from,h.to,h.qty,h.note||'']);
    filename='history_export.csv';
  } else if(page==='adjustments'){
    headers=['reference','date','warehouse','product_name','system_qty','counted_qty','difference','status','note'];
    (DB.get('adjustments')||[]).forEach(a=>a.lines.forEach(l=>{
      rows.push([a.ref,a.date,a.wh,prodName(l.prod),l.system,l.counted,l.diff,a.status,a.note||'']);
    }));
    filename='adjustments_export.csv';
  } else {
    toast('Export not available for this page'); return;
  }

  const csvContent = [headers, ...rows].map(row=>row.map(v=>{
    const s=String(v===null||v===undefined?'':v);
    return s.includes(',')||s.includes('"')||s.includes('\n') ? '"'+s.replace(/"/g,'""')+'"' : s;
  }).join(',')).join('\n');

  const blob=new Blob([csvContent],{type:'text/csv;charset=utf-8;'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;a.download=filename;a.click();
  URL.revokeObjectURL(url);
  toast('Exported '+rows.length+' rows to '+filename);
}
