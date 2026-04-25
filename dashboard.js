/* ManageIt IMS — Dashboard KPI & Operations Refresh */
/* ================================================== */

// ═══════════════════════════════════════════════════
//  DASHBOARD REFRESH (updates KPI values from DB)
// ═══════════════════════════════════════════════════
function refreshDashboard(){
  const prods = DB.get('products')||[];
  const recs  = DB.get('receipts')||[];
  const dels  = DB.get('deliveries')||[];
  const low   = prods.filter(p=>p.status==='low').length;
  const out   = prods.filter(p=>p.status==='out').length;
  const pendRec = recs.filter(p=>['Draft','Waiting','Ready'].includes(p.status)).length;
  const pendDel = dels.filter(p=>['Draft','Waiting','Ready'].includes(p.status)).length;
  document.getElementById('kv-0').textContent = prods.length;
  document.getElementById('kv-1').textContent = low;
  document.getElementById('kv-2').textContent = out;
  document.getElementById('kv-3').textContent = pendRec;
  document.getElementById('kv-4').textContent = pendDel;
  // Sidebar badges
  const sbr = document.getElementById('sb-rec-badge');
  const sbd = document.getElementById('sb-del-badge');
  sbr.textContent = pendRec||''; sbr.style.display = pendRec?'inline':'none';
  sbd.textContent = pendDel||''; sbd.style.display = pendDel?'inline':'none';
  // Dashboard ops from DB
  refreshOps(); refreshAlerts();
  updateInsights(currentPeriod||'7d');
}

function refreshOps(){
  const recs = DB.get('receipts')||[];
  const dels = DB.get('deliveries')||[];
  const adjs = DB.get('adjustments')||[];
  const rows = [
    ...recs.map(r=>({ref:r.ref,product:r.lines.map(l=>prodName(l.prod)).join(', '),qty:'+'+r.lines.map(l=>l.qty).reduce((a,b)=>a+b,0),status:r.status,type:'in'})),
    ...dels.map(d=>({ref:d.ref,product:d.lines.map(l=>prodName(l.prod)).join(', '),qty:'−'+d.lines.map(l=>l.qty).reduce((a,b)=>a+b,0),status:d.status,type:'out'})),
    ...adjs.map(a=>({ref:a.ref,product:a.lines.map(l=>prodName(l.prod)).join(', '),qty:(a.lines.map(l=>l.diff).reduce((a,b)=>a+b,0)>=0?'+':'')+(a.lines.map(l=>l.diff).reduce((a,b)=>a+b,0)),status:a.status,type:'in'})),
  ].slice(0,10);
  const q=(document.getElementById('ops-search')||{value:''}).value.toLowerCase();
  const opFilter = window._opFilter||'all';
  const filtered = rows.filter(o=>{
    const mf = opFilter==='all'||o.type===opFilter;
    const mq = !q||o.ref.toLowerCase().includes(q)||o.product.toLowerCase().includes(q);
    return mf&&mq;
  });
  document.getElementById('ops-count').textContent = filtered.length+' records';
  document.getElementById('ops-body').innerHTML = filtered.length?filtered.map(o=>`<tr>
    <td style="font-family:var(--font-mono);font-size:11px;color:#6bb3ff">${o.ref}</td>
    <td style="font-weight:500;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${o.product}</td>
    <td style="font-weight:500;color:${String(o.qty).startsWith('+')?'#7fbf4d':'#ff7070'}">${o.qty}</td>
    <td>${statusBadge(o.status)}</td>
  </tr>`).join(''):emptyRow(4,'No operations found');
}

function refreshAlerts(){
  const prods = DB.get('products')||[];
  const alerts = prods.filter(p=>p.status==='low'||p.status==='out');
  const critical = alerts.filter(a=>a.status==='out').length;
  document.getElementById('alert-count').textContent = critical+' critical';
  document.getElementById('alerts-body').innerHTML = alerts.slice(0,6).map(a=>{
    const pct = Math.min(100,Math.round((a.stock/(a.reorder*2||1))*100));
    return `<div class="alert-item" style="flex-direction:column;align-items:stretch;gap:8px">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div><div class="alert-name">${a.name}</div><div class="alert-meta">${a.sku} · ${a.stock} ${a.uom}</div></div>
        <span class="badge ${a.status==='out'?'b-out':'b-low'}">${a.status==='out'?'Out':'Low'}</span>
      </div>
      <div style="height:4px;background:var(--color-background-secondary);border-radius:4px;overflow:hidden">
        <div style="height:100%;width:${pct}%;background:${a.status==='out'?'#E24B4A':'#BA7517'};border-radius:4px"></div>
      </div>
    </div>`;
  }).join('')||(alerts.length===0?'<div style="text-align:center;padding:1.5rem;color:var(--color-text-tertiary);font-size:12px">All products at safe levels</div>':'');
}
