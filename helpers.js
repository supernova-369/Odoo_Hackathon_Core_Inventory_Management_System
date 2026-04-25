/* ManageIt IMS — Utility Helpers */
/* ================================================== */

// ═══════════════════════════════════════════════════
//  HELPERS
// ═══════════════════════════════════════════════════
const uid = () => Math.random().toString(36).slice(2, 9);
const today = () => new Date().toISOString().slice(0,10);
const sc = s => s==='Done'?'b-done':s==='Ready'?'b-ready':s==='Waiting'?'b-waiting':s==='Cancelled'?'b-out':'b-draft';
const whName = id => ({main:'Main Warehouse',production:'Production Floor',cold:'Cold Storage'}[id]||id);
const prodName = id => { const p=(DB.get('products')||[]).find(x=>x.id===id); return p?p.name:id; };
const fmt = n => n>=1000?(n/1000).toFixed(1)+'k':String(n);
const statusBadge = s=>`<span class="badge ${sc(s)}">${s}</span>`;
const typePill = t => {
  const cfg = {IN:{bg:'rgba(55,138,221,0.15)',c:'#6bb3ff'},OUT:{bg:'rgba(255,112,112,0.15)',c:'#ff7070'},ADJ:{bg:'rgba(240,184,92,0.15)',c:'#f0b85c'},TRF:{bg:'rgba(29,158,117,0.15)',c:'#1D9E75'}};
  const x=cfg[t]||{bg:'rgba(0,0,0,0.1)',c:'#aaa'};
  return `<span style="font-size:10px;font-weight:600;padding:2px 7px;border-radius:3px;background:${x.bg};color:${x.c}">${t}</span>`;
};

function emptyRow(cols, msg){
  return `<tr><td colspan="${cols}" style="text-align:center;padding:2rem;color:var(--color-text-tertiary);font-size:12px">${msg}</td></tr>`;
}
