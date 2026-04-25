/* ManageIt IMS — Move History / Stock Ledger */
/* ================================================== */

// ═══════════════════════════════════════════════════
//  MOVE HISTORY PAGE
// ═══════════════════════════════════════════════════
function renderHistory(){
  const hist=DB.get('history')||[];
  const q=(document.getElementById('hist-search')||{value:''}).value.toLowerCase();
  const tF=(document.getElementById('hist-type-f')||{value:''}).value;
  const wF=(document.getElementById('hist-wh-f')||{value:''}).value;
  const filtered=hist.filter(h=>{
    if(q && ![h.ref,h.prod,h.from,h.to].some(x=>x.toLowerCase().includes(q))) return false;
    if(tF && h.type!==tF) return false;
    if(wF && h.from!==wF && h.to!==wF) return false;
    return true;
  });
  document.getElementById('hist-tbody').innerHTML=filtered.length?filtered.map(h=>`<tr>
    <td style="font-size:11px;color:var(--color-text-secondary);white-space:nowrap">${h.ts}</td>
    <td>${typePill(h.type)}</td>
    <td style="font-family:var(--font-mono);font-size:11px;color:#6bb3ff">${h.ref}</td>
    <td style="font-weight:500">${h.prod}</td>
    <td style="color:var(--color-text-secondary)">${h.from}</td>
    <td style="color:var(--color-text-secondary)">${h.to}</td>
    <td style="font-weight:600;color:${String(h.qty).startsWith('+')?'#7fbf4d':String(h.qty).startsWith('−')?'#ff7070':'var(--color-text-primary)'}">${h.qty}</td>
    <td style="font-size:11px;color:var(--color-text-tertiary)">${h.note||'—'}</td>
  </tr>`).join(''):emptyRow(8,'No stock movements found');
}
