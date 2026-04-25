/* ManageIt IMS — Charts, Sparklines & Insights */
/* ================================================== */

// ═══════════════════════════════════════════════════
//  CHART PERIOD DATA (static trend)
// ═══════════════════════════════════════════════════
function getDateLabels(period) {
  const now = new Date(); const labels = [];
  if(period==='7d'){for(let i=6;i>=0;i--){const d=new Date(now);d.setDate(d.getDate()-i);labels.push(d.toLocaleDateString('en-US',{month:'short',day:'numeric'}));}}
  else if(period==='30d'){for(let i=3;i>=0;i--){const d=new Date(now);d.setDate(d.getDate()-(i*7));labels.push(d.toLocaleDateString('en-US',{month:'short',day:'numeric'}));}}
  else if(period==='90d'){for(let i=2;i>=0;i--){const d=new Date(now);d.setMonth(d.getMonth()-i);labels.push(d.toLocaleDateString('en-US',{month:'short'}));}}
  else if(period==='1y'){for(let i=3;i>=0;i--){const d=new Date(now);const q=Math.floor(d.getMonth()/3)-i;const yr=d.getFullYear()-(q<0?1:0);labels.push(`Q${((q+4)%4)+1} ${yr}`);}}
  return labels;
}

const periodData={
  '7d':{rec:[28,42,85,49,92,61,75],del:[18,25,42,28,54,32,39],adj:[3,5,2,7,4,8,6],internal:[12,15,28,18,31,22,25]},
  '30d':{rec:[180,210,195,230],del:[120,145,130,160],adj:[25,30,22,35],internal:[65,72,58,85]},
  '90d':{rec:[650,720,680],del:[440,490,460],adj:[85,95,88],internal:[220,245,210]},
  '1y':{rec:[2100,2400,2200,2600],del:[1400,1600,1480,1750],adj:[280,320,295,350],internal:[850,920,880,1050]}
};
const catData={labels:['Raw materials','Finished goods','Consumables','Spare parts'],data:[545,318,282,355],colors:['#378ADD','#6158AB','#BA7517','#1D9E75'],values:[12450,8920,3180,7890],subcategories:[['Steel (245)','Copper (180)','Aluminum (120)'],['Panels (158)','Assemblies (98)','Motors (62)'],['Oils (95)','Fasteners (110)','Misc (77)'],['Bearings (145)','Filters (88)','Seals (122)']],trends:['+12%','+8%','-3%','+5%']};
let trendChart, catChart, currentPeriod='7d';
let seriesVis={receipts:true,deliveries:true,internal:true,adjustments:true};
let _opFilter='all';

function buildSparklines(){
  const d=[[20,25,22,28,24,30,26],[5,7,6,9,7,10,8],[4,3,4,3,3,3,3],[3,4,3,5,4,6,5],[6,7,8,9,8,10,9]];
  d.forEach((data,idx)=>{const c=document.getElementById('ks-'+idx);if(c)c.innerHTML=data.map(v=>`<div class="spark-bar" style="height:${(v/Math.max(...data))*100}%"></div>`).join('');});
}

function renderTrend(){
  const p=periodData[currentPeriod];const labels=getDateLabels(currentPeriod);
  const el=document.getElementById('trend-period');if(el)el.textContent=currentPeriod;
  const datasets=[];
  const isDark=(document.documentElement.getAttribute('data-theme')||'dark')==='dark';
  const gridClr=isDark?'rgba(255,255,255,0.05)':'rgba(0,0,0,0.07)';
  const tickClr=isDark?'#707070':'#9ca3af';
  const ttBg=isDark?'#1a1a1a':'#ffffff';const ttTitle=isDark?'#e5e5e5':'#111827';const ttBody=isDark?'#a0a0a0':'#6b7280';const ttBorder=isDark?'#2a2a2a':'#d1d5db';
  if(seriesVis.receipts) datasets.push({label:'Receipts',data:p.rec,borderColor:'#378ADD',backgroundColor:'rgba(55,138,221,0.1)',fill:true,tension:.35,pointRadius:4,pointBackgroundColor:'#378ADD',borderWidth:2,pointHoverRadius:6});
  if(seriesVis.deliveries) datasets.push({label:'Deliveries',data:p.del,borderColor:'#D85A30',backgroundColor:'rgba(216,90,48,0.1)',fill:true,tension:.35,pointRadius:4,pointBackgroundColor:'#D85A30',borderWidth:2,pointHoverRadius:6});
  if(seriesVis.internal) datasets.push({label:'Internal',data:p.internal,borderColor:'#1D9E75',backgroundColor:'rgba(29,158,117,0.1)',fill:true,tension:.35,pointRadius:4,pointBackgroundColor:'#1D9E75',borderWidth:2,pointHoverRadius:6});
  if(seriesVis.adjustments) datasets.push({label:'Adjustments',data:p.adj,borderColor:'#BA7517',backgroundColor:'rgba(186,117,23,0.1)',fill:true,tension:.35,pointRadius:4,pointBackgroundColor:'#BA7517',borderWidth:2,pointHoverRadius:6});
  if(trendChart) trendChart.destroy();
  const el2=document.getElementById('trendChart');if(!el2) return;
  trendChart=new Chart(el2,{type:'line',data:{labels,datasets},options:{responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},plugins:{legend:{display:false},tooltip:{backgroundColor:ttBg,titleColor:ttTitle,bodyColor:ttBody,borderColor:ttBorder,borderWidth:1,padding:12,bodySpacing:6,callbacks:{label:(ctx)=>{const label=ctx.dataset.label||'';const v=ctx.parsed.y;if(label==='Adjustments') return [`${label}: ${v} total`,'  • Damaged: '+Math.floor(v*0.35),'  • Audit: '+Math.floor(v*0.25)];return ` ${label}: ${v} items`;}}}},scales:{x:{grid:{color:gridClr},ticks:{font:{size:11},color:tickClr}},y:{grid:{color:gridClr},ticks:{font:{size:11},color:tickClr},beginAtZero:true,grace:'5%'}}}});
}

