/* JARVIS · telefon (2-qism): istalgan ilovada xabar yuborish, kontakt statistikasi va raqam egasi,
   hujjatlar va xotira (ko'rish, ishlatilmaganlarni topish, tasdiq bilan o'chirish), Health Connect va Bluetooth puls. */
(function () {
  'use strict';
  const ph = window.__ph; if (!ph || !ph.P) return;
  const { P, tool, norm, digits, score } = ph;
  const CE = window.capacitorExports || {};
  const reg = n => { try { const k = '__plug_' + n; return window[k] || (window[k] = CE.registerPlugin(n)); } catch (e) { return null; } };
  const FP = reg('Files'), HP = reg('JHealth'), BP = reg('BleHr');
  const $ = id => document.getElementById(id);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const say = t => { try { speak(t, { force: true }); } catch (e) {} };
  const msg = (who, t) => { try { return addMsg(who, t); } catch (e) { return null; } };
  const toast = t => { try { showToast(t); } catch (e) {} };
  const mb = b => b >= 1e9 ? (b / 1e9).toFixed(2) + ' GB' : b >= 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB';
  const ago = t => { const d = Math.floor((Date.now() - t) / 864e5); return d < 1 ? 'bugun' : d < 31 ? d + ' kun oldin' : d < 365 ? Math.round(d / 30) + ' oy oldin' : (d / 365).toFixed(1) + ' yil oldin'; };

  /* ================= 1. KONTAKTLAR: soni, operatorlar, raqam egasi ================= */
  const OPS = { '90': 'Beeline', '91': 'Beeline', '93': 'Ucell', '94': 'Ucell', '50': 'Ucell', '88': 'Mobiuz', '97': 'Mobiuz', '95': 'Uzmobile', '99': 'Uzmobile', '77': 'Uzmobile', '33': 'Humans', '98': 'Perfectum', '20': 'OQ' };
  async function contactStats() {
    const L = await ph.contacts();
    const names = new Set(), uniq = new Map(), ops = {}; let foreign = 0, noNum = 0;
    for (const c of L) {
      names.add(norm(c.name)); const d = digits(c.num).replace(/^\+/, ''); if (!d) { noNum++; continue; }
      const k = d.slice(-9); if (uniq.has(k)) continue; uniq.set(k, c);
      if (d.length > 9 && !d.startsWith('998')) { foreign++; continue; }
      const op = OPS[k.slice(0, 2)] || 'boshqa / shahar'; ops[op] = (ops[op] || 0) + 1;
    }
    const dupNames = L.length - names.size;
    return { kontaktlar: names.size, raqamlar: uniq.size, yozuvlar: L.length, takroriy_raqam: L.length - uniq.size - noNum, bir_nechta_raqamli: Math.max(0, dupNames), chet_el: foreign, operatorlar: ops };
  }
  async function whose(q) {
    const d = digits(q).replace(/^\+/, ''); if (d.length < 3) return { ok: false, error: 'Kamida 3 ta raqam ayting' };
    const L = await ph.contacts(); const m = L.filter(c => digits(c.num).endsWith(d.slice(-9)));
    const u = [...new Map(m.map(c => [digits(c.num).slice(-9), c])).values()];
    return u.length ? { raqam: d, egalari: u.slice(0, 10).map(c => c.name + ' — ' + c.num), soni: u.length } : { raqam: d, topilmadi: true };
  }

  /* ================= 2. ISTALGAN ILOVADA XABAR YUBORISH (har doim tasdiqlab) ================= */
  const SAVED_Q = /(saqlangan|xabarlarim|o['ʻ’]?zimga|o['ʻ’]?zim|izbrann|избранн|saved|сохран)/i;
  const SAVED_N = /^(saved messages|saqlangan xabarlar|избранное|xabarlarim|сохранённые|сохраненные|收藏)/i;
  const SEARCH = /(search|qidir|поиск|搜索|izla|найти)/i;
  const SENDB = /^(send|yuborish|yubor|jo['ʻ’]?natish|отправить|отправ|发送|ulashish|share|post)$/i;
  const APPN = { telegram: 'Telegram', whatsapp: 'WhatsApp', instagram: 'Instagram', facebook: 'Facebook', messenger: 'Messenger', wechat: 'WeChat', x: 'X (Twitter)', twitter: 'X (Twitter)', tiktok: 'TikTok', imo: 'imo', viber: 'Viber', gmail: 'Gmail', sms: 'SMS' };
  const items = s => (s && s.items) || [];
  async function scr() { const s = await P.screen({}); if (!s.error) ph.setLast(s); return s; }
  async function act(op, o) { const r = await P.act(Object.assign({ op, wait: 1000 }, o)); if (r.screen) ph.setLast(r.screen); return r.screen || await scr(); }
  function pick(s, to, saved) {
    const L = items(s).filter(o => o.t && !o.edit && o.t.length < 120);
    if (saved) return L.find(o => SAVED_N.test(o.t.trim())) || null;
    let best = null, bs = 0;
    for (const o of L) { const v = score(o.t.split(/[\n,·]/)[0], to); if (v > bs) { bs = v; best = o; } }
    return bs >= .72 ? best : null;
  }
  const MSGF = /^(message|xabar|сообщение|написать сообщение|mesaj|type a message|xabar yozing|написать|message…|消息)/i;
  const ALLT = /^(all chats|barcha chatlar|все чаты|hammasi|all)$/i;
  const tagT = o => String(o.t || o.h || '').split('\n')[0].trim();
  function pickChat(s, to, saved) {
    const L = items(s).filter(o => (o.t || o.h) && !o.edit && String(o.t || o.h).length < 160);
    if (saved) return L.find(o => SAVED_N.test(tagT(o))) || null;
    let best = null, bs = 0;
    for (const o of L) { const v = Math.max(score(tagT(o).split(/[,·]/)[0], to), score(String(o.t || '').split(/[\n,·]/)[0], to)); if (v > bs) { bs = v; best = o; } }
    return bs >= .72 ? best : null;
  }
  const noConfirm = () => { try { return localStorage.getItem('jarvis_msg_noconfirm') === '1'; } catch (e) { return false; } };
  async function askSend(an, toL, body) { if (noConfirm()) return true; return await confirmBox('XABAR YUBORISH', `${an} → ${toL}`, body); }

  // 2-yo'l: ilovani o'zini ochib, papka → chat → yozish → yuborish
  async function directChat(pkg, to, text, folder, saved) {
    await P.launch({ pkg }); await sleep(2200); let s = await scr();
    for (let k = 0; k < 3 && items(s).some(o => /^(back|orqaga|назад|navigate up)$/i.test(String(o.h || o.t || '').trim())) && !items(s).some(o => SEARCH.test(o.h || '')); k++) { s = await act('back', { wait: 700 }); }
    if (folder) {
      const tab = pickChat(s, folder, false) || items(s).find(o => o.t && score(o.t, folder) >= .7);
      if (tab) s = await act('tap', { index: tab.i, wait: 1000 });
      else return { ok: false, error: `«${folder}» papkasi topilmadi`, ekran: ph.screenText(s) };
    }
    let el = pickChat(s, to, saved);
    for (let k = 0; !el && k < 4; k++) { s = await act('scroll_down', { wait: 700 }); el = pickChat(s, to, saved); }
    if (!el) {
      const tabAll = folder && items(s).find(o => ALLT.test(tagT(o))); if (tabAll) s = await act('tap', { index: tabAll.i, wait: 800 });
      const se = items(s).find(x => SEARCH.test((x.h || '') + ' ' + (x.t || '')) && (x.click || x.edit));
      if (se) { s = await act('tap', { index: se.i, wait: 800 }); const ed = items(s).find(x => x.edit && x.focus) || items(s).find(x => x.edit);
        if (ed) s = await act('type', { index: ed.i, text: saved ? 'Saved' : to, wait: 1700 }); el = pickChat(s, to, saved); }
    }
    if (!el) return { ok: false, error: `«${to}» ${folder ? '«' + folder + '» papkasida ham, ' : ''}qidiruvda ham topilmadi`, ekran: ph.screenText(s) };
    const nm = tagT(el).split(/[,·]/)[0];
    s = await act('tap', { index: el.i, wait: 1500 });
    let ed = items(s).find(x => x.edit && MSGF.test(String(x.h || x.t || '').trim())) || items(s).filter(x => x.edit).pop();
    if (!ed) { await sleep(800); s = await scr(); ed = items(s).filter(x => x.edit).pop(); }
    if (!ed) return { ok: false, error: `«${nm}» chati ochildi, lekin yozish maydoni topilmadi (kanal yoki yozish yopiq guruh bo'lishi mumkin)`, ekran: ph.screenText(s) };
    s = await act('type', { index: ed.i, text, wait: 900 });
    for (let k = 0; k < 3; k++) {
      const b = items(s).find(x => (SENDB.test(String(x.h || '').trim()) || SENDB.test(String(x.t || '').trim())) && !x.edit);
      if (b) { await act('tap', { index: b.i, wait: 1000 }); return { ok: true, yuborildi: nm + (folder ? ' («' + folder + '» papkasi)' : ''), yol: 'ilova ichida' }; }
      await sleep(600); s = await scr();
    }
    return { ok: false, holat: 'matn yozildi', izoh: "Yuborish tugmasi topilmadi — ekrandagi yuborish tugmasini tap qil.", ekran: ph.screenText(s) };
  }

  async function sendMessage(a) {
    const app = String(a.app || 'telegram').toLowerCase(), to = String(a.to || a.name || '').trim(), text = String(a.text || '');
    let folder = String(a.folder || '').trim();
    if (!to) return { ok: false, error: 'Kimga yuborish (to) kerak' };
    if (!text && !a.file) return { ok: false, error: 'Matn (text) yoki fayl (file:true) kerak' };
    if (/^(sms|xabar)$/.test(norm(app))) return tool.execute({ action: 'sms', name: to, text });
    const pkg = await ph.pkgOf(app); if (!pkg) return { ok: false, error: `«${app}» ilovasi telefonda topilmadi` };
    const saved = SAVED_Q.test(to); const an = APPN[norm(app)] || app;
    const f = a.file ? window.__lastFile : null; if (a.file && !f) return { ok: false, error: "Yuboriladigan fayl yo'q — avval 📎 orqali biriktiring." };
    const st = await P.status();
    // 1-yo'l: shu chat yaqinda yozgan bo'lsa — bildirishnomaga ilovani ochmasdan javob (guruhlar ham)
    if (!f && !saved && st.notifications) {
      try {
        const r = await P.messages(); let L = []; try { L = JSON.parse(r.json || '[]'); } catch (e) {}
        const hit = L.filter(x => x.canReply && x.key && x.pkg === pkg)
          .map(x => [x, Math.max(score(x.chat || '', to), score(x.from || '', to))]).filter(x => x[1] >= .75).sort((p, q) => q[1] - p[1] || q[0].at - p[0].at)[0];
        if (hit) { const m = hit[0], who = m.chat || m.from;
          if (!(await askSend(an, who, text))) return { ok: false, error: 'Foydalanuvchi rad etdi' };
          const rr = await P.reply({ key: m.key, text }); if (!rr.error) return { ok: true, yuborildi: who + ' · ' + an, yol: 'bildirishnoma orqali (ilovani ochmasdan)' }; }
      } catch (e) {}
    }
    // 3-yo'l: ekranni boshqarish ruxsati yo'q — chatni matn bilan ochib beramiz
    if (!st.accessibility) {
      let num = ''; try { const c = await ph.findContact(to); if (c.length === 1) num = digits(c[0].num).replace(/^\+/, ''); } catch (e) {}
      if (num && /whatsapp/.test(pkg)) { await P.view({ url: `https://wa.me/${num}?text=${encodeURIComponent(text)}`, pkg }); return { ok: false, holat: 'chat ochildi', izoh: `WhatsApp'da ${to} bilan chat matni yozilgan holda ochildi — faqat «Yuborish»ni bosish qoladi. To'liq avtomatik yuborish uchun «Ekranni boshqarish» ruxsati kerak (📱 Telefon boshqaruvi).` }; }
      if (num && /telegram/.test(pkg)) { try { await navigator.clipboard.writeText(text); } catch (e) {} await P.view({ url: `tg://resolve?phone=${num}`, pkg }); return { ok: false, holat: 'chat ochildi', izoh: `Telegram'da ${to} chati ochildi, matn nusxalandi — maydonni bosib «Qo'yish» va «Yuborish». Avtomatik yuborish uchun «Ekranni boshqarish» ruxsatini yoqing (Ilova ma'lumotlari → ⋮ → «Cheklangan sozlamalarga ruxsat berish»).` }; }
      return ph.needAccess(`${an}da «${to}»${folder ? ' («' + folder + '» papkasi)' : ''} ga yozish (ekranni boshqarish)`);
    }
    if (!(await askSend(an, (saved ? 'Saqlangan xabarlar' : to) + (folder ? ' · «' + folder + '» papkasi' : ''), (text || '') + (f ? (text ? '\n' : '') + '📎 ' + f.name : '')))) return { ok: false, error: 'Foydalanuvchi rad etdi' };
    // 2-yo'l: papka aytilgan bo'lsa yoki matn bo'lsa — ilovaning o'zida (eng ishonchli: guruhlar, papkalar)
    if (!f && (folder || /telegram|whatsapp|viber|imo|messenger/.test(pkg))) {
      let r; try { r = await directChat(pkg, to, text, folder, saved); } catch (e) { r = { ok: false, error: 'topilmadi: ' + e.message }; } if (r.ok || !/topilmadi/.test(r.error || '')) return r;
      if (folder) return r;
    }
    // ulashish oynasi orqali (fayllar va boshqa ilovalar)
    const o = { pkg };
    if (f) { const b = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(f.blob); });
      Object.assign(o, { b64: b, name: f.name, mime: f.blob.type || 'application/octet-stream' }); if (text) o.text = text; } else o.text = text;
    const r = await P.share(o); if (r.error) return r;
    await sleep(1800); let s = await scr();
    let el = pickChat(s, to, saved);
    for (let k = 0; !el && k < 2; k++) {
      const se = items(s).find(x => SEARCH.test((x.h || '') + ' ' + (x.t || '') + ' ' + (x.c || '')) && (x.click || x.edit)) || items(s).find(x => x.edit);
      if (!se) { s = await act('scroll_down', {}); el = pickChat(s, to, saved); continue; }
      s = await act('tap', { index: se.i, wait: 700 });
      const ed = items(s).find(x => x.edit && x.focus) || items(s).find(x => x.edit);
      if (ed) s = await act('type', { index: ed.i, text: saved ? (/[а-я]/i.test(JSON.stringify(items(s).slice(0, 15))) ? 'Избранное' : 'Saved') : to, wait: 1600 });
      el = pickChat(s, to, saved);
      if (!el && saved) el = items(s).find(x => x.t && /saqlangan|saved|избран/i.test(x.t) && !x.edit) || null;
    }
    if (!el) return { ok: false, error: `«${to}» ${an} ro'yxatida topilmadi. Papkasi bo'lsa, folder bilan qayta urin yoki foydalanuvchidan aniqroq nomni so'ra.`, ekran: ph.screenText(s) };
    s = await act('tap', { index: el.i, wait: 1300 });
    for (let k = 0; k < 3; k++) {
      const b = items(s).find(x => SENDB.test(String(x.t || '').trim()) || SENDB.test(String(x.h || '').trim()) || (/^(send|yuborish|отправить)/i.test(x.h || '') && x.click));
      if (b) { s = await act('tap', { index: b.i, wait: 1300 }); return { ok: true, yuborildi: (saved ? 'Saqlangan xabarlar' : tagT(el)) + ' · ' + an }; }
      await sleep(700); s = await scr();
    }
    return { ok: false, holat: 'suhbat tanlandi', izoh: "«Yuborish» tugmasi topilmadi — ekrandan yuborish tugmasini topib tap qil.", ekran: ph.screenText(s) };
  }

  /* ================= 3. HUJJATLAR VA XOTIRA ================= */
  let SCAN = null, SCAN_T = 0;
  const KN = { doc: 'Hujjatlar', img: 'Rasmlar', vid: 'Videolar', aud: 'Audio', other: 'Boshqa' };
  async function scan(force) {
    if (!FP) throw new Error('Faqat telefon ilovasida');
    if (SCAN && !force && Date.now() - SCAN_T < 5 * 60000) return SCAN;
    const st = await FP.status();
    if (!st.allFiles) { await FP.requestAll(); throw new Error("Fayllarni ko'rish uchun ochilgan oynada JARVIS ga «Barcha fayllarga ruxsat» bering, so'ng qayta so'rang."); }
    const r = await FP.scan({ kinds: 'doc,img,vid,aud,other', max: 15000 }); if (r.error) throw new Error(r.error);
    const files = (r.files || []).map(f => Object.assign(f, { used: Math.max(f.mod || 0, f.acc || 0) }));
    // takrorlar: bir xil nom (raqamsiz) + bir xil hajm
    const seen = new Map(); for (const f of files) { const k = f.name.replace(/\s*\(\d+\)(?=\.\w+$)/, '').toLowerCase() + '|' + f.size; if (seen.has(k)) { f.dup = seen.get(k).path; } else seen.set(k, f); }
    files.forEach(f => Object.assign(f, classify(f)));
    SCAN = { files, byKind: r.byKind || {}, total: r.total, free: r.free, truncated: r.truncated }; SCAN_T = Date.now(); return SCAN;
  }
  function classify(f) {
    const days = (Date.now() - f.used) / 864e5, dir = (f.dir || '').toLowerCase(), why = [];
    if (/\.(tmp|temp|log|bak|crdownload|part)$/i.test(f.name)) why.push('vaqtinchalik fayl');
    if (f.ext === 'apk' && days > 7) why.push("o'rnatib bo'lingan ilova fayli (.apk)");
    if (f.dup) why.push('nusxasi bor');
    if (days > 365) why.push(Math.floor(days / 365) + ' yildan beri ochilmagan');
    else if (days > 180) why.push(Math.round(days / 30) + ' oydan beri ochilmagan');
    if (/download/.test(dir) && days > 90) why.push('Yuklanmalar papkasida eski');
    if (/(telegram|whatsapp|imo|viber).*(video|audio|voice|animated|stickers?|gif)/.test(dir) && days > 60) why.push('messenjer keshi');
    if (/(screenshot|скриншот)/.test(dir) && days > 120) why.push('eski skrinshot');
    const important = f.kind === 'doc' && days < 180 || /(documents|dalolatnoma|hujjat|work|ish)/.test(dir) && days < 365;
    const level = important ? 0 : why.length >= 2 || why.some(w => /vaqtinchalik|apk|nusxasi/.test(w)) ? 2 : why.length ? 1 : 0;
    return { days: Math.floor(days), why, level, tag: level === 2 ? 'keraksiz' : level === 1 ? 'kam ishlatiladi' : 'kerakli' };
  }
  function filt(S, o) {
    let L = S.files;
    if (o.kind && KN[o.kind]) L = L.filter(f => f.kind === o.kind);
    if (o.query) { const q = norm(o.query); L = L.filter(f => norm(f.name).includes(q) || norm(f.dir).includes(q)); }
    if (o.days) L = L.filter(f => f.days >= o.days);
    if (o.mode === 'unused') L = L.filter(f => f.level > 0).sort((a, b) => b.level - a.level || b.size - a.size);
    else if (o.mode === 'large') L = L.slice().sort((a, b) => b.size - a.size);
    else if (o.mode === 'recent') L = L.slice().sort((a, b) => b.used - a.used);
    else if (o.mode === 'old') L = L.slice().sort((a, b) => a.used - b.used);
    return L;
  }
  async function filesTool(a) {
    const A = a.action || 'stats';
    if (A === 'open') { const r = await FP.open({ path: a.path }); return r.error ? r : { ok: true }; }
    if (A === 'panel') { filesPanel(a.mode || 'unused'); return { ok: true, izoh: 'Fayllar paneli ochildi' }; }
    let S; try { S = await scan(a.refresh); } catch (e) { return { ok: false, error: e.message }; }
    if (A === 'delete') {
      const paths = (a.paths || []).filter(p => S.files.some(f => f.path === p));
      if (!paths.length) return { ok: false, error: "O'chiriladigan fayllar ro'yxati bo'sh (avval list/unused bilan aniq yo'llarni ol)" };
      return await deleteFiles(paths);
    }
    const kinds = {}; for (const k in S.byKind) kinds[KN[k] || k] = S.byKind[k].n + ' ta, ' + mb(S.byKind[k].bytes);
    const un = S.files.filter(f => f.level > 0), junk = S.files.filter(f => f.level === 2);
    const base = { xotira: S.total ? `jami ${mb(S.total)}, bo'sh ${mb(S.free)} (${Math.round(S.free / S.total * 100)}%)` : undefined, turlar: kinds,
      ishlatilmagan: un.length + ' ta, ' + mb(un.reduce((x, f) => x + f.size, 0)), keraksiz: junk.length + ' ta, ' + mb(junk.reduce((x, f) => x + f.size, 0)) };
    if (A === 'stats') return Object.assign(base, { izoh: "Batafsil ro'yxat: files(action:'list', mode:'unused'|'large'|'old'|'recent', kind?). Ko'rsatish uchun files(action:'panel')." });
    const L = filt(S, { kind: a.kind, query: a.query, days: a.days, mode: a.mode || (A === 'unused' ? 'unused' : 'recent') }).slice(0, Math.min(60, a.limit || 25));
    return Object.assign(base, { fayllar: L.map(f => ({ nom: f.name, papka: f.dir, hajm: mb(f.size), oxirgi_ishlatilgan: ago(f.used), baho: f.tag, sabab: f.why.join(', ') || undefined, path: f.path })),
      izoh: "O'chirish faqat foydalanuvchi aniq fayllarni aytgandan keyin: files(action:'delete', paths:[...]) — u yana ro'yxatni ko'rsatib tasdiqlatadi." });
  }
  async function deleteFiles(paths) {
    const S = SCAN; const L = paths.map(p => S.files.find(f => f.path === p)).filter(Boolean); const sz = L.reduce((x, f) => x + f.size, 0);
    const list = L.slice(0, 40).map(f => '• ' + f.name + ' (' + mb(f.size) + ', ' + f.dir + ')').join('\n') + (L.length > 40 ? `\n… yana ${L.length - 40} ta` : '');
    if (!(await confirmBox("FAYLLARNI O'CHIRISH", `${L.length} ta fayl butunlay o'chiriladi, ${mb(sz)} joy bo'shaydi. Qaytarib bo'lmaydi.`, list))) return { ok: false, error: 'Foydalanuvchi rad etdi' };
    const r = await FP.delete({ paths: L.map(f => f.path) }); if (r.error) return r;
    const del = new Set(L.map(f => f.path)); const failed = new Set(r.failed || []); S.files = S.files.filter(f => !del.has(f.path) || failed.has(f.path));
    if (S.free != null) S.free += r.freed || 0;
    return { ok: true, ochirildi: r.deleted + ' ta', bo_shadi: mb(r.freed || 0), xato: (r.failed || []).length || undefined };
  }
  const filesT = {
    name: 'files',
    description: "TELEFONDAGI HUJJATLAR VA XOTIRA. action: stats — xotira, turlar bo'yicha soni/hajmi, ishlatilmagan va keraksizlar · list (mode: unused|large|old|recent, kind: doc|img|vid|aud|other, query, days — shuncha kundan beri ishlatilmagan, limit) — fayllar ro'yxati (qachon ishlatilgan, kerakli/keraksiz bahosi, sababi) · delete (paths) — FAQAT foydalanuvchi aniq qaysilarini o'chirishni aytgandan keyin; ro'yxatni ko'rsatib yana tasdiqlatadi · open (path) · panel (mode) — ekranda belgilab o'chirish paneli. Javobda qisqa xulosa ber: nechta, qancha joy, qaysilar keraksiz.",
    inputSchema: { type: 'object', properties: { action: { type: 'string', enum: ['stats', 'list', 'unused', 'delete', 'open', 'panel'] }, mode: { type: 'string' }, kind: { type: 'string' }, query: { type: 'string' }, days: { type: 'number' }, limit: { type: 'number' }, paths: { type: 'array', items: { type: 'string' } }, path: { type: 'string' }, refresh: { type: 'boolean' } }, required: ['action'] },
    execute: filesTool
  };

  /* ---- Fayllar paneli: belgilash va tasdiq bilan o'chirish ---- */
  let FM = 'unused', FK = '', SEL = new Set();
  async function filesPanel(mode) {
    if (mode) FM = mode; let w = $('fiP');
    if (!w) {
      w = document.createElement('div'); w.id = 'fiP';
      w.innerHTML = `<style>
#fiP{position:fixed;inset:0;z-index:9400;background:rgba(2,8,16,.78);backdrop-filter:blur(4px);display:flex;align-items:flex-end;justify-content:center;font-family:system-ui,sans-serif}
#fiP .fp{width:100%;max-width:640px;height:92vh;display:flex;flex-direction:column;background:linear-gradient(170deg,#0a2236,#04101c);border:1px solid rgba(139,233,255,.25);border-radius:20px 20px 0 0;color:#dff6ff}
#fiP .hd{padding:14px 16px 8px}#fiP h3{margin:0;font-size:17px}#fiP .sum{font-size:12.5px;color:#8fb8cc;margin-top:4px;line-height:1.45}
#fiP .bar{height:8px;border-radius:5px;background:rgba(255,255,255,.08);overflow:hidden;margin-top:8px;display:flex}#fiP .bar i{display:block;height:100%}
#fiP .tb{display:flex;gap:6px;overflow-x:auto;padding:4px 16px 8px}#fiP .tb button,#fiP .ft button{white-space:nowrap;background:rgba(255,255,255,.05);border:1px solid rgba(139,233,255,.28);color:#dff6ff;border-radius:999px;padding:6px 11px;font:600 12.5px system-ui}
#fiP .tb button.on{background:rgba(63,210,255,.25);border-color:#3fd2ff}
#fiP .ls{flex:1;overflow:auto;padding:0 10px}#fiP .f{display:flex;gap:10px;align-items:center;padding:9px 8px;border-bottom:1px solid rgba(139,233,255,.08)}
#fiP .f input{width:20px;height:20px;accent-color:#ff5d73;flex:none}#fiP .f .t{flex:1;min-width:0}#fiP .f b{display:block;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#fiP .f small{display:block;font-size:11.5px;color:#86aabd;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#fiP .f em{font-style:normal;font-size:11px;padding:2px 7px;border-radius:999px;flex:none}
#fiP .l2{background:rgba(255,93,115,.18);color:#ff9aa8}#fiP .l1{background:rgba(255,207,106,.15);color:#ffcf6a}#fiP .l0{background:rgba(70,211,154,.14);color:#7fe3b8}
#fiP .ft{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 14px calc(12px + env(safe-area-inset-bottom));border-top:1px solid rgba(139,233,255,.15)}#fiP .ft span{flex:1 1 100%;font-size:12.5px;color:#a9cfe0}#fiP .ft button{flex:1}
#fiP .ft button.del{background:rgba(255,93,115,.25);border-color:#ff5d73;border-radius:10px;padding:9px 14px}#fiP .ft button.del:disabled{opacity:.4}
#fiP .em{padding:40px 16px;text-align:center;color:#86aabd;font-size:13px;line-height:1.5}</style>
<div class="fp"><div class="hd"><h3>🗂 Hujjatlar va xotira</h3><div class="sum" id="fiSum">Skanerlanmoqda…</div><div class="bar" id="fiBar"></div></div>
<div class="tb" id="fiTb"><button data-m="unused">🧹 Ishlatilmagan</button><button data-m="large">📦 Eng kattalar</button><button data-m="old">🕰 Eng eskilar</button><button data-m="recent">🕑 Oxirgi ishlatilgan</button><button data-k="doc">📄 Hujjatlar</button><button data-k="img">🖼 Rasmlar</button><button data-k="vid">🎬 Videolar</button><button data-k="aud">🎵 Audio</button><button data-k="">Hammasi</button></div>
<div class="ls" id="fiLs"></div>
<div class="ft"><span id="fiSel">Hech narsa tanlanmagan</span><button id="fiAll">Keraksizlarni belgilash</button><button class="del" id="fiDel" disabled>🗑 O'chirish</button><button id="fiX">Yopish</button></div></div>`;
      document.body.appendChild(w);
      w.addEventListener('click', async e => {
        if (e.target === w || e.target.id === 'fiX') { w.style.display = 'none'; return; }
        const m = e.target.closest('[data-m]'); if (m) { FM = m.dataset.m; draw(); return; }
        const k = e.target.closest('[data-k]'); if (k) { FK = k.dataset.k; draw(); return; }
        if (e.target.id === 'fiAll') { (SCAN ? filt(SCAN, { mode: FM, kind: FK }) : []).filter(f => f.level === 2).forEach(f => SEL.add(f.path)); draw(); return; }
        if (e.target.id === 'fiDel') { const r = await deleteFiles([...SEL]); if (r.ok) { SEL.clear(); toast(`✓ ${r.ochirildi} o'chirildi, ${r.bo_shadi} bo'shadi`); say(`${r.ochirildi} fayl o'chirildi, ${r.bo_shadi} joy bo'shadi, ser.`); } draw(); return; }
        const op = e.target.closest('[data-open]'); if (op) { FP.open({ path: op.dataset.open }); return; }
      });
      w.addEventListener('change', e => { const c = e.target.closest('input[data-p]'); if (!c) return; c.checked ? SEL.add(c.dataset.p) : SEL.delete(c.dataset.p); selInfo(); });
    }
    w.style.display = 'flex'; $('fiLs').innerHTML = '<div class="em">⏳ Telefondagi fayllar ko\'rib chiqilmoqda…</div>';
    try { await scan(true); } catch (e) { $('fiSum').textContent = e.message; $('fiLs').innerHTML = `<div class="em">${E(e.message)}<br><br><button onclick="filesPanel()" style="background:rgba(63,210,255,.25);border:1px solid #3fd2ff;color:#fff;border-radius:10px;padding:8px 14px">Qayta urinish</button></div>`; return; }
    draw();
  }
  function selInfo() {
    const L = SCAN ? SCAN.files.filter(f => SEL.has(f.path)) : []; const sz = L.reduce((x, f) => x + f.size, 0);
    $('fiSel').textContent = L.length ? `${L.length} ta tanlandi · ${mb(sz)}` : 'Hech narsa tanlanmagan'; $('fiDel').disabled = !L.length;
  }
  function draw() {
    const S = SCAN; if (!S) return;
    const un = S.files.filter(f => f.level > 0), jk = S.files.filter(f => f.level === 2);
    $('fiSum').innerHTML = (S.total ? `Xotira: <b>${mb(S.total - S.free)}</b> band, <b>${mb(S.free)}</b> bo'sh · ` : '') + `${S.files.length} ta fayl · ishlatilmagan <b>${un.length}</b> (${mb(un.reduce((x, f) => x + f.size, 0))}) · keraksiz <b>${jk.length}</b> (${mb(jk.reduce((x, f) => x + f.size, 0))})`;
    const C = { doc: '#3fd2ff', img: '#a98bff', vid: '#ff5d73', aud: '#46f0a6', other: '#ffcf6a' }; const tot = Object.values(S.byKind).reduce((x, v) => x + v.bytes, 0) || 1;
    $('fiBar').innerHTML = Object.entries(S.byKind).map(([k, v]) => `<i title="${KN[k]}" style="width:${v.bytes / tot * 100}%;background:${C[k] || '#888'}"></i>`).join('');
    document.querySelectorAll('#fiTb [data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === FM));
    document.querySelectorAll('#fiTb [data-k]').forEach(b => b.classList.toggle('on', b.dataset.k === FK));
    const L = filt(S, { mode: FM, kind: FK }).slice(0, 400);
    $('fiLs').innerHTML = L.length ? L.map(f => `<label class="f"><input type="checkbox" data-p="${E(f.path)}"${SEL.has(f.path) ? ' checked' : ''}><div class="t" data-open="${E(f.path)}"><b>${E(f.name)}</b><small>${mb(f.size)} · ${ago(f.used)} · ${E(f.dir)}</small>${f.why.length ? `<small>${E(f.why.join(' · '))}</small>` : ''}</div><em class="l${f.level}">${f.tag}</em></label>`).join('')
      : '<div class="em">Bu bo\'limda fayl yo\'q 👌</div>';
    selInfo();
  }
  window.filesPanel = filesPanel;

  /* ================= 4. SOG'LIQ: Health Connect + Bluetooth puls ================= */
  async function healthRead(hours) {
    if (!HP) return { error: 'Faqat telefon ilovasida' };
    const st = await HP.status().catch(() => ({}));
    if (!st.available) return { error: 'Health Connect o\'rnatilmagan', izoh: "Foydalanuvchiga ayt: Health Connect'ni o'rnatsin, keyin Huawei Health / dFit / G Band ilovasida «Health Connect bilan ulashish»ni yoqsin. 📱 Telefon boshqaruvi → ❤️ qatoridan o'rnatish mumkin." };
    if (!st.granted || !st.granted.length) { await HP.request(); return { error: 'ruxsat so\'raldi', izoh: 'Ochilgan oynada barcha ma\'lumotlarga ruxsat berilgach qayta so\'rasin.' }; }
    return await HP.read({ hours: hours || 24 });
  }
  function hcToVitals(r) {
    const v = {};
    if (r.hr) v.puls = r.hr.last; if (r.spo2) v.spo2 = Math.round(r.spo2.v); if (r.bp) { v.sys = r.bp.sys; v.dia = r.bp.dia; }
    if (r.tempC != null) v.temp = +(+r.tempC).toFixed(1); if (r.sleep) v.uyqu = +(r.sleep.min / 60).toFixed(1); if (r.steps != null) v.qadam = r.steps;
    if (r.hrv != null) v.hrv = Math.round(r.hrv); if (r.calories != null) v.kaloriya = r.calories; if (r.distanceM != null) v.masofa_km = +(r.distanceM / 1000).toFixed(2);
    if (r.glucose != null) v.glyu = +(+r.glucose).toFixed(1); if (r.weightKg != null) v.vazn = +(+r.weightKg).toFixed(1);
    if (r.exercise && r.exercise.length) v.trening_min = r.exercise.reduce((x, e) => x + (e.min || 0), 0);
    return v;
  }
  function saveVitals(src, v) {
    if (!Object.keys(v).length) return false;
    let H = []; try { H = JSON.parse(localStorage.getItem('nafis_vitals') || '[]'); } catch (e) {}
    H.push({ at: Date.now(), src, v }); try { localStorage.setItem('nafis_vitals', JSON.stringify(H.slice(-300))); } catch (e) {} return true;
  }
  const srcKey = r => { const s = (r.sources || []).join(' ').toLowerCase(); return /huawei|health\b/.test(s) && !/dfit|g ?band/.test(s) ? 'huawei' : /dfit|da ?fit/.test(s) ? 'dfit' : /g ?band|vitro/.test(s) ? 'gband' : (window.nafisDev && nafisDev._D && /gband|huawei|dfit/.test(nafisDev._D.sel) ? nafisDev._D.sel : 'huawei'); };
  async function healthSync(loud) {
    const r = await healthRead(24); if (r.error) { if (loud) toast(r.error + (r.izoh ? ' — ' + r.izoh : '')); return r; }
    const v = hcToVitals(r); const ok = saveVitals(srcKey(r), v); try { localStorage.setItem('jarvis_hc_last', String(Date.now())); } catch (e) {}
    if (loud) toast(ok ? '❤️ Health Connect: ' + Object.keys(v).length + " ta ko'rsatkich olindi" + (r.sources && r.sources.length ? ' (' + r.sources.join(', ') + ')' : '') : "Health Connect'da oxirgi 24 soatda ma'lumot yo'q — soat ilovasida «Health Connect bilan ulashish» yoqilganini tekshiring");
    return Object.assign({}, r, { saqlandi: ok });
  }
  const healthT = {
    name: 'health',
    description: "FOYDALANUVCHI SOG'LIG'I (soat/bilakuzuk: Huawei Health, dFit, G Band → Health Connect). hours (standart 24). Qaytaradi: qadam, puls (oxirgi/min/max/o'rtacha), tinch puls, SpO₂, bosim, uyqu (daqiqa, bosqichlar), kaloriya, masofa, vazn, harorat, HRV, glyukoza, mashg'ulotlar. Javobni qisqa, tushunarli xulosa qil, me'yordan chetlarini ayt (tashxis qo'yma).",
    inputSchema: { type: 'object', properties: { hours: { type: 'number' } } },
    execute: async a => { const r = await healthSync(false); if (r.error) return r; if (a && a.hours && a.hours !== 24) return await healthRead(a.hours); return r; }
  };

  /* Bluetooth puls: Android WebView'da Web Bluetooth yo'q — tabiiy plagin orqali shu interfeysni beramiz */
  if (BP && !navigator.bluetooth) {
    const mkEv = () => { const L = {}; return { on: (t, f) => (L[t] = L[t] || []).push(f), emit: (t, e) => (L[t] || []).forEach(f => { try { f(e); } catch (x) {} }) }; };
    let bat = null;
    const bt = {
      requestDevice: () => new Promise((res, rej) => {
        const ev = mkEv(); let hs = [], done = false, chEv = mkEv();
        const clean = () => hs.forEach(h => { try { h.remove(); } catch (e) {} });
        const add = async (n, f) => { try { hs.push(await BP.addListener(n, f)); } catch (e) {} };
        const dev = {
          name: 'soat', addEventListener: (t, f) => ev.on(t, f),
          gatt: {
            connect: async () => dev.gatt, disconnect: () => { BP.stop().catch(() => {}); clean(); },
            getPrimaryService: async s => {
              if (s === 'battery_service') return { getCharacteristic: async () => ({ readValue: async () => { if (bat == null) throw new Error('no'); const d = new DataView(new ArrayBuffer(1)); d.setUint8(0, bat); return d; } }) };
              return { getCharacteristic: async () => ({ addEventListener: (t, f) => chEv.on(t, f), startNotifications: async () => {} }) };
            }
          }
        };
        add('hr', e => { const d = new DataView(new ArrayBuffer(2)); d.setUint8(0, 0); d.setUint8(1, Math.min(255, e.bpm | 0)); chEv.emit('characteristicvaluechanged', { target: { value: d } }); });
        add('battery', e => { bat = e.level; });
        add('state', e => {
          if (e.state === 'connected' && !done) { done = true; dev.name = e.name || 'soat'; res(dev); }
          if ((e.state === 'notfound' || e.state === 'error') && !done) { done = true; clean(); rej(new Error(e.state === 'notfound' ? 'not found' : e.error || 'xato')); }
          if (e.state === 'disconnected' && done) ev.emit('gattserverdisconnected', {});
        });
        BP.start().then(r => { if (r && r.error && !done) { done = true; clean(); rej(new Error(r.error === 'bt_off' ? 'Bluetooth o\'chiq — yoqing' : r.error === 'no_perm' ? "Bluetooth ruxsati so'raldi — ruxsat bering va qayta bosing" : r.error)); } }).catch(e => { if (!done) { done = true; clean(); rej(e); } });
      })
    };
    try { Object.defineProperty(navigator, 'bluetooth', { value: bt, configurable: true }); } catch (e) { try { navigator.bluetooth = bt; } catch (x) {} }
  }

  /* Qurilmalar oynasiga Health Connect paneli */
  const hcPanel = () => {
    const B = $('dBody'); if (!B || $('dHC') || !window.nafisDev || !/gband|huawei|dfit/.test((nafisDev._D || {}).sel)) return;
    const last = +localStorage.getItem('jarvis_hc_last') || 0;
    const d = document.createElement('div'); d.id = 'dHC'; d.className = 'dHint'; d.style.cssText = '--c:#46d39a;display:flex;gap:10px;align-items:center;flex-wrap:wrap';
    d.innerHTML = `<span style="flex:1;min-width:200px">❤️ <b>Health Connect</b> — Huawei Health, dFit, G Band ma'lumotlari shu yerga avtomatik keladi. ${last ? 'Oxirgi sinxron: ' + ago(last) : "Soat ilovasida «Health Connect bilan ulashish»ni bir marta yoqing."}</span><button class="pri" data-hc="sync" style="padding:7px 12px;border-radius:9px">⟳ Sinxronlash</button>`;
    d.querySelector('[data-hc]').onclick = async () => { await healthSync(true); try { nafisDev.open({ device: nafisDev._D.sel }); } catch (e) {} };
    B.insertBefore(d, B.firstChild);
  };
  new MutationObserver(() => hcPanel()).observe(document.body, { childList: true, subtree: true });
  // Qurilmalar ochilganda avtomatik sinxron (10 daqiqada bir martadan ko'p emas)
  setInterval(() => { const o = $('nfD'); if (o && o.classList.contains('on') && Date.now() - (+localStorage.getItem('jarvis_hc_last') || 0) > 10 * 60000) healthSync(false).then(r => { if (!r.error) try { nafisDev.open({ device: nafisDev._D.sel }); } catch (e) {} }); }, 4000);

  /* ================= 5. Asbobni kengaytirish va ro'yxatga olish ================= */
  const pex = tool.execute;
  tool.execute = async a => {
    if (a && a.action === 'contacts_stats') return await contactStats();
    if (a && a.action === 'whose') return await whose(a.number || a.query || '');
    if (a && a.action === 'send_message') return await sendMessage(a);
    return pex(a);
  };
  try {
    const en = tool.inputSchema.properties.action.enum; ['send_message', 'contacts_stats', 'whose'].forEach(x => en.includes(x) || en.push(x));
    tool.inputSchema.properties.to = { type: 'string' }; tool.inputSchema.properties.folder = { type: 'string' };
    tool.description = tool.description.replace('ISH TARTIBI:', "• send_message (app: telegram|whatsapp|instagram|facebook|messenger|wechat|x|tiktok|viber|imo|sms, to — odam, GURUH yoki «saqlangan xabarlar», folder — Telegram papkasi, masalan «Oilam», «Do'stlar», «Ish», text, file?) — ISTALGAN ilovada odamga yoki guruhga xabar/fayl yuborish: o'zi tasdiq so'raydi, ilovani ochadi, papkaga kiradi, chatni topadi va yuboradi. Yangi xabar uchun DOIM shuni ishlat. HECH QACHON «kirish huquqim yo'q» yoki «cheklangan» deb o'zingdan rad etma — avval vositani chaqir; ruxsat yetishmasa vosita o'zi ruxsat oynasini ochadi, shunda foydalanuvchiga qaysi tugmani bosishni qisqa ayt.\n• contacts_stats — nechta kontakt, raqam, operatorlar · whose (number — oxirgi 3–9 raqam) — raqam kimga tegishli\nISH TARTIBI:");
  } catch (e) {}
  try {
    for (const t of [filesT, healthT]) if (!TOOLS.some(x => x.name === t.name)) TOOLS.push(t);
    if (typeof HOT_CORE !== 'undefined') ['files', 'health'].forEach(n => HOT_CORE.includes(n) || HOT_CORE.push(n));
    const _lt = localTools; localTools = function () { const t = _lt.apply(this, arguments); return t.concat([filesT, healthT].filter(x => !t.some(y => y && y.name === x.name))); };
  } catch (e) { console.warn('phone-x tools', e); }

  // kontakt ismlari — nutqni tanish va tahrirlovchi ularni to'g'ri yozishi uchun
  setTimeout(async () => { try { const st = await P.status(); if (!st.contacts) return; const L = await ph.contacts(); const seen = new Set(), out = [];
    for (const c of L) { const n = String(c.name || '').trim(); const k = norm(n); if (n && !seen.has(k) && !/^\+?\d/.test(n)) { seen.add(k); out.push(n); } }
    localStorage.setItem('jarvis_stt_names', JSON.stringify(out.slice(0, 400))); } catch (e) {} }, 7000);

  // Madina/Sardor yo'q — telefonning boshqa tildagi ovoziga tushib qoldi: bir marta tushuntirib, sozlashga yo'l ko'rsatamiz
  window.addEventListener('jarvis-voice-fallback', () => {
    try { if (Date.now() - (+localStorage.getItem('jarvis_vwarn') || 0) < 12 * 3600e3) return; localStorage.setItem('jarvis_vwarn', String(Date.now())); } catch (e) { return; }
    const m = msg('j', "🗣 Ser, telefonda o'zbekcha ovoz o'rnatilmagan — ruscha talaffuz bilan buzib gapirmaslik uchun hozircha javoblarni faqat yozuvda beraman. Ovoz uchun: 1) bepul RHVoice ilovasini o'rnating va unda «Uzbek» ovozini yuklang (internetsiz, sof o'zbekcha); yoki 2) Madina/Sardor uchun Microsoft (Azure) kalitini kiriting.");
    try { const b = document.createElement('button'); b.textContent = '🗣 Ovozni sozlash'; b.style.cssText = 'margin-top:8px;background:rgba(63,210,255,.2);border:1px solid #3fd2ff;color:#fff;border-radius:10px;padding:7px 12px;font:600 13px system-ui';
      b.onclick = () => { try { window.phoneSetup && window.phoneSetup(); setTimeout(() => { const v = document.querySelector('#phSet [data-src]'); v && v.scrollIntoView({ block: 'center' }); }, 600); } catch (e) {} };
      (m && m.appendChild ? m : document.querySelector('.msg.j:last-of-type') || document.body).appendChild(b); } catch (e) {}
  });

  /* ================= 6. Tez ovozli buyruqlar ================= */
  const Q = "['ʻ’‘`]?";
  const done = (t, p) => { msg('u', t); try { $('inp').value = ''; } catch (e) {} p.then(m => { msg('j', m); say(m.replace(/\*\*/g, '')); }).catch(e => msg('j', 'Xato: ' + e.message)); return true; };
  try {
    const _vc = voiceControl; voiceControl = function (t) {
      const s = String(t || '').replace(/^\s*jarvis[,!\s]*/i, '').trim();
      if (s.length < 90) {
        if (/(kontakt|raqam)\w*\s*(lar\w*)?\s*(nechta|soni|qancha)|nechta\s*(kontakt|raqam)/i.test(s))
          return done(t, contactStats().then(r => `Ser, telefoningizda **${r.kontaktlar}** ta kontakt, **${r.raqamlar}** ta noyob raqam bor` + (r.takroriy_raqam > 0 ? ` (${r.takroriy_raqam} ta takroriy)` : '') + '. ' + Object.entries(r.operatorlar).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => k + ' — ' + v).join(', ') + '.'));
        let m = s.match(/(\+?\d[\d\s-]{2,14}\d)\s*(?:raqam\w*\s*)?(kimniki|kimning|kimga\s*tegishli|kim\s*bu|qaysi\s*kontakt|egasi\s*kim)/i)
          || s.match(/oxirgi\s*(?:\w+\s*)?raqam\w*\s*(\d[\d\s-]{1,8}\d)\b/i);
        if (m) return done(t, whose(m[1]).then(r => r.topilmadi ? `«${r.raqam}» bilan tugaydigan raqam kontaktlarda yo'q, ser.` : r.soni === 1 ? `Bu raqam **${r.egalari[0].split(' — ')[0]}**ga tegishli (${r.egalari[0].split(' — ')[1]}).` : `«${r.raqam}» bilan tugaydigan ${r.soni} ta raqam bor:\n` + r.egalari.map(x => '• ' + x).join('\n')));
        // "Telegramda Oilam papkasidagi Dilshodga «ertaga boraman» deb yoz" · "Do'stlarim guruhiga salom deb yubor"
        const SM = s.match(/^(?:(telegram|whatsapp|vatsap|instagram|viber|imo|facebook|messenger|wechat)\w*\s+)?(?:(.+?)\s+papka\w*\s+)?(.+?)(?:ga|ka|qa|ге|га)\s+[«"'“]?(.+?)[»"'”]?\s+(?:deb\s+)?(?:xabar\s+)?(?:yoz|yubor|jo['ʻ’]?nat|tashla)\w*[.!]?$/i);
        if (SM && (SM[1] || SM[2] || /\bdeb\b|guruh|gruppa|saqlangan|xabarlarim/i.test(s)) && !/^(menga|unga|bizga|senga)$/i.test(SM[3].trim()) && SM[4].length < 400) {
          const app = (SM[1] || 'telegram').toLowerCase().replace('vatsap', 'whatsapp');
          return done(t, sendMessage({ app, to: SM[3].trim(), folder: SM[2] ? SM[2].trim() : '', text: SM[4].trim() }).then(r => r.ok ? `✓ Yuborildi: **${r.yuborildi}**.` : r.error === 'Foydalanuvchi rad etdi' ? 'Bekor qilindi, ser.' : (r.izoh || r.error || "Yuborib bo'lmadi") + ''));
        }
        if (/ruxsat\w*\s*(ni\s*)?(ber|yoq|sozla|tasdiqla)|telefon\w*\s*(ni\s*)?sozla|qulf\w*\s*.*(ishla|eshit)/i.test(s)) { msg('u', t); try { window.phoneSetup && window.phoneSetup(); } catch (e) {} const m = "Ruxsatlar oynasi ochildi, ser. «Hammasini ketma-ket sozlash» tugmasini bosing — har bir oynada yoqib, orqaga qayting."; msg('j', m); say(m.replace(/[«»]/g, '')); return true; }
        if (/(hujjat|fayl)\w*\s*(lar\w*)?\s*(im\w*|ni)?\s*(ko['ʻ’]?rsat|och|tozala|ro['ʻ’]?yxat)|xotira\w*\s*(ni\s*)?(tozala|bo['ʻ’]?shat)|(ishlatilmagan|keraksiz)\s*(hujjat|fayl)/i.test(s)) { msg('u', t); filesPanel(/eng\s*katta/i.test(s) ? 'large' : 'unused'); say('Fayllaringiz ochildi, ser. Keraksizlarini belgilab, o\'chirish tugmasini bosing.'); return true; }
      }
      return _vc.apply(this, arguments);
    };
  } catch (e) {}
})();
