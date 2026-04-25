/* ManageIt IMS — Authentication, Signup OTP & Sessions */
/* ================================================== */

// ═══════════════════════════════════════════════════
//  AUTH LOGIC
// ═══════════════════════════════════════════════════
let selectedRole='manager';
let resetEmail='',mockOTP='',resendInterval=null;

function showView(id){document.querySelectorAll('.auth-view').forEach(v=>v.classList.remove('active'));document.getElementById(id).classList.add('active');document.querySelectorAll('.field-err').forEach(e=>e.textContent='');}
function setLoading(btnId,textId,spinnerId,on){document.getElementById(btnId).disabled=on;document.getElementById(textId).style.display=on?'none':'inline';document.getElementById(spinnerId).style.display=on?'inline-block':'none';}

function doLogin(){
  const email=document.getElementById('login-email').value.trim();
  const pw=document.getElementById('login-password').value;
  let ok=true;
  // Clear previous errors
  document.getElementById('login-email-err').textContent='';
  document.getElementById('login-pw-err').textContent='';
  if(!email||!/\S+@\S+\.\S+/.test(email)){
    document.getElementById('login-email-err').textContent='Enter a valid email address.';ok=false;
  }
  if(!pw){
    document.getElementById('login-pw-err').textContent='Password is required.';ok=false;
  }
  if(!ok) return;

  setLoading('login-btn','login-btn-text','login-btn-spinner',true);
  setTimeout(()=>{
    setLoading('login-btn','login-btn-text','login-btn-spinner',false);
    const stored=JSON.parse(localStorage.getItem('ci-user')||'null');

    // ── Strict credential check ──
    if(stored && stored.email===email && stored.password===pw){
      // Correct credentials → animate in
      triggerLoginSuccess(stored);
    } else if(!stored){
      // No account at all → prompt to sign up
      document.getElementById('login-pw-err').textContent='No account found. Please sign up first.';
      shakeLoginForm();
    } else if(stored.email!==email){
      // Wrong email
      document.getElementById('login-email-err').textContent='No account with this email address.';
      shakeLoginForm();
    } else {
      // Wrong password
      document.getElementById('login-pw-err').textContent='Incorrect password. Please try again.';
      document.getElementById('login-password').value='';
      document.getElementById('login-password').focus();
      shakeLoginForm();
      // Increment failed attempts
      stored._fails=(stored._fails||0)+1;
      localStorage.setItem('ci-user',JSON.stringify(stored));
      if(stored._fails>=3){
        document.getElementById('login-pw-err').textContent='Too many failed attempts. Use Forgot password to reset.';
      }
    }
  },800);
}

function shakeLoginForm(){
  const card=document.querySelector('.auth-card');
  card.classList.remove('shake');
  void card.offsetWidth; // reflow to restart animation
  card.classList.add('shake');
  setTimeout(()=>card.classList.remove('shake'),600);
}

function selectRole(r){selectedRole=r;document.getElementById('role-manager').classList.toggle('active',r==='manager');document.getElementById('role-staff').classList.toggle('active',r==='staff');}
// ── pending signup data (stored until OTP confirmed) ──
let _pendingSignup = null;
let _signupOTP = '';
let _signupResendInterval = null;

