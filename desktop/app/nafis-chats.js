/* ============ JARVIS · SUHBATLAR ============
   Suhbat yo'qolmaydi: har bir suhbat xotirada saqlanadi (IndexedDB), ilova qayta ochilganda o'zi tiklanadi.
   💬 Suhbatlar tugmasi: yangi suhbat, oldingi suhbatlar ro'yxati, qidiruv, o'chirish. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const log = $('log'); if (!log || typeof IDB === 'undefined') return;
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const IDX = 'jarvis_chats_idx', CUR = 'jarvis_chat_cur';
  const idx = { get() { try { return JSON.parse(localStorage.getItem(IDX) || '[]'); } catch (e) { return []; } }, set(v) { try { localStorage.setItem(IDX, JSON.stringify(v.slice(0, 80))); } catch (e) {} } };
  const newId = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  let cur = localStorage.getItem(CUR) || ''; let restoring = false, saveT = 0;

  function titleOf() { const u = log.querySelector('.msg.u'); const t = u ? (u.innerText || u.textContent || '').replace(/\s+/g, ' ').trim() : ''; return t ? t.slice(0, 60) : 'Yangi suhbat'; }
  function rebind() { log.querySelectorAll('.msg.j').forEach(d => { const c = d.querySelector('.copy'); if (c) c.onclick = () => { try { navigator.clipboard.writeText((d.querySelector('.body') || d).innerText); showToast('Nusxalandi'); } catch (e) {} }; }); }

  async function save() {
    if (restoring) return; const n = log.querySelectorAll('.msg.u').length; if (!n) return;
    if (!cur) { cur = newId(); localStorage.setItem(CUR, cur); }
    let html = log.innerHTML; while (html.length > 450000 && log.children.length > 6) { log.removeChild(log.firstElementChild); html = log.innerHTML; }
    try { await IDB.set('chat_' + cur, { html, history: (S.history || []).slice(-40), at: Date.now() }); } catch (e) { return; }
    const L = idx.get().filter(x => x.id !== cur); L.unshift({ id: cur, title: titleOf(), at: Date.now(), n }); idx.set(L);
  }
  const saveSoon = () => { clearTimeout(saveT); saveT = setTimeout(save, 1200); };
  new MutationObserver(saveSoon).observe(log, { childList: true, subtree: true, characterData: true });
  addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

  async function load(id) {
    let rec = null; try { rec = await IDB.get('chat_' + id); } catch (e) {}
    if (!rec) return false;
    restoring = true; log.innerHTML = rec.html || ''; try { S.history = Array.isArray(rec.history) ? rec.history : []; } catch (e) {}
    cur = id; localStorage.setItem(CUR, id); rebind(); setTimeout(() => { restoring = false; log.scrollTop = log.scrollHeight; }, 50);
    focusChat(); return true;
  }
  async function newChat(silent) {
    await save(); restoring = true; log.innerHTML = ''; try { S.history = []; } catch (e) {}
    cur = newId(); localStorage.setItem(CUR, cur); setTimeout(() => { restoring = false; }, 50); focusChat();
    if (!silent) try { showToast('Yangi suhbat boshlandi'); } catch (e) {}
  }
  async function del(id) { try { await IDB.del('chat_' + id); } catch (e) {} idx.set(idx.get().filter(x => x.id !== id)); if (id === cur) { restoring = true; log.innerHTML = ''; try { S.history = []; } catch (e) {} cur = newId(); localStorage.setItem(CUR, cur); setTimeout(() => { restoring = false; }, 50); } }
  // suhbat oynasini ko'rinadigan qilish (telefonda: Suhbat ustuni, bosh panel kichik holatda)
  function focusChat() {
    try { const b = document.querySelector('#mNav [data-v="center"]'); if (b && !b.classList.contains('on')) b.click(); } catch (e) {}
    if (document.body.classList.contains('mob')) { document.body.classList.add('compact'); delete document.body.dataset.big; }
    closeDrawer();
  }

  /* ---------- oyna ---------- */
  const css = document.createElement('style');
  css.textContent = `
#chBtn{flex:none;height:38px;min-width:38px;padding:0 10px;border-radius:12px;border:1px solid rgba(139,233,255,.3);background:rgba(63,210,255,.12);color:#e6faff;font:600 13px system-ui,sans-serif;display:flex;align-items:center;gap:5px}
#chDr{position:fixed;inset:0;z-index:9300;display:none}#chDr.on{display:block}
#chDr .sh{position:absolute;inset:0;background:rgba(2,8,16,.55)}
#chDr .pn{position:absolute;left:0;top:0;bottom:0;width:min(86vw,360px);background:linear-gradient(170deg,#0a2236,#04101c);border-right:1px solid rgba(139,233,255,.25);display:flex;flex-direction:column;padding:calc(12px + env(safe-area-inset-top)) 12px calc(12px + env(safe-area-inset-bottom));box-shadow:8px 0 30px rgba(0,0,0,.5);color:#dff6ff;font-family:system-ui,sans-serif}
#chDr h3{margin:4px 0 10px;font-size:16px;letter-spacing:.5px}
#chDr .nw{width:100%;padding:11px;border-radius:12px;border:1px solid #3fd2ff;background:linear-gradient(90deg,rgba(63,210,255,.3),rgba(169,139,255,.3));color:#fff;font-weight:700;font-size:14px;margin-bottom:8px}
#chDr input{width:100%;box-sizing:border-box;padding:9px 11px;border-radius:10px;border:1px solid rgba(139,233,255,.25);background:rgba(0,0,0,.25);color:#fff;margin-bottom:8px}
#chDr .ls{flex:1;overflow:auto;display:flex;flex-direction:column;gap:5px}
#chDr .it{display:flex;align-items:center;gap:8px;padding:9px 10px;border-radius:11px;border:1px solid rgba(139,233,255,.12);background:rgba(255,255,255,.03);cursor:pointer}
#chDr .it.on{border-color:#3fd2ff;background:rgba(63,210,255,.12)}
#chDr .it .t{flex:1;min-width:0}#chDr .it b{display:block;font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#chDr .it small{color:#7fa9bd;font-size:11.5px}#chDr .it button{background:none;border:none;color:#8fb8cc;font-size:16px;padding:2px 4px}
#chDr .em{color:#7fa9bd;font-size:13px;text-align:center;margin-top:20px}`;
  document.head.appendChild(css);
  const dr = document.createElement('div'); dr.id = 'chDr';
  dr.innerHTML = `<div class="sh"></div><div class="pn"><h3>💬 Suhbatlar</h3><button class="nw" data-c="new">＋ Yangi suhbat</button><input id="chQ" placeholder="Suhbatlardan qidirish…"><div class="ls" id="chLs"></div></div>`;
  document.body.appendChild(dr);
  function closeDrawer() { dr.classList.remove('on'); }
  function fmt(t) { const d = new Date(t), n = new Date(); const p = x => String(x).padStart(2, '0'); return d.toDateString() === n.toDateString() ? 'bugun ' + p(d.getHours()) + ':' + p(d.getMinutes()) : p(d.getDate()) + '.' + p(d.getMonth() + 1) + '.' + d.getFullYear() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); }
  function render() {
    const q = ($('chQ').value || '').toLowerCase(); const L = idx.get().filter(x => !q || x.title.toLowerCase().includes(q));
    $('chLs').innerHTML = L.length ? L.map(x => `<div class="it${x.id === cur ? ' on' : ''}" data-id="${x.id}"><div class="t"><b>${E(x.title)}</b><small>${fmt(x.at)} · ${x.n} ta savol</small></div><button data-del="${x.id}" title="O'chirish">🗑</button></div>`).join('') : '<div class="em">Hali saqlangan suhbat yo\'q</div>';
  }
  window.chatsOpen = async () => { await save(); render(); dr.classList.add('on'); };
  dr.addEventListener('click', async e => {
    if (e.target.classList.contains('sh')) return closeDrawer();
    if (e.target.closest('[data-c="new"]')) return newChat();
    const d = e.target.closest('[data-del]'); if (d) { e.stopPropagation(); const it = idx.get().find(x => x.id === d.dataset.del); if (confirm(`«${it ? it.title : ''}» suhbati o'chirilsinmi?`)) { await del(d.dataset.del); render(); } return; }
    const it = e.target.closest('[data-id]'); if (it) { if (it.dataset.id !== cur) { await save(); await load(it.dataset.id); } else focusChat(); }
  });
  $('chQ').addEventListener('input', render);
  // tugma: telefonda yuqori panelda, kompyuterda suhbat sarlavhasida
  function placeBtn() {
    if ($('chBtn')) return; const b = document.createElement('button'); b.id = 'chBtn'; b.title = 'Suhbatlar'; b.innerHTML = '💬<span>Suhbatlar</span>'; b.onclick = () => window.chatsOpen();
    const top = $('mTop'); if (top) { const s = top.querySelector('#mLive'); top.insertBefore(b, s || null); b.querySelector('span').style.display = 'none'; return; }
    const hd = document.querySelector('.panel.chat .ttl, .panel.chat h3, .panel.chat .head'); if (hd) hd.appendChild(b); else { b.style.cssText += ';position:fixed;left:12px;bottom:12px;z-index:50'; document.body.appendChild(b); }
  }
  setTimeout(placeBtn, 400); setTimeout(placeBtn, 2500);
  // ovozli buyruq: "yangi suhbat", "suhbatlarni och"
  try { const _vc = voiceControl; voiceControl = function (t) { const s = String(t || '').replace(/^\s*jarvis[,!\s]*/i, '').trim();
    if (/^(yangi suhbat|suhbatni yangila|yangidan boshla)/i.test(s)) { newChat(); return true; }
    if (/^(suhbatlar(ni)?\s*(och|ko['ʻ’]?rsat)?|oldingi suhbat)/i.test(s)) { window.chatsOpen(); return true; }
    return _vc.apply(this, arguments); }; } catch (e) {}
  window.nafisChats = { newChat, open: window.chatsOpen, save, load };
  // ishga tushganda: oxirgi suhbatni tiklash
  setTimeout(async () => { if (log.querySelectorAll('.msg.u').length) return; if (cur) await load(cur); }, 900);
})();
