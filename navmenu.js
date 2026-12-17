/* MyPDF - "All tools" dropdown in the top bar (Dec 18, 2026).
   Built from the tool cards on the home page, so a new card shows up here by itself. */
(() => {
'use strict';
const grid = document.getElementById('tools-grid'), dd = document.querySelector('.nav-dd');
if (!grid || !dd) return;
const btn = dd.querySelector('.nav-ddb'), menu = dd.querySelector('.nav-ddm');
let html = '', open = false;
[...grid.children].forEach(el => {
  if (el.classList.contains('tool-group')) html += (html ? '</div>' : '') + '<div class="nddg"><b>' + el.textContent + '</b>';
  else if (el.matches('a.tool-card')) {
    const h = el.querySelector('h3'), ic = el.querySelector('.tool-icon use');
    html += '<a href="' + el.getAttribute('href') + '"' + (el.dataset.preset ? ' data-preset="' + el.dataset.preset + '"' : '') + '>' +
      (ic ? '<svg class="ic"><use href="' + ic.getAttribute('href') + '"/></svg>' : '') + '<span>' + (h ? h.textContent : '') + '</span></a>';
  }
});
menu.innerHTML = html + (html ? '</div>' : '');
function set(v) { open = v; btn.setAttribute('aria-expanded', String(v)); dd.classList.toggle('on', v); }
btn.addEventListener('click', e => { e.stopPropagation(); set(!open); });
menu.addEventListener('click', e => { if (e.target.closest('a')) { set(false); document.body.classList.remove('nav-open'); } });
document.addEventListener('click', e => { if (open && !dd.contains(e.target)) set(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && open) { set(false); btn.focus(); } });
window.addEventListener('hashchange', () => set(false));
})();