function renderCat(){
  if(catChart) catChart.destroy();
  const isDark=(document.documentElement.getAttribute('data-theme')||'dark')==='dark';
  const ttBg=isDark?'#1a1a1a':'#ffffff';const ttTitle=isDark?'#e5e5e5':'#111827';const ttBody=isDark?'#a0a0a0':'#6b7280';const ttBorder=isDark?'#2a2a2a':'#d1d5db';
  const el=document.getElementById('catChart');if(!el) return;
  catChart=new Chart(el,{type:'doughnut',data:{labels:catData.labels,datasets:[{data:catData.data,backgroundColor:catData.colors,borderWidth:2,borderColor:isDark?'#1a1a1a':'#ffffff',hoverOffset:4}]},options:{responsive:true,maintainAspectRatio:false,cutout:'68%',plugins:{legend:{display:false},tooltip:{backgroundColor:ttBg,titleColor:ttTitle,bodyColor:ttBody,borderColor:ttBorder,borderWidth:1,padding:12,callbacks:{label:(ctx)=>{const u=ctx.parsed;const pct=((u/catData.data.reduce((a,b)=>a+b,0))*100).toFixed(1);return[` ${ctx.label}`,` Units: ${u} (${pct}%)`,` Value: $${catData.values[ctx.dataIndex].toLocaleString()}`];}}}}}});
  const total=catData.data.reduce((a,b)=>a+b,0);
  const leg=document.getElementById('cat-legend');if(!leg) return;
  leg.innerHTML=catData.labels.map((l,i)=>{const pct=((catData.data[i]/total)*100).toFixed(1);const tc=catData.trends[i].startsWith('+')?'#7fbf4d':catData.trends[i].startsWith('-')?'#ff7070':'#a0a0a0';return`<div style="padding:8px;background:var(--color-background-secondary);border-radius:6px;border:1px solid var(--color-border-tertiary);cursor:pointer;transition:all 0.2s" onmouseover="this.style.borderColor='${catData.colors[i]}'" onmouseout="this.style.borderColor='var(--color-border-tertiary)'"><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px"><div style="display:flex;align-items:center;gap:6px"><span style="width:10px;height:10px;border-radius:2px;background:${catData.colors[i]};flex-shrink:0"></span><span style="font-size:12px;font-weight:500;color:var(--color-text-primary)">${l}</span></div><span style="font-size:11px;font-weight:500;color:${tc}">${catData.trends[i]}</span></div><div style="display:flex;justify-content:space-between;font-size:11px;color:var(--color-text-secondary)"><span>${catData.data[i]} units (${pct}%)</span><span>$${catData.values[i].toLocaleString()}</span></div></div>`;}).join('');
}

