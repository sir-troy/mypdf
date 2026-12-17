/* MyPDF - Protect PDF and Unlock PDF (Dec 18, 2026).
   Uses qpdf compiled to WebAssembly (lib/qpdf.js + lib/qpdf-wasm.js), loaded only when one of these tools runs.
   Everything stays in the browser. Unlock only works with a password the user types: it never guesses or bypasses one. */
(() => {
'use strict';
const M = window.MYPDF;
const { $, busy, toast, download, baseName, fmtSize, isPdf, setupDrop, track } = M;

/* ---------- lazy qpdf ---------- */
let qpdfBytes = null, qpdfUrl = null;
function loadScript(src) {
  return new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = src; s.onload = res;
    s.onerror = () => rej(new Error('Could not load the PDF security component. Check your connection and try again.'));
    document.head.appendChild(s);
  });
}
async function qpdf() {
  if (!window.MyPdfQpdf) await loadScript('lib/qpdf.js');
  if (!qpdfBytes) {
    if (!window.MYPDF_QPDF_WASM) await loadScript('lib/qpdf-wasm.js');
    const bin = atob(window.MYPDF_QPDF_WASM); qpdfBytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) qpdfBytes[i] = bin.charCodeAt(i);
    window.MYPDF_QPDF_WASM = null;
    // a blob: URL works from https:// and from file:// (a plain .wasm file can't be fetched from a folder)
    qpdfUrl = URL.createObjectURL(new Blob([qpdfBytes], { type: 'application/wasm' }));
  }
  // a fresh instance per job keeps every run clean
  const cl = console.log, ce = console.error;
  console.log = fwd(cl); console.error = fwd(ce);
  let q;
  try { q = await window.MyPdfQpdf({ locateFile: () => qpdfUrl }); } finally { console.log = cl; console.error = ce; }
  q.log = [];
  return q;
}
// this qpdf build binds console.log / console.error when it starts, so it gets forwarders that write into q.log during a run
let sink = null;
const fwd = orig => (...a) => sink ? sink.push(a.join(' ')) : orig.apply(console, a);
function run(q, args) {
  sink = q.log;
  try { return q.callMain(args); } catch (e) { return typeof e === 'object' && e && 'status' in e ? e.status : 2; }
  finally { sink = null; }
}
// 0 = encrypted (opens without a password); a file that needs a password to open makes qpdf report "invalid password"
const isEncrypted = (q, path) => { q.log.length = 0; const c = run(q, ['--is-encrypted', path]); return c === 0 || q.log.some(l => /invalid password/i.test(l)); };

/* ---------- Protect ---------- */
let prFile = null, prOut = null;
setupDrop('#pr-drop', '#pr-input', isPdf, files => {
  prFile = files[0]; prOut = null;
  $('#pr-name').textContent = `${prFile.name} · ${fmtSize(prFile.size)}`;
  $('#pr-options').hidden = false; $('#pr-result').hidden = true; $('#pr-drop').classList.add('compact');
  $('#pr-pw').focus();
});
$('#pr-open').addEventListener('change', () => {
  $('#pr-open-note').textContent = $('#pr-open').checked
    ? 'Anyone who opens the file must type this password.'
    : 'The file opens without a password, but the limits below can only be lifted with this password.';
});
$('#pr-show').addEventListener('change', () => { const t = $('#pr-show').checked ? 'text' : 'password'; $('#pr-pw').type = t; $('#pr-pw2').type = t; });
$('#pr-go').onclick = async () => {
  if (!prFile) return;
  const pw = $('#pr-pw').value, pw2 = $('#pr-pw2').value, open = $('#pr-open').checked;
  const noCopy = $('#pr-copy').checked, noPrint = $('#pr-print').checked, noEdit = $('#pr-edit').checked;
  if (pw.length < 4) return toast('Use a password with at least 4 characters.', true);
  if (pw !== pw2) return toast("The two passwords don't match.", true);
  if (!open && !noCopy && !noPrint && !noEdit) return toast('Choose "Ask for this password to open the file" or at least one limit.', true);
  busy(true, 'Loading the security engine…');
  try {
    const q = await qpdf();
    busy(true, 'Protecting your PDF…');
    q.FS.writeFile('/in.pdf', new Uint8Array(await prFile.arrayBuffer()));
    if (isEncrypted(q, '/in.pdf')) { busy(false); return toast('This PDF already has a password. Unlock it first, then protect it again.', true); }
    const args = ['--encrypt', open ? pw : '', pw, '256',
      '--extract=' + (noCopy ? 'n' : 'y'), '--print=' + (noPrint ? 'none' : 'full'), '--modify=' + (noEdit ? 'none' : 'all'),
      '--', '/in.pdf', '/out.pdf'];
    const code = run(q, args);
    if (code !== 0 && code !== 3) throw new Error(q.log.join(' ') || 'qpdf ' + code);
    prOut = q.FS.readFile('/out.pdf');
    const limits = [noCopy && 'copying text', noPrint && 'printing', noEdit && 'editing'].filter(Boolean);
    $('#pr-sum').innerHTML = `<b>Protected.</b> ${open ? 'Password needed to open.' : 'Opens without a password.'}${limits.length ? ' Blocked: ' + limits.join(', ') + '.' : ''}`;
    $('#pr-result').hidden = false;
    track(1, 0, prFile.size);
    toast('Done. Keep your password somewhere safe: there is no way to recover it.');
  } catch (e) { console.error(e); toast("This PDF couldn't be protected. It may be damaged.", true); }
  busy(false);
};
$('#pr-dl').onclick = () => prOut && download(prOut, baseName(prFile.name) + '-protected.pdf');

