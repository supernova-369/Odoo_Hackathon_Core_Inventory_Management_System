/* ManageIt IMS — Deliveries CRUD & Validate */
/* ================================================== */

// ═══════════════════════════════════════════════════
//  DELIVERIES PAGE
// ═══════════════════════════════════════════════════
function renderDeliveries(){
  const dels=DB.get('deliveries')||[];
  const q=(document.getElementById('del-search')||{value:''}).value.toLowerCase();
  const stF=(document.getElementById('del-st-f')||{value:''}).value;
  const filtered=dels.filter(d=>{
    if(q && !d.ref.toLowerCase().includes(q) && !d.customer.toLowerCase().includes(q)) return false;
    if(stF && d.status!==stF) return false;
    return true;
  });
  document.getElementById('del-total').textContent=dels.length;
  document.getElementById('del-draft').textContent=dels.filter(d=>d.status==='Draft').length;
  document.getElementById('del-pending').textContent=dels.filter(d=>['Waiting','Ready'].includes(d.status)).length;
  document.getElementById('del-done').textContent=dels.filter(d=>d.status==='Done').length;
  document.getElementById('del-tbody').innerHTML=filtered.length?filtered.map(d=>`<tr>
    <td style="font-family:var(--font-mono);font-size:11px;color:#6bb3ff">${d.ref}</td>
    <td style="font-weight:500">${d.customer}</td>
    <td style="color:var(--color-text-secondary)">${d.date}</td>
    <td>${d.lines.length} line${d.lines.length!==1?'s':''}</td>
    <td>${statusBadge(d.status)}</td>
    <td><div style="display:flex;gap:4px">
      ${d.status!=='Done'&&d.status!=='Cancelled'?`<button class="dt-btn success" onclick="validateDelivery('${d.id}')">Ship</button>`:''}
      <button class="dt-btn" onclick="openDeliveryForm('${d.id}')">View</button>
      ${d.status==='Draft'?`<button class="dt-btn danger" onclick="cancelDoc('delivery','${d.id}')">Cancel</button>`:''}
    </div></td>
  </tr>`).join(''):emptyRow(6,'No deliveries found');
}

function openDeliveryForm(id){
  document.getElementById('fm-del-title').textContent=id?'View / Edit Delivery':'New Delivery Order';
  document.getElementById('fm-del-id').value=id||'';
  document.getElementById('del-lines').innerHTML='';
  if(id){
    const d=(DB.get('deliveries')||[]).find(x=>x.id===id);
    if(d){
      document.getElementById('fm-dc').value=d.customer;
      document.getElementById('fm-dd').value=d.date;
      document.getElementById('fm-dn').value=d.note||'';
      d.lines.forEach(l=>addLine('del-lines',l));
    }
  } else {
    document.getElementById('fm-dc').value='';
    document.getElementById('fm-dd').value=today();
    document.getElementById('fm-dn').value='';
    addLine('del-lines');
  }
  openFm('fm-delivery');
}

function saveDelivery(status){
  const customer=document.getElementById('fm-dc').value.trim();
  if(!customer){toast('Customer is required');return;}
  const lines=getLines('del-lines');
  if(!lines.length){toast('Add at least one product line');return;}
  const dels=DB.get('deliveries')||[];
  const id=document.getElementById('fm-del-id').value;
  const obj={customer,date:document.getElementById('fm-dd').value||today(),lines,status,note:document.getElementById('fm-dn').value};
  if(id){const i=dels.findIndex(x=>x.id===id);dels[i]={...dels[i],...obj};}
  else{const num=dels.length+1;dels.push({id:'d'+uid(),ref:'DEL-'+String(90+num).padStart(3,'0'),...obj});}
  DB.set('deliveries',dels);
  closeFm('fm-delivery'); renderDeliveries(); refreshDashboard();
  toast(status==='Draft'?'Delivery saved as draft':'Delivery submitted');
}

function validateDelivery(id){
  const dels=DB.get('deliveries')||[];
  const d=dels.find(x=>x.id===id);
  if(!d) return;
  const prods=DB.get('products')||[];
  const hist=DB.get('history')||[];
  let ok=true;
  d.lines.forEach(l=>{
    const pi=prods.findIndex(p=>p.id===l.prod);
    if(pi>-1&&prods[pi].stock<parseFloat(l.qty)){ok=false;}
  });
  if(!ok){toast('Insufficient stock for one or more items');return;}
  d.lines.forEach(l=>{
    const pi=prods.findIndex(p=>p.id===l.prod);
    if(pi>-1){
      prods[pi].stock-=parseFloat(l.qty)||0;
      if(prods[pi].stock<0) prods[pi].stock=0;
      const s=prods[pi].stock;const ro=prods[pi].reorder;
      prods[pi].status=s===0?'out':s<ro?'low':'normal';
    }
    hist.unshift({id:'h'+uid(),ts:new Date().toLocaleString(),type:'OUT',ref:d.ref,prod:prodName(l.prod),from:whName('main'),to:d.customer,qty:'−'+l.qty+' '+l.uom,note:'Shipped'});
  });
  d.status='Done';
  DB.set('products',prods); DB.set('deliveries',dels); DB.set('history',hist);
  renderDeliveries(); refreshDashboard();
  toast('Delivery shipped — stock decreased ✓');
}
