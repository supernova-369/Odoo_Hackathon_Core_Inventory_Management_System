/* ManageIt IMS — Warehouses CRUD */
/* ================================================== */

// ═══════════════════════════════════════════════════
//  WAREHOUSES PAGE
// ═══════════════════════════════════════════════════
function renderWarehousePage(){
  const whs=DB.get('warehouses')||[];
  const prods=DB.get('products')||[];
  document.getElementById('wh-cards-grid').innerHTML=whs.map(w=>{
    const cnt=prods.filter(p=>p.wh===w.id).length;
    const used=w.used||0;
    return`<div class="wh-card">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:1rem">
        <div class="wh-badge" style="background:${w.color}">${w.code}</div>
        <div><div style="font-size:14px;font-weight:600;color:var(--color-text-primary)">${w.name}</div><div style="font-size:11px;color:var(--color-text-secondary)">${w.loc||'No location'}</div></div>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px"><span style="color:var(--color-text-secondary)">Utilization</span><span style="font-weight:500;color:${used>70?'#D85A30':used>50?'#BA7517':'#1D9E75'}">${used}%</span></div>
      <div style="height:5px;background:var(--color-background-secondary);border-radius:3px;overflow:hidden;margin-bottom:8px">
        <div style="height:100%;width:${used}%;background:${used>70?'#D85A30':used>50?'#BA7517':'#1D9E75'};border-radius:3px"></div>
      </div>
      <div style="display:flex;gap:12px;font-size:11px;color:var(--color-text-secondary)">
        <span>${cnt} products</span>
        <span>Cap: ${w.cap||'—'} units</span>
      </div>
    </div>`;
  }).join('');
  document.getElementById('wh-tbl-body').innerHTML=whs.map(w=>{
    const cnt=prods.filter(p=>p.wh===w.id).length;
    return`<tr>
      <td><span style="font-size:12px;font-weight:700;padding:2px 8px;border-radius:4px;background:${w.color};color:#fff">${w.code}</span></td>
      <td style="font-weight:500">${w.name}</td>
      <td style="color:var(--color-text-secondary)">${w.loc||'—'}</td>
      <td>${w.cap||'—'} units</td>
      <td><span style="color:${w.used>70?'#D85A30':w.used>50?'#BA7517':'#1D9E75'};font-weight:600">${w.used}%</span></td>
      <td>${cnt}</td>
      <td><div style="display:flex;gap:4px">
        <button class="dt-btn" onclick="openWarehouseForm('${w.id}')">Edit</button>
        <button class="dt-btn danger" onclick="deleteWarehouse('${w.id}')">Delete</button>
      </div></td>
    </tr>`;
  }).join('');
  // Also update wh-body in dashboard
  document.getElementById('wh-body').innerHTML=whs.map(w=>{
    const cnt=prods.filter(p=>p.wh===w.id).length;
    return`<div class="wh-item">
      <div class="wh-icon" style="background:${w.color};color:#fff">${w.code}</div>
      <div style="flex:1;min-width:0">
        <div style="display:flex;justify-content:space-between;align-items:baseline">
          <span style="font-size:12px;font-weight:500;color:var(--color-text-primary)">${w.name}</span>
          <span style="font-size:11px;color:var(--color-text-secondary)">${w.used}%</span>
        </div>
        <div class="wh-bar-bg"><div class="wh-bar" style="width:${w.used}%;background:${w.used>70?'#D85A30':w.used>50?'#BA7517':'#1D9E75'}"></div></div>
        <div style="font-size:11px;color:var(--color-text-tertiary);margin-top:2px">${cnt} products</div>
      </div>
    </div>`;
  }).join('');
}

function openWarehouseForm(id){
  document.getElementById('fm-wh-title').textContent=id?'Edit Warehouse':'Add Warehouse';
  document.getElementById('fm-wh-id').value=id||'';
  if(id){
    const w=(DB.get('warehouses')||[]).find(x=>x.id===id);
    if(w){document.getElementById('fm-wn').value=w.name;document.getElementById('fm-wc').value=w.code;document.getElementById('fm-wl').value=w.loc||'';document.getElementById('fm-wcap').value=w.cap||'';document.getElementById('fm-wcol').value=w.color;}
  } else {
    ['fm-wn','fm-wc','fm-wl','fm-wcap'].forEach(i=>document.getElementById(i).value='');
    document.getElementById('fm-wcol').value='#378ADD';
  }
  openFm('fm-warehouse');
}

function saveWarehouse(){
  const name=document.getElementById('fm-wn').value.trim();
  if(!name){toast('Name is required');return;}
  const whs=DB.get('warehouses')||[];
  const id=document.getElementById('fm-wh-id').value;
  const obj={name,code:document.getElementById('fm-wc').value.toUpperCase()||name[0].toUpperCase(),loc:document.getElementById('fm-wl').value,cap:parseInt(document.getElementById('fm-wcap').value)||500,color:document.getElementById('fm-wcol').value,used:0};
  if(id){const i=whs.findIndex(x=>x.id===id);whs[i]={...whs[i],...obj};}
  else{whs.push({id:'w'+uid(),...obj});}
  DB.set('warehouses',whs);
  closeFm('fm-warehouse'); renderWarehousePage();
  toast(id?'Warehouse updated':'Warehouse added');
}

function deleteWarehouse(id){
  if(!confirm('Delete this warehouse?')) return;
  const whs=(DB.get('warehouses')||[]).filter(w=>w.id!==id);
  DB.set('warehouses',whs); renderWarehousePage();
  toast('Warehouse deleted');
}
