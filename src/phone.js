/* JARVIS · TELEFONNI BOSHQARISH (faqat Android ilovada)
   Fonar, ovoz, musiqa, budilnik/taymer, sozlamalar, ilovalarni ochish, kontaktdan qo'ng'iroq, SMS,
   Telegram/Instagram/WhatsApp/SMS xabarlarini o'qish va ularga javob berish, ekrandagi tugmalarni bosib
   istalgan ilova ichida ishlash (Maxsus imkoniyatlar xizmati orqali). */
(function () {
  'use strict';
  if (!window.JARVIS_MOBILE) return;
  const CE = window.capacitorExports || {};
  let P = null; try { P = window.__phoneP || (window.__phoneP = CE.registerPlugin('Phone')); } catch (e) {}
  const reg2 = n => { try { const k = '__plug_' + n; return window[k] || (window[k] = CE.registerPlugin(n)); } catch (e) { return null; } };
  const FP = P ? reg2('Files') : null, HP = P ? reg2('JHealth') : null, BP = P ? reg2('BleHr') : null;
  let WP = null; try { WP = P ? (window.__plug_Wake || (window.__plug_Wake = CE.registerPlugin('Wake'))) : null; } catch (e) {}
  if (!P) return;
  const $ = id => document.getElementById(id);
  const toast = (t, h) => { try { showToast(t, h); } catch (e) {} };
  const say = t => { try { speak(t, { force: true }); } catch (e) {} };

  /* ---------- yordamchilar ---------- */
  const CYR = { 'а':'a','б':'b','в':'v','г':'g','ғ':"g'",'д':'d','е':'e','ё':'yo','ж':'j','з':'z','и':'i','й':'y','к':'k','қ':'q','л':'l','м':'m','н':'n','о':'o','ў':"o'",'п':'p','р':'r','с':'s','т':'t','у':'u','ф':'f','х':'x','ҳ':'h','ц':'s','ч':'ch','ш':'sh','щ':'sh','ъ':'','ы':'i','ь':'','э':'e','ю':'yu','я':'ya' };
  const norm = s => String(s || '').toLowerCase().replace(/[а-яёўқғҳ]/g, c => CYR[c] != null ? CYR[c] : c).replace(/[ʻ’‘`']/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/kh/g, 'x').replace(/w/g, 'v');
  const digits = s => String(s || '').replace(/[^\d+]/g, '');
  // so'z oxiridagi qo'shimchalar (Akmalga, akamni, dadamga ...) olib tashlanadi
  const stem = w => w.length > 4 ? w.replace(/(larga|lardan|ning|niki|dagi|ga|ka|qa|ni|dan|da|ga)$/, '') : w;
  // talaffuz bo'yicha normallashtirish: x/h, q/k, o'/u, i/y, ye/e ... (nutqni tanish xatolariga chidamli)
  const phon = w => w.replace(/kh|x/g, 'h').replace(/q/g, 'k').replace(/gh/g, 'g').replace(/ye/g, 'e').replace(/yo/g, 'o').replace(/yu/g, 'u').replace(/ya/g, 'a')
    .replace(/iy\b/g, 'i').replace(/y/g, 'i').replace(/ts/g, 's').replace(/zh/g, 'j').replace(/(.)\1+/g, '$1').replace(/w/g, 'v');
  function lev(a, b) { if (a === b) return 0; const m = a.length, n = b.length; if (!m || !n) return m || n; let p = Array.from({ length: n + 1 }, (_, i) => i);
    for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[n]; }
  const sim = (a, b) => { if (a === b) return 1; const pa = phon(a), pb = phon(b); if (pa === pb) return .97; const L = Math.max(pa.length, pb.length); let r = 1 - lev(pa, pb) / L;
    if (pb.startsWith(pa) && pa.length >= 3) r = Math.max(r, .78 + .2 * pa.length / pb.length); return r; };
  const FILL = /^(jarvis|iltimos|menga|mening|bizning|telefon|tel|qongiroq|qil|qiling|qilgin|ber|xabar|yoz|yubor|sms|ga|ka|qa|ni|gruppa\w*|guruh\w*|chat\w*|kanal\w*|papka\w*|telegram\w*|suhbat\w*)$/;
  // 0..1 — ism qanchalik mos
  function score(name, q) {
    const nt = norm(name).split(' ').filter(Boolean), qs = norm(q).split(' ').filter(Boolean).map(stem).filter(w => w.length > 1 && !FILL.test(w));
    if (!qs.length || !nt.length) return 0;
    let tot = 0, used = new Set();
    for (const w of qs) { let best = 0, bi = -1; nt.forEach((t, i) => { if (used.has(i)) return; const s0 = sim(w, stem(t)); const s1 = sim(w, t); const v = Math.max(s0, s1); if (v > best) { best = v; bi = i; } }); if (bi >= 0 && best >= .72) used.add(bi); tot += best; }
    let sc = tot / qs.length; if (qs.length === nt.length && used.size === nt.length) sc += .05; if (used.size < qs.length) sc -= .15 * (qs.length - used.size);
    return Math.max(0, Math.min(1.05, sc));
  }
  let CONTACTS = null, CT = 0, APPS = null;
  async function contacts() {
    if (CONTACTS && Date.now() - CT < 10 * 60000) return CONTACTS;
    let r = await P.contacts();
    if (r.error === 'no_perm_contacts') { await P.requestPerms({ list: ['contacts', 'call', 'sms', 'callLog'] }); await new Promise(z => setTimeout(z, 4000)); r = await P.contacts(); }
    if (r.error) throw new Error(r.error === 'no_perm_contacts' ? "Kontaktlarni o'qishga ruxsat berilmagan. Ruxsat oynasida «Ruxsat berish»ni bosing yoki 📱 Telefon boshqaruvi bo'limidan yoqing." : r.error);
    CONTACTS = r.list || []; CT = Date.now(); return CONTACTS;
  }
  async function findContact(q) {
    const d = digits(q).replace(/^\+/, '');
    // raqamning oxirgi 3–6 xonasi: "4567 kimniki"
    if (d.length >= 3 && d.length <= 6) { const L = await contacts(); const m = L.filter(c => digits(c.num).endsWith(d)); if (m.length) return m.slice(0, 8); return []; }
    const nq = numberIn(q); if (nq) { let L0 = []; try { L0 = await contacts(); } catch (e) {} const m = L0.filter(c => digits(c.num).endsWith(nq.slice(-9))); return m.length ? m : [{ name: nq, num: nq }]; }
    const L = await contacts();
    const sc = L.map(c => [c, score(c.name, q)]).filter(x => x[1] >= .72).sort((a, b) => b[1] - a[1]);
    if (!sc.length) return [];
    const top = sc[0][1]; return sc.filter(x => x[1] >= top - .06).slice(0, 6).map(x => x[0]);
  }
  /* o'zbekcha (va ruscha) son so'zlarini raqamga: "to'qson bir bir yuz yigirma uch qirq besh oltmish yetti" → 911234567 */
  const UNIT = { nol: 0, nul: 0, bir: 1, ikki: 2, uch: 3, tort: 4, besh: 5, olti: 6, yetti: 7, sakkiz: 8, toqqiz: 9, ноль: 0, один: 1, два: 2, три: 3, четыре: 4, пять: 5, шесть: 6, семь: 7, восемь: 8, девять: 9 };
  const TENS = { on: 10, yigirma: 20, ottiz: 30, qirq: 40, ellik: 50, oltmish: 60, yetmish: 70, sakson: 80, toqson: 90, десять: 10, двадцать: 20, тридцать: 30, сорок: 40, пятьдесят: 50, шестьдесят: 60, семьдесят: 70, восемьдесят: 80, девяносто: 90 };
  const HUND = { yuz: 100, сто: 100 };
  function wordsToDigits(text) {
    const toks = String(text || '').toLowerCase().replace(/[ʻ’‘`']/g, '').replace(/[,.;:!?-]+/g, ' ').split(/\s+/).filter(Boolean);
    let out = '', h = -1, t = -1, u = -1, any = false, used = 0;
    const flush = () => { if (h < 0 && t < 0 && u < 0) return; const v = Math.max(0, h) * 100 + Math.max(0, t) + Math.max(0, u); out += String(v); h = t = u = -1; };
    for (const w0 of toks) {
      const w = w0.replace(/(ta|inchi|nchi)$/, '');
      if (/^\+?\d+$/.test(w)) { flush(); out += w.replace('+', ''); used++; continue; }
      if (w in UNIT) { used++; any = true; const n = UNIT[w]; if (n === 0) { flush(); out += '0'; continue; } if (u >= 0) flush(); u = n; continue; }
      if (w in TENS) { used++; any = true; if (t >= 0 || u >= 0) flush(); t = TENS[w]; continue; }
      if (w in HUND) { used++; any = true; if (h >= 0 || t >= 0) flush(); h = u >= 0 ? u : 1; u = -1; continue; }
      flush();
    }
    flush(); return { digits: out, any, used };
  }
  function normNum(d) { d = String(d || '').replace(/[^\d+]/g, ''); const x = d.replace(/^\+/, '');
    if (x.length === 12 && x.startsWith('998')) return '+' + x; if (x.length === 9) return '+998' + x; if (x.length === 13 && x.startsWith('8998')) return '+' + x.slice(1); return d; }
  // matndan raqam ajratish (raqam yoki so'z bilan aytilgan)
  function numberIn(text) { const d = digits(text).replace(/^\+/, ''); if (d.length >= 7) return normNum(d); const w = wordsToDigits(text); return w.digits.length >= 7 ? normNum(w.digits) : ''; }
  window.__jvNum = { wordsToDigits, numberIn, normNum };
  const nameOf = async num => { try { const L = await contacts(); const d = digits(num).slice(-9); const c = d.length >= 7 && L.find(x => digits(x.num).endsWith(d)); return c ? c.name : num; } catch (e) { return num; } };
  const APPMAP = { telegram: 'org.telegram.messenger', 'telegram x': 'org.thunderdog.challegram', instagram: 'com.instagram.android', whatsapp: 'com.whatsapp', youtube: 'com.google.android.youtube', chrome: 'com.android.chrome',
    gmail: 'com.google.android.gm', xarita: 'com.google.android.apps.maps', maps: 'com.google.android.apps.maps', kamera: '', camera: '', imo: 'com.imo.android.imoim', tiktok: 'com.zhiliaoapp.musically', facebook: 'com.facebook.katana' };
  async function apps() { if (APPS) return APPS; const r = await P.apps(); APPS = r.apps || []; return APPS; }
  async function findApp(q) {
    const n = norm(q); const L = await apps(); if (APPMAP[n] && L.some(a => a.pkg === APPMAP[n])) return L.find(a => a.pkg === APPMAP[n]);
    const sc = L.map(a => [a, norm(a.name) === n ? 10 : score(a.name, q) + (norm(a.pkg).includes(n.replace(/ /g, '')) ? 1 : 0)]).filter(x => x[1] >= .72).sort((a, b) => b[1] - a[1]);
    return sc.length ? sc[0][0] : null;
  }
  const pkgOf = async app => { if (!app) return ''; const a = await findApp(app); return a ? a.pkg : (APPMAP[norm(app)] || ''); };
  function needAccess(what) {
    setTimeout(() => window.phoneSetup && window.phoneSetup(), 300);
    return { ok: false, error: `${what} uchun ruxsat kerak. Ekranda «📱 Telefon boshqaruvi» oynasi ochildi — foydalanuvchiga o'sha yerda tegishli tugmani bosishini qisqa ayt.` };
  }
  // ekranni AI uchun ixcham matnga aylantirish
  function screenText(s) {
    if (!s || s.error) return s && s.error === 'no_access' ? null : 'Ekran o\'qilmadi';
    const L = (s.items || []).map(o => {
      const f = []; if (o.edit) f.push('✎yozish'); if (o.click) f.push('bosiladi'); if (o.scroll) f.push('suriladi'); if (o.on != null) f.push(o.on ? '☑' : '☐'); if (o.focus) f.push('fokus');
      return `[${o.i}] ${o.c}${o.t ? ' "' + o.t.replace(/\s+/g, ' ') + '"' : ''}${o.h ? ' (maslahat: ' + o.h + ')' : ''}${f.length ? ' · ' + f.join(',') : ''}`;
    });
    return `Ilova: ${s.app || '?'} (${s.pkg || '?'})${s.blocked ? ' — ⛔ BANK/TO\'LOV ILOVASI: Jarvis bu yerda bosmaydi va yozmaydi' : ''}\n` + (L.length ? L.slice(0, 110).join('\n') : '(elementlar yo\'q)');
  }
  const SENDY = /(yubor|jo['ʻ’]?nat|send|отправ|post|javob ber|reply)/i;
  const PAYY = /(to['ʻ’]?la|to['ʻ’]?lov|pay|оплат|перевод|o['ʻ’]?tkaz|sotib ol|buy|купить|karta|card)/i;
  const DELY = /(o['ʻ’]?chir|delete|удал|tozala|clear)/i;
  let LAST = null; // oxirgi ekran
  async function uiAct(op, a) {
    const st = await P.status(); if (!st.accessibility) return needAccess('Ekrandagi tugmalarni bosish');
    if (op === 'tap') {
      const el = LAST && a.index != null ? (LAST.items || []).find(x => x.i === +a.index) : null; const label = (el && (el.t || el.h)) || a.text || '';
      if (PAYY.test(label)) { const ok = await confirmBox("TO'LOV TUGMASI", `Jarvis «${label}» tugmasini bosmoqchi. Bu pul bilan bog'liq bo'lishi mumkin.`, LAST ? LAST.app : ''); if (!ok) return { ok: false, error: 'Foydalanuvchi rad etdi' }; }
      else if (SENDY.test(label) || DELY.test(label)) { const ok = await aiConfirm(DELY.test(label) ? "O'CHIRISH" : 'YUBORISH', `«${label}» tugmasini bosish (${LAST ? LAST.app : ''})`, label); if (!ok) return { ok: false, error: 'Foydalanuvchi rad etdi' }; }
    }
    const r = await P.act(Object.assign({ op }, a.index != null ? { index: +a.index } : {}, a.text != null ? { text: String(a.text) } : {}, a.x != null ? { x: +a.x, y: +a.y } : {}, op === 'swipe' ? { x1: +a.x1, y1: +a.y1, x2: +a.x2, y2: +a.y2 } : {}, { wait: a.wait || 900 }));
    if (r.error === 'no_access') return needAccess('Ekrandagi tugmalarni bosish');
    if (r.screen) LAST = r.screen;
    return (r.result === 'ok' ? 'Bajarildi.' : 'Natija: ' + r.result) + '\n\nHOZIRGI EKRAN:\n' + screenText(r.screen);
  }
  const fmtT = t => { const d = new Date(t), n = new Date(); const p = x => String(x).padStart(2, '0'); return (d.toDateString() === n.toDateString() ? '' : p(d.getDate()) + '.' + p(d.getMonth() + 1) + ' ') + p(d.getHours()) + ':' + p(d.getMinutes()); };
  let MSGS = [];
  async function messages(a) {
    const r = await P.messages(); let L = []; try { L = JSON.parse(r.json || '[]'); } catch (e) {}
    if (!r.listener) { try { L = L.concat(JSON.parse(r.acc || '[]').map(x => ({ app: x.app, pkg: x.pkg, from: '', text: x.text, at: x.at, canReply: false }))); } catch (e) {} }
    const since = Date.now() - (a.hours || 24) * 3600e3;
    L = L.filter(x => x.at >= since && !/android$|^com\.android\.systemui|launcher|clock|deskclock|music|player|download|vpn/i.test(x.pkg || ''));
    if (a.app) { const q = norm(a.app); L = L.filter(x => norm(x.app).includes(q) || norm(x.pkg).includes(q)); }
    if (a.from) L = L.filter(x => Math.max(score(x.from || '', a.from), score(x.chat || '', a.from)) >= .7);
    if (a.sms) { const s = await P.smsInbox({ limit: 25 }); if (!s.error) for (const m of s.list || []) if (m.at >= since) L.push({ app: 'SMS', pkg: 'sms', from: await nameOf(m.from), num: m.from, text: m.text, at: m.at, canReply: true, sms: true }); }
    L.sort((x, y) => y.at - x.at); MSGS = L.slice(0, a.limit || 40);
    if (!MSGS.length) return r.listener || a.sms ? 'Shu davrda xabar topilmadi.' : needAccess("Xabarlarni o'qish");
    return { note: (r.listener ? '' : "DIQQAT: «Xabarlarni o'qish» ruxsati yoqilmagan — ro'yxat to'liq emas, javob berib bo'lmaydi. ") + "Har birining id raqami bor — javob berish uchun reply(id, text).",
      messages: MSGS.map((m, i) => ({ id: i, ilova: m.app, kimdan: m.from + (m.chat && m.chat !== m.from ? ' (' + m.chat + ')' : ''), vaqt: fmtT(m.at), matn: m.text, javob_mumkin: !!m.canReply })) };
  }

  async function doCall(num) {
    let st = {}; try { st = await P.status(); } catch (e) {}
    if (!st.call) { await P.requestPerms({ list: ['call', 'contacts'] }); for (let i = 0; i < 16; i++) { await new Promise(z => setTimeout(z, 500)); try { st = await P.status(); } catch (e) {} if (st.call) break; } }
    return await P.call({ number: normNum(num) });
  }
  // ism yoki raqam bo'yicha darhol qo'ng'iroq (AI'siz)
  async function quickCall(who, t) {
    try { addMsg('u', t); $('inp').value = ''; } catch (e) {}
    let m; try { m = await findContact(who); } catch (e) { const x = e.message; try { addMsg('j', x); } catch (er) {} say(x); return; }
    const uniq = [...new Map(m.map(c => [digits(c.num).slice(-9), c])).values()];
    if (!uniq.length) { const x = `Ser, «${who}» kontaktlarda topilmadi. Ismini boshqacha ayting yoki raqamini ayting.`; addMsg('j', x); say(x); return; }
    if (uniq.length > 1) { const d = addMsg('j', `«${who}» bo'yicha ${uniq.length} ta kontakt topildi — qaysi biriga qo'ng'iroq qilay?`); say(`${uniq.length} ta kontakt topildi, qaysi biriga qilay?`);
      const g = document.createElement('div'); g.style.cssText = 'display:flex;flex-direction:column;gap:6px;margin-top:8px';
      uniq.slice(0, 6).forEach(c => { const b = document.createElement('button'); b.textContent = '📞 ' + c.name + ' · ' + c.num; b.style.cssText = 'text-align:left;padding:9px 12px;border-radius:10px;border:1px solid rgba(63,210,255,.5);background:rgba(63,210,255,.12);color:#e6faff;font:600 14px system-ui';
        b.onclick = async () => { const r = await doCall(c.num); const x = r.error ? 'Qo\'ng\'iroq bo\'lmadi: ' + r.error : (r.direct ? c.name + 'ga qo\'ng\'iroq qilinmoqda.' : 'Raqam terildi — yashil tugmani bosing.'); addMsg('j', x); }; g.appendChild(b); });
      d.appendChild(g); return; }
    const c = uniq[0];
    if (!(await aiConfirm("QO'NG'IROQ", `${c.name} ga qo'ng'iroq qilinsinmi?`, c.num))) { addMsg('j', 'Bekor qilindi.'); return; }
    const r = await doCall(c.num);
    const x = r.error ? "Qo'ng'iroq qilib bo'lmadi: " + r.error : r.direct ? `${c.name}ga qo'ng'iroq qilyapman.` : `Raqam terildi (${c.num}) — yashil tugmani bosing. To'g'ridan qo'ng'iroq uchun «Telefon qo'ng'iroqlari» ruxsatini bering.`;
    addMsg('j', x); if (!r.direct || r.error) say(x);
  }

  /* ---------- asosiy vosita ---------- */
  const tool = {
    name: 'phone',
    description: "TELEFONNI BOSHQARISH (Android). Foydalanuvchi telefonida istalgan ishni bajar. action:\n" +
      "• torch (on: true/false) — fonar · volume (level 0–100 yoki delta ±, stream: music|ring|alarm) · media (cmd: toggle|play|pause|next|previous) · ringer (mode: normal|vibrate|silent) · brightness (level 0–100)\n" +
      "• alarm (hour, minute, message) — budilnik · timer (seconds, message) · settings (page: wifi|bluetooth|location|display|sound|battery|data|hotspot|airplane|apps)\n" +
      "• open_app (name) — istalgan o'rnatilgan ilovani nomi bilan ochadi · apps — ilovalar ro'yxati\n" +
      "• contacts (query) — kontakt qidirish (ism/familiya, kirill-lotin farqsiz) · call (name yoki number) — qo'ng'iroq · sms (name yoki number, text) — SMS yuborish · call_log — oxirgi qo'ng'iroqlar\n" +
      "• messages (app?, from?, hours?, sms: true — SMS ham) — Telegram/Instagram/WhatsApp/SMS va boshqalarda KIM NIMA YOZGANI; javobda qisqa xulosa qil · reply (id — messages dagi id, text) — xabarga ilovani ochmasdan javob yozish\n" +
      "• share (app: telegram|whatsapp|..., text?, file: true — foydalanuvchi oxirgi biriktirgan faylni yuborish) — ilovaning «kimga yuborish» oynasini ochadi, keyin ekran amallari bilan kerakli suhbatni tanla\n" +
      "• screen — joriy ekrandagi elementlar (raqamlangan) · tap (index yoki text) · type (text, index?) — maydonga yozish · scroll (dir: down|up) · back · home · recents · notifications_panel · quick_settings · lock · screenshot\n" +
      "ISH TARTIBI: (1) xabarga javob kerak bo'lsa avval messages bilan topib, reply ishlat. (2) Telegramda kimgadir YANGI xabar/fayl: share(app:'telegram', text yoki file:true) → natijadagi ekranda qidiruv (🔍/Search) belgisini tap → type bilan ismni yoz → kerakli suhbatni tap → «Yuborish/Send» tugmasini tap. (3) Har bir ekran amalidan keyin qaytgan HOZIRGI EKRAN ro'yxatiga qarab keyingi qadamni tanla; element raqamlari har safar yangilanadi. (4) Kontakt bir nechta chiqsa — foydalanuvchidan qaysi biri ekanini so'ra. (5) Bank va to'lov ilovalarida hech narsa bosma. Ish tugagach natijani bir gapda ayt.",
    inputSchema: { type: 'object', properties: {
      action: { type: 'string', enum: ['torch', 'volume', 'media', 'ringer', 'brightness', 'alarm', 'timer', 'settings', 'open_app', 'apps', 'contacts', 'call', 'sms', 'call_log', 'messages', 'reply', 'share', 'screen', 'tap', 'type', 'scroll', 'back', 'home', 'recents', 'notifications_panel', 'quick_settings', 'lock', 'screenshot', 'status'] },
      on: { type: 'boolean' }, level: { type: 'number' }, delta: { type: 'number' }, stream: { type: 'string' }, cmd: { type: 'string' }, mode: { type: 'string' },
      hour: { type: 'number' }, minute: { type: 'number' }, seconds: { type: 'number' }, message: { type: 'string' }, page: { type: 'string' },
      name: { type: 'string' }, number: { type: 'string' }, query: { type: 'string' }, text: { type: 'string' }, app: { type: 'string' }, from: { type: 'string' }, hours: { type: 'number' }, sms: { type: 'boolean' },
      id: { type: 'number' }, index: { type: 'number' }, dir: { type: 'string' }, file: { type: 'boolean' } }, required: ['action'] },
    execute: async a => {
      const A = a.action;
      switch (A) {
        case 'status': return await P.status();
        case 'torch': { const r = await P.torch(a.on == null ? {} : { on: !!a.on }); return r.error ? r : { ok: true, fonar: r.on ? 'yoqildi' : "o'chirildi" }; }
        case 'volume': return await P.volume({ level: a.level, delta: a.delta, stream: a.stream || 'music' });
        case 'media': return await P.media({ cmd: a.cmd || 'toggle' });
        case 'ringer': return await P.ringer({ mode: a.mode || 'normal' });
        case 'brightness': { const r = await P.brightness({ level: a.level == null ? 60 : a.level }); if (r.error === 'no_write_settings') { await P.openSetting({ which: 'write' }); return { ok: false, error: "Yorqinlikni o'zgartirish uchun ochilgan oynada JARVIS ga «Tizim sozlamalarini o'zgartirish» ruxsatini berish kerak — foydalanuvchiga ayt." }; } return r; }
        case 'alarm': return await P.alarm({ hour: a.hour, minute: a.minute || 0, message: a.message || 'Jarvis' });
        case 'timer': return await P.timer({ seconds: a.seconds || 60, message: a.message || 'Jarvis' });
        case 'settings': return await P.settings({ page: a.page || 'main' });
        case 'apps': return { apps: (await apps()).map(x => x.name).sort().join(', ') };
        case 'open_app': { const ap = await findApp(a.name || a.app || ''); if (!ap) return { ok: false, error: `«${a.name}» nomli ilova topilmadi. apps bilan ro'yxatni ko'r.` }; const r = await P.launch({ pkg: ap.pkg }); return r.error ? r : { ok: true, ochildi: ap.name }; }
        case 'contacts': { const m = await findContact(a.query || a.name || ''); return m.length ? { topildi: m } : { topilmadi: true, maslahat: 'Ismni boshqacha yozib ko\'r (masalan, familiya bilan yoki kirillchada).' }; }
        case 'call': {
          let m = a.number ? [{ name: a.name || a.number, num: numberIn(a.number) || normNum(a.number) }] : await findContact(a.name || a.query || '');
          if (!m.length) return { ok: false, error: `«${a.name}» kontaktlarda topilmadi` };
          const uniq = [...new Map(m.map(c => [digits(c.num).slice(-9), c])).values()];
          if (uniq.length > 1) return { ok: false, tanlash_kerak: uniq.map(c => c.name + ' — ' + c.num), izoh: 'Bir nechta kontakt chiqdi — foydalanuvchidan qaysi biriga qo\'ng\'iroq qilishni so\'ra.' };
          const c = uniq[0]; if (!(await aiConfirm("QO'NG'IROQ", `${c.name} raqamiga qo'ng'iroq qilinsinmi?`, c.num))) return { ok: false, error: 'Foydalanuvchi rad etdi' };
          const r = await doCall(c.num); return r.error ? r : { ok: true, qongiroq: c.name + ' (' + c.num + ')', izoh: r.direct ? 'Qo\'ng\'iroq boshlandi' : 'Raqam terish oynasi ochildi — yashil tugmani bosish kerak (to\'g\'ridan qo\'ng\'iroq uchun ruxsat berilmagan)' };
        }
        case 'sms': {
          if (!a.text) return { ok: false, error: 'text kerak' };
          let m = a.number ? [{ name: a.name || a.number, num: a.number }] : await findContact(a.name || '');
          const uniq = [...new Map(m.map(c => [digits(c.num).slice(-9), c])).values()];
          if (!uniq.length) return { ok: false, error: `«${a.name}» kontaktlarda topilmadi` };
          if (uniq.length > 1) return { ok: false, tanlash_kerak: uniq.map(c => c.name + ' — ' + c.num) };
          const c = uniq[0]; if (!(await aiConfirm('SMS YUBORISH', `${c.name} (${c.num}) ga SMS:`, a.text))) return { ok: false, error: 'Foydalanuvchi rad etdi' };
          const r = await P.sms({ number: c.num, text: a.text }); return r.error ? r : { ok: true, kimga: c.name, holat: r.sent ? 'yuborildi' : 'SMS oynasi ochildi — yuborish tugmasini bosish kerak' };
        }
        case 'call_log': { let r = await P.callLog({ limit: 15 }); if (r.error === 'no_perm_calllog') { await P.requestPerms({ list: ['callLog'] }); return { ok: false, error: 'Qo\'ng\'iroqlar tarixini o\'qish ruxsati so\'raldi — foydalanuvchi ruxsat bergach qayta urin.' }; }
          return r.error ? r : { calls: await Promise.all((r.list || []).map(async c => ({ kim: c.name || await nameOf(c.num), raqam: c.num, turi: c.type, vaqt: fmtT(c.at), davomiyligi_s: c.sec }))) }; }
        case 'messages': return await messages(a);
        case 'reply': {
          if (!a.text) return { ok: false, error: 'text kerak' };
          let m = a.id != null ? MSGS[+a.id] : null;
          if (!m && a.from) { await messages({ from: a.from, hours: 72, sms: true }); m = MSGS.find(x => x.canReply) || MSGS[0]; }
          if (!m) return { ok: false, error: 'Xabar topilmadi — avval messages chaqir' };
          if (!(await aiConfirm('JAVOB YUBORISH', `${m.app}: ${m.from} ga javob`, a.text))) return { ok: false, error: 'Foydalanuvchi rad etdi' };
          if (m.sms) { const num = m.num || (await findContact(m.from))[0]?.num; if (!num) return { ok: false, error: 'Raqam topilmadi' }; const r = await P.sms({ number: num, text: a.text }); return r.error ? r : { ok: true, yuborildi: m.from }; }
          const r = await P.reply({ key: m.key, text: a.text }); return r.error ? { ok: false, error: r.error + ". Muqobil: share yoki open_app + ekran amallari bilan yuborish mumkin." } : { ok: true, yuborildi: m.app + ' · ' + m.from };
        }
        case 'share': {
          const pkg = await pkgOf(a.app || 'telegram'); const o = { pkg };
          if (a.file) { const f = window.__lastFile; if (!f) return { ok: false, error: "Yuboriladigan fayl yo'q — foydalanuvchi avval faylni 📎 orqali biriktirishi kerak." };
            const b = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(f.blob); });
            Object.assign(o, { b64: b, name: f.name, mime: f.blob.type || 'application/octet-stream' }); if (a.text) o.text = a.text; }
          else o.text = a.text || '';
          const r = await P.share(o); if (r.error) return r;
          await new Promise(z => setTimeout(z, 1600));
          const s = await P.screen({}); if (s.error === 'no_access') return { ok: true, izoh: "Yuborish oynasi ochildi. Ekrandagi suhbatni avtomatik tanlash uchun Maxsus imkoniyatlar ruxsati kerak — foydalanuvchi o'zi tanlashi mumkin." };
          LAST = s; return 'Yuborish oynasi ochildi.\n\nHOZIRGI EKRAN:\n' + screenText(s);
        }
        case 'screen': { const s = await P.screen({}); if (s.error === 'no_access') return needAccess('Ekranni o\'qish'); LAST = s; return screenText(s); }
        case 'tap': return await uiAct('tap', a);
        case 'type': return await uiAct('type', { index: a.index, text: a.text || '' });
        case 'scroll': return await uiAct(a.dir === 'up' ? 'scroll_up' : 'scroll_down', a);
        case 'notifications_panel': return await uiAct('notifications', a);
        case 'back': case 'home': case 'recents': case 'quick_settings': case 'lock': case 'screenshot': return await uiAct(A, a);
        default: return { error: 'Noma\'lum amal: ' + A };
      }
    }
  };
  try {
    if (!TOOLS.some(x => x.name === 'phone')) TOOLS.push(tool);
    const _lt = localTools; localTools = function () { const t = _lt.apply(this, arguments); return [tool].concat(t.filter(x => x && x.name !== 'phone')); };
    const pcT = TOOLS.find(x => x.name === 'pc'); if (pcT) { const _ex = pcT.execute; pcT.execute = async a => { if (a && ['call', 'sms', 'open_app'].includes(a.action)) return tool.execute(Object.assign({}, a, a.action === 'call' && !a.number && digits(a.name).length >= 7 ? { number: a.name } : {})); return _ex(a); }; }
    if (typeof HOT_CORE !== 'undefined') { HOT_CORE.unshift('phone'); const i = HOT_CORE.indexOf('pc'); if (i >= 0) HOT_CORE.splice(i, 1); }
  } catch (e) { console.warn('phone tool', e); }

  window.__ph = { P, tool, findContact, contacts, score, norm, digits, normNum, numberIn, nameOf, findApp, pkgOf, apps, screenText, messages, needAccess, say, fmtT, getMsgs: () => MSGS, setLast: s => { LAST = s; } };
  try { useBrowser = function () { return VS.engine === 'browser'; }; } catch (e) {}
  const UZ = (() => { try { return window.__plug_UzTts || (window.__plug_UzTts = CE.registerPlugin('UzTts')); } catch (e) { return null; } })();
  const NN = window.jarvisNative || {};

  /* ---------- biriktirilgan oxirgi faylni eslab qolish (Telegramga yuborish uchun) ---------- */
  try { const _af = addFiles; addFiles = async function (files) { try { const f = [...files].pop(); if (f) window.__lastFile = { name: f.name || 'fayl', blob: f }; } catch (e) {} return _af.apply(this, arguments); }; } catch (e) {}

  /* ---------- tez buyruqlar: AI'siz, bir zumda ---------- */
  const Q = "['ʻ’‘`]?";
  const FAST = [
    [new RegExp('(fonar|chiroq|fanar)\\w*\\s*(ni\\s*)?(yoq|yonsin|yondir)', 'i'), async () => { const r = await P.torch({ on: true }); return r.error ? 'Fonarni yoqib bo\'lmadi: ' + r.error : 'Fonar yoqildi, ser.'; }],
    [new RegExp('(fonar|chiroq|fanar)\\w*\\s*(ni\\s*)?(o' + Q + 'chir|o' + Q + 'chsin|yo' + Q + 'q\\s*qil)', 'i'), async () => { await P.torch({ on: false }); return "Fonar o'chirildi, ser."; }],
    [new RegExp('ovoz\\w*\\s*(ni\\s*)?(balandla|ko' + Q + 'tar|oshir|qattiq)', 'i'), async () => { const r = await P.volume({ delta: 20 }); return 'Ovoz ' + (r.level != null ? r.level + '%' : 'balandlatildi') + ', ser.'; }],
    [new RegExp('ovoz\\w*\\s*(ni\\s*)?(pasayt|past\\s*qil|kamayt)', 'i'), async () => { const r = await P.volume({ delta: -20 }); return 'Ovoz ' + (r.level != null ? r.level + '%' : 'pasaytirildi') + ', ser.'; }],
    [new RegExp('(musiqa|qo' + Q + 'shiq)\\w*\\s*(ni\\s*)?(to' + Q + 'xtat|pauza)', 'i'), async () => { await P.media({ cmd: 'pause' }); return 'Musiqa to\'xtatildi.'; }],
    [new RegExp('(keyingi|boshqa)\\s*(qo' + Q + 'shiq|musiqa|trek)', 'i'), async () => { await P.media({ cmd: 'next' }); return 'Keyingisi.'; }],
    [new RegExp('(jarvis\\w*\\s*)?(ovozing|gapir\\w*)\\s*.*(balandroq|baland\\s*gapir|qattiqroq|ko' + Q + 'tar)', 'i'), async () => { const b = Math.min(3, (window.jvBoost ? jvBoost() : 1.7) + .35); localStorage.setItem('jarvis_vboost', b.toFixed(2)); localStorage.setItem('jarvis_vmin', String(Math.min(100, parseInt(localStorage.getItem('jarvis_vmin') || '80', 10) + 10))); await P.volume({ delta: 15 }); return 'Xo\'p, ser, endi balandroq gapiraman.'; }],
    [new RegExp('(jarvis\\w*\\s*)?(ovozing|gapir\\w*)\\s*.*(pastroq|sekinroq|ohista)', 'i'), async () => { const b = Math.max(.6, (window.jvBoost ? jvBoost() : 1.7) - .35); localStorage.setItem('jarvis_vboost', b.toFixed(2)); return 'Xo\'p, ser, ohistaroq gapiraman.'; }]
  ];
  try {
    const _vc = voiceControl; voiceControl = function (t) {
      const s = String(t || '').replace(/^\s*jarvis[,!\s]*/i, '');
      const CALLW = "(?:telefon|tel|qo['ʻ’‘`]?ng['ʻ’‘`]?iroq|zvon\\w*|позвони\\w*|звони\\w*)";
      let m = s.match(new RegExp('^(.+?)\\s*(?:ga|ka|qa|ge|га|ка)\\s+' + CALLW + '\\s*(?:qil|qilib|qilgin|qiling|qilsang|chal|ur|ber)?\\w*\\s*(?:ber\\w*)?[.!]?$', 'i'))
        || s.match(new RegExp('^' + CALLW + '\\s*(?:qil\\w*|chal\\w*)?\\s+(.+?)(?:ga|ka|qa)?[.!]?$', 'i'))
        || s.match(new RegExp('^(.+?)\\s+(?:raqam\\w*\\s*)?(?:ga\\s+)?(?:ter|chaqir)\\w*[.!]?$', 'i'));
      if (m && m[1] && m[1].length < 80 && !/^(menga|bizga|unga|senga)$/i.test(m[1].trim())) { quickCall(m[1].trim(), t); return true; }
      // "ovozing" tekshiruvi umumiy "ovoz" dan oldin
      const order = [6, 7, 0, 1, 2, 3, 4, 5];
      for (const i of order) { const [re, fn] = FAST[i]; if (re.test(s) && s.length < 70) { try { addMsg('u', t); $('inp').value = ''; } catch (e) {} fn().then(m => { try { addMsg('j', m); } catch (e) {} say(m); }).catch(e => { try { addMsg('j', 'Xato: ' + e.message); } catch (x) {} }); return true; } }
      return _vc.apply(this, arguments);
    };
  } catch (e) { console.warn('phone fast', e); }

  /* ---------- 📱 Telefon boshqaruvi: ruxsatlar oynasi ---------- */
  window.phoneSetup = async function () {
    let w = $('phSet');
    if (!w) {
      w = document.createElement('div'); w.id = 'phSet';
      w.innerHTML = `<style>
#phSet{position:fixed;inset:0;z-index:9500;background:rgba(2,8,16,.72);backdrop-filter:blur(4px);display:flex;align-items:flex-end;justify-content:center}
#phSet .ps{width:100%;max-width:560px;max-height:92vh;overflow:auto;background:linear-gradient(170deg,#0a2236,#04101c);border:1px solid rgba(139,233,255,.25);border-radius:20px 20px 0 0;padding:16px 16px calc(18px + env(safe-area-inset-bottom));color:#dff6ff;font-family:system-ui,sans-serif}
#phSet h3{margin:0 0 4px;font-size:17px;letter-spacing:.5px}#phSet p.s{margin:0 0 12px;color:#8fb8cc;font-size:13px;line-height:1.4}
#phSet .r{display:flex;align-items:center;gap:10px;padding:11px 12px;border:1px solid rgba(139,233,255,.14);border-radius:14px;margin-bottom:8px;background:rgba(255,255,255,.03)}
#phSet .r b{display:block;font-size:14px}#phSet .r small b{display:inline;font-size:inherit}#phSet .r small{display:block;color:#86aabd;font-size:12px;line-height:1.35;margin-top:2px}#phSet .r .t{flex:1;min-width:0}
#phSet .r i{font-style:normal;font-size:20px;width:26px;text-align:center}#phSet .ok{color:#46d39a;font-weight:700;font-size:13px;white-space:nowrap}
#phSet button{background:linear-gradient(90deg,rgba(63,210,255,.32),rgba(169,139,255,.32));border:1px solid #3fd2ff;color:#fff;border-radius:10px;padding:8px 12px;font-weight:600;font-size:13px;white-space:nowrap}
#phSet button.g{background:rgba(255,255,255,.05);border-color:rgba(139,233,255,.3)}#phSet .w{font-size:12px;color:#ffcf6a;line-height:1.4;margin:2px 0 10px;padding:8px 10px;border:1px solid rgba(255,207,106,.3);border-radius:10px;background:rgba(255,207,106,.06)}
#phSet input[type=range]{width:100%;accent-color:#3fd2ff}#phSet .ex{font-size:12.5px;color:#a9cfe0;line-height:1.55;margin-top:6px}
</style><div class="ps"><h3>📱 Telefon boshqaruvi</h3><p class="s">Jarvis telefoningizni ovozli buyruq bilan boshqarishi uchun quyidagi ruxsatlarni bir marta yoqing.</p><div id="phRows"></div>
<div class="r" style="display:block"><b>🗣 Jarvis ovozi</b>
<small>Jarvis faqat <b>Madina</b> yoki <b>Sardor</b> ovozida, adabiy talaffuz bilan gapiradi (Microsoft, rasmiy Azure Speech — bepul tarif: oyiga 500 ming belgi). Telefonda bu ovoz uchun bir marta bepul kalit kiritiladi. Kalit bo'lmasa vaqtincha <b>RHVoice</b> (o'zbekcha, internetsiz).</small>
<div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0" id="phSrc"><button class="g" data-src="auto">Avto</button><button class="g" data-src="azure">Microsoft</button><button class="g" data-src="local">Telefon (RHVoice)</button></div>
<div style="display:flex;gap:6px;margin-bottom:6px"><button class="g" data-vv="uz-UZ-MadinaNeural">👩 Madina</button><button class="g" data-vv="uz-UZ-SardorNeural">👨 Sardor</button></div>
<input id="phAzKey" type="password" placeholder="Azure Speech kaliti (KEY 1)" style="width:100%;box-sizing:border-box;padding:9px 10px;border-radius:10px;border:1px solid rgba(139,233,255,.3);background:rgba(0,0,0,.3);color:#fff;margin-bottom:6px">
<input id="phAzReg" placeholder="Mintaqa (Region), masalan: westeurope" style="width:100%;box-sizing:border-box;padding:9px 10px;border-radius:10px;border:1px solid rgba(139,233,255,.3);background:rgba(0,0,0,.3);color:#fff;margin-bottom:6px">
<div style="display:flex;gap:6px;flex-wrap:wrap"><button data-ps="azsave">Saqlash va sinash</button><button class="g" data-ps="azhelp">Kalitni qanday olaman?</button></div>
<small id="phAzSt" style="margin-top:6px"></small>
<div id="phAzHelp" hidden style="font-size:12.5px;line-height:1.5;color:#cfe9f5;margin-top:8px">1) <b>portal.azure.com</b> ga kiring (Microsoft hisobi).<br>2) Qidiruvda <b>«Speech services»</b> → <b>Create</b>. Pricing tier: <b>Free F0</b>, Region: masalan <b>West Europe</b>.<br>3) Yaratilgach <b>«Keys and Endpoint»</b> bo'limidan <b>KEY 1</b> va <b>Location/Region</b> ni nusxalab, shu yerga qo'ying.</div>
<div class="r" style="margin-top:10px;background:none"><i>📱</i><div class="t"><b>RHVoice (telefon ovozi)</b><small id="phRhSt">tekshirilmoqda…</small></div><button class="g" data-ps="rh">O'rnatish</button></div>
<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="g" data-ps="rhopen">RHVoice'da o'zbek ovozini yuklash</button><button class="g" data-ps="rhre">Qayta tekshirish</button><button class="g" data-ps="vtest">🔊 Sinab ko'rish</button></div></div>
<div class="r" style="display:block"><b>🎙 Gapimni tanish</b><small>«Aniq» — gapingizni Gemini taniydi (o'zbekchani, q/sh/gʻ va ismlarni ancha to'g'ri yozadi, ~1 soniya). «Tez» — telefonning o'zi (darhol, lekin xatoliroq). Tahrirlovchi tanilgan matnni sof adabiy o'zbek tiliga to'g'rilaydi.</small>
<div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0" id="phStt"><button class="g" data-stt="aniq">🎯 Aniq (Gemini)</button><button class="g" data-stt="tez">⚡ Tez (telefon)</button><button class="g" data-fix="1">✎ Tahrirlovchi</button></div><div style="display:flex;gap:6px;flex-wrap:wrap;margin:0 0 6px;align-items:center" id="phSil"><small style="flex:1 1 100%">⏱ Tinglash sabri — gap orasidagi pauzada qancha kutsin:</small><button class="g" data-sil="900">⚡ Tez</button><button class="g" data-sil="0">🤖 Avto</button><button class="g" data-sil="2000">🧘 Sabrli</button></div><small id="phSttSt"></small></div>
<div class="r" style="display:block"><b>🔊 Jarvis ovozi kuchi: <span id="phVb"></span></b><input type="range" id="phBoost" min="60" max="300" step="10">
<small>Gapirganda telefon ovozi kamida <span id="phVm"></span>% gacha ko'tariladi</small><input type="range" id="phVmin" min="0" max="100" step="5"></div>
<div class="ex"><b>Misollar:</b> «Fonarni yoq» · «Akmal Karimovga qo'ng'iroq qil» · «Telegramda kim nima yozdi?» · «Dilshodga "5 daqiqada chiqaman" deb javob yoz» · «Telegramda Anvarga shu faylni tashla» · «Ertaga 6:30 ga budilnik qo'y» · «Ovozni balandlat» · «Instagramni och»</div>
<div style="display:flex;justify-content:flex-end;margin-top:12px"><button class="g" id="phClose">Yopish</button></div></div>`;
      document.body.appendChild(w);
      w.addEventListener('click', async e => {
        if (e.target === w || e.target.id === 'phClose') { w.style.display = 'none'; return; }
        const b = e.target.closest('[data-ps],[data-stt],[data-fix],[data-src],[data-vv],[data-sil]'); if (!b) return; const k = b.dataset.ps || '';
        if (b.dataset.busy) return; b.dataset.busy = '1'; b.style.opacity = '.55'; try { await Promise.race([psAct(k, b, e), new Promise(r => setTimeout(r, 8000))]); } catch (er) { toast('⚠ ' + (er && er.message || er), 'SOZLAMA'); } finally { delete b.dataset.busy; b.style.opacity = ''; }
      });
      async function psAct(k, b, e) {
        if (k === 'acc') { const r = await P.openSetting({ which: 'accDetail' }); if (r && r.error) throw new Error(r.error); toast("Ochilgan ro'yxatdan «JARVIS»ni toping va yoqing (Honor: «Yuklab olingan ilovalar» bo'limida). «Cheklangan sozlama» chiqsa — pastdagi sariq yo'riqnomani bajaring.", 'RUXSAT'); }
        if (k === 'files' && FP) await FP.requestAll();
        if (k === 'hc' && HP) { const h = await HP.status().catch(() => ({})); if (!h.available) await HP.open(); else { await HP.request(); setTimeout(fill, 800); } }
        if (k === 'wmic' && WP) { await WP.start().catch(() => {}); setTimeout(fill, 1500); }
        if (k === 'fs' && WP) await WP.askFullScreen();
        if (k === 'wakeall' && WP) await wakeAll();
        if (k === 'noconf') { localStorage.setItem('jarvis_msg_noconfirm', localStorage.getItem('jarvis_msg_noconfirm') === '1' ? '0' : '1'); fill(); }
        if (k === 'ov' && WP) await WP.askOverlay(); if (k === 'bat' && WP) await WP.askBattery(); if (k === 'auto' && WP) await WP.askAutostart();
        if (k === 'app') await P.openSetting({ which: 'app' });
        if (k === 'ntf') await P.openSetting({ which: 'notifications' });
        if (k === 'perm') { await P.requestPerms({ list: ['contacts', 'call', 'sms', 'readSms', 'callLog'] }); setTimeout(fill, 2500); }
        if (k === 'azhelp') { const h = $('phAzHelp'); h.hidden = !h.hidden; }
        if (k === 'azsave') { const key = $('phAzKey').value.trim(), reg = $('phAzReg').value.trim();
          if (NN.azureCfg) await NN.azureCfg(Object.assign({}, key ? { key } : {}, reg ? { region: reg } : {}));
          $('phAzKey').value = ''; $('phAzSt').textContent = '⏳ sinanmoqda…';
          const r = NN.azureTts ? await NN.azureTts({ text: 'Assalomu alaykum, ser. Men Jarvisman.' }) : { error: 'yo\'q' };
          $('phAzSt').textContent = r.mp3 ? '✓ Microsoft ovozi ishlayapti' : '✕ ' + (r.error === 'no_key' ? 'Kalit kiritilmagan' : r.error);
          if (r.mp3) { localStorage.setItem('jarvis_tts_src', 'azure'); markSrc(); try { speak('Assalomu alaykum, ser. Men Jarvisman. Endi shu ovozda gaplashaman.', { force: true }); } catch (e) {} } }
        if (k === 'rh') await rhInstall();
        if (k === 'rhopen' && UZ) { const st = await UZ.status().catch(() => ({})); if (st && st.rhvoice) await UZ.open({ which: 'rhvoice' }); else await rhInstall(); }
        if (k === 'rhre') await rhCheck(true);
        if (k === 'vtest') { try { speak("Assalomu alaykum, ser. Bugun ob'yektga soat to'qqizda boramiz. Hujjatlar tayyor, o'lchov natijalari jadvalga kiritildi.", { force: true }); } catch (e) {} }
        const sl = e.target.closest('[data-sil]'); if (sl) { if (sl.dataset.sil === '0') localStorage.removeItem('jarvis_sil'); else localStorage.setItem('jarvis_sil', sl.dataset.sil); markSrc(); toast(sl.textContent.trim() + ' tinglash tanlandi', 'OVOZ'); }
        const sx = e.target.closest('[data-stt]'); if (sx) { localStorage.setItem('jarvis_stt_mode', sx.dataset.stt); markSrc(); }
        if (e.target.closest('[data-fix]')) { localStorage.setItem('jarvis_stt_fix', localStorage.getItem('jarvis_stt_fix') === '0' ? '1' : '0'); markSrc(); }
        const sv = e.target.closest('[data-src]'); if (sv) { localStorage.setItem('jarvis_tts_src', sv.dataset.src); markSrc(); }
        const vv = e.target.closest('[data-vv]'); if (vv && NN.azureCfg) { await NN.azureCfg({ voice: vv.dataset.vv }); markSrc(); try { speak(vv.dataset.vv.includes('Sardor') ? 'Men Sardorman.' : 'Men Madinaman.', { force: true }); } catch (e) {} }
      }
      const vb = $('phBoost'), vm = $('phVmin');
      vb.oninput = () => { localStorage.setItem('jarvis_vboost', (vb.value / 100).toFixed(2)); $('phVb').textContent = vb.value + '%'; };
      vb.onchange = () => { try { speak('Ovoz kuchi shu darajada, ser.', { force: true }); } catch (e) {} };
      vm.oninput = () => { localStorage.setItem('jarvis_vmin', vm.value); $('phVm').textContent = vm.value; };
      document.addEventListener('visibilitychange', () => { if (!document.hidden && w.style.display !== 'none') fill(); });
    }
    w.style.display = 'flex';
    const vb = Math.round((window.jvBoost ? jvBoost() : 1.7) * 100), vm = parseInt(localStorage.getItem('jarvis_vmin') || '80', 10);
    $('phBoost').value = vb; $('phVb').textContent = vb + '%'; $('phVmin').value = vm; $('phVm').textContent = vm;
    await fill(); markSrc(); rhCheck(false);
    async function markSrc() { if (localStorage.getItem('jarvis_tts_src') === 'gemini') localStorage.setItem('jarvis_tts_src', 'auto');
      const sm = window.jvSttMode ? jvSttMode() : 'tez', fx = localStorage.getItem('jarvis_stt_fix') !== '0';
      document.querySelectorAll('#phStt [data-stt]').forEach(b => b.className = b.dataset.stt === sm ? '' : 'g'); const sil = localStorage.getItem('jarvis_sil') || '0'; document.querySelectorAll('#phSil [data-sil]').forEach(b => b.className = b.dataset.sil === sil ? '' : 'g'); const fb = document.querySelector('#phStt [data-fix]'); if (fb) { fb.className = fx ? '' : 'g'; fb.textContent = '✎ Tahrirlovchi: ' + (fx ? 'yoqiq' : "o'chiq"); }
      const ss = $('phSttSt'); if (ss) ss.textContent = sm === 'aniq' && !window.__gemOk ? "⚠ «Aniq» uchun ⚙ Modellar oynasida bepul Gemini kaliti kerak — hozircha telefonning o'zi ishlatiladi." : '';
      const cur = localStorage.getItem('jarvis_tts_src') || 'auto'; document.querySelectorAll('#phSrc [data-src]').forEach(b => b.className = b.dataset.src === cur ? '' : 'g');
      let az = {}; try { az = NN.azureCfg ? await NN.azureCfg() : {}; } catch (e) {}
      document.querySelectorAll('#phSet [data-vv]').forEach(b => b.className = b.dataset.vv === az.voice ? '' : 'g');
      if (az.region) $('phAzReg').placeholder = 'Mintaqa: ' + az.region; $('phAzKey').placeholder = az.has ? 'Kalit saqlangan ' + az.keyTail + ' (almashtirish uchun yangisini yozing)' : 'Azure Speech kaliti (KEY 1)';
      if (az.has && !$('phAzSt').textContent) $('phAzSt').textContent = '✓ Microsoft kaliti saqlangan'; }
    const RH_APK = 'https://f-droid.org/repo/com.github.olga_yakovleva.rhvoice.android_118050.apk';
    async function rhInstall() { const st = $('phRhSt'); if (!UZ) { toast('Faqat telefon ilovasida', 'OVOZ'); return; }
      if (!UZ.installApk) { await UZ.open({ which: 'store' }); return; }
      if (!rhInstall.l) { rhInstall.l = 1; UZ.addListener('dl', d => { if (d.name && d.name !== 'RHVoice.apk') return; const s2 = $('phRhSt'); if (!s2) return;
          s2.textContent = d.error ? '✕ ' + d.error + ' — «O\'rnatish»ni qayta bosing' : d.done ? '✓ Yuklandi — ochilgan oynada «O\'rnatish»ni bosing, so\'ng RHVoice ichida O\'zbek ovozini yuklang' : '⏳ Yuklanmoqda: ' + (d.p >= 0 ? d.p + '%' : (d.mb || 0) + ' MB');
          if (d.done) setTimeout(() => rhCheck(true), 20000); }); }
      st.textContent = '⏳ Yuklash boshlandi (bildirishnomada ham ko\'rinadi)…'; toast('RHVoice yuklanmoqda — tugagach o\'rnatish oynasi o\'zi ochiladi', 'OVOZ');
      const r = await UZ.installApk({ url: RH_APK, name: 'RHVoice.apk', title: "RHVoice — o'zbek ovozi" }); if (r && r.error) { st.textContent = '✕ ' + r.error; await UZ.open({ which: 'store' }); } }
    async function rhCheck(reload) { if (!UZ) { $('phRhSt').textContent = 'Faqat telefon ilovasida'; return; }
      let st = null; try { st = reload && window.jvUzStatus ? await window.jvUzStatus() : await UZ.status(); } catch (e) {}
      $('phRhSt').innerHTML = !st ? 'tekshirib bo\'lmadi' : st.uz ? '✓ O\'zbekcha ovoz tayyor (' + (st.voices && st.voices.length ? st.voices.join(', ') : 'uz') + ')' : st.rhvoice ? (st.uzNeedsData ? 'RHVoice o\'rnatilgan — ichidan <b>O\'zbek</b> ovozini yuklab oling' : 'RHVoice o\'rnatilgan, lekin o\'zbek ovozi yo\'q — RHVoice\'ni ochib o\'zbek ovozini yuklang') : 'O\'rnatilmagan'; }
    // ruxsatlarni navbat bilan: har bir sozlama oynasidan qaytgach keyingisiga o'tamiz
    const back = () => new Promise(r => { let t; const f = () => { if (!document.hidden) { document.removeEventListener('visibilitychange', f); clearTimeout(t); setTimeout(r, 600); } }; setTimeout(() => document.addEventListener('visibilitychange', f), 400); t = setTimeout(() => { document.removeEventListener('visibilitychange', f); r(); }, 90000); });
    async function wakeAll() {
      const st0 = await WP.status().catch(() => ({}));
      try { localStorage.setItem('jn_wake_auto', '1'); } catch (e) {}
      if (!st0.running || !st0.mic || !st0.notif) { await WP.start().catch(() => {}); await new Promise(r => setTimeout(r, 1500)); }
      const steps = [['overlay', 'askOverlay', "«Boshqa ilovalar ustida ko'rsatish» — JARVIS ni yoqing"], ['battery', 'askBattery', '«Ruxsat berish» ni bosing'], ['fullscreen', 'askFullScreen', "«To'liq ekranli bildirishnomalar» — yoqing"]];
      for (const [key, fn, hint] of steps) { const st = await WP.status().catch(() => ({})); if (st[key]) continue; toast('🌙 ' + hint + ', so\'ng orqaga qayting'); say(hint.replace(/[«»]/g, '')); await WP[fn]().catch(() => {}); await back(); }
      toast('⚙ Avtoishga tushish: JARVIS → «Qo\'lda boshqarish» → uchala tugmani yoqing, so\'ng qayting'); await WP.askAutostart().catch(() => {}); await back();
      const st = await WP.status().catch(() => ({})); await fill();
      const ok = st.running && st.mic && st.overlay && st.battery && st.fullscreen;
      const m = ok ? "Tayyor, ser. Endi telefon qulfda yoki ekran o'chiq bo'lsa ham «Jarvis» deb buyruq bering." : "Ba'zi ruxsatlar hali yoqilmagan — qizil qatorlardagi tugmalarni bosing.";
      try { addMsg('j', (ok ? '🌙 ' : '⚠ ') + m); } catch (e) {} say(m.replace(/[«»]/g, ''));
    }
    async function fill() {
      let st = {}, fs = null, hc = null, wk = null;
      try { st = await P.status(); } catch (e) {}
      try { fs = FP ? await FP.status() : null; } catch (e) {}
      try { hc = HP ? await HP.status() : null; } catch (e) {}
      try { wk = WP ? await WP.status() : null; } catch (e) {}
      const row = (ic, t, d, on, btn) => `<div class="r"><i>${ic}</i><div class="t"><b>${t}</b><small>${d}</small></div>${on ? '<span class="ok">✓ yoqilgan</span>' : btn}</div>`;
      const restr = !st.accessibility || !st.notifications;
      const accTxt = st.accEnabled && !st.accessibility ? "Sozlamada yoqilgan, lekin xizmat ishlamayapti — o'chirib, qaytadan yoqing." : "Tugmalarni bosish, matn yozish, Telegram, Instagram va boshqa ilovalar ichida ishlash.";
      const ntfTxt = st.notifications && !st.notifBound ? "Ruxsat bor, lekin ulanmagan — o'chirib qayta yoqing yoki telefonni qayta ishga tushiring." : "Telegram, Instagram, WhatsApp, Facebook, WeChat, X, TikTok, Gmail, SMS — kim nima yozgani va javob berish.";
      $('phRows').innerHTML =
        row('🖐', 'Ekranni boshqarish', accTxt, st.accessibility, '<button data-ps="acc">Yoqish</button>') +
        row('💬', "Barcha xabarlarni o'qish", ntfTxt, st.notifications && st.notifBound !== false, '<button data-ps="ntf">Yoqish</button>') +
        (restr ? `<div class="w"><b>⚠ «Cheklangan sozlama» chiqsa (Android 13+):</b><br>1) Avval <b>Yoqish</b>ni bosing — tugma kulrang yoki «ruxsat berilmagan» oynasi chiqadi, uni yoping.<br>2) <b>Sozlamalar → Ilovalar → Ilovalar → JARVIS</b> (yoki pastdagi tugma) → o'ng yuqoridagi <b>⋮</b> → <b>«Cheklangan sozlamalarga ruxsat berish»</b> («Allow restricted settings» / «Разрешить ограниченные настройки») → barmoq izi/PIN. ⋮ ko'rinmasa — avval 1-qadamni bajaring, u faqat shundan keyin chiqadi.<br>3) Qaytib <b>Yoqish</b>ni bosing — endi yoqiladi.<div style="margin-top:6px"><button class="g" data-ps="app" style="padding:5px 10px">Ilova ma'lumotlari</button></div></div>` : '') +
        row('👥', "Kontaktlar, qo'ng'iroq, SMS", "Ism yoki raqamning oxirgi raqamlari bo'yicha topish, qo'ng'iroq, SMS yuborish va o'qish, qo'ng'iroqlar tarixi.", st.contacts && st.call && st.sms && st.readSms && st.callLog, '<button data-ps="perm">Ruxsat berish</button>') +
        `<div class="r"><i>✉️</i><div class="t"><b>Xabar yuborishdan oldin tasdiqlash</b><small>${localStorage.getItem('jarvis_msg_noconfirm') === '1' ? "O'CHIQ — Jarvis aytganingizni so'ramasdan darhol yuboradi (ovoz noto'g'ri eshitilsa, xato odamga ketishi mumkin)." : "YOQIQ — yuborishdan oldin matn va kimga ekanligi ko'rsatiladi, «ha» desangiz kifoya."}</small></div><button class="g" data-ps="noconf">${localStorage.getItem('jarvis_msg_noconfirm') === '1' ? 'Yoqish' : "O'chirish"}</button></div>` +
        (FP ? row('📁', 'Hujjatlar va xotira', "Telefondagi hujjat, rasm, video fayllarni ko'rish, ishlatilmaganlarini topish va siz tasdiqlagach o'chirish.", fs && fs.allFiles, '<button data-ps="files">Ruxsat berish</button>') : '') +
        (HP ? row('❤️', 'Health Connect (soat, bilakuzuk)', hc && !hc.available ? "Health Connect o'rnatilmagan — o'rnating, so'ng Huawei Health / dFit / G Band ilovasida «Health Connect bilan ulashish»ni yoqing." : "Qadam, puls, uyqu, SpO₂, bosim — Huawei Health, dFit, G Band ma'lumotlari to'g'ridan Jarvisga.", hc && hc.available && hc.granted && hc.granted.length >= 4, `<button data-ps="hc">${hc && !hc.available ? "O'rnatish" : 'Ulash'}</button>`) : '') +
        (wk ? `<div class="r" style="display:block;border-color:rgba(63,210,255,.45);background:rgba(63,210,255,.07)"><b>🌙 Qulfda va ekran o'chiq bo'lsa ham «Jarvis»</b><small>${wk.running ? (wk.ready ? '🟢 Tinglayapti' : '⏳ ovoz modeli tayyorlanmoqda') : '🔴 O\'chiq'}${wk.heard ? ' · oxirgi: ' + wk.heard : ''}. Bitta tugma — barcha ruxsatlar navbat bilan so'raladi, har biridan keyin shu yerga qayting.</small><div style="margin-top:8px"><button data-ps="wakeall">✨ Hammasini ketma-ket sozlash</button></div></div>` +
              row('🎙', 'Mikrofon va bildirishnoma', 'Fonda «Jarvis» so\'zini eshitish uchun.', wk.mic && wk.notif, '<button data-ps="wmic">Ruxsat</button>') +
              row('🔒', 'Qulflangan ekranda ochilish', 'Ekran o\'chiq/qulfda «Jarvis» deganda javob va tasdiq oynasi ko\'rinsin.', wk.fullscreen, '<button data-ps="fs">Ruxsat</button>') +
              `<div class="w">Honor / Huawei'da qo'shimcha: <b>Ilova ma'lumotlari → Ruxsatlar → Qo'shimcha ruxsatlar</b> → <b>«Qulflangan ekranda ko'rsatish»</b> va <b>«Fonda qalqib chiquvchi oynalar»</b>ni yoqing. <button class="g" data-ps="app" style="margin-left:6px;padding:4px 9px">Ochish</button></div>` +
              row('🌙', 'Ilova yopiq bo\'lsa ham «Jarvis»', "Boshqa ilovalar ustida ochilish — «Jarvis» deganda tasdiqlash oynasi ko'rinishi uchun.", wk.overlay, '<button data-ps="ov">Ruxsat</button>') +
              row('🔋', 'Batareya cheklovisiz', 'Telefon Jarvisni fonda uxlatib qo\'ymasligi uchun.', wk.battery, '<button data-ps="bat">Ruxsat</button>') +
              `<div class="r"><i>⚙</i><div class="t"><b>Avtomatik ishga tushish (Honor / Huawei)</b><small>«Ilovani ishga tushirish» → JARVIS → <b>Qo'lda boshqarish</b>: avtoishga tushish, ikkilamchi ishga tushish, fonda ishlash — uchalasini yoqing.</small></div><button class="g" data-ps="auto">Ochish</button></div>` : '');
    }
  };
  // ilova ochilganda: hali sozlanmagan bo'lsa, bir marta eslatamiz
  setTimeout(async () => { try { if (localStorage.getItem('jarvis_phone_intro')) return; const st = await P.status(); if (!st.accessibility || !st.notifications) { localStorage.setItem('jarvis_phone_intro', '1'); addMsg('j', "📱 **Yangi imkoniyat: telefonni boshqarish.** Endi «Fonarni yoq», «Akmalga qo'ng'iroq qil», «Telegramda kim nima yozdi?», «Dilshodga javob yoz» deyishingiz mumkin. Buning uchun bir marta ruxsatlarni yoqing — **Ilovalar → 📱 Telefon boshqaruvi**."); } } catch (e) {} }, 6000);

  /* ---- Tasdiqlash: ilova fonda bo'lsa oldinga chiqadi, "ha / yo'q"ni ovoz bilan qabul qiladi ---- */
  try {
    const _cb = window.confirmBox;
    if (P && typeof _cb === 'function') {
      const YES = /^(ha+|xa+|ha\s|albatta|tasdiq|yubor|jo'nat|mayli|xo'p|ok|okey|bajar|qil|да|ага|конечно|yes)/i;
      const NO = /(yo'?q|yoq|kerak\s*emas|bekor|to'xta|qo'y|нет|не надо|отмена|^no\b)/i;
      window.confirmBox = function (title, desc, payload) {
        if (document.hidden || window.__bgCmd) { try { P.front(); } catch (e) {} }
        const pr = _cb(title, desc, payload);
        const wOn = (() => { try { return typeof W !== 'undefined' && W.on; } catch (e) { return false; } })();
        if (!wOn && P.listenOnce) (async () => {
          const on = () => { const m = document.getElementById('modal'); return m && m.classList.contains('on'); };
          await new Promise(r => setTimeout(r, 700));
          for (let w = 0; w < 40 && on() && typeof S !== 'undefined' && S.mode === 'speaking'; w++) await new Promise(r => setTimeout(r, 250));
          for (let k = 0; k < 2 && on(); k++) {
            let t = ''; try { const r = await P.listenOnce({ timeout: 7000 }); t = String((r && r.text) || '').trim(); } catch (e) {}
            if (!on()) return; if (!t) continue;
            if (NO.test(t)) { closeModal(false); return; }
            if (YES.test(t)) { closeModal(true); return; }
          }
        })();
        return pr;
      };
    }
  } catch (e) {}
})();
