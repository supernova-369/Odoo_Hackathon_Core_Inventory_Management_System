/* ManageIt IMS — Receipts CRUD, Validate & Print */
/* ================================================== */

// ═══════════════════════════════════════════════════
//  RECEIPTS PAGE
// ═══════════════════════════════════════════════════
function renderReceipts(){
  const recs = DB.get('receipts')||[];
  const q=(document.getElementById('rec-search')||{value:''}).value.toLowerCase();
  const stF=(document.getElementById('rec-st-f')||{value:''}).value;
  const filtered=recs.filter(r=>{
    if(q && !r.ref.toLowerCase().includes(q) && !r.supplier.toLowerCase().includes(q)) return false;
    if(stF && r.status!==stF) return false;
    return true;
  });
  document.getElementById('rec-total').textContent=recs.length;
  document.getElementById('rec-draft').textContent=recs.filter(r=>r.status==='Draft').length;
  document.getElementById('rec-pending').textContent=recs.filter(r=>['Waiting','Ready'].includes(r.status)).length;
  document.getElementById('rec-done').textContent=recs.filter(r=>r.status==='Done').length;
  document.getElementById('rec-tbody').innerHTML=filtered.length?filtered.map(r=>`<tr>
    <td style="font-family:var(--font-mono);font-size:11px;color:#6bb3ff">${r.ref}</td>
    <td style="font-weight:500">${r.supplier}</td>
    <td style="color:var(--color-text-secondary)">${r.date}</td>
    <td>${r.lines.length} line${r.lines.length!==1?'s':''}</td>
    <td>${statusBadge(r.status)}</td>
    <td><div style="display:flex;gap:4px">
      ${r.status!=='Done'&&r.status!=='Cancelled'?`<button class="dt-btn success" onclick="validateReceipt('${r.id}')">Validate</button>`:''}
      <button class="dt-btn" onclick="openReceiptForm('${r.id}')">View</button>
      <button class="dt-btn" onclick="printReceipt('${r.id}')" title="Print receipt" style="display:flex;align-items:center;gap:4px"><span style="display:inline-flex;align-items:center;gap:4px"><svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="8" height="6" rx=".5"/><path d="M3 7V3h8v4"/><path d="M1 7h12v5H1V7z"/><circle cx="10.5" cy="9" r=".5" fill="currentColor"/></svg> Print</span></button>
      ${r.status==='Draft'?`<button class="dt-btn danger" onclick="cancelDoc('receipt','${r.id}')">Cancel</button>`:''}
    </div></td>
  </tr>`).join(''):emptyRow(6,'No receipts found');
}

function openReceiptForm(id){
  document.getElementById('fm-rec-title').textContent=id?'View / Edit Receipt':'New Receipt';
  document.getElementById('fm-rec-id').value=id||'';
  document.getElementById('rec-lines').innerHTML='';
  if(id){
    const r=(DB.get('receipts')||[]).find(x=>x.id===id);
    if(r){
      document.getElementById('fm-rs').value=r.supplier;
      document.getElementById('fm-rd').value=r.date;
      document.getElementById('fm-rn').value=r.note||'';
      r.lines.forEach(l=>addLine('rec-lines',l));
    }
  } else {
    document.getElementById('fm-rs').value='';
    document.getElementById('fm-rd').value=today();
    document.getElementById('fm-rn').value='';
    addLine('rec-lines');
  }
  openFm('fm-receipt');
}

function saveReceipt(status){
  const supplier=document.getElementById('fm-rs').value.trim();
  if(!supplier){toast('Supplier is required');return;}
  const lines=getLines('rec-lines');
  if(!lines.length){toast('Add at least one product line');return;}
  const recs=DB.get('receipts')||[];
  const id=document.getElementById('fm-rec-id').value;
  const obj={supplier,date:document.getElementById('fm-rd').value||today(),lines,status,note:document.getElementById('fm-rn').value};
  if(id){const i=recs.findIndex(x=>x.id===id);recs[i]={...recs[i],...obj};}
  else{
    const num=recs.length+1;
    recs.push({id:'r'+uid(),ref:'REC-'+String(num).padStart(3,'0'),...obj});
  }
  DB.set('receipts',recs);
  closeFm('fm-receipt'); renderReceipts(); refreshDashboard();
  toast(status==='Draft'?'Receipt saved as draft':'Receipt submitted');
}