/* ---------- Unlock ---------- */
let unFile = null, unOut = null;
setupDrop('#un-drop', '#un-input', isPdf, files => {
  unFile = files[0]; unOut = null;
  $('#un-name').textContent = `${unFile.name} · ${fmtSize(unFile.size)}`;
  $('#un-options').hidden = false; $('#un-result').hidden = true; $('#un-drop').classList.add('compact');
  $('#un-pw').focus();
});
$('#un-show').addEventListener('change', () => { $('#un-pw').type = $('#un-show').checked ? 'text' : 'password'; });
$('#un-pw').addEventListener('keydown', e => { if (e.key === 'Enter') $('#un-go').click(); });
$('#un-go').onclick = async () => {
  if (!unFile) return;
  const pw = $('#un-pw').value;
  if (!pw) return toast('Type the password for this PDF.', true);
  busy(true, 'Loading the security engine…');
  try {
    const q = await qpdf();
    busy(true, 'Unlocking…');
    q.FS.writeFile('/in.pdf', new Uint8Array(await unFile.arrayBuffer()));
    if (!isEncrypted(q, '/in.pdf')) { busy(false); return toast("This PDF isn't password-protected. There's nothing to unlock.", true); }
    q.log.length = 0;
    const code = run(q, ['--decrypt', '--password=' + pw, '/in.pdf', '/out.pdf']);
    if (code !== 0 && code !== 3) {
      busy(false);
      if (q.log.some(l => /invalid password/i.test(l))) { $('#un-pw').select(); return toast("That password didn't work. Check it and try again.", true); }
      throw new Error(q.log.join(' ') || 'qpdf ' + code);
    }
    unOut = q.FS.readFile('/out.pdf');
    $('#un-sum').innerHTML = '<b>Unlocked.</b> The new copy opens without a password and has no copy, print or edit limits.';
    $('#un-result').hidden = false;
    track(1, 0, unFile.size);
    toast('Done. Your PDF is unlocked.');
  } catch (e) { console.error(e); toast("This PDF couldn't be unlocked. It may be damaged or use an unsupported lock.", true); }
  busy(false);
};
$('#un-dl').onclick = () => unOut && download(unOut, baseName(unFile.name) + '-unlocked.pdf');
})();

/* "Disable copy & paste" card: opens Protect with copy blocked and no open password */
document.addEventListener('click', e => {
  const a = e.target.closest('a[data-preset="nocopy"]'); if (!a) return;
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.checked = v; };
  set('pr-open', false); set('pr-copy', true); set('pr-print', false); set('pr-edit', true);
  const o = document.getElementById('pr-open'); if (o) o.dispatchEvent(new Event('change'));
});
