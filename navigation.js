/* ManageIt IMS — Navigation & Page Routing */
/* ================================================== */

// ═══════════════════════════════════════════════════
//  NAVIGATION
// ═══════════════════════════════════════════════════
const pageMeta = {
  dashboard:{title:'Dashboard',newBtn:'+ New receipt',newBtnFn:'openNewForm',showPeriod:true,showWh:false,showExport:true},
  products:{title:'Products',newBtn:'+ Add Product',newBtnFn:'openProductForm',showPeriod:false,showWh:false,showExport:true},
  receipts:{title:'Receipts — Incoming Stock',newBtn:'+ New Receipt',newBtnFn:'openReceiptForm',showPeriod:false,showWh:false,showExport:true},
  deliveries:{title:'Deliveries — Outgoing Stock',newBtn:'+ New Delivery',newBtnFn:'openDeliveryForm',showPeriod:false,showWh:false,showExport:true},
  adjustments:{title:'Stock Adjustments',newBtn:'+ New Adjustment',newBtnFn:'openAdjustmentForm',showPeriod:false,showWh:false,showExport:true},
  history:{title:'Move History — Stock Ledger',newBtn:null,showPeriod:false,showWh:false,showExport:true},
  warehouses:{title:'Warehouses',newBtn:'+ Add Warehouse',newBtnFn:'openWarehouseForm',showPeriod:false,showWh:false,showExport:false},
  profile:{title:'My Profile',newBtn:null,showPeriod:false,showWh:false,showExport:false},
};

let currentPage = 'dashboard';
function navTo(page){
  document.querySelectorAll('.sb-link').forEach(l=>l.classList.toggle('active', l.dataset.page===page));
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  document.getElementById('page-'+page).classList.add('active');
  currentPage = page;
  const m = pageMeta[page];
  document.getElementById('page-title-h').textContent = m.title;
  document.getElementById('hdr-period').style.display = m.showPeriod?'flex':'none';
  document.getElementById('hdr-wh').style.display = m.showWh?'block':'none';
  document.getElementById('hdr-export').style.display = m.showExport?'block':'none';
  const ib = document.getElementById('hdr-import');
  ib.style.display = ['products','receipts','deliveries'].includes(page)?'block':'none';
  const nb = document.getElementById('hdr-new-btn');
  if(m.newBtn){nb.textContent=m.newBtn;nb.style.display='block';nb.onclick=window[m.newBtnFn];}
  else nb.style.display='none';
  document.getElementById('main-content').scrollTop=0;
  // render page
  const renders = {products:renderProducts,receipts:renderReceipts,deliveries:renderDeliveries,adjustments:renderAdjustments,history:renderHistory,warehouses:renderWarehousePage,profile:renderProfile,dashboard:refreshDashboard};
  if(renders[page]) renders[page]();
}

function openNewForm(){ openReceiptForm(); }
