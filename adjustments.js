/* ManageIt IMS — Stock Adjustments & Validate */
/* ================================================== */

// ═══════════════════════════════════════════════════
//  ADJUSTMENTS PAGE
// ═══════════════════════════════════════════════════
function renderAdjustments(){
  const adjs=DB.get('adjustments')||[];
  const q=(document.getElementById('adj-search')||{value:''}).value.toLowerCase();
  const stF=(document.getElementById('adj-st-f')||{value:''}).value;
  const whF=(document.getElementById('adj-wh-f')||{value:''}).value;
  const filtered=adjs.filter(a=>{
    if(q && !a.ref.toLowerCase().includes(q)) return false;
    if(stF && a.status!==stF) return false;
    if(whF && a.wh!==whF) return false;
    return true;
  });
  const totalUnits=adjs.filter(a=>a.status==='Done').reduce((s,a)=>s+Math.abs(a.lines.reduce((t,l)=>t+(l.diff||0),0)),0);
  document.getElementById('adj-total').textContent=adjs.length;
  document.getElementById('adj-draft').textContent=adjs.filter(a=>a.status==='Draft').length;
  document.getElementById('adj-done').textContent=adjs.filter(a=>a.status==='Done').length;
  document.getElementById('adj-units').textContent=totalUnits;
  document.getElementById('adj-tbody').innerHTML=filtered.length?filtered.map(a=>{
    const net=a.lines.reduce((t,l)=>t+(l.diff||0),0);
    return`<tr>
      <td style="font-family:var(--font-mono);font-size:11px;color:#6bb3ff">${a.ref}</td>
      <td style="color:var(--color-text-secondary)">${a.date}</td>
      <td>${whName(a.wh)}</td>
      <td>${a.lines.length} product${a.lines.length!==1?'s':''}</td>
      <td style="font-weight:600;color:${net>0?'#7fbf4d':net<0?'#ff7070':'var(--color-text-secondary)'}">${net>0?'+':''}${net}</td>
      <td>${statusBadge(a.status)}</td>
      <td><div style="display:flex;gap:4px">
        ${a.status==='Draft'?`<button class="dt-btn success" onclick="validateAdj('${a.id}')">Validate</button>`:''}
        <button class="dt-btn" onclick="viewAdj('${a.id}')">View</button>
      </div></td>
    </tr>`;
  }).join(''):emptyRow(7,'No adjustments found');
}

function openAdjustmentForm(){
  document.getElementById('fm-adj-id').value='';
  document.getElementById('fm-aw').value='main';
  document.getElementById('fm-ad').value=today();
  document.getElementById('fm-an').value='';
  document.getElementById('adj-lines').innerHTML='';
  addAdjLine();
  openFm('fm-adjustment');
}

function addAdjLine(){
  const prods=DB.get('products')||[];
  const opts=prods.map(p=>`<option value="${p.id}">${p.name} (${p.stock} ${p.uom})</option>`).join('');
  const id='al'+uid();
  const div=document.createElement('div');
  div.id=id;
  div.style.cssText='display:grid;grid-template-columns:1fr 90px 90px 90px 28px;gap:8px;align-items:center;margin-bottom:8px';
  div.innerHTML=`<select class="f-select" onchange="updateAdjDiff('${id}')">${opts}</select>
    <input class="f-input" type="number" readonly placeholder="sys" id="${id}-sys" style="opacity:0.6"/>
    <input class="f-input" type="number" min="0" placeholder="count" id="${id}-cnt" oninput="updateAdjDiff('${id}')"/>
    <input class="f-input" type="number" readonly placeholder="diff" id="${id}-diff" style="opacity:0.6"/>
    <button class="line-remove" onclick="document.getElementById('${id}').remove()">×</button>`;
  document.getElementById('adj-lines').appendChild(div);
  div.querySelector('select').onchange = () => updateAdjDiff(id);
  updateAdjDiff(id);
}

