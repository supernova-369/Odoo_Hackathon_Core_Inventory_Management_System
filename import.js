/* ManageIt IMS — CSV / Excel Import Wizard */
/* ================================================== */

// ═══════════════════════════════════════════════════
//  IMPORT SYSTEM
// ═══════════════════════════════════════════════════
let _impType = 'products';
let _impStep  = 1;
let _impRawData = [];   // array of objects from parsed file
let _impHeaders = [];   // file column names
let _impMapping  = {};  // appField -> fileColumn

// Schema definitions per import type
const IMP_SCHEMA = {
  products:{
    cols:'name, sku, category, uom, warehouse, stock, reorder_level, reorder_qty',
    desc:'Import products with stock levels, categories, and reorder rules.',
    fields:[
      {key:'name',    label:'Product Name', required:true},
      {key:'sku',     label:'SKU / Code',   required:true},
      {key:'cat',     label:'Category',     required:false, default:'Consumables'},
      {key:'uom',     label:'Unit of Measure',required:false, default:'units'},
      {key:'wh',      label:'Warehouse',    required:false, default:'main'},
      {key:'stock',   label:'Initial Stock',required:false, default:0},
      {key:'reorder', label:'Reorder Level',required:false, default:10},
      {key:'reorderQty',label:'Reorder Qty',required:false, default:50},
    ],
    template:['name','sku','category','uom','warehouse','stock','reorder_level','reorder_qty'],
    sampleRows:[
      ['Steel Rods','STL-001','Raw Materials','kg','main','500','50','200'],
      ['Copper Wire','COP-002','Raw Materials','m','main','300','100','500'],
      ['Motor Assembly','MOT-201','Finished Goods','units','production','20','5','20'],
    ]
  },
  receipts:{
    cols:'supplier, date (YYYY-MM-DD), product_name, quantity, uom',
    desc:'Import incoming goods receipts. Each row = one product line on a receipt.',
    fields:[
      {key:'supplier',label:'Supplier',     required:true},
      {key:'date',    label:'Date',         required:false, default:()=>today()},
      {key:'product', label:'Product Name', required:true},
      {key:'qty',     label:'Quantity',     required:true},
      {key:'uom',     label:'Unit (UoM)',   required:false, default:'units'},
      {key:'note',    label:'Note',         required:false, default:''},
    ],
    template:['supplier','date','product_name','quantity','uom','note'],
    sampleRows:[
      ['Steel Co.','2025-03-15','Steel Rods','100','kg','Urgent order'],
      ['Wire Supplies','2025-03-16','Copper Wire','200','m',''],
    ]
  },
  deliveries:{
    cols:'customer, date (YYYY-MM-DD), product_name, quantity, uom',
    desc:'Import outgoing delivery orders. Each row = one product line on a delivery.',
    fields:[
      {key:'customer',label:'Customer',     required:true},
      {key:'date',    label:'Date',         required:false, default:()=>today()},
      {key:'product', label:'Product Name', required:true},
      {key:'qty',     label:'Quantity',     required:true},
      {key:'uom',     label:'Unit (UoM)',   required:false, default:'units'},
      {key:'note',    label:'Note',         required:false, default:''},
    ],
    template:['customer','date','product_name','quantity','uom','note'],
    sampleRows:[
      ['Acme Corp','2025-03-15','Steel Rods','50','kg','Rush delivery'],
      ['BuildRight','2025-03-17','Motor Assembly','3','units',''],
    ]
  }
};

function openImport(){
  _impStep=1; _impRawData=[]; _impHeaders=[]; _impMapping={};
  _impType = currentPage==='receipts'?'receipts': currentPage==='deliveries'?'deliveries':'products';
  document.getElementById('fm-import-title').textContent = 'Import '+currentPage.charAt(0).toUpperCase()+currentPage.slice(1);
  selectImportType(_impType);
  showImpStep(1);
  clearImportFile();
  openFm('fm-import');
}
function closeImport(){ closeFm('fm-import'); }

