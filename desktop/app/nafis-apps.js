/* ============ JARVIS · MENING DASTURLARIM ============
   Murodjon bilan yaratilgan dasturlarning yengil, oflayn ishlaydigan Jarvis ichidagi versiyalari:
   O'QI · Kitob savol-javob (kutubxona) · Dalolatnoma · Qurilish hajmlari · Zukko (til) · RejaLab (tajriba rejasi).
   Hammasi bitta oynada, kerak bo'lganda chiziladi — ilova og'irlashmaydi. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LS = { g: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v) } catch (e) { return d } }, s: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
  const say = t => { try { speak(String(t).replace(/\*\*/g, ''), { force: true }) } catch (e) { } };
  const toast = (t, h) => { try { showToast(t, h || 'DASTURLAR') } catch (e) { } };
  const num = v => { const n = parseFloat(String(v == null ? '' : v).replace(/\s/g, '').replace(',', '.')); return isFinite(n) ? n : 0 };
  const f2 = (n, d = 2) => (Math.round(n * 10 ** d) / 10 ** d).toLocaleString('ru-RU', { maximumFractionDigits: d });
  const ai = async (prompt, tier) => { if (typeof sample !== 'function' || !sample) throw new Error("AI ulanmagan"); const r = await sample(prompt, { cache: false, modelTier: tier || 'default', tools: [] }); return String(r && r.text || '').trim() };
  const save = async (blob, name) => { try { if (typeof saveBlob === 'function') return await saveBlob(blob, name) } catch (e) { } const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove() };
  const copy = async t => { try { await navigator.clipboard.writeText(t); toast('Nusxa olindi') } catch (e) { toast('Nusxa olib bo\'lmadi') } };

  /* lotin ⇄ kirill moslashtirish (qidiruv uchun) */
  const CY = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 's', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: 'o', қ: 'q', ғ: 'g', ҳ: 'h' };
  const norm = s => String(s || '').toLowerCase().replace(/[а-яёўқғҳ]/g, c => CY[c] != null ? CY[c] : c).replace(/[ʻʼ‘’`'´]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const stem = w => w.length > 6 ? w.slice(0, w.length - 3) : w.length > 4 ? w.slice(0, w.length - 2) : w;
  const STOP = new Set('va bilan uchun bu u ham bir edi emas deb qanday nima qaysi kim qachon nega necha qayerda the and of to in is a an what how why'.split(' '));

  /* ---------------- IndexedDB (kitoblar) ---------------- */
  const DB = { db: null, async open() { if (this.db) return this.db; this.db = await new Promise((res, rej) => { const r = indexedDB.open('jarvis_apps', 1); r.onupgradeneeded = () => r.result.createObjectStore('books', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error) }); return this.db },
    async all() { const d = await this.open(); return new Promise(res => { const q = d.transaction('books').objectStore('books').getAll(); q.onsuccess = () => res(q.result || []); q.onerror = () => res([]) }) },
    async put(b) { const d = await this.open(); return new Promise(res => { const t = d.transaction('books', 'readwrite'); t.objectStore('books').put(b); t.oncomplete = () => res(true) }) },
    async del(id) { const d = await this.open(); return new Promise(res => { const t = d.transaction('books', 'readwrite'); t.objectStore('books').delete(id); t.oncomplete = () => res(true) }) } };

  /* ================= UI qobig'i ================= */
  const APPS = [
    ['oqi', '📖', "O'QI", "PDF, Word, PPT faylni asl ko'rinishida ovoz chiqarib o'qish"],
    ['kitob', '📚', 'Kitob savol-javob', "Kitob yuklang — savolga kitob ichidan javob (kutubxona)"],
    ['dalo', '📝', 'Dalolatnoma', "Nazorat-o'lchov dalolatnomasini qisqa ma'lumotdan tuzish"],
    ['qur', '🏗', 'Qurilish hajmlari', "Xonama-xona maydon, hajm va qo'shimcha ishlar"],
    ['zukko', '🦉', 'Zukko', "7 tilda so'z va iboralar: kartochka, test, talaffuz"],
    ['reja', '🧪', 'RejaLab', "Tajriba rejasi (2ᵏ) va statistika: o'rtacha, CV, ishonch oralig'i"]];
  let CUR = null;
  function css() { if ($('apCss')) return; const s = document.createElement('style'); s.id = 'apCss'; s.textContent = `
#nfAp .apBody{flex:1;min-height:0;overflow:auto;padding:10px 16px 20px}
#nfAp .apGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}
#nfAp .apCard{display:flex;gap:12px;align-items:center;text-align:left;padding:14px;border-radius:16px;border:1px solid rgba(139,233,255,.18);background:linear-gradient(160deg,rgba(14,44,70,.7),rgba(4,14,26,.85));color:#fff;cursor:pointer}
#nfAp .apCard:hover{border-color:#3fd2ff}#nfAp .apCard i{font-style:normal;font-size:32px}#nfAp .apCard b{display:block;font:700 16px Rajdhani,sans-serif}#nfAp .apCard small{color:#8fb8cc;font:500 12.5px/1.3 Rajdhani,sans-serif}
#nfAp .sec{margin:0 0 12px;padding:12px;border-radius:14px;border:1px solid rgba(139,233,255,.14);background:rgba(4,16,28,.6)}
#nfAp h4{margin:0 0 8px;font:700 13px Rajdhani,sans-serif;letter-spacing:1.5px;color:#7fc6dc;text-transform:uppercase}
#nfAp input,#nfAp textarea,#nfAp select{background:rgba(255,255,255,.05);border:1px solid rgba(139,233,255,.22);color:#eafcff;border-radius:10px;padding:7px 9px;font:500 14px Rajdhani,sans-serif;outline:none;min-width:0}
#nfAp textarea{width:100%;resize:vertical}#nfAp .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 8px}#nfAp .row>*{flex:1 1 140px}
#nfAp button.b{flex:0 0 auto;background:rgba(255,255,255,.06);border:1px solid rgba(139,233,255,.3);color:#e4f7ff;border-radius:10px;padding:7px 12px;font:700 13.5px Rajdhani,sans-serif;cursor:pointer}
#nfAp button.p{background:linear-gradient(90deg,rgba(63,210,255,.32),rgba(169,139,255,.3));border-color:#3fd2ff;color:#fff}
#nfAp table{width:100%;border-collapse:collapse;font:500 13.5px Rajdhani,sans-serif;color:#e4f4fb}#nfAp th,#nfAp td{border:1px solid rgba(139,233,255,.14);padding:4px 6px;text-align:left}#nfAp th{color:#7fc6dc;font-weight:700}
#nfAp td input{width:100%;padding:4px 6px;border-radius:6px}#nfAp .tw{overflow-x:auto}
#nfAp .out{white-space:pre-wrap;font:500 14.5px/1.5 Rajdhani,sans-serif;color:#e8f6ff}#nfAp .hit{margin:0 0 8px;padding:8px 10px;border-left:3px solid #3fd2ff;background:rgba(63,210,255,.07);border-radius:0 10px 10px 0;font:500 14px/1.45 Rajdhani,sans-serif;color:#dcefff}
#nfAp mark{background:rgba(255,207,106,.35);color:#fff;border-radius:3px}#nfAp .mut{color:#8fb8cc;font:500 12.5px/1.4 Rajdhani,sans-serif}
#nfAp .big{font:700 30px Rajdhani,sans-serif;color:#fff;text-align:center;margin:6px 0}#nfAp .zc{min-height:150px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;border-radius:16px;background:radial-gradient(circle at 30% 20%,rgba(63,210,255,.18),rgba(4,14,26,.8));border:1px solid rgba(139,233,255,.25);cursor:pointer}
#nfAp .kv{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px}#nfAp .kv div{padding:8px;border-radius:10px;background:rgba(255,255,255,.04);border:1px solid rgba(139,233,255,.12)}#nfAp .kv b{display:block;font:700 18px Rajdhani,sans-serif;color:#fff}#nfAp .kv span{font:600 12px Rajdhani,sans-serif;color:#7fc6dc}
#nfAp .tw table{min-width:640px}#nfAp .tw td:first-child input{min-width:150px}
@media(max-width:700px){#nfAp .apBody{padding:8px 10px 18px}#nfAp .apGrid{grid-template-columns:1fr}#nfAp .row label.mut{flex:1 1 100%!important;margin-bottom:-4px}}`; document.head.appendChild(s) }
  function shell() { css(); let el = $('nfAp'); if (el) return el; el = document.createElement('div'); el.id = 'nfAp'; el.className = 'nfFull';
    el.innerHTML = `<div class="vTop"><div class="vT"><span class="eye"></span><div><b id="apT">MENING DASTURLARIM</b><small id="apS">Murodjon bilan yaratilgan dasturlar — Jarvis ichida</small></div></div><div class="vBtns"><button data-ap="home" id="apHome">☰ Dasturlar</button><button data-ap="x" class="x">✕</button></div></div><div class="apBody" id="apB"></div>`;
    document.body.appendChild(el); el.addEventListener('click', e => { const b = e.target.closest('[data-ap]'); if (!b) return; const a = b.dataset.ap; if (a === 'x') return close(); if (a === 'home') return home(); open(a) }); return el }
  function head(t, s) { $('apT').textContent = t; $('apS').textContent = s; $('apHome').hidden = !CUR }
  function home() { CUR = null; head('MENING DASTURLARIM', "Murodjon bilan yaratilgan dasturlar — Jarvis ichida"); $('apB').innerHTML = `<div class="apGrid">${APPS.map(([k, i, n, d]) => `<button class="apCard" data-ap="${k}"><i>${i}</i><span><b>${E(n)}</b><small>${E(d)}</small></span></button>`).join('')}</div><p class="mut" style="margin-top:14px">Barchasi internetsiz ishlaydi; AI tugmalari internet va AI ulangan bo'lsa ishlaydi.</p>` }
  function close() { const el = $('nfAp'); if (el) el.classList.remove('on'); try { speechSynthesis.cancel() } catch (e) { } }
  function open(k, o = {}) { const el = shell(); el.classList.add('on'); if (!k || k === 'home') return home();
    if (k === 'oqi') { close(); try { openReader(null, {}) } catch (e) { toast("O'QI ochilmadi: " + e.message) } return }
    const A = APPS.find(a => a[0] === k); if (!A) return home(); CUR = k; head(A[1] + ' ' + A[2].toUpperCase(), A[3]); ({ kitob: kitobUI, dalo: daloUI, qur: qurUI, zukko: zukkoUI, reja: rejaUI })[k](o) }

  /* ================= 📚 KITOB SAVOL-JAVOB ================= */
  const KB = { books: [], cur: null };
  function chunks(text) { const P = String(text).split(/\r?\n\s*\r?\n|\r?\n(?=\s*[A-ZА-ЯЎҚҒҲ0-9])/).map(s => s.replace(/\s+/g, ' ').trim()).filter(s => s.length > 2); const out = []; let buf = '';
    for (const p of P) { if ((buf + ' ' + p).length > 420 && buf) { out.push(buf); buf = p } else buf = buf ? buf + ' ' + p : p } if (buf) out.push(buf); return out }
  function index(b) { if (b._ix) return b._ix; const docs = chunks(b.text).map(c => { const t = norm(c).split(' ').filter(w => w.length > 1 && !STOP.has(w)); return { c, t, len: t.length } }); b._ix = { docs, N: docs.length, avg: docs.reduce((s, d) => s + d.len, 0) / Math.max(1, docs.length) }; return b._ix }
  const pre = w => w.length > 5 ? w.slice(0, Math.max(4, w.length - 3)) : w;
  function search(b, q, n = 5) { const ix = index(b); const Q = [...new Set(norm(q).split(' ').filter(w => w.length > 1 && !STOP.has(w)).map(pre))]; if (!Q.length) return [];
    const hit = (tok, p) => tok.startsWith(p) || (tok.length >= 4 && p.startsWith(tok));
    const tf = ix.docs.map(d => Q.map(p => d.t.reduce((s, tok) => s + (hit(tok, p) ? 1 : 0), 0)));
    const df = Q.map((_, j) => tf.reduce((s, r) => s + (r[j] ? 1 : 0), 0));
    return ix.docs.map((d, i) => { let s = 0, m = 0; Q.forEach((p, j) => { const f = tf[i][j]; if (!f) return; m++; const idf = Math.log(1 + (ix.N - df[j] + .5) / (df[j] + .5)); s += idf * f * 2.2 / (f + 1.2 * (.25 + .75 * d.len / ix.avg)) }); return { i, s: s * (1 + m / Q.length), c: d.c } }).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, n) }
  function hl(c, q) { const W = [...new Set(norm(q).split(' ').filter(w => w.length > 3 && !STOP.has(w)).map(pre))]; let h = E(c); W.forEach(w => { try { h = h.replace(new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '') + '[\\p{L}ʻʼ\']*)', 'giu'), '<mark>$1</mark>') } catch (e) { } }); return h }
  async function kitobUI(o = {}) { KB.books = await DB.all().catch(() => []); if (!KB.cur && KB.books[0]) KB.cur = KB.books[0].id;
    $('apB').innerHTML = `<div class="sec"><h4>Kutubxona</h4><div class="row"><select id="kbSel">${KB.books.map(b => `<option value="${b.id}"${b.id === KB.cur ? ' selected' : ''}>${E(b.name)} · ${Math.round(b.text.length / 1000)}k belgi</option>`).join('') || '<option>Kitob yo\'q</option>'}</select>
      <button class="b p" id="kbAdd">＋ Kitob yuklash</button><button class="b" id="kbRead">📖 O'qish</button><button class="b" id="kbDel">🗑</button></div><input type="file" id="kbFile" accept=".pdf,.docx,.txt,.md,.pptx,.xlsx,.csv" hidden><div class="mut">PDF, Word, TXT — matn qurilmangizda saqlanadi. Lotin savolga kirill kitobdan ham javob topiladi.</div></div>
      <div class="sec"><h4>Savol bering</h4><div class="row"><input id="kbQ" placeholder="Masalan: beton qanday quriydi?" value="${E(o.q || '')}"><button class="b p" id="kbGo">🔎 Izlash</button><button class="b" id="kbAI">✦ AI javob</button></div><div id="kbOut" class="mut">Kitob yuklang va savol yozing. «Izlash» — internetsiz, «AI javob» — kitob parchalariga tayanib javob beradi.</div></div>`;
    $('kbAdd').onclick = () => $('kbFile').click(); $('kbSel').onchange = e => { KB.cur = e.target.value };
    $('kbFile').onchange = async e => { const f = e.target.files[0]; if (!f) return; $('kbOut').textContent = '⏳ Matn ajratilmoqda…'; try { const t = typeof extractText === 'function' ? await extractText(f) : await f.text(); if (!t || t.trim().length < 20) throw new Error("matn topilmadi (skaner qilingan PDF bo'lishi mumkin)"); const b = { id: 'b' + Date.now(), name: f.name, text: t, at: Date.now() }; await DB.put(b); KB.cur = b.id; toast(`«${f.name}» kutubxonaga qo'shildi`); kitobUI() } catch (er) { $('kbOut').textContent = '⚠ ' + er.message } };
    $('kbDel').onclick = async () => { if (!KB.cur || !confirm("Kitobni o'chirasizmi?")) return; await DB.del(KB.cur); KB.cur = null; kitobUI() };
    $('kbRead').onclick = () => { const b = KB.books.find(x => x.id === KB.cur); if (!b) return; $('kbOut').innerHTML = `<div class="out" style="max-height:60vh;overflow:auto" contenteditable="true" id="kbTxt">${E(b.text.slice(0, 200000))}</div><div class="row" style="margin-top:8px"><button class="b p" id="kbSave">💾 O'zgarishni saqlash</button></div>`; $('kbSave').onclick = async () => { b.text = $('kbTxt').innerText; delete b._ix; await DB.put({ id: b.id, name: b.name, text: b.text, at: b.at }); toast('Saqlandi') } };
    const go = async useAI => { const b = KB.books.find(x => x.id === KB.cur); const q = $('kbQ').value.trim(); if (!b) return $('kbOut').textContent = 'Avval kitob yuklang.'; if (!q) return; const r = search(b, q, useAI ? 6 : 4);
      if (!r.length) return $('kbOut').innerHTML = "Kitobda bu savolga mos parcha topilmadi. Boshqa so'z bilan so'rab ko'ring.";
      $('kbOut').innerHTML = (useAI ? '<div class="out" id="kbAns">✦ Javob tayyorlanmoqda…</div>' : '') + r.slice(0, 4).map(x => `<div class="hit">${hl(x.c, q)}<div class="mut">§${x.i + 1}</div></div>`).join('');
      if (useAI) { try { const t = await ai(`Sen kitob bo'yicha yordamchisan. Faqat quyidagi parchalarga tayanib, savolga o'zbek tilida (lotin) qisqa va aniq javob ber; har bir fikr oxirida qavsda parcha raqamini ko'rsat (masalan §12). Parchalarda javob yo'q bo'lsa — "Kitobda bu haqda aniq ma'lumot topilmadi" de.\n\nSAVOL: ${q}\n\nPARCHALAR:\n${r.map(x => `§${x.i + 1}: ${x.c}`).join('\n\n')}`, 'default'); $('kbAns').textContent = t; say(t) } catch (er) { $('kbAns').textContent = "⚠ AI javob bera olmadi (" + er.message + ") — pastdagi parchalar kitobdan topildi." } } };
    $('kbGo').onclick = () => go(false); $('kbAI').onclick = () => go(true); $('kbQ').onkeydown = e => { if (e.key === 'Enter') go(false) }; if (o.q) go(!!o.ai) }

  /* ================= 📝 DALOLATNOMA ================= */
  const DF = [['sana', 'Sana', ''], ['joy', 'Joy (shahar/tuman)', 'Guliston sh.'], ['sorov', "So'rov yuborgan tashkilot", 'Sirdaryo viloyati prokuraturasi'], ['xat', "Xat raqami va sanasi", '№ ___, __.__.2026'], ['asos', 'Asos hujjat', "Vazirlar Mahkamasining 321-son qarori"],
    ['obyekt', 'Obyekt nomi', ''], ['manzil', 'Obyekt manzili', ''], ['buyurtmachi', 'Buyurtmachi', ''], ['pudratchi', 'Pudratchi', ''], ['shartnoma', 'Shartnoma (raqami, sanasi, qiymati)', ''], ['komissiya', "Komissiya a'zolari (har biri yangi qatorda)", "Yusufjonov M.Y. — bosh taftishchi"]];
  function daloUI() { const D = LS.g('jarvis_dalo', { f: {}, rows: [['', 'm³', '', '', '']] }); if (!D.f.sana) D.f.sana = new Date().toLocaleDateString('ru-RU');
    const tr = (r, i) => `<tr>${[0, 1, 2, 3, 4].map(j => `<td><input data-r="${i}" data-c="${j}" value="${E(r[j] || '')}" ${j ? 'inputmode="decimal"' : ''}></td>`).join('')}<td class="dz"></td><td class="ds"></td><td><button class="b" data-rm="${i}">✕</button></td></tr>`;
    $('apB').innerHTML = `<div class="sec"><h4>Asosiy ma'lumotlar</h4>${DF.map(([k, n, ph]) => `<div class="row"><label class="mut" style="flex:0 0 190px">${E(n)}</label>${k === 'komissiya' ? `<textarea data-f="${k}" rows="3" placeholder="${E(ph)}">${E(D.f[k] || '')}</textarea>` : `<input data-f="${k}" placeholder="${E(ph)}" value="${E(D.f[k] || '')}">`}</div>`).join('')}</div>
      <div class="sec"><h4>O'lchov natijalari</h4><div class="tw"><table><thead><tr><th>Ish nomi</th><th>Birlik</th><th>Akt bo'yicha</th><th>Haqiqatda</th><th>Birlik narxi</th><th>Farq</th><th>Farq summasi</th><th></th></tr></thead><tbody id="dRows">${D.rows.map(tr).join('')}</tbody></table></div>
      <div class="row" style="margin-top:8px"><button class="b" id="dAdd">＋ Qator</button><span class="mut" id="dTot" style="flex:1 1 200px"></span></div></div>
      <div class="sec"><div class="row"><button class="b p" id="dMake">📝 Dalolatnoma tuzish</button><button class="b" id="dAI">✦ AI bilan sayqallash</button><button class="b" id="dCopy">⧉ Nusxa</button><button class="b" id="dDoc">⬇ Word</button><button class="b" id="dNew">↺ Yangi</button></div><div class="out" id="dOut"></div></div>`;
    const sync = () => { document.querySelectorAll('#nfAp [data-f]').forEach(x => D.f[x.dataset.f] = x.value); D.rows = [...document.querySelectorAll('#dRows tr')].map(t => [...t.querySelectorAll('input')].map(i => i.value)); LS.s('jarvis_dalo', D); calc() };
    const calc = () => { let tot = 0; document.querySelectorAll('#dRows tr').forEach(t => { const v = [...t.querySelectorAll('input')].map(i => i.value); const fz = num(v[2]) - num(v[3]), sm = fz * num(v[4]); tot += sm; t.querySelector('.dz').textContent = v[2] || v[3] ? f2(fz, 3) : ''; t.querySelector('.ds').textContent = sm ? f2(sm, 0) : '' }); D.tot = tot; $('dTot').textContent = `Jami farq summasi: ${f2(tot, 0)} so'm` };
    $('apB').oninput = sync; calc();
    $('dAdd').onclick = () => { D.rows.push(['', 'm³', '', '', '']); LS.s('jarvis_dalo', D); daloUI() };
    $('dRows').onclick = e => { const b = e.target.closest('[data-rm]'); if (!b) return; sync(); D.rows.splice(+b.dataset.rm, 1); if (!D.rows.length) D.rows.push(['', 'm³', '', '', '']); LS.s('jarvis_dalo', D); daloUI() };
    $('dNew').onclick = () => { if (confirm("Yangi dalolatnoma? Joriy ma'lumot tozalanadi.")) { LS.s('jarvis_dalo', { f: {}, rows: [['', 'm³', '', '', '']] }); daloUI() } };
    const text = () => { sync(); const f0 = D.f, f = new Proxy(f0, { get: (o, k) => (o[k] && String(o[k]).trim()) || '________' }), R = D.rows.filter(r => r[0]); const kom = String(f0.komissiya || '').split(/\n+/).map(s => s.trim()).filter(Boolean);
      let t = `NAZORAT-O'LCHOV DALOLATNOMASI\n\n${f.sana || ''}${' '.repeat(10)}${f.joy || ''}\n\n${f.sorov || "So'rov yuborgan tashkilot"}ning ${f.xat || ''} xatiga asosan, ${f.asos || ''}ga muvofiq, «${f.obyekt || 'obyekt'}»${f0.manzil ? ' (' + f0.manzil + ')' : ''} obyektida bajarilgan qurilish-montaj ishlari hajmlari nazorat o'lchovidan o'tkazildi.\n\n`;
      t += `Nazorat o'lchovi quyidagi tarkibda o'tkazildi:\n${kom.map((k, i) => `${i + 1}. ${k}`).join('\n') || '—'}\n\nObyekt haqida ma'lumot:\nBuyurtmachi: ${f.buyurtmachi || '—'}\nPudratchi: ${f.pudratchi || '—'}\nShartnoma: ${f.shartnoma || '—'}\n\nO'lchov natijalari:\n`;
      R.forEach((r, i) => { const fz = num(r[2]) - num(r[3]), sm = fz * num(r[4]); t += `${i + 1}. ${r[0]} — bajarilgan ishlar dalolatnomasi bo'yicha ${f2(num(r[2]), 3)} ${r[1]}, haqiqatda ${f2(num(r[3]), 3)} ${r[1]}; farq ${f2(fz, 3)} ${r[1]}${num(r[4]) ? `, birlik narxi ${f2(num(r[4]), 0)} so'm, farq summasi ${f2(sm, 0)} so'm` : ''}.\n` });
      t += `\nXulosa: nazorat o'lchovi natijasida ${D.tot > 0 ? `bajarilmagan, ammo bajarilgan ishlar dalolatnomasiga kiritilgan ishlar qiymati jami ${f2(D.tot, 0)} so'mni tashkil etdi` : D.tot < 0 ? `haqiqatda bajarilgan ishlar hajmi dalolatnomadagidan ${f2(-D.tot, 0)} so'mga ko'p ekanligi aniqlandi` : 'bajarilgan ishlar hajmlari dalolatnomalarga mos ekanligi aniqlandi'}.\n\nDalolatnoma ${kom.length || 2} nusxada tuzildi.\n\nKomissiya a'zolari:\n${kom.map(k => k + ' ________').join('\n') || '________'}`;
      return t };
    $('dMake').onclick = () => { $('dOut').textContent = text() };
    $('dAI').onclick = async () => { const t = $('dOut').textContent || text(); $('dOut').textContent = '✦ Sayqallanmoqda…'; try { $('dOut').textContent = await ai(`Quyidagi nazorat-o'lchov dalolatnomasini rasmiy o'zbek (lotin) hujjat uslubida sayqalla: imlo va uslubni to'g'irla, mazmun, raqam, sana, nom va summalarni O'ZGARTIRMA, yangi fakt qo'shma. Faqat tayyor matnni qaytar.\n\n${t}`, 'complex') } catch (e) { $('dOut').textContent = t; toast('AI ulanmagan — oddiy matn qoldirildi') } };
    $('dCopy').onclick = () => copy($('dOut').textContent || text());
    $('dDoc').onclick = () => { const t = $('dOut').textContent || text(); const html = `<html><head><meta charset="utf-8"><style>body{font-family:'Times New Roman';font-size:14pt;line-height:1.4}h2{text-align:center;font-size:15pt}p{margin:0 0 6pt;text-align:justify}</style></head><body>${t.split('\n').map((l, i) => i === 0 ? `<h2>${E(l)}</h2>` : `<p>${E(l) || '&nbsp;'}</p>`).join('')}</body></html>`; save(new Blob(['\ufeff' + html], { type: 'application/msword' }), `Dalolatnoma_${(D.f.obyekt || 'obyekt').replace(/[^\p{L}\d]+/gu, '_').slice(0, 40)}.doc`) } }

  /* ================= 🏗 QURILISH HAJMLARI ================= */
  function qurUI() { const Q = LS.g('jarvis_qur', { objs: [{ n: 'Yangi obyekt', rooms: [['Xona 1', '4', '3', '2.8', '3.6']], extra: [] }], cur: 0 }); const O = Q.objs[Q.cur] || Q.objs[0];
    $('apB').innerHTML = `<div class="sec"><h4>Obyekt</h4><div class="row"><select id="qSel">${Q.objs.map((o, i) => `<option value="${i}"${i === Q.cur ? ' selected' : ''}>${E(o.n)}</option>`).join('')}</select><input id="qName" value="${E(O.n)}" placeholder="Obyekt nomi"><button class="b" id="qNew">＋ Obyekt</button><button class="b" id="qDel">🗑</button></div></div>
      <div class="sec"><h4>Xonalar (m)</h4><div class="tw"><table><thead><tr><th>Xona</th><th>Uzunlik</th><th>Eni</th><th>Balandlik</th><th>Eshik+deraza m²</th><th>Pol m²</th><th>Devor m²</th><th>Hajm m³</th><th></th></tr></thead><tbody id="qRows">${O.rooms.map((r, i) => `<tr>${[0, 1, 2, 3, 4].map(j => `<td><input data-q="${i}" data-c="${j}" value="${E(r[j])}" ${j ? 'inputmode="decimal"' : ''}></td>`).join('')}<td class="a"></td><td class="w"></td><td class="v"></td><td><button class="b" data-qrm="${i}">✕</button></td></tr>`).join('')}</tbody></table></div><div class="row" style="margin-top:8px"><button class="b" id="qAdd">＋ Xona</button></div></div>
      <div class="sec"><h4>Qo'shimcha ishlar</h4><div class="tw"><table><thead><tr><th>Ish nomi</th><th>Birlik</th><th>Hajm</th><th></th></tr></thead><tbody id="qEx">${O.extra.map((r, i) => `<tr>${[0, 1, 2].map(j => `<td><input data-e="${i}" data-c="${j}" value="${E(r[j])}"></td>`).join('')}<td><button class="b" data-erm="${i}">✕</button></td></tr>`).join('')}</tbody></table></div><div class="row" style="margin-top:8px"><button class="b" id="eAdd">＋ Ish</button></div></div>
      <div class="sec"><h4>Jami</h4><div class="kv" id="qTot"></div><div class="row" style="margin-top:10px"><button class="b p" id="qCopy">⧉ Hisobotni nusxalash</button><button class="b" id="qCsv">⬇ Excel (CSV)</button></div></div>`;
    const st = () => LS.s('jarvis_qur', Q);
    const calc = () => { let A = 0, W = 0, V = 0, C = 0; [...document.querySelectorAll('#qRows tr')].forEach((t, i) => { const v = [...t.querySelectorAll('input')].map(x => x.value); O.rooms[i] = v; const l = num(v[1]), b = num(v[2]), h = num(v[3]), op = num(v[4]); const a = l * b, w = Math.max(0, 2 * (l + b) * h - op), vol = a * h; A += a; W += w; V += vol; C += a; t.querySelector('.a').textContent = f2(a); t.querySelector('.w').textContent = f2(w); t.querySelector('.v').textContent = f2(vol) });
      [...document.querySelectorAll('#qEx tr')].forEach((t, i) => { O.extra[i] = [...t.querySelectorAll('input')].map(x => x.value) }); O.n = $('qName').value || O.n; st(); Q.T = { A, W, V, C };
      $('qTot').innerHTML = [['Pol maydoni', f2(A) + ' m²'], ['Shift maydoni', f2(C) + ' m²'], ['Devor (teshiklarsiz)', f2(W) + ' m²'], ['Xonalar hajmi', f2(V) + ' m³'], ['Shpaklyovka/suvoq (devor+shift)', f2(W + C) + ' m²'], ['Xonalar soni', O.rooms.length]].map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('') };
    $('apB').oninput = calc; calc();
    $('qAdd').onclick = () => { O.rooms.push(['Xona ' + (O.rooms.length + 1), '', '', O.rooms.at(-1) ? O.rooms.at(-1)[3] : '2.8', '']); st(); qurUI() };
    $('eAdd').onclick = () => { O.extra.push(['', 'm²', '']); st(); qurUI() };
    $('qRows').onclick = e => { const b = e.target.closest('[data-qrm]'); if (b) { O.rooms.splice(+b.dataset.qrm, 1); st(); qurUI() } };
    $('qEx').onclick = e => { const b = e.target.closest('[data-erm]'); if (b) { O.extra.splice(+b.dataset.erm, 1); st(); qurUI() } };
    $('qSel').onchange = e => { Q.cur = +e.target.value; st(); qurUI() };
    $('qNew').onclick = () => { Q.objs.push({ n: 'Obyekt ' + (Q.objs.length + 1), rooms: [['Xona 1', '', '', '2.8', '']], extra: [] }); Q.cur = Q.objs.length - 1; st(); qurUI() };
    $('qDel').onclick = () => { if (Q.objs.length < 2 || !confirm("Obyektni o'chirasizmi?")) return; Q.objs.splice(Q.cur, 1); Q.cur = 0; st(); qurUI() };
    const rep = () => { const T = Q.T; return `${O.n}\n` + O.rooms.map(r => `${r[0]}: ${r[1]}×${r[2]}×${r[3]} m — pol ${f2(num(r[1]) * num(r[2]))} m², devor ${f2(Math.max(0, 2 * (num(r[1]) + num(r[2])) * num(r[3]) - num(r[4])))} m²`).join('\n') + `\nJami: pol ${f2(T.A)} m², devor ${f2(T.W)} m², hajm ${f2(T.V)} m³` + (O.extra.length ? `\nQo'shimcha ishlar:\n` + O.extra.filter(r => r[0]).map(r => `• ${r[0]} — ${r[2]} ${r[1]}`).join('\n') : '') };
    $('qCopy').onclick = () => copy(rep());
    $('qCsv').onclick = () => { const rows = [['Xona', 'Uzunlik', 'Eni', 'Balandlik', 'Teshiklar m2', 'Pol m2', 'Devor m2', 'Hajm m3']].concat(O.rooms.map(r => { const l = num(r[1]), b = num(r[2]), h = num(r[3]); return [r[0], l, b, h, num(r[4]), f2(l * b), f2(Math.max(0, 2 * (l + b) * h - num(r[4]))), f2(l * b * h)] })); save(new Blob(['\ufeff' + rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\n')], { type: 'text/csv' }), `Hajmlar_${O.n.replace(/[^\p{L}\d]+/gu, '_')}.csv`) } }

  /* ================= 🦉 ZUKKO ================= */
  const UZ = ['Salom', 'Rahmat', 'Ha', "Yo'q", 'Iltimos', 'Kechirasiz', 'Xayr', 'Qalaysiz?', 'Mening ismim …', 'Suv', 'Non', 'Uy', 'Kitob', "Do'st", 'Ona', 'Ota', 'Bir', 'Ikki', 'Uch', 'Yaxshi'];
  const ZL = {
    en: ['🇬🇧 Ingliz', 'en-US', 'Hello|Thank you|Yes|No|Please|Excuse me|Goodbye|How are you?|My name is …|Water|Bread|House|Book|Friend|Mother|Father|One|Two|Three|Good', ''],
    tr: ['🇹🇷 Turk', 'tr-TR', 'Merhaba|Teşekkürler|Evet|Hayır|Lütfen|Özür dilerim|Hoşça kal|Nasılsın?|Benim adım …|Su|Ekmek|Ev|Kitap|Arkadaş|Anne|Baba|Bir|İki|Üç|İyi', ''],
    ru: ['🇷🇺 Rus', 'ru-RU', 'Привет|Спасибо|Да|Нет|Пожалуйста|Извините|До свидания|Как дела?|Меня зовут …|Вода|Хлеб|Дом|Книга|Друг|Мама|Папа|Один|Два|Три|Хорошо', 'privet|spasibo|da|net|pojaluysta|izvinite|do svidaniya|kak dela?|menya zovut …|voda|xleb|dom|kniga|drug|mama|papa|odin|dva|tri|xorosho'],
    ja: ['🇯🇵 Yapon', 'ja-JP', 'こんにちは|ありがとう|はい|いいえ|お願いします|すみません|さようなら|お元気ですか？|私の名前は…です|水|パン|家|本|友達|母|父|一|二|三|良い', "konnichiwa|arigatō|hai|iie|onegaishimasu|sumimasen|sayōnara|o-genki desu ka?|watashi no namae wa … desu|mizu|pan|ie|hon|tomodachi|haha|chichi|ichi|ni|san|yoi"],
    zh: ['🇨🇳 Xitoy', 'zh-CN', '你好|谢谢|是|不是|请|对不起|再见|你好吗？|我叫…|水|面包|家|书|朋友|妈妈|爸爸|一|二|三|好', 'nǐ hǎo|xièxie|shì|bú shì|qǐng|duìbuqǐ|zàijiàn|nǐ hǎo ma?|wǒ jiào …|shuǐ|miànbāo|jiā|shū|péngyou|māma|bàba|yī|èr|sān|hǎo'],
    ko: ['🇰🇷 Koreys', 'ko-KR', '안녕하세요|감사합니다|네|아니요|부탁합니다|죄송합니다|안녕히 가세요|잘 지내세요?|제 이름은 …입니다|물|빵|집|책|친구|어머니|아버지|하나|둘|셋|좋아요', 'annyeonghaseyo|gamsahamnida|ne|aniyo|butakamnida|joesonghamnida|annyeonghi gaseyo|jal jinaeseyo?|je ireumeun … imnida|mul|ppang|jip|chaek|chingu|eomeoni|abeoji|hana|dul|set|joayo'],
    ar: ['🇸🇦 Arab', 'ar-SA', 'مرحبا|شكرا|نعم|لا|من فضلك|آسف|مع السلامة|كيف حالك؟|اسمي …|ماء|خبز|بيت|كتاب|صديق|أم|أب|واحد|اثنان|ثلاثة|جيد', "marhaban|shukran|na'am|lā|min faḍlik|āsif|ma'a as-salāma|kayfa ḥāluk?|ismī …|mā'|khubz|bayt|kitāb|ṣadīq|umm|ab|wāḥid|ithnān|thalātha|jayyid"] };
  const Z = { l: LS.g('zk_lang', 'en'), i: 0, flip: false, mode: 'card', q: null, score: LS.g('zk_score', {}) };
  const zw = l => { const L = ZL[l]; const w = L[2].split('|'), r = L[3] ? L[3].split('|') : []; return UZ.map((u, i) => ({ u, w: w[i], r: r[i] || '' })) };
  const zsay = (t, lang) => { try { const u = new SpeechSynthesisUtterance(t.replace(/…/g, '')); u.lang = lang; const v = speechSynthesis.getVoices().find(v => v.lang && v.lang.replace('_', '-').toLowerCase().startsWith(lang.slice(0, 2))); if (v) u.voice = v; u.rate = .85; speechSynthesis.cancel(); speechSynthesis.speak(u) } catch (e) { } };
  function zukkoUI() { const W = zw(Z.l), L = ZL[Z.l]; const sc = Z.score[Z.l] || { ok: 0, all: 0 };
    let body = '';
    if (Z.mode === 'card') { const x = W[Z.i % W.length]; body = `<div class="zc" id="zCard"><div class="mut">${Z.i % W.length + 1} / ${W.length} · bosing — ${Z.flip ? "o'zbekcha" : 'tarjimasi'}</div><div class="big" dir="auto">${E(Z.flip ? x.w : x.u)}</div>${Z.flip && x.r ? `<div class="mut" style="font-size:15px">${E(x.r)}</div>` : ''}</div>
        <div class="row" style="margin-top:10px"><button class="b" data-z="prev">◀</button><button class="b p" data-z="say">🔊 Talaffuz</button><button class="b" data-z="next">▶</button><button class="b" data-z="quiz">✅ Test</button></div>` }
    else { if (!Z.q) { const k = Math.floor(Math.random() * W.length); const opts = [k]; while (opts.length < 4) { const r = Math.floor(Math.random() * W.length); if (!opts.includes(r)) opts.push(r) } Z.q = { k, opts: opts.sort(() => Math.random() - .5), done: false } }
      const x = W[Z.q.k]; body = `<div class="zc"><div class="mut">«${E(x.u)}» — tarjimasini toping</div><div class="big">${E(x.u)}</div></div><div class="row" style="margin-top:10px">${Z.q.opts.map(o => `<button class="b" data-zo="${o}" dir="auto" style="flex:1 1 45%${Z.q.done ? (o === Z.q.k ? ';border-color:#46f0a6;background:rgba(70,240,166,.18)' : o === Z.q.pick ? ';border-color:#ff6b6b;background:rgba(255,107,107,.15)' : '') : ''}">${E(W[o].w)}${W[o].r ? `<br><small class="mut">${E(W[o].r)}</small>` : ''}</button>`).join('')}</div>
        <div class="row"><button class="b p" data-z="nextq">Keyingi savol ▶</button><button class="b" data-z="card">🃏 Kartochkalar</button><span class="mut">Natija: ${sc.ok}/${sc.all}</span></div>` }
    $('apB').innerHTML = `<div class="sec"><h4>Tilni tanlang</h4><div class="row">${Object.entries(ZL).map(([k, v]) => `<button class="b${k === Z.l ? ' p' : ''}" data-zl="${k}">${v[0]}</button>`).join('')}</div></div><div class="sec">${body}</div><div class="mut">Talaffuz telefon/kompyuterdagi ${E(L[0].slice(5))} ovoziga bog'liq; ovoz o'rnatilmagan bo'lsa jim qoladi.</div>`;
    $('apB').onclick = e => { const b = e.target.closest('[data-zl],[data-z],[data-zo],#zCard'); if (!b) return;
      if (b.dataset.zl) { Z.l = b.dataset.zl; LS.s('zk_lang', Z.l); Z.i = 0; Z.flip = false; Z.q = null; return zukkoUI() }
      if (b.id === 'zCard') { Z.flip = !Z.flip; if (Z.flip) zsay(W[Z.i % W.length].w, L[1]); return zukkoUI() }
      if (b.dataset.zo != null) { if (Z.q.done) return; const o = +b.dataset.zo; Z.q.done = true; Z.q.pick = o; const s = Z.score[Z.l] = Z.score[Z.l] || { ok: 0, all: 0 }; s.all++; if (o === Z.q.k) s.ok++; LS.s('zk_score', Z.score); zsay(W[Z.q.k].w, L[1]); return zukkoUI() }
      const a = b.dataset.z; if (a === 'prev') { Z.i = (Z.i - 1 + W.length) % W.length; Z.flip = false } if (a === 'next') { Z.i = (Z.i + 1) % W.length; Z.flip = false } if (a === 'say') zsay(W[Z.i % W.length].w, L[1]); if (a === 'quiz') { Z.mode = 'quiz'; Z.q = null } if (a === 'card') Z.mode = 'card'; if (a === 'nextq') Z.q = null; zukkoUI() } }

  /* ================= 🧪 REJALAB ================= */
  const TT = [12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.160, 2.145, 2.131, 2.120, 2.110, 2.101, 2.093, 2.086, 2.080, 2.074, 2.069, 2.064, 2.060, 2.056, 2.052, 2.048, 2.045, 2.042];
  function stats(a) { const n = a.length; if (!n) return null; const m = a.reduce((s, x) => s + x, 0) / n; const sd = n > 1 ? Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (n - 1)) : 0; const t = n > 1 ? (TT[n - 2] || 1.96) : 0; return { n, m, sd, cv: m ? sd / m * 100 : 0, min: Math.min(...a), max: Math.max(...a), ci: t * sd / Math.sqrt(n) } }
  function rejaUI() { const R = LS.g('jarvis_reja', { data: '', k: 2, f: [['Sement miqdori', 'kg/m³', '300', '400'], ['Vermikulit ulushi', '%', '20', '40'], ['Suv/sement', '', '0.45', '0.6']], y: [] });
    $('apB').innerHTML = `<div class="sec"><h4>Tavsifiy statistika</h4><textarea id="rData" rows="3" placeholder="Natijalarni kiriting: 21.4; 22.1; 20.8 …">${E(R.data)}</textarea><div class="kv" id="rSt" style="margin-top:8px"></div><p class="mut">CV ≤ 10–13% — sinov natijalari bir jinsli hisoblanadi (beton uchun odatiy talab). 95% ishonch oralig'i Student koeffitsiyenti bilan.</p></div>
      <div class="sec"><h4>To'liq faktorli tajriba rejasi 2ᵏ</h4><div class="row"><label class="mut" style="flex:0 0 120px">Omillar soni</label><select id="rK"><option value="2"${R.k == 2 ? ' selected' : ''}>k = 2 (4 tajriba)</option><option value="3"${R.k == 3 ? ' selected' : ''}>k = 3 (8 tajriba)</option></select></div>
      <div class="tw"><table><thead><tr><th>Omil</th><th>Birlik</th><th>Quyi (−1)</th><th>Yuqori (+1)</th></tr></thead><tbody>${R.f.slice(0, R.k).map((f, i) => `<tr>${f.map((v, j) => `<td><input data-rf="${i}" data-c="${j}" value="${E(v)}"></td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <div class="tw" style="margin-top:8px"><table><thead><tr><th>№</th>${R.f.slice(0, R.k).map((f, i) => `<th>x${i + 1}</th>`).join('')}<th>Natural qiymatlar</th><th>Y (natija)</th></tr></thead><tbody id="rPl"></tbody></table></div>
      <div class="out" id="rEq" style="margin-top:10px"></div><div class="row" style="margin-top:8px"><button class="b" id="rCopy">⧉ Natijani nusxalash</button></div></div>`;
    const K = () => +$('rK').value;
    const plan = () => { const k = K(), N = 1 << k; let h = ''; for (let i = 0; i < N; i++) { const x = Array.from({ length: k }, (_, j) => (i >> j) & 1 ? 1 : -1); const nat = x.map((v, j) => { const f = R.f[j]; const lo = num(f[2]), hi = num(f[3]); return `${f2(v > 0 ? hi : lo, 3)} ${f[1] || ''}`.trim() }).join(' · '); h += `<tr><td>${i + 1}</td>${x.map(v => `<td>${v > 0 ? '+1' : '−1'}</td>`).join('')}<td class="mut">${E(nat)}</td><td><input data-ry="${i}" inputmode="decimal" value="${E(R.y[i] == null ? '' : R.y[i])}"></td></tr>` } $('rPl').innerHTML = h };
    const calc = () => { R.data = $('rData').value; const a = R.data.split(/[;\s\n]+/).map(s => s.replace(',', '.')).filter(s => s && isFinite(+s)).map(Number); const S = stats(a);
      $('rSt').innerHTML = S ? [['n', S.n], ["O'rtacha", f2(S.m, 3)], ['Std. og\'ish', f2(S.sd, 3)], ['CV', f2(S.cv, 1) + '%' + (S.cv > 13 ? ' ⚠' : ' ✓')], ['Min / Max', f2(S.min, 2) + ' / ' + f2(S.max, 2)], ['95% oraliq', '±' + f2(S.ci, 3)]].map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('') : '<div class="mut">Raqamlar kiriting</div>';
      document.querySelectorAll('[data-rf]').forEach(x => R.f[+x.dataset.rf][+x.dataset.c] = x.value); document.querySelectorAll('[data-ry]').forEach(x => R.y[+x.dataset.ry] = x.value === '' ? null : num(x.value));
      const k = K(), N = 1 << k; const Y = R.y.slice(0, N); let eq = '';
      if (Y.length === N && Y.every(v => v != null)) { const X = i => Array.from({ length: k }, (_, j) => (i >> j) & 1 ? 1 : -1); const b0 = Y.reduce((s, v) => s + v, 0) / N; const terms = [['', b0]];
        for (let j = 0; j < k; j++)terms.push([`x${j + 1}`, Y.reduce((s, v, i) => s + X(i)[j] * v, 0) / N]);
        for (let j = 0; j < k; j++)for (let l = j + 1; l < k; l++)terms.push([`x${j + 1}x${l + 1}`, Y.reduce((s, v, i) => s + X(i)[j] * X(i)[l] * v, 0) / N]);
        if (k === 3) terms.push(['x1x2x3', Y.reduce((s, v, i) => s + X(i)[0] * X(i)[1] * X(i)[2] * v, 0) / N]);
        eq = 'Regressiya tenglamasi (kodlangan):\nY = ' + terms.map(([n, b], i) => (i ? (b < 0 ? ' − ' : ' + ') + f2(Math.abs(b), 3) : f2(b, 3)) + (n ? '·' + n : '')).join('') + '\n\n' + terms.slice(1).filter(t => t[0].length === 2).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).map(([n, b]) => `${n} (${R.f[+n[1] - 1][0]}): ${b > 0 ? 'oshirilganda Y ortadi' : 'oshirilganda Y kamayadi'}, ta'sir ${f2(Math.abs(b) * 2, 3)}`).join('\n') + '\n\nEslatma: koeffitsiyentlar ahamiyatini tekshirish uchun takroriy (parallel) tajribalar va Student mezoni kerak.' }
      else eq = `Har bir ${N} ta tajriba uchun Y natijani kiriting — regressiya tenglamasi avtomatik chiqadi.`;
      $('rEq').textContent = eq; R.k = k; LS.s('jarvis_reja', R) };
    $('rK').onchange = () => { R.k = K(); LS.s('jarvis_reja', R); rejaUI() }; plan(); calc(); $('apB').oninput = e => { if (e.target.dataset.rf != null) { calc(); plan() } else calc() };
    $('rCopy').onclick = () => copy($('rEq').textContent + '\n\n' + [...$('rSt').querySelectorAll('div')].map(d => d.innerText.replace('\n', ': ')).join('\n')) }

  window.nafisApps = { open, close, kitobSearch: async q => { const B = await DB.all().catch(() => []); return B.flatMap(b => search(b, q, 2).map(x => ({ kitob: b.name, parcha: x.c.slice(0, 600) }))).slice(0, 4) } };

  /* ---------------- Jarvis vositasi ---------------- */
  const tool = { name: 'mening_dasturlarim', description: "Murodjon bilan yaratilgan dasturlar (Jarvis ichida): oqi — faylni ovoz chiqarib o'qish; kitob — kitob savol-javob va kutubxona (savol bersa kitob ichidan javob); dalolatnoma — nazorat-o'lchov dalolatnomasini tuzish; qurilish — xonalar maydoni/hajmi va qo'shimcha ishlar kalkulyatori; zukko — 7 tilda so'z o'rganish; rejalab — tajriba rejasi 2^k va statistika (o'rtacha, CV). action=open (app) ochadi; action=kitob_savol (savol) — yuklangan kitoblardan parcha topib qaytaradi, javobni SHUNGA tayanib ber.",
    inputSchema: { type: 'object', properties: { action: { type: 'string', enum: ['open', 'kitob_savol'] }, app: { type: 'string', enum: ['oqi', 'kitob', 'dalolatnoma', 'qurilish', 'zukko', 'rejalab', 'hammasi'] }, savol: { type: 'string' } }, required: ['action'] },
    execute: async a => { if (a.action === 'kitob_savol') { const r = await window.nafisApps.kitobSearch(a.savol || ''); return r.length ? { parchalar: r } : { natija: "Yuklangan kitoblarda mos parcha topilmadi (yoki kitob yuklanmagan)." } }
      const map = { oqi: 'oqi', kitob: 'kitob', dalolatnoma: 'dalo', qurilish: 'qur', zukko: 'zukko', rejalab: 'reja', hammasi: 'home' }; open(map[a.app] || 'home'); return { ok: true, ochildi: a.app || 'hammasi' } } };
  try { if (typeof TOOLS !== 'undefined' && !TOOLS.some(t => t.name === tool.name)) TOOLS.push(tool); const _lt = localTools; localTools = function () { const t = _lt.apply(this, arguments); return t.some(x => x && x.name === tool.name) ? t : t.concat([tool]) } } catch (e) { }
})();