function renderWH(){renderWarehousePage();}
function renderTransfers(){
  const transfers=[
    {from:'Main warehouse',to:'Production floor',products:['Steel Rods','Copper Wire'],qty:'12 items',time:'Today, 2:00 PM',status:'scheduled',color:'#378ADD'},
    {from:'Production floor',to:'Main warehouse',products:['Finished Panels'],qty:'50 units',time:'Today, 4:30 PM',status:'in-transit',color:'#1D9E75'},
    {from:'Cold storage',to:'Main warehouse',products:['PVC Pipe'],qty:'8 items',time:'Tomorrow, 9:00 AM',status:'scheduled',color:'#378ADD'},
  ];
  const statusConfig={'scheduled':{bg:'#0f2840',color:'#6bb3ff',label:'Scheduled'},'in-transit':{bg:'#1e3a0f',color:'#7fbf4d',label:'In Transit'}};
  const el=document.getElementById('transfers-body');if(!el) return;
  el.innerHTML=transfers.map(t=>{const cfg=statusConfig[t.status];return`<div class="transfer-item"><div class="transfer-header"><div class="transfer-route"><span>${t.from}</span><span class="transfer-arrow">→</span><span>${t.to}</span></div><span class="transfer-status" style="background:${cfg.bg};color:${cfg.color}">${cfg.label}</span></div><div class="transfer-products">${t.products.join(', ')} • ${t.qty}</div><div class="transfer-time">${t.time}</div></div>`;}).join('');
  const tc=document.getElementById('transfer-count');if(tc) tc.textContent=transfers.length+' scheduled';
}

function updateInsights(period){
  const p=periodData[period];const labels=getDateLabels(period);
  const totalRec=p.rec.reduce((a,b)=>a+b,0);const totalDel=p.del.reduce((a,b)=>a+b,0);const totalAdj=p.adj.reduce((a,b)=>a+b,0);const totalInt=p.internal.reduce((a,b)=>a+b,0);
  const net=totalRec-totalDel;const fillRate=Math.round((totalRec/(totalDel+totalAdj))*100);
  const set=(id,v)=>{const e=document.getElementById(id);if(e)e.textContent=v;};
  set('ins-rec',fmt(totalRec));set('ins-rec-sub','across '+p.rec.length+' data points');set('ins-del',fmt(totalDel));set('ins-del-sub','across '+p.del.length+' data points');
  const netEl=document.getElementById('ins-net');if(netEl){netEl.textContent=(net>=0?'+':'')+fmt(net);netEl.style.color=net>=0?'#1D9E75':'#ff7070';}
  set('ins-fill',fillRate+'%');
  const combined=p.rec.map((v,i)=>v+p.del[i]+p.internal[i]);const peakIdx=combined.indexOf(Math.max(...combined));
  set('ins-peak',(labels[peakIdx]||'N/A')+' — '+fmt(combined[peakIdx])+' movements, highest in period.');
  const adjPct=((totalAdj/totalRec)*100).toFixed(1);const adjColor=adjPct>10?'#ff7070':adjPct>5?'#f0b85c':'#7fbf4d';
  const adjEl=document.getElementById('ins-adj-ratio');if(adjEl)adjEl.innerHTML=`<span style="color:${adjColor};font-weight:600">${adjPct}%</span> of receipts required adjustment`;
  const intRatio=((totalInt/totalRec)*100).toFixed(0);set('ins-transfer',fmt(totalInt)+' units internally transferred ('+intRatio+'% of inbound).');
  const recTrend=p.rec[p.rec.length-1]-p.rec[0];const delTrend=p.del[p.del.length-1]-p.del[0];
  let signal,sigColor;
  if(recTrend>0&&delTrend>0&&recTrend>delTrend){signal='Receipts outpacing deliveries — stock building up.';sigColor='#6bb3ff';}
  else if(delTrend>recTrend){signal='Deliveries accelerating — monitor inventory buffer.';sigColor='#f0b85c';}
  else if(recTrend<0&&delTrend<0){signal='Both declining — possible slowdown in operations.';sigColor='#ff7070';}
  else{signal='Balanced — receipts and deliveries aligned.';sigColor='#7fbf4d';}
  const sigEl=document.getElementById('ins-signal');if(sigEl)sigEl.innerHTML=`<span style="color:${sigColor}">${signal}</span>`;
}

function setPeriod(el,p){document.querySelectorAll('.ptab').forEach(t=>t.classList.remove('active'));el.classList.add('active');currentPeriod=p;renderTrend();updateInsights(p);}
function setWH(v){toast(v==='all'?'Showing all warehouses':'Filtered to '+v);}
function toggleSeries(s){seriesVis[s]=!seriesVis[s];document.getElementById('fc-'+s).classList.toggle('on',seriesVis[s]);renderTrend();}
function setOpFilter(f){_opFilter=f;['all','in','out'].forEach(x=>document.getElementById('sf-'+x).classList.toggle('on',x===f));refreshOps();}
function filterOps(){refreshOps();}