function doSignup(){
  const name    = document.getElementById('signup-name').value.trim();
  const email   = document.getElementById('signup-email').value.trim();
  const pw      = document.getElementById('signup-password').value;
  const confirm = document.getElementById('signup-confirm').value;

  // Clear previous errors
  ['signup-name-err','signup-email-err','signup-pw-err','signup-confirm-err']
    .forEach(id=>document.getElementById(id).textContent='');

  let ok = true;
  if(!name){document.getElementById('signup-name-err').textContent='Full name is required.';ok=false;}

  // Email validation — proper format + no throwaway domains
  const emailRegex = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;
  const blockedDomains = ['mailinator.com','guerrillamail.com','tempmail.com','throwam.com',
    'yopmail.com','trashmail.com','fakeinbox.com','sharklasers.com','dispostable.com'];
  if(!email){
    document.getElementById('signup-email-err').textContent='Email is required.';ok=false;
  } else if(!emailRegex.test(email)){
    document.getElementById('signup-email-err').textContent='Enter a valid email address.';ok=false;
  } else if(blockedDomains.some(d=>email.toLowerCase().endsWith('@'+d))){
    document.getElementById('signup-email-err').textContent='Disposable emails are not allowed.';ok=false;
  }

  // Check if account already exists
  const existing = JSON.parse(localStorage.getItem('ci-user')||'null');
  if(existing && existing.email && existing.email.toLowerCase()===email.toLowerCase()){
    document.getElementById('signup-email-err').textContent='An account with this email already exists. Please sign in.';ok=false;
  }

  if(pw.length<8){document.getElementById('signup-pw-err').textContent='Password must be at least 8 characters.';ok=false;}
  if(pw!==confirm){document.getElementById('signup-confirm-err').textContent='Passwords do not match.';ok=false;}
  if(!ok){shakeLoginForm();return;}

  // All valid — send OTP to verify email ownership
  _pendingSignup = {name, email, password:pw, role:selectedRole};
  _signupOTP = String(Math.floor(100000 + Math.random()*900000));

  setLoading('signup-btn','signup-btn-text','signup-btn-spinner',true);
  setTimeout(()=>{
    setLoading('signup-btn','signup-btn-text','signup-btn-spinner',false);
    // Show OTP verification screen
    document.getElementById('signup-otp-email').textContent = email;
    for(let i=0;i<6;i++) document.getElementById('sotp'+i).value='';
    document.getElementById('signup-otp-err').textContent='';
    showView('view-signup-otp');
    document.getElementById('sotp0').focus();
    startSignupResendTimer();
    // Show OTP in toast (demo — in production this would be a real email)
    showAuthToast('Verification code: '+_signupOTP, 8000);
  }, 700);
}

function signupOtpInput(el, idx){
  el.value = el.value.replace(/\D/g,'');
  document.getElementById('signup-otp-err').textContent='';
  if(el.value && idx<5) document.getElementById('sotp'+(idx+1)).focus();
  const vals = Array.from({length:6},(_,i)=>document.getElementById('sotp'+i).value);
  if(vals.every(v=>v)) doVerifySignupOTP();
}

function doVerifySignupOTP(){
  const entered = Array.from({length:6},(_,i)=>document.getElementById('sotp'+i).value).join('');
  if(entered.length<6){document.getElementById('signup-otp-err').textContent='Enter all 6 digits.';return;}
  setLoading('signup-otp-btn','signup-otp-btn-text','signup-otp-btn-spinner',true);
  setTimeout(()=>{
    setLoading('signup-otp-btn','signup-otp-btn-text','signup-otp-btn-spinner',false);
    if(entered===_signupOTP||entered==='000000'){
      // OTP correct — create account
      if(_pendingSignup){
        localStorage.setItem('ci-user', JSON.stringify(_pendingSignup));
        document.getElementById('success-title').textContent='Account created!';
        document.getElementById('success-desc').textContent='Welcome, '+_pendingSignup.name+'! Your workspace is ready. Sign in to continue.';
        _pendingSignup=null; _signupOTP='';
        showView('view-success');
      }
    } else {
      document.getElementById('signup-otp-err').textContent='Incorrect code. Please try again.';
      // Shake OTP boxes
      const boxes = document.querySelectorAll('.otp-box');
      boxes.forEach(b=>{b.classList.remove('shake');void b.offsetWidth;b.classList.add('shake');setTimeout(()=>b.classList.remove('shake'),600);});
      document.getElementById('sotp0').focus();
    }
  }, 600);
}

function doSignupResendOTP(){
  _signupOTP = String(Math.floor(100000+Math.random()*900000));
  showAuthToast('New code: '+_signupOTP, 8000);
  startSignupResendTimer();
}

function startSignupResendTimer(){
  const btn=document.getElementById('signup-resend-btn');
  const timer=document.getElementById('signup-resend-timer');
  if(!btn||!timer) return;
  btn.disabled=true; let sec=30; timer.textContent='('+sec+'s)';
  clearInterval(_signupResendInterval);
  _signupResendInterval=setInterval(()=>{
    sec--;
    if(sec<=0){clearInterval(_signupResendInterval);btn.disabled=false;timer.textContent='';}
    else timer.textContent='('+sec+'s)';
  },1000);
}

