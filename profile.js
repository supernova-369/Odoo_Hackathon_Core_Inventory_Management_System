/* ManageIt IMS — Profile & Password Settings */
/* ================================================== */

// ═══════════════════════════════════════════════════
//  PROFILE PAGE
// ═══════════════════════════════════════════════════
function renderProfile(){
  const session=JSON.parse(localStorage.getItem('ci-session')||'null');
  if(!session) return;
  const initials=session.name.split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase();
  document.getElementById('profile-av').textContent=initials;
  document.getElementById('profile-nm').textContent=session.name;
  document.getElementById('profile-em').textContent=session.email;
  document.getElementById('profile-role-badge').textContent=session.role==='staff'?'Warehouse Staff':'Inventory Manager';
  document.getElementById('pe-name').value=session.name;
  document.getElementById('pe-email').value=session.email;
  document.getElementById('pe-role').value=session.role==='staff'?'Warehouse Staff':'Inventory Manager';
  document.getElementById('pst-prod').textContent=(DB.get('products')||[]).length;
  document.getElementById('pst-rec').textContent=(DB.get('receipts')||[]).length;
  document.getElementById('pst-del').textContent=(DB.get('deliveries')||[]).length;
  document.getElementById('pst-wh').textContent=(DB.get('warehouses')||[]).length;
}

function saveProfile(){
  const name=document.getElementById('pe-name').value.trim();
  const email=document.getElementById('pe-email').value.trim();
  if(!name||!email){toast('Name and email are required');return;}
  const session=JSON.parse(localStorage.getItem('ci-session')||'null');
  if(session){session.name=name;session.email=email;localStorage.setItem('ci-session',JSON.stringify(session));}
  const stored=JSON.parse(localStorage.getItem('ci-user')||'null');
  if(stored){stored.name=name;stored.email=email;localStorage.setItem('ci-user',JSON.stringify(stored));}
  updateSidebarUser({name,email,role:session&&session.role});
  renderProfile(); toast('Profile updated ✓');
}

function changePassword(){
  const cur=document.getElementById('pc-cur').value;
  const nw=document.getElementById('pc-new').value;
  const cfm=document.getElementById('pc-cfm').value;
  if(!cur){toast('Enter your current password');return;}
  if(nw.length<8){toast('New password must be at least 8 characters');return;}
  if(nw!==cfm){toast('Passwords do not match');return;}
  const session=JSON.parse(localStorage.getItem('ci-session')||'null');
  let stored=JSON.parse(localStorage.getItem('ci-user')||'null');
  // If user signed up, verify current password
  if(stored&&stored.password){
    if(stored.password!==cur){toast('Current password is incorrect');return;}
    stored.password=nw;
    localStorage.setItem('ci-user',JSON.stringify(stored));
  } else {
    // User logged in via demo/auto path — create/update record with new password
    const newRecord={name:session.name,email:session.email,password:nw,role:session.role||'manager'};
    if(stored){newRecord.name=stored.name||session.name;newRecord.email=stored.email||session.email;newRecord.role=stored.role||session.role||'manager';}
    localStorage.setItem('ci-user',JSON.stringify(newRecord));
  }
  ['pc-cur','pc-new','pc-cfm'].forEach(i=>document.getElementById(i).value='');
  toast('Password updated ✓');
}
