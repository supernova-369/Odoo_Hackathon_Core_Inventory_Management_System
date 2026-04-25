/* ManageIt IMS — Shared Form Utilities & Modals */
/* ================================================== */

// ═══════════════════════════════════════════════════
//  SHARED FORM UTILITIES
// ═══════════════════════════════════════════════════
function openFm(id){ document.getElementById(id).classList.add('open'); document.body.style.overflow='hidden'; }
function closeFm(id){ document.getElementById(id).classList.remove('open'); document.body.style.overflow=''; }

function addLine(containerId, prefill){
  const prods=DB.get('products')||[];
  const opts=prods.map(p=>`<option value="${p.id}">${p.name} (${p.stock} ${p.uom})</option>`).join('');
  const div=document.createElement('div');
  div.className='line-row';
  div.innerHTML=`<select class="f-select">${opts}</select>
    <input class="f-input" type="number" min="1" placeholder="Qty" value="${prefill?prefill.qty:''}"/>
    <input class="f-input" placeholder="UoM" value="${prefill?prefill.uom:'units'}"/>
    <button class="line-remove" onclick="this.parentElement.remove()">×</button>`;
  if(prefill){
    const sel=div.querySelector('select');
    for(let i=0;i<sel.options.length;i++){if(sel.options[i].value===prefill.prod){sel.selectedIndex=i;break;}}
  }
  document.getElementById(containerId).appendChild(div);
}

function getLines(containerId){
  return [...document.getElementById(containerId).children].map(row=>{
    const sel=row.querySelector('select');
    const inputs=row.querySelectorAll('input');
    return{prod:sel?sel.value:'',qty:parseFloat(inputs[0]&&inputs[0].value)||0,uom:inputs[1]&&inputs[1].value||'units'};
  }).filter(l=>l.prod&&l.qty>0);
}

function cancelDoc(type, id){
  if(!confirm('Cancel this document?')) return;
  const key=type==='receipt'?'receipts':'deliveries';
  const docs=DB.get(key)||[];
  const d=docs.find(x=>x.id===id);
  if(d) d.status='Cancelled';
  DB.set(key,docs);
  if(type==='receipt') renderReceipts(); else renderDeliveries();
  refreshDashboard(); toast('Document cancelled');
}