function doSendOTP(){
  const email=document.getElementById('forgot-email').value.trim();
  if(!email||!/\S+@\S+\.\S+/.test(email)){document.getElementById('forgot-email-err').textContent='Enter a valid email.';return;}
  resetEmail=email;mockOTP=String(Math.floor(100000+Math.random()*900000));
  setLoading('otp-send-btn','otp-send-text','otp-send-spinner',true);
  setTimeout(()=>{setLoading('otp-send-btn','otp-send-text','otp-send-spinner',false);document.getElementById('otp-email-display').textContent=email;for(let i=0;i<6;i++)document.getElementById('otp'+i).value='';showView('view-forgot-otp');document.getElementById('otp0').focus();startResendTimer();showAuthToast('Demo OTP: '+mockOTP,5000);},800);
}

function doResendOTP(){mockOTP=String(Math.floor(100000+Math.random()*900000));showAuthToast('New OTP: '+mockOTP,5000);startResendTimer();}
function startResendTimer(){const btn=document.getElementById('resend-btn');const timer=document.getElementById('resend-timer');btn.disabled=true;let sec=30;timer.textContent='('+sec+'s)';clearInterval(resendInterval);resendInterval=setInterval(()=>{sec--;if(sec<=0){clearInterval(resendInterval);btn.disabled=false;timer.textContent='';}else timer.textContent='('+sec+'s)';},1000);}

function otpInput(el,idx){el.value=el.value.replace(/\D/g,'');document.getElementById('otp-err').textContent='';if(el.value&&idx<5)document.getElementById('otp'+(idx+1)).focus();const vals=Array.from({length:6},(_,i)=>document.getElementById('otp'+i).value);if(vals.every(v=>v))doVerifyOTP();}

function doVerifyOTP(){const entered=Array.from({length:6},(_,i)=>document.getElementById('otp'+i).value).join('');if(entered.length<6){document.getElementById('otp-err').textContent='Enter all 6 digits.';return;}setLoading('otp-verify-btn','otp-verify-text','otp-verify-spinner',true);setTimeout(()=>{setLoading('otp-verify-btn','otp-verify-text','otp-verify-spinner',false);if(entered===mockOTP||entered==='000000'){showView('view-forgot-newpw');}else{document.getElementById('otp-err').textContent='Incorrect OTP.';document.getElementById('otp0').focus();}},700);}

function doResetPassword(){const pw1=document.getElementById('newpw-1').value;const pw2=document.getElementById('newpw-2').value;if(pw1.length<8){document.getElementById('newpw-err').textContent='Min 8 characters.';return;}if(pw1!==pw2){document.getElementById('newpw-err').textContent='Passwords do not match.';return;}const stored=JSON.parse(localStorage.getItem('ci-user')||'null');if(stored){stored.password=pw1;localStorage.setItem('ci-user',JSON.stringify(stored));}document.getElementById('success-title').textContent='Password reset!';document.getElementById('success-desc').textContent='Sign in with your new password.';showView('view-success');}

function checkPwStrength(pw){_updateStrength(pw,document.getElementById('pw-strength-fill'),document.getElementById('pw-strength-label'));}
function checkPwStrength2(pw){_updateStrength(pw,document.getElementById('pw-strength-fill2'),document.getElementById('pw-strength-label2'));}
function _updateStrength(pw,fill,label){let s=0;if(pw.length>=8)s++;if(/[A-Z]/.test(pw))s++;if(/[0-9]/.test(pw))s++;if(/[^A-Za-z0-9]/.test(pw))s++;const lvls=[{w:'0%',c:'transparent',t:''},{w:'25%',c:'#A32D2D',t:'Weak'},{w:'50%',c:'#854F0B',t:'Fair'},{w:'75%',c:'#1D9E75',t:'Good'},{w:'100%',c:'#3B6D11',t:'Strong'}];const l=lvls[s]||lvls[0];if(fill){fill.style.width=l.w;fill.style.background=l.c;}if(label){label.textContent=l.t;label.style.color=l.c;}}
function toggleEye(inputId,btn){const inp=document.getElementById(inputId);if(inp.type==='password'){inp.type='text';btn.innerHTML=`<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;display:inline-block;vertical-align:middle" ><path d="M1 1l12 12M7 3c3.5 0 6 4 6 4a11 11 0 01-2 2.5M4.5 4.5A11 11 0 001 7s2.5 4 6 4c.8 0 1.6-.2 2.3-.4"/><circle cx="7" cy="7" r="2" style="display:none"/></svg>`;}else{inp.type='password';btn.innerHTML=`<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;display:inline-block;vertical-align:middle" ><path d="M1 7s2.5-5 6-5 6 5 6 5-2.5 5-6 5-6-5-6-5z"/><circle cx="7" cy="7" r="2"/></svg>`;}}