function selectImportType(t){
  _impType=t;
  document.querySelectorAll('.imp-type-btn').forEach(b=>b.classList.toggle('active',b.dataset.type===t));
  const s=IMP_SCHEMA[t];
  document.getElementById('imp-template-desc').textContent='Download a sample CSV with the correct column headers for '+t.charAt(0).toUpperCase()+t.slice(1);
  document.getElementById('imp-cols-preview').textContent=s.template.join(', ');
}

function downloadTemplate(){
  const s=IMP_SCHEMA[_impType];
  const rows=[s.template,...s.sampleRows];
  const csv=rows.map(r=>r.join(',')).join('\n');
  const blob=new Blob([csv],{type:'text/csv'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=_impType+'_template.csv';a.click();
  toast('Template downloaded: '+_impType+'_template.csv');
}

// ── FILE HANDLING ──
function impDragOver(e){e.preventDefault();document.getElementById('imp-dropzone').classList.add('drag-over');}
function impDragLeave(e){document.getElementById('imp-dropzone').classList.remove('drag-over');}
function impDrop(e){e.preventDefault();document.getElementById('imp-dropzone').classList.remove('drag-over');const f=e.dataTransfer.files[0];if(f)processImportFile(f);}
function impFileSelected(inp){if(inp.files[0])processImportFile(inp.files[0]);}
function clearImportFile(){
  _impRawData=[];_impHeaders=[];
  document.getElementById('imp-file-info').style.display='none';
  document.getElementById('imp-dropzone').style.display='block';
  document.getElementById('imp-next-btn').disabled=true;
  document.getElementById('imp-file-input').value='';
}

function processImportFile(file){
  const ext=file.name.split('.').pop().toLowerCase();
  const reader=new FileReader();
  document.getElementById('imp-fname').textContent=file.name;
  document.getElementById('imp-fmeta').textContent=Math.round(file.size/1024)+'KB · '+ext.toUpperCase();
  document.getElementById('imp-file-info').style.display='flex';
  document.getElementById('imp-dropzone').style.display='none';

  if(ext==='csv'||ext==='tsv'){
    reader.onload=e=>parseCSV(e.target.result, ext==='tsv'?'\t':',');
    reader.readAsText(file);
  } else if(ext==='xlsx'||ext==='xls'){
    reader.onload=e=>parseXLSX(e.target.result);
    reader.readAsArrayBuffer(file);
  } else {
    toast('Unsupported file type. Use CSV or Excel.');
    clearImportFile();
  }
}

function parseCSV(text, sep=','){
  const lines = text.replace(/\r/g,'').split('\n').filter(l=>l.trim());
  if(!lines.length){toast('File is empty');clearImportFile();return;}

  // Simple CSV parser that handles quoted fields
  function parseRow(line){
    const result=[];let cur='';let inQ=false;
    for(let i=0;i<line.length;i++){
      const c=line[i];
      if(c==='"'){if(inQ&&line[i+1]==='"'){cur+='"';i++;}else inQ=!inQ;}
      else if(c===sep&&!inQ){result.push(cur.trim());cur='';}
      else cur+=c;
    }
    result.push(cur.trim());
    return result;
  }

  _impHeaders=parseRow(lines[0]).map(h=>h.replace(/^["']|["']$/g,'').trim());
  _impRawData=lines.slice(1).filter(l=>l.trim()).map(line=>{
    const vals=parseRow(line);
    const obj={};
    _impHeaders.forEach((h,i)=>obj[h]=vals[i]||'');
    return obj;
  }).filter(r=>Object.values(r).some(v=>v));

  document.getElementById('imp-fmeta').textContent=
    Math.round((new Blob([text]).size)/1024)+'KB · CSV · '+_impRawData.length+' data rows';
  document.getElementById('imp-next-btn').disabled=false;
  toast('Loaded '+_impRawData.length+' rows from CSV');
}

function parseXLSX(buffer){
  // Use SheetJS if available, otherwise fallback message
  if(typeof XLSX!=='undefined'){
    const wb=XLSX.read(buffer,{type:'array'});
    const ws=wb.Sheets[wb.SheetNames[0]];
    const data=XLSX.utils.sheet_to_json(ws,{header:1});
    if(!data.length){toast('Excel file is empty');clearImportFile();return;}
    _impHeaders=data[0].map(h=>String(h||'').trim());
    _impRawData=data.slice(1).filter(row=>row.some(v=>v!==null&&v!=='')).map(row=>{
      const obj={};_impHeaders.forEach((h,i)=>obj[h]=row[i]!==undefined?String(row[i]):'');return obj;
    });
    document.getElementById('imp-fmeta').textContent=
      _impRawData.length+' rows · XLSX';
    document.getElementById('imp-next-btn').disabled=false;
    toast('Loaded '+_impRawData.length+' rows from Excel');
  } else {
    // Dynamically load SheetJS then re-process
    const s=document.createElement('script');
    s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
    s.onload=()=>{
      const wb=XLSX.read(buffer,{type:'array'});
      const ws=wb.Sheets[wb.SheetNames[0]];
      const data=XLSX.utils.sheet_to_json(ws,{header:1});
      _impHeaders=data[0].map(h=>String(h||'').trim());
      _impRawData=data.slice(1).filter(row=>row.some(v=>v!==null&&v!=='')).map(row=>{
        const obj={};_impHeaders.forEach((h,i)=>obj[h]=row[i]!==undefined?String(row[i]):'');return obj;
      });
      document.getElementById('imp-fmeta').textContent=_impRawData.length+' rows · XLSX';
      document.getElementById('imp-next-btn').disabled=false;
      toast('Loaded '+_impRawData.length+' rows from Excel');
    };
    s.onerror=()=>toast('Failed to load Excel parser. Please save as CSV and try again.');
    document.head.appendChild(s);
  }
}

// ── STEP NAVIGATION ──
function showImpStep(n){
  _impStep=n;
  [1,2,3].forEach(i=>{
    const el=document.getElementById('imp-step'+i);
    if(el) el.style.display=(i===n)?'block':'none';
    const dot=document.getElementById('imp-step-dot'+i);
    if(dot){dot.classList.toggle('active',i===n);dot.classList.toggle('done',i<n);}
  });
  document.getElementById('imp-back-btn').style.display=n>1?'block':'none';
  document.getElementById('imp-next-btn').style.display=n<3?'block':'none';
  document.getElementById('imp-confirm-btn').style.display=n===3?'block':'none';
  if(n<3) document.getElementById('imp-next-btn').disabled=(n===1&&!_impRawData.length);
}

function impNext(){
  if(_impStep===1){
    if(!_impRawData.length){toast('Please upload a file first');return;}
    buildMapping();
    showImpStep(2);
  } else if(_impStep===2){
    buildPreview();
    showImpStep(3);
  }
}
function impBack(){
  if(_impStep===2) showImpStep(1);
  else if(_impStep===3) showImpStep(2);
}

// ── COLUMN MAPPING UI ──
function buildMapping(){
  const schema=IMP_SCHEMA[_impType];
  const grid=document.getElementById('imp-mapping-grid');
  _impMapping={};

  // Auto-detect matches
  const normalize=s=>s.toLowerCase().replace(/[\s_\-]/g,'');
  schema.fields.forEach(f=>{
    const match=_impHeaders.find(h=>{
      const n=normalize(h);
      return n===normalize(f.key)||n===normalize(f.label)||
        (f.key==='cat'&&(n==='category'||n==='productcategory'))||
        (f.key==='uom'&&(n==='unit'||n==='unitofmeasure'||n==='uom'))||
        (f.key==='wh'&&(n==='warehouse'||n==='location'||n==='warehouseid'))||
        (f.key==='reorder'&&(n==='reorderlevel'||n==='reorderpoint'||n==='minstock'))||
        (f.key==='reorderQty'&&(n==='reorderqty'||n==='reorderquantity'||n==='orderqty'))||
        (f.key==='product'&&(n==='productname'||n==='product'||n==='item'||n==='name'))||
        (f.key==='qty'&&(n==='quantity'||n==='qty'||n==='amount'))||
        (f.key==='supplier'&&(n==='supplier'||n==='vendor'||n==='from'))||
        (f.key==='customer'&&(n==='customer'||n==='client'||n==='to'));
    });
    _impMapping[f.key]=match||'';
  });

  const colOptions=`<option value="">— skip —</option>`+_impHeaders.map(h=>`<option value="${h}">${h}</option>`).join('');

  grid.innerHTML=`
    <div style="font-size:10px;font-weight:600;color:var(--color-text-tertiary);text-transform:uppercase;letter-spacing:.06em;padding:4px 0">App Field</div>
    <div></div>
    <div style="font-size:10px;font-weight:600;color:var(--color-text-tertiary);text-transform:uppercase;letter-spacing:.06em;padding:4px 0">Your Column</div>
  `+schema.fields.map(f=>`
    <div class="imp-map-label">
      ${f.label}${f.required?'<span style="color:#ff7070;margin-left:3px">*</span>':''}
      <div style="font-size:10px;font-weight:400;color:var(--color-text-tertiary)">default: ${typeof f.default==='function'?f.default():f.default!==undefined?f.default:'—'}</div>
    </div>
    <div class="imp-map-arrow">→</div>
    <select class="f-select" data-field="${f.key}" onchange="_impMapping['${f.key}']=this.value" style="font-size:12px">
      ${colOptions.replace(`value="${_impMapping[f.key]}"`,`value="${_impMapping[f.key]}" selected`)}
    </select>
  `).join('');

  // Set initial select values
  schema.fields.forEach(f=>{
    const sel=grid.querySelector(`select[data-field="${f.key}"]`);
    if(sel&&_impMapping[f.key]) sel.value=_impMapping[f.key];
  });

  document.getElementById('imp-preview-count').textContent=_impRawData.length+' rows detected';
}

// ── PREVIEW ──
function buildPreview(){
  const schema=IMP_SCHEMA[_impType];
  const previewRows=_impRawData.slice(0,10);
  let valid=0,errors=0;

  // Read current mapping from selects
  document.querySelectorAll('#imp-mapping-grid select[data-field]').forEach(sel=>{
    _impMapping[sel.dataset.field]=sel.value;
  });

  // Build preview table headers
  const visFields=schema.fields.filter(f=>_impMapping[f.key]);
  document.getElementById('imp-preview-thead').innerHTML=`<tr>${visFields.map(f=>`<th>${f.label}</th>`).join('')}<th>Status</th></tr>`;

  // Build rows
  const tbody=document.getElementById('imp-preview-tbody');
  tbody.innerHTML='';

  _impRawData.forEach((row,i)=>{
    const mapped=getMappedRow(row);
    const err=validateMappedRow(mapped);
    if(err) errors++; else valid++;
    if(i>=10) return;
    const tr=document.createElement('tr');
    tr.className=err?'imp-preview-err':'imp-preview-ok';
    tr.innerHTML=visFields.map(f=>`<td style="max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${mapped[f.key]!==undefined?mapped[f.key]:''}</td>`).join('')
      +`<td><span style="font-size:11px;font-weight:500;color:${err?'#ff7070':'#1D9E75'}">${err||'✓ OK'}</span></td>`;
    tbody.appendChild(tr);
  });

  document.getElementById('imp-valid-count').textContent=valid+' valid';
  document.getElementById('imp-error-count').textContent=errors?'· '+errors+' issues':'';
  document.getElementById('imp-preview-msg').textContent=
    'Showing first '+Math.min(10,_impRawData.length)+' of '+_impRawData.length+' rows';
}

function getMappedRow(raw){
  const schema=IMP_SCHEMA[_impType];
  const out={};
  schema.fields.forEach(f=>{
    const col=_impMapping[f.key];
    if(col&&raw[col]!==undefined&&raw[col]!==''){
      out[f.key]=raw[col];
    } else {
      const def=typeof f.default==='function'?f.default():f.default;
      out[f.key]=def!==undefined?def:'';
    }
  });
  return out;
}

function validateMappedRow(mapped){
  const schema=IMP_SCHEMA[_impType];
  for(const f of schema.fields){
    if(f.required&&(!mapped[f.key]||String(mapped[f.key]).trim()==='')) return `Missing: ${f.label}`;
  }
  if(_impType==='products'&&mapped.stock!==''&&isNaN(parseFloat(mapped.stock))) return 'Stock must be a number';
  if((_impType==='receipts'||_impType==='deliveries')&&mapped.qty!==''&&isNaN(parseFloat(mapped.qty))) return 'Qty must be a number';
  return null;
}

// ── CONFIRM IMPORT ──
function impConfirm(){
  // Read final mapping from selects
  document.querySelectorAll('#imp-mapping-grid select[data-field]').forEach(sel=>{
    _impMapping[sel.dataset.field]=sel.value;
  });

  const mapped=_impRawData.map(getMappedRow);
  let imported=0, skipped=0;

  if(_impType==='products'){
    const prods=DB.get('products')||[];
    mapped.forEach(row=>{
      if(!row.name||!row.sku){skipped++;return;}
      // Check for duplicate SKU — update if exists
      const existing=prods.findIndex(p=>p.sku.toLowerCase()===String(row.sku).toLowerCase());
      const stock=parseFloat(row.stock)||0;
      const reorder=parseFloat(row.reorder)||10;
      const status=stock===0?'out':stock<reorder?'low':'normal';
      const whMap={'main warehouse':'main','production floor':'production','production':'production','cold storage':'cold','cold':'cold','main':'main'};
      const wh=whMap[String(row.wh||'main').toLowerCase()]||'main';
      const obj={name:String(row.name).trim(),sku:String(row.sku).trim(),cat:String(row.cat||'Consumables').trim(),uom:String(row.uom||'units').trim(),wh,stock,reorder,reorderQty:parseFloat(row.reorderQty)||50,status};
      if(existing>-1){prods[existing]={...prods[existing],...obj};imported++;}
      else{prods.push({id:'p'+uid(),...obj});imported++;}
    });
    DB.set('products',prods);
    closeImport(); renderProducts(); refreshDashboard();

  } else if(_impType==='receipts'){
    const recs=DB.get('receipts')||[];
    // Group by supplier+date into receipts
    const groups={};
    mapped.forEach(row=>{
      if(!row.supplier||!row.product){skipped++;return;}
      const key=row.supplier+'|'+(row.date||today());
      if(!groups[key]) groups[key]={supplier:row.supplier,date:row.date||today(),lines:[],note:row.note||''};
      const prods=DB.get('products')||[];
      const p=prods.find(x=>x.name.toLowerCase()===String(row.product).toLowerCase());
      groups[key].lines.push({prod:p?p.id:row.product,qty:parseFloat(row.qty)||1,uom:row.uom||'units'});
      imported++;
    });
    Object.values(groups).forEach(g=>{
      const num=recs.length+1;
      recs.push({id:'r'+uid(),ref:'REC-'+String(num).padStart(3,'0'),...g,status:'Waiting'});
    });
    DB.set('receipts',recs);
    closeImport(); renderReceipts(); refreshDashboard();

  } else if(_impType==='deliveries'){
    const dels=DB.get('deliveries')||[];
    const groups={};
    mapped.forEach(row=>{
      if(!row.customer||!row.product){skipped++;return;}
      const key=row.customer+'|'+(row.date||today());
      if(!groups[key]) groups[key]={customer:row.customer,date:row.date||today(),lines:[],note:row.note||''};
      const prods=DB.get('products')||[];
      const p=prods.find(x=>x.name.toLowerCase()===String(row.product).toLowerCase());
      groups[key].lines.push({prod:p?p.id:row.product,qty:parseFloat(row.qty)||1,uom:row.uom||'units'});
      imported++;
    });
    Object.values(groups).forEach(g=>{
      const num=dels.length+1;
      dels.push({id:'d'+uid(),ref:'DEL-'+String(89+num).padStart(3,'0'),...g,status:'Waiting'});
    });
    DB.set('deliveries',dels);
    closeImport(); renderDeliveries(); refreshDashboard();
  }

  toast('✓ Imported '+imported+' rows'+(skipped?' ('+skipped+' skipped)':''));
}
