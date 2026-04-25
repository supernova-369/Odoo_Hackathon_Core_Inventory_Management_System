/* ManageIt IMS — Dark / Light Theme Toggle */
/* ================================================== */

// ═══════════════════════════════════════════════════
//  THEME TOGGLE
// ═══════════════════════════════════════════════════
(function initTheme(){const saved=localStorage.getItem('inv-theme')||'dark';applyTheme(saved,false);})();
function toggleTheme(){const cur=document.documentElement.getAttribute('data-theme')||'dark';const next=cur==='dark'?'light':'dark';applyTheme(next,true);localStorage.setItem('inv-theme',next);}
function applyTheme(theme,animate){
  document.documentElement.setAttribute('data-theme',theme);
  ['theme-toggle-btn','auth-theme-btn'].forEach(id=>{const b=document.getElementById(id);if(b)b.innerHTML=theme==='dark'?`<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;display:inline-block;vertical-align:middle" ><circle cx="7" cy="7" r="2.5"/><path d="M7 1v1.5M7 11.5V13M1 7h1.5M11.5 7H13M2.9 2.9l1.1 1.1M10 10l1.1 1.1M2.9 11.1L4 10M10 4l1.1-1.1"/></svg>`:`<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;display:inline-block;vertical-align:middle" ><path d="M12 7.5A5 5 0 116.5 2a4 4 0 005.5 5.5z"/></svg>`;});
  if(animate&&document.getElementById('app-shell').style.display!=='none'){toast(theme==='light'?'Switched to light mode':'Switched to dark mode');renderTrend();renderCat();}
}