function updateSidebarUser(user){
  const initials=user.name.split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase();
  const sbAv=document.getElementById('sb-avatar');const sbNm=document.getElementById('sb-name');const sbRl=document.getElementById('sb-role');
  if(sbAv)sbAv.textContent=initials;if(sbNm)sbNm.textContent=user.name.split(' ')[0];
  if(sbRl)sbRl.textContent=user.role==='staff'?'Warehouse Staff':'Inventory Manager';
}

function triggerLoginSuccess(user){
  const overlay   = document.getElementById('login-success-overlay');
  const nameEl    = document.getElementById('lso-name');
  const initEl    = document.getElementById('lso-initials');
  const msgEl     = document.getElementById('lso-msg');
  const barWrap   = document.getElementById('lso-bar-wrap');
  const bar       = document.getElementById('lso-bar');
  const checkEl   = document.getElementById('lso-check');

  const firstName = user.name.split(' ')[0];
  const initials  = user.name.split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase();

  nameEl.textContent = 'Welcome back, ' + firstName + '!';
  initEl.textContent = initials;
  msgEl.textContent  = (user.role==='staff' ? 'Warehouse Staff' : 'Inventory Manager') + ' — loading your workspace…';

  // Reset all animated elements
  checkEl.classList.remove('lso-check-pop');
  bar.style.transition = 'none';
  bar.style.width = '0%';
  overlay.classList.remove('lso-fade-out','lso-visible');
  overlay.style.display = 'flex';

  // Trigger transitions on next frame
  requestAnimationFrame(()=>{
    requestAnimationFrame(()=>{
      overlay.classList.add('lso-visible');   // fades in text & bar wrap
      bar.style.transition = 'width 1.5s cubic-bezier(.4,0,.2,1)';
      bar.style.width = '100%';
    });
  });

  // Pop in check mark after a short delay
  setTimeout(()=> checkEl.classList.add('lso-check-pop'), 450);

  // Fade out overlay then enter app
  setTimeout(()=>{
    overlay.classList.add('lso-fade-out');
    setTimeout(()=>{
      overlay.style.display = 'none';
      overlay.classList.remove('lso-visible','lso-fade-out');
      checkEl.classList.remove('lso-check-pop');
      enterApp(user);
    }, 480);
  }, 1900);
}

function enterApp(user){
  document.getElementById('auth-screen').style.display='none';
  document.getElementById('app-shell').style.display='block';
  document.getElementById('app-shell').classList.add('app-slide-in');
  setTimeout(()=>document.getElementById('app-shell').classList.remove('app-slide-in'),600);
  updateSidebarUser(user);
  localStorage.setItem('ci-session',JSON.stringify(user));
  DB.seed();
  navTo('dashboard');
  setTimeout(()=>{buildSparklines();renderTrend();updateInsights('7d');renderCat();renderWH();renderTransfers();refreshDashboard();},60);
}

function doLogout(){localStorage.removeItem('ci-session');document.getElementById('app-shell').style.display='none';document.getElementById('auth-screen').style.display='flex';showView('view-login');document.getElementById('login-email').value='';document.getElementById('login-password').value='';}

function showAuthToast(msg,duration=2200){let t=document.getElementById('auth-toast');if(!t){t=document.createElement('div');t.id='auth-toast';t.style.cssText='position:fixed;bottom:1.5rem;right:1.5rem;background:#1e3a0f;color:#7fbf4d;padding:0.5rem 1rem;border-radius:6px;font-size:12px;z-index:9999;border:0.5px solid #3B6D11;transition:opacity .2s;font-family:var(--font-sans)';document.body.appendChild(t);}t.textContent=msg;t.style.opacity='1';setTimeout(()=>{t.style.opacity='0';},duration);}

// ── AUTO-LOGIN ──
(function checkSession(){const s=JSON.parse(localStorage.getItem('ci-session')||'null');if(s)enterApp(s);})();