function validateReceipt(id){
  const recs=DB.get('receipts')||[];
  const r=recs.find(x=>x.id===id);
  if(!r) return;
  // Increase stock for each line
  const prods=DB.get('products')||[];
  const hist=DB.get('history')||[];
  r.lines.forEach(l=>{
    const pi=prods.findIndex(p=>p.id===l.prod);
    if(pi>-1){
      prods[pi].stock+=parseFloat(l.qty)||0;
      const s=prods[pi].stock;const ro=prods[pi].reorder;
      prods[pi].status=s===0?'out':s<ro?'low':'normal';
    }
    hist.unshift({id:'h'+uid(),ts:new Date().toLocaleString(),type:'IN',ref:r.ref,prod:prodName(l.prod),from:'—',to:r.supplier||'supplier',qty:'+'+l.qty+' '+l.uom,note:'Validated'});
  });
  r.status='Done';
  DB.set('products',prods); DB.set('receipts',recs); DB.set('history',hist);
  renderReceipts(); refreshDashboard();
  toast('Receipt validated — stock updated ✓');
}

// ── PRINT RECEIPT ──────────────────────────────────────────────
function printReceipt(id){
  const recs = DB.get('receipts')||[];
  const r = recs.find(x=>x.id===id);
  if(!r){ toast('Receipt not found'); return; }
  const prods = DB.get('products')||[];
  const session = JSON.parse(localStorage.getItem('ci-session')||'{}');
  const isDark = document.documentElement.getAttribute('data-theme')==='dark';

  // Build product rows
  const lineRows = r.lines.map((l,i) => {
    const p = prods.find(x=>x.id===l.prod)||{name:l.prod,sku:'—',cat:'—'};
    return `
      <tr>
        <td>${i+1}</td>
        <td>
          <div class="pname">${p.name}</div>
          <div class="psku">${p.sku}</div>
        </td>
        <td>${p.cat||'—'}</td>
        <td class="num">${l.qty}</td>
        <td>${l.uom}</td>
      </tr>`;
  }).join('');

  const statusColors = {Done:'#15803d',Waiting:'#b45309',Ready:'#1d4ed8',Draft:'#6b7280',Cancelled:'#dc2626'};
  const statusBgs   = {Done:'#dcfce7',Waiting:'#fef3c7',Ready:'#dbeafe',Draft:'#f5f6f8',Cancelled:'#fee2e2'};
  const sColor = statusColors[r.status]||'#6b7280';
  const sBg    = statusBgs[r.status]||'#f5f6f8';

  const printDate = new Date().toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'});
  const printTime = new Date().toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'});

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>Receipt ${r.ref} — ManageIt</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  body {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    background: #f8f9fa;
    color: #111827;
    font-size: 13px;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .page {
    width: 794px;
    min-height: 1123px;
    background: #fff;
    margin: 32px auto;
    border-radius: 12px;
    overflow: hidden;
    box-shadow: 0 4px 24px rgba(0,0,0,0.10);
    display: flex;
    flex-direction: column;
  }

  /* ── HEADER BAND ── */
  .header {
    background: linear-gradient(135deg, #0f2840 0%, #185FA5 60%, #1D9E75 100%);
    padding: 32px 40px 28px;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
  }
  .header-left {}
  .logo-row {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 10px;
  }
  .logo-mark {
    width: 36px; height: 36px;
    background: rgba(255,255,255,0.15);
    border: 1px solid rgba(255,255,255,0.25);
    border-radius: 8px;
    display: flex; align-items: center; justify-content: center;
  }
  .logo-text { font-size: 18px; font-weight: 700; color: #fff; letter-spacing: -0.3px; }
  .doc-type { font-size: 11px; font-weight: 500; color: rgba(255,255,255,0.6); text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 4px; }
  .doc-ref  { font-size: 28px; font-weight: 700; color: #fff; letter-spacing: -0.5px; line-height: 1; }

  .header-right { text-align: right; }
  .status-pill {
    display: inline-block;
    padding: 5px 14px;
    border-radius: 20px;
    font-size: 12px;
    font-weight: 600;
    background: ${sBg};
    color: ${sColor};
    margin-bottom: 10px;
    letter-spacing: 0.03em;
  }
  .header-meta { font-size: 11px; color: rgba(255,255,255,0.65); line-height: 1.8; }
  .header-meta strong { color: rgba(255,255,255,0.9); font-weight: 500; }

  /* ── META CARDS ── */
  .meta-strip {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr 1fr;
    border-bottom: 1px solid #f0f0f0;
  }
  .meta-card {
    padding: 18px 24px;
    border-right: 1px solid #f0f0f0;
  }
  .meta-card:last-child { border-right: none; }
  .meta-label { font-size: 10px; font-weight: 600; color: #9ca3af; text-transform: uppercase; letter-spacing: 0.07em; margin-bottom: 4px; }
  .meta-value { font-size: 14px; font-weight: 600; color: #111827; }
  .meta-sub   { font-size: 11px; color: #6b7280; margin-top: 1px; }

  /* ── SECTION ── */
  .section { padding: 28px 40px; }
  .section-title {
    font-size: 11px;
    font-weight: 600;
    color: #9ca3af;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    margin-bottom: 14px;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .section-title::after { content: ''; flex: 1; height: 1px; background: #f0f0f0; }

  /* ── PRODUCT TABLE ── */
  table { width: 100%; border-collapse: collapse; }
  thead tr { background: #f8f9fa; }
  th {
    text-align: left;
    padding: 10px 14px;
    font-size: 10.5px;
    font-weight: 600;
    color: #6b7280;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    border-bottom: 2px solid #e5e7eb;
  }
  th.num, td.num { text-align: right; }
  td {
    padding: 12px 14px;
    border-bottom: 1px solid #f3f4f6;
    color: #374151;
    vertical-align: top;
  }
  tbody tr:last-child td { border-bottom: none; }
  tbody tr:hover { background: #fafafa; }
  .pname { font-weight: 500; color: #111827; font-size: 13px; }
  .psku  { font-size: 11px; color: #9ca3af; font-family: 'Courier New', monospace; margin-top: 2px; }

  /* ── TOTALS BAR ── */
  .totals-bar {
    margin: 0 40px;
    background: #f8f9fa;
    border: 1px solid #e5e7eb;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px 20px;
    gap: 24px;
    flex-wrap: wrap;
  }
  .totals-item { text-align: center; }
  .totals-num { font-size: 20px; font-weight: 700; color: #185FA5; }
  .totals-lbl { font-size: 10px; color: #9ca3af; text-transform: uppercase; letter-spacing: 0.06em; margin-top: 2px; }
  .totals-divider { width: 1px; height: 32px; background: #e5e7eb; }

  /* ── NOTE BOX ── */
  .note-box {
    background: #fffbeb;
    border: 1px solid #fde68a;
    border-radius: 6px;
    padding: 12px 16px;
    font-size: 12px;
    color: #92400e;
    line-height: 1.5;
  }
  .note-box strong { color: #78350f; }

  /* ── FOOTER ── */
  .footer {
    margin-top: auto;
    border-top: 1px solid #f0f0f0;
    padding: 18px 40px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: #fafafa;
  }
  .footer-left { font-size: 11px; color: #9ca3af; line-height: 1.7; }
  .footer-right { font-size: 11px; color: #9ca3af; text-align: right; line-height: 1.7; }
  .footer-brand { font-weight: 700; color: #185FA5; font-size: 12px; }

  /* ── SIGNATURE BLOCK ── */
  .sig-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 24px;
    padding: 0 40px 28px;
  }
  .sig-box {
    border-top: 1.5px solid #d1d5db;
    padding-top: 8px;
  }
  .sig-label { font-size: 11px; color: #9ca3af; }
  .sig-name  { font-size: 12px; font-weight: 500; color: #374151; margin-top: 4px; }

  /* ── PRINT MEDIA ── */
  @media print {
    body { background: #fff; }
    .page { margin: 0; border-radius: 0; box-shadow: none; width: 100%; min-height: auto; }
    .no-print { display: none !important; }
    thead { display: table-header-group; }
    .header { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }

  /* ── PRINT BUTTON (screen only) ── */
  .print-actions {
    display: flex;
    justify-content: center;
    gap: 12px;
    padding: 20px 0 32px;
  }
  .btn-print {
    padding: 10px 28px;
    background: #185FA5;
    color: #fff;
    border: none;
    border-radius: 7px;
    font-size: 13px;
    font-weight: 600;
    font-family: inherit;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 8px;
    transition: background 0.2s;
  }
  .btn-print:hover { background: #0C447C; }
  .btn-close {
    padding: 10px 22px;
    background: #fff;
    color: #374151;
    border: 1px solid #d1d5db;
    border-radius: 7px;
    font-size: 13px;
    font-weight: 500;
    font-family: inherit;
    cursor: pointer;
    transition: background 0.2s;
  }
  .btn-close:hover { background: #f3f4f6; }
</style>
</head>
<body>

<div class="print-actions no-print">
  <button class="btn-close" onclick="window.close()">✕ Close</button>
  <button class="btn-print" onclick="window.print()"><span style="display:inline-flex;align-items:center;gap:6px"><svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="8" height="6" rx=".5"/><path d="M3 7V3h8v4"/><path d="M1 7h12v5H1V7z"/><circle cx="10.5" cy="9" r=".5" fill="currentColor"/></svg> Print Receipt</span></button>
</div>

<div class="page">

  <!-- HEADER -->
  <div class="header">
    <div class="header-left">
      <div class="logo-row">
        <div class="logo-mark">
          <svg width="20" height="20" viewBox="0 0 28 28" fill="none">
            <rect x="2" y="2" width="10" height="10" rx="2" fill="#ffffff" opacity="0.9"/>
            <rect x="16" y="2" width="10" height="10" rx="2" fill="#ffffff" opacity="0.6"/>
            <rect x="2" y="16" width="10" height="10" rx="2" fill="#ffffff" opacity="0.5"/>
            <rect x="16" y="16" width="10" height="10" rx="2" fill="#ffffff" opacity="0.8"/>
          </svg>
        </div>
        <span class="logo-text">ManageIt</span>
      </div>
      <div class="doc-type">Goods Receipt Note</div>
      <div class="doc-ref">${r.ref}</div>
    </div>
    <div class="header-right">
      <div class="status-pill">${r.status}</div>
      <div class="header-meta">
        <strong>Printed by:</strong> ${session.name||'System'}<br>
        <strong>Date:</strong> ${printDate}<br>
        <strong>Time:</strong> ${printTime}
      </div>
    </div>
  </div>

  <!-- META STRIP -->
  <div class="meta-strip">
    <div class="meta-card">
      <div class="meta-label">Reference</div>
      <div class="meta-value">${r.ref}</div>
      <div class="meta-sub">Document No.</div>
    </div>
    <div class="meta-card">
      <div class="meta-label">Supplier</div>
      <div class="meta-value">${r.supplier}</div>
      <div class="meta-sub">Incoming from</div>
    </div>
    <div class="meta-card">
      <div class="meta-label">Expected Date</div>
      <div class="meta-value">${r.date||'—'}</div>
      <div class="meta-sub">Scheduled receipt</div>
    </div>
    <div class="meta-card">
      <div class="meta-label">Status</div>
      <div class="meta-value" style="color:${sColor}">${r.status}</div>
      <div class="meta-sub">${r.status==='Done'?'Stock updated':'Pending validation'}</div>
    </div>
  </div>

  <!-- TOTALS BAR -->
  <div style="padding:20px 40px 0">
    <div class="totals-bar">
      <div class="totals-item">
        <div class="totals-num">${r.lines.length}</div>
        <div class="totals-lbl">Product Lines</div>
      </div>
      <div class="totals-divider"></div>
      <div class="totals-item">
        <div class="totals-num">${r.lines.reduce((s,l)=>s+(parseFloat(l.qty)||0),0)}</div>
        <div class="totals-lbl">Total Units</div>
      </div>
      <div class="totals-divider"></div>
      <div class="totals-item">
        <div class="totals-num">${[...new Set(r.lines.map(l=>{const p=prods.find(x=>x.id===l.prod);return p?p.cat:''}))].filter(Boolean).length||'—'}</div>
        <div class="totals-lbl">Categories</div>
      </div>
      <div class="totals-divider"></div>
      <div class="totals-item">
        <div class="totals-num" style="color:${sColor}">${r.status}</div>
        <div class="totals-lbl">Current Status</div>
      </div>
    </div>
  </div>

  <!-- PRODUCTS TABLE -->
  <div class="section">
    <div class="section-title">Product Lines</div>
    <table>
      <thead>
        <tr>
          <th style="width:36px">#</th>
          <th>Product</th>
          <th>Category</th>
          <th class="num">Quantity</th>
          <th>Unit</th>
        </tr>
      </thead>
      <tbody>
        ${lineRows}
      </tbody>
    </table>
  </div>

  ${r.note?`
  <!-- NOTE -->
  <div style="padding:0 40px 24px">
    <div class="note-box">
      <strong> Note:</strong> ${r.note}
    </div>
  </div>`:''}

  <!-- SIGNATURE BLOCK -->
  <div class="sig-row">
    <div class="sig-box">
      <div class="sig-label">Received by (Warehouse)</div>
      <div class="sig-name" style="height:32px"></div>
    </div>
    <div class="sig-box">
      <div class="sig-label">Verified by (Manager)</div>
      <div class="sig-name" style="height:32px"></div>
    </div>
  </div>

  <!-- FOOTER -->
  <div class="footer">
    <div class="footer-left">
      <div class="footer-brand">ManageIt</div>
      Inventory Management System<br>
      Generated on ${printDate} at ${printTime}
    </div>
    <div class="footer-right">
      Document: <strong>${r.ref}</strong><br>
      Status: <strong style="color:${sColor}">${r.status}</strong><br>
      ${r.status==='Done'?'Stock has been updated':'Pending validation'}
    </div>
  </div>

</div><!-- /.page -->

</body>
</html>`;

  const win = window.open('', '_blank', 'width=900,height=800,scrollbars=yes');
  if(!win){ toast('Pop-up blocked — please allow pop-ups for this page'); return; }
  win.document.write(html);
  win.document.close();
  // Focus the new window
  win.focus();
}