function updateAdjDiff(rowId){
  const row=document.getElementById(rowId);
  const sel=row.querySelector('select');
  const prods=DB.get('products')||[];
  const p=prods.find(x=>x.id===sel.value);
  const sysEl=document.getElementById(rowId+'-sys');
  const cntEl=document.getElementById(rowId+'-cnt');
  const diffEl=document.getElementById(rowId+'-diff');
  if(p&&sysEl){ sysEl.value=p.stock; const cnt=parseFloat(cntEl.value); if(!isNaN(cnt)){const d=cnt-p.stock;diffEl.value=d;diffEl.style.color=d>0?'#7fbf4d':d<0?'#ff7070':'';} }
}

function saveAdjustment(status){
  const wh=document.getElementById('fm-aw').value;
  const rows=[...document.getElementById('adj-lines').children];
  if(!rows.length){toast('Add at least one product');return;}
  const lines=rows.map(row=>{
    const sel=row.querySelector('select');
    const prods=DB.get('products')||[];
    const p=prods.find(x=>x.id===sel.value)||{stock:0};
    const cnt=parseFloat(document.getElementById(row.id+'-cnt').value)||0;
    return{prod:sel.value,system:p.stock,counted:cnt,diff:cnt-p.stock};
  });
  const adjs=DB.get('adjustments')||[];
  const num=adjs.length+1;
  adjs.push({id:'a'+uid(),ref:'ADJ-'+String(30+num).padStart(3,'0'),wh,date:document.getElementById('fm-ad').value||today(),lines,status,note:document.getElementById('fm-an').value});
  if(status==='Done'){
    const prods=DB.get('products')||[];
    const hist=DB.get('history')||[];
    const lastAdj=adjs[adjs.length-1];
    lines.forEach(l=>{
      const pi=prods.findIndex(p=>p.id===l.prod);
      if(pi>-1){
        prods[pi].stock=l.counted;
        const s=prods[pi].stock;const ro=prods[pi].reorder;
        prods[pi].status=s===0?'out':s<ro?'low':'normal';
        hist.unshift({id:'h'+uid(),ts:new Date().toLocaleString(),type:'ADJ',ref:lastAdj.ref,prod:prodName(l.prod),from:whName(wh),to:whName(wh),qty:(l.diff>=0?'+':'')+l.diff,note:lastAdj.note||'Adjustment'});
      }
    });
    DB.set('products',prods); DB.set('history',hist);
  }
  DB.set('adjustments',adjs);
  closeFm('fm-adjustment'); renderAdjustments(); refreshDashboard();
  toast(status==='Done'?'Adjustment validated — stock corrected ✓':'Adjustment saved as draft');
}

function validateAdj(id){
  const adjs=DB.get('adjustments')||[];
  const a=adjs.find(x=>x.id===id);
  if(!a) return;
  const prods=DB.get('products')||[];
  const hist=DB.get('history')||[];
  a.lines.forEach(l=>{
    const pi=prods.findIndex(p=>p.id===l.prod);
    if(pi>-1){
      prods[pi].stock=l.counted;
      const s=prods[pi].stock;const ro=prods[pi].reorder;
      prods[pi].status=s===0?'out':s<ro?'low':'normal';
    }
    hist.unshift({id:'h'+uid(),ts:new Date().toLocaleString(),type:'ADJ',ref:a.ref,prod:prodName(l.prod),from:whName(a.wh),to:whName(a.wh),qty:(l.diff>=0?'+':'')+l.diff,note:'Validated'});
  });
  a.status='Done';
  DB.set('products',prods); DB.set('adjustments',adjs); DB.set('history',hist);
  renderAdjustments(); refreshDashboard();
  toast('Adjustment validated — stock corrected ✓');
}

function viewAdj(id){
  const a=(DB.get('adjustments')||[]).find(x=>x.id===id);
  if(!a){return;}
  toast('Viewing '+a.ref+' ('+a.status+')');
}
