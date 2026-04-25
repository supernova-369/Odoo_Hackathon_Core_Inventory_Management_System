/* ManageIt IMS — Products CRUD */
/* ================================================== */

// ═══════════════════════════════════════════════════
//  PRODUCTS PAGE
// ═══════════════════════════════════════════════════
function renderProducts(){
  const prods = DB.get('products')||[];
  const q=(document.getElementById('prod-search')||{value:''}).value.toLowerCase();
  const catF=(document.getElementById('prod-cat-f')||{value:''}).value;
  const whF=(document.getElementById('prod-wh-f')||{value:''}).value;
  const stF=(document.getElementById('prod-st-f')||{value:''}).value;
  const filtered = prods.filter(p=>{
    if(q && !p.name.toLowerCase().includes(q) && !p.sku.toLowerCase().includes(q)) return false;
    if(catF && p.cat!==catF) return false;
    if(whF && p.wh!==whF) return false;
    if(stF && p.status!==stF) return false;
    return true;
  });
  document.getElementById('ps-total').textContent = prods.length;
  document.getElementById('ps-low').textContent = prods.filter(p=>p.status==='low').length;
  document.getElementById('ps-out').textContent = prods.filter(p=>p.status==='out').length;
  const stColors={normal:'#1D9E75',low:'#BA7517',out:'#E24B4A'};
  document.getElementById('prod-tbody').innerHTML = filtered.length?filtered.map(p=>`<tr>
    <td style="font-family:var(--font-mono);font-size:11px;color:#6bb3ff">${p.sku}</td>
    <td style="font-weight:500">${p.name}</td>
    <td style="color:var(--color-text-secondary)">${p.cat}</td>
    <td>${p.uom}</td>
    <td>${whName(p.wh)}</td>
    <td style="font-weight:600;color:${stColors[p.status]}">${p.stock}</td>
    <td style="color:var(--color-text-tertiary)">${p.reorder}</td>
    <td><span class="badge ${p.status==='out'?'b-out':p.status==='low'?'b-low':'b-done'}">${p.status==='out'?'Out of stock':p.status==='low'?'Low stock':'In stock'}</span></td>
    <td><div style="display:flex;gap:4px">
      <button class="dt-btn" onclick="openProductForm('${p.id}')">Edit</button>
      <button class="dt-btn danger" onclick="deleteProduct('${p.id}')">Delete</button>
    </div></td>
  </tr>`).join(''):emptyRow(9,'No products found');
}

function openProductForm(id){
  document.getElementById('fm-prod-title').textContent = id?'Edit Product':'Add Product';
  document.getElementById('fm-prod-id').value = id||'';
  if(id){
    const p=(DB.get('products')||[]).find(x=>x.id===id);
    if(p){
      document.getElementById('fm-pn').value=p.name;
      document.getElementById('fm-ps').value=p.sku;
      document.getElementById('fm-pc').value=p.cat;
      document.getElementById('fm-pu').value=p.uom;
      document.getElementById('fm-pw').value=p.wh;
      document.getElementById('fm-pq').value=p.stock;
      document.getElementById('fm-pr').value=p.reorder;
      document.getElementById('fm-prq').value=p.reorderQty||50;
    }
  } else {
    ['fm-pn','fm-ps','fm-pq','fm-pr','fm-prq'].forEach(id=>document.getElementById(id).value='');
    document.getElementById('fm-pc').value='Raw Materials';
    document.getElementById('fm-pu').value='units';
    document.getElementById('fm-pw').value='main';
  }
  openFm('fm-product');
}

function saveProduct(){
  const name=document.getElementById('fm-pn').value.trim();
  const sku=document.getElementById('fm-ps').value.trim();
  if(!name||!sku){toast('Name and SKU are required');return;}
  const prods = DB.get('products')||[];
  const id = document.getElementById('fm-prod-id').value;
  const stock = parseFloat(document.getElementById('fm-pq').value)||0;
  const reorder = parseFloat(document.getElementById('fm-pr').value)||0;
  const status = stock===0?'out':stock<reorder?'low':'normal';
  const obj = {name,sku,cat:document.getElementById('fm-pc').value,uom:document.getElementById('fm-pu').value,wh:document.getElementById('fm-pw').value,stock,reorder,reorderQty:parseFloat(document.getElementById('fm-prq').value)||50,status};
  if(id){const i=prods.findIndex(x=>x.id===id);prods[i]={...prods[i],...obj};}
  else{prods.push({id:'p'+uid(),...obj});}
  DB.set('products',prods);
  closeFm('fm-product'); renderProducts(); refreshDashboard();
  toast(id?'Product updated':'Product added');
}

function deleteProduct(id){
  if(!confirm('Delete this product?')) return;
  const prods=(DB.get('products')||[]).filter(p=>p.id!==id);
  DB.set('products',prods); renderProducts(); refreshDashboard();
  toast('Product deleted');
}