function showKPIDetails(index){
  const prods=DB.get('products')||[];
  const recs=DB.get('receipts')||[];
  const dels=DB.get('deliveries')||[];
  const titles=['Total Products','Low Stock Items','Out of Stock','Pending Receipts','Pending Deliveries'];
  const colors=['#378ADD','#854F0B','#A32D2D','#1D9E75','#6158AB'];
  document.getElementById('modal-title').textContent=titles[index];
  document.getElementById('modal-dot').style.background=colors[index];
  let content='';
  if(index===0){content=`<div class="product-grid">${prods.map(p=>{const c={normal:'#1D9E75',low:'#BA7517',out:'#E24B4A'}[p.status];return`<div class="product-card"><div class="product-name">${p.name}</div><div class="product-sku">${p.sku}</div><div class="product-stock"><span class="stock-level">${p.stock} ${p.uom}</span><span style="font-size:10px;padding:2px 6px;border-radius:3px;background:${c}33;color:${c}">${whName(p.wh)}</span></div></div>`;}).join('')}</div>`;}
  else if(index===1){content=`<div style="display:flex;flex-direction:column;gap:10px">${prods.filter(p=>p.status==='low').map(p=>{const pct=Math.round((p.stock/p.reorder)*100);return`<div style="padding:12px;background:var(--color-background-secondary);border-radius:6px"><div style="display:flex;justify-content:space-between;margin-bottom:4px"><span style="font-weight:500">${p.name}</span><span class="badge b-low">Low</span></div><div style="font-size:11px;color:var(--color-text-secondary);margin-bottom:6px">${p.sku} · ${p.stock}/${p.reorder} ${p.uom}</div><div style="height:5px;background:var(--color-background-tertiary);border-radius:3px;overflow:hidden"><div style="height:100%;width:${Math.min(100,pct)}%;background:#BA7517;border-radius:3px"></div></div></div>`;}).join('')}</div>`;}
  else if(index===2){content=`<div style="display:flex;flex-direction:column;gap:10px">${prods.filter(p=>p.status==='out').map(p=>`<div style="padding:12px;background:var(--color-background-secondary);border-radius:6px;border:1px solid #3d1515"><div style="display:flex;justify-content:space-between;margin-bottom:4px"><span style="font-weight:500">${p.name}</span><span class="badge b-out">Out of stock</span></div><div style="font-size:11px;color:var(--color-text-secondary)">${p.sku} · ${whName(p.wh)} · Reorder qty: ${p.reorderQty}</div></div>`).join('')}</div>`;}
  else if(index===3){const pending=recs.filter(r=>['Draft','Waiting','Ready'].includes(r.status));content=`<table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr><th style="padding:8px;text-align:left;border-bottom:1px solid var(--color-border-secondary);color:var(--color-text-secondary)">Ref</th><th style="padding:8px;text-align:left;border-bottom:1px solid var(--color-border-secondary);color:var(--color-text-secondary)">Supplier</th><th style="padding:8px;text-align:left;border-bottom:1px solid var(--color-border-secondary);color:var(--color-text-secondary)">Date</th><th style="padding:8px;text-align:left;border-bottom:1px solid var(--color-border-secondary);color:var(--color-text-secondary)">Status</th></tr></thead><tbody>${pending.map(r=>`<tr><td style="padding:8px;font-family:var(--font-mono);color:#6bb3ff">${r.ref}</td><td style="padding:8px">${r.supplier}</td><td style="padding:8px;color:var(--color-text-secondary)">${r.date}</td><td style="padding:8px">${statusBadge(r.status)}</td></tr>`).join('')}</tbody></table>`;}
  else if(index===4){const pending=dels.filter(d=>['Draft','Waiting','Ready'].includes(d.status));content=`<table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr><th style="padding:8px;text-align:left;border-bottom:1px solid var(--color-border-secondary);color:var(--color-text-secondary)">Ref</th><th style="padding:8px;text-align:left;border-bottom:1px solid var(--color-border-secondary);color:var(--color-text-secondary)">Customer</th><th style="padding:8px;text-align:left;border-bottom:1px solid var(--color-border-secondary);color:var(--color-text-secondary)">Date</th><th style="padding:8px;text-align:left;border-bottom:1px solid var(--color-border-secondary);color:var(--color-text-secondary)">Status</th></tr></thead><tbody>${pending.map(d=>`<tr><td style="padding:8px;font-family:var(--font-mono);color:#6bb3ff">${d.ref}</td><td style="padding:8px">${d.customer}</td><td style="padding:8px;color:var(--color-text-secondary)">${d.date}</td><td style="padding:8px">${statusBadge(d.status)}</td></tr>`).join('')}</tbody></table>`;}
  document.getElementById('modal-body').innerHTML=content;
  document.getElementById('kpi-modal').classList.add('show');
  document.body.style.overflow='hidden';
}

let selKPI=0;
function selectKPI(i){document.querySelectorAll('.kpi').forEach((k,idx)=>k.classList.toggle('selected',idx===i));selKPI=i;showKPIDetails(i);}
function closeModal(e){if(e&&e.target!==e.currentTarget)return;document.getElementById('kpi-modal').classList.remove('show');document.body.style.overflow='';}

function toast(msg){const t=document.getElementById('toast-el');if(!t)return;t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2400);}
