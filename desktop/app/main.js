/* ===== YANGILANISH YUKLAGICHI: yangi versiya (userData/app-update) bo'lsa — o'shani ishga tushiramiz ===== */
if (!global.__jarvisBoot) {
  global.__jarvisBoot = true;
  try {
    const { app: A0 } = require('electron'), p0 = require('path'), f0 = require('fs');
    const ud = p0.join(A0.getPath('appData'), 'Jarvis', 'app-update');
    const ver = v => String(v || '0').split('.').map(n => parseInt(n, 10) || 0);
    const newer = (a, b) => { const x = ver(a), y = ver(b); for (let i = 0; i < 4; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
    const mine = require('./package.json').version, um = p0.join(ud, 'main.js');
    if (__dirname !== ud && f0.existsSync(um) && newer(JSON.parse(f0.readFileSync(p0.join(ud, 'package.json'), 'utf8')).version, mine)) {
      global.__jarvisBase = __dirname;
      require(um);
      return;
    }
  } catch (e) { try { console.error('update boot', e); } catch (er) {} }
}
const { app, BrowserWindow, ipcMain, shell, session, safeStorage, protocol, net, desktopCapturer, screen: eScreen, Tray, Menu, nativeImage, Notification } = require('electron');
const BASE_APP = global.__jarvisBase || __dirname;  // asl o'rnatilgan papka (katta vendor fayllar shu yerda)
const { pathToFileURL } = require('url');
protocol.registerSchemesAsPrivileged([{ scheme: 'jarvis', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);
const crypto = require('crypto'), http = require('http');
const path = require('path'), fs = require('fs');

const CFG_FILE = () => path.join(app.getPath('userData'), 'jarvis-config.json');
const STORE_FILE = () => path.join(app.getPath('userData'), 'jarvis-store.json');

const DEFAULT_PROVIDERS = [
  { id: 'groq', name: 'Groq', base: 'https://api.groq.com/openai/v1', key: '', enabled: true,
    models: ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'], keyUrl: 'https://console.groq.com/keys', note: 'Juda tez. Ovozni matnga aylantirish (Whisper) ham shu kalit bilan ishlaydi.' },
  { id: 'gemini', name: 'Google Gemini', base: 'https://generativelanguage.googleapis.com/v1beta/openai', key: '', enabled: true,
    models: ['gemini-flash-latest', 'gemini-flash-lite-latest'], keyUrl: 'https://aistudio.google.com/apikey', note: 'Google hisobingiz bilan bepul kalit. O\'zbek tilini yaxshi biladi.' },
  { id: 'openrouter', name: 'OpenRouter (Qwen, GLM, Kimi…)', base: 'https://openrouter.ai/api/v1', key: '', enabled: true,
    models: ['openrouter/free'], keyUrl: 'https://openrouter.ai/keys', note: '"openrouter/free" — bepul modellardan birini o\'zi tanlaydi. "Modellarni yuklash" bilan aniq modelni (":free" bilan tugaydiganlar) tanlash mumkin.' },
  { id: 'nvidia', name: 'NVIDIA NIM (Kimi, GLM)', base: 'https://integrate.api.nvidia.com/v1', key: '', enabled: true,
    models: ['moonshotai/kimi-k2.6', 'z-ai/glm-5.3'], keyUrl: 'https://build.nvidia.com/settings/api-keys', note: 'Model nomlari tez-tez o\'zgaradi — "Modellarni yuklash" bilan tekshiring.' },
  { id: 'cerebras', name: 'Cerebras', base: 'https://api.cerebras.ai/v1', key: '', enabled: false,
    models: ['gpt-oss-120b'], keyUrl: 'https://cloud.cerebras.ai', note: 'Juda tez, bepul limit bilan.' },
  { id: 'ollama', name: 'Ollama — OFLAYN (internetsiz)', base: 'http://127.0.0.1:11434/v1', key: '', enabled: true, local: true,
    models: ['qwen3:8b'], keyUrl: 'https://ollama.com/download', note: 'Internet yo\'q paytda ishlaydi. Kompyuterga Ollama o\'rnating va "ollama pull qwen3:8b" buyrug\'i bilan model yuklang (~5 GB). Kalit shart emas.' },
  { id: 'claude', name: 'Claude API (pullik)', base: 'https://api.anthropic.com/v1', key: '', enabled: false,
    models: ['claude-sonnet-5-5'], keyUrl: 'https://console.anthropic.com/settings/keys', note: 'Ixtiyoriy, pullik. Eng sifatli javoblar.' }
];
function loadCfg() {
  let c = {};
  try { c = JSON.parse(fs.readFileSync(CFG_FILE(), 'utf8')); } catch (e) {}
  const provs = DEFAULT_PROVIDERS.map(d => Object.assign({}, d, (c.providers || []).find(p => p.id === d.id) || {}));
  // keep user order
  if (c.order) provs.sort((a, b) => (c.order.indexOf(a.id) + 1 || 99) - (c.order.indexOf(b.id) + 1 || 99));
  return { providers: provs, sttLang: c.sttLang || 'uz', order: provs.map(p => p.id) };
}
function rawCfg() { try { return JSON.parse(fs.readFileSync(CFG_FILE(), 'utf8')); } catch (e) { return {}; } }
function saveCfg(c) { let raw = {}; try { raw = JSON.parse(fs.readFileSync(CFG_FILE(), 'utf8')); } catch (e) {} fs.mkdirSync(path.dirname(CFG_FILE()), { recursive: true }); fs.writeFileSync(CFG_FILE(), JSON.stringify({ ...raw, ...c }, null, 1)); }
const cooldown = {}, noReason = {};   // key: provider/model -> until ms

async function online() { try { const r = await fetchT('https://www.google.com/generate_204', { method: 'GET' }, 5000); return r.status === 204 || r.ok; } catch (e) { return false; } }
ipcMain.handle('net:check', () => online());
function headers(p) {
  const h = { 'Content-Type': 'application/json' }; if (p.key) h.Authorization = 'Bearer ' + p.key;
  if (p.id === 'openrouter') { h['HTTP-Referer'] = 'https://jarvis.local'; h['X-Title'] = 'Jarvis Desktop'; }
  if (p.id === 'claude') { h['x-api-key'] = p.key; h['anthropic-version'] = '2023-06-01'; }
  return h;
}
async function fetchT(url, opts, ms) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms || 90000);
  try { return await fetch(url, { ...opts, signal: ctl.signal }); } finally { clearTimeout(t); }
}
const aborted = new Set();
ipcMain.handle('llm:abort', (e, id) => { aborted.add(id); });

// Groq uchun: oxirgi savolga mos vositalarni tanlab, tavsiflarini qisqartiramiz (bepul tarif ~8000 token/daqiqa)
function groqTools(tools, messages) {
  const lastUser = [...messages].reverse().find(x => x.role === 'user');
  const q = String(lastUser && (typeof lastUser.content === 'string' ? lastUser.content : JSON.stringify(lastUser.content)) || '').toLowerCase();
  const words = q.split(/[^a-z0-9'ʻ‘ʼ]+/i).filter(w => w.length > 2).map(w => w.slice(0, 5));
  const CORE = /calculate|search|remember|memory|reminder|eslatma|weather|time|open_|find_tools/i;
  const scored = tools.map(t => { const f = t.function || {}; const hay = (f.name + ' ' + (f.description || '')).toLowerCase(); let s = f.name === 'find_tools' ? 99 : CORE.test(f.name) ? 2 : 0; for (const w of words) if (hay.includes(w)) s++; return { t, s }; });
  const keep = scored.sort((a, b) => b.s - a.s).slice(0, 12).map(x => x.t);
  const slim = s => { if (Array.isArray(s)) return s.map(slim); if (!s || typeof s !== 'object') return s; const o = {}; for (const k in s) { if (k === 'description') continue; o[k] = slim(s[k]); } return o; };
  return keep.map(t => ({ type: 'function', function: { name: t.function.name, description: String(t.function.description || '').slice(0, 140), parameters: slim(t.function.parameters) } }));
}
const VISION = { gemini: null, groq: ['meta-llama/llama-4-scout-17b-16e-instruct', 'meta-llama/llama-4-maverick-17b-128e-instruct'], openrouter: ['google/gemma-3-27b-it:free', 'openrouter/free'], nvidia: ['meta/llama-4-maverick-17b-128e-instruct'], claude: null };
/* ---- oqimli javob (SSE): so'zlar kelishi bilan oynaga yuboriladi ---- */
async function sseRead(resp, onDelta, ctl, firstMs) {
  const ct = (resp.headers.get('content-type') || '').toLowerCase();
  if (!/event-stream/.test(ct)) { const j = JSON.parse(await resp.text()); const m = j.choices && j.choices[0] && j.choices[0].message; if (m && m.content) onDelta(m.content); return m; }
  const rd = resp.body.getReader(), dec = new TextDecoder();
  let buf = '', content = '', got = false; const tcs = [];
  const ft = setTimeout(() => { if (!got) ctl.abort(); }, firstMs);
  try {
    for (;;) {
      const { done, value } = await rd.read(); if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
        if (!line.startsWith('data:')) continue; const d = line.slice(5).trim(); if (!d || d === '[DONE]') continue;
        let j; try { j = JSON.parse(d); } catch (e) { continue; }
        if (j.error) throw new Error(String(j.error.message || JSON.stringify(j.error)).slice(0, 200));
        const ch = j.choices && j.choices[0]; if (!ch) continue; const dl = ch.delta || {};
        if (!got && (dl.content || dl.tool_calls || dl.reasoning || dl.reasoning_content)) { got = true; clearTimeout(ft); }
        if (dl.content) { content += dl.content; onDelta(dl.content); }
        if (dl.tool_calls) for (const t of dl.tool_calls) {
          const k = typeof t.index === 'number' ? t.index : tcs.length;
          const o = tcs[k] || (tcs[k] = { id: '', type: 'function', function: { name: '', arguments: '' } });
          if (t.id) o.id = t.id; if (t.function) { if (t.function.name) o.function.name += t.function.name; if (t.function.arguments) o.function.arguments += t.function.arguments; }
        }
      }
    }
  } finally { clearTimeout(ft); }
  const msg = { role: 'assistant', content };
  const calls = tcs.filter(Boolean).map((t, k) => (t.id || (t.id = 'call_' + k + '_' + Date.now().toString(36)), t));
  if (calls.length) msg.tool_calls = calls;
  return msg;
}
ipcMain.handle('llm:chat', async (e, { id, messages, tools, tier, vision, stream }) => {
  const send = d => { try { if (!e.sender.isDestroyed()) e.sender.send('llm:delta', { id, d }); } catch (er) {} };
  const cfg = loadCfg();
  let provs = cfg.providers.filter(p => p.enabled && (p.key || p.local) && p.models && p.models.length);
  if (tier === 'complex') provs.sort((a, b) => (b.id === 'claude') - (a.id === 'claude'));
  if (vision) { provs = provs.filter(p => p.key && p.id in VISION).sort((a, b) => (a.id === 'gemini' ? -1 : 0) - (b.id === 'gemini' ? -1 : 0)); if (!provs.length) return { error: { code: 'no_keys', message: 'Rasmni tushunish uchun Google Gemini yoki Groq kaliti kerak (⚙ Modellar).' } }; }
  let netErrs = 0, attempts = 0;
  if (!provs.length) return { error: { code: 'no_keys', message: 'Hech qanday model sozlanmagan. "⚙ Modellar" oynasida kamida bitta bepul API kalit kiriting.' } };
  const errors = [];
  for (const p of provs) {
    // Suhbatga yaramaydigan modellar (ovoz, tarjima, himoya, arabcha) ro'yxatdan chiqariladi
    const chatModels = p.models.filter(m => !/orpheus|whisper|tts|playai|guard|allam|distil-whisper|embed|moderation/i.test(m));
    const models = vision && VISION[p.id] ? VISION[p.id] : (tier === 'quick' || tier === 'voice') ? [...chatModels].reverse() : chatModels;
    for (const m of models) {
      if (aborted.has(id)) { aborted.delete(id); return { error: { code: 'aborted', message: 'to\'xtatildi' } }; }
      const ck = p.id + '/' + m;
      if (cooldown[ck] && cooldown[ck] > Date.now()) { errors.push(`${p.name} ${m}: kutishda`); continue; }
      attempts++;
      const body = { model: m, messages, max_tokens: tier === 'voice' ? 900 : 4096 };
      if (tools && tools.length) { body.tools = tools; body.tool_choice = 'auto'; }
      // Gemini: uzoq "o'ylash"ni qisqartirish — oddiy savolga tez javob
      if ((p.id === 'gemini' || /gpt-oss/.test(m)) && tier !== 'complex' && !noReason[ck]) body.reasoning_effort = 'low';
      // Groq bepul tarifida daqiqasiga ~8000 token chegarasi bor: katta so'rovni ixchamlash
      if (p.id === 'groq') {
        body.max_tokens = 1200; // Groq so'ralgan max_tokens'ni ham chegaraga qo'shib hisoblaydi
        if (body.tools && JSON.stringify(body).length > 22000) body.tools = groqTools(body.tools, messages);
        if (JSON.stringify(body).length > 27000) { errors.push(`${p.name} ${m}: so'rov katta — o'tkazib yuborildi`); continue; }
      }
      if (stream && !p.noStream) {
        const ctl = new AbortController(); const all = setTimeout(() => ctl.abort(), p.local ? 300000 : 90000);
        const stopper = setInterval(() => { if (aborted.has(id)) ctl.abort(); }, 150);
        let started = false;
        try {
          const sb = Object.assign({}, body, { stream: true });
          const url = p.base.replace(/\/$/, '') + '/chat/completions';
          let r = await fetch(url, { method: 'POST', headers: headers(p), body: JSON.stringify(sb), signal: ctl.signal });
          if (!r.ok && r.status === 400 && sb.reasoning_effort) { const t0 = await r.text(); if (/reason/i.test(t0)) { noReason[ck] = 1; delete sb.reasoning_effort; delete body.reasoning_effort; r = await fetch(url, { method: 'POST', headers: headers(p), body: JSON.stringify(sb), signal: ctl.signal }); } else { errors.push(`${p.name} ${m}: 400 ${t0.slice(0, 160)}`); continue; } }
          if (!r.ok) {
            const txt = await r.text(); const ra = parseInt(r.headers.get('retry-after') || '0', 10);
            if (r.status === 429 || r.status >= 500) cooldown[ck] = Date.now() + Math.max(30, Math.min(600, ra || 60)) * 1000;
            if (r.status === 401 || r.status === 403) cooldown[ck] = Date.now() + 10 * 60 * 1000;
            errors.push(`${p.name} ${m}: ${r.status} ${txt.slice(0, 160)}`); continue;
          }
          started = true;
          const msg = await sseRead(r, send, ctl, p.local ? 120000 : tier === 'voice' ? 9000 : 20000);
          if (!msg || (!msg.content && !msg.tool_calls)) { send(null); errors.push(`${p.name} ${m}: bo'sh javob`); continue; }
          if (typeof msg.content === 'string') msg.content = msg.content.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
          return { message: msg, provider: p.name, model: m, tried: errors, streamed: true };
        } catch (err) {
          send(null);
          if (aborted.has(id)) { aborted.delete(id); return { error: { code: 'aborted', message: 'to\'xtatildi' } }; }
          if (!started && err.name !== 'AbortError') logw('STREAM ' + p.id + ': ' + err.message);
          else { netErrs++; cooldown[ck] = Date.now() + 30000; errors.push(`${p.name} ${m}: ${err.name === 'AbortError' ? 'javob kechikdi' : err.message}`); continue; }
        } finally { clearTimeout(all); clearInterval(stopper); }
      }
      try {
        let r = await fetchT(p.base.replace(/\/$/, '') + '/chat/completions', { method: 'POST', headers: headers(p), body: JSON.stringify(body) }, tier === 'voice' ? 30000 : 120000);
        let txt = await r.text();
        if (!r.ok && r.status === 400 && body.reasoning_effort && /reason/i.test(txt)) { noReason[ck] = 1; delete body.reasoning_effort; r = await fetchT(p.base.replace(/\/$/, '') + '/chat/completions', { method: 'POST', headers: headers(p), body: JSON.stringify(body) }, 120000); txt = await r.text(); }
        if (!r.ok) {
          const ra = parseInt(r.headers.get('retry-after') || '0', 10);
          if (r.status === 429 || r.status >= 500) cooldown[ck] = Date.now() + Math.max(30, Math.min(600, ra || 60)) * 1000;
          if (r.status === 401 || r.status === 403) cooldown[ck] = Date.now() + 10 * 60 * 1000;
          errors.push(`${p.name} ${m}: ${r.status} ${txt.slice(0, 160)}`);
          continue; // next model / provider
        }
        const j = JSON.parse(txt);
        const msg = j.choices && j.choices[0] && j.choices[0].message;
        if (!msg) { errors.push(`${p.name} ${m}: bo'sh javob`); continue; }
        if (typeof msg.content === 'string') msg.content = msg.content.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
        delete msg.reasoning; delete msg.reasoning_content; delete msg.reasoning_details;
        return { message: msg, provider: p.name, model: m, tried: errors };
      } catch (err) {
        if (!p.local) netErrs++;
        cooldown[ck] = Date.now() + (p.local ? 15000 : 30000);
        errors.push(`${p.name} ${m}: ${err.name === 'AbortError' ? 'vaqt tugadi' : err.message}`);
      }
    }
  }
  const internetAttempts = provs.filter(p => !p.local).length;
  if (netErrs >= internetAttempts && !(await online())) return { error: { code: 'offline', message: 'Internet yo\'q' } };
  logw('ROUTER: ' + errors.join(' | '));
  return { error: { code: 'rate_limited', message: 'Barcha modellar band yoki xato berdi:\n' + errors.join('\n') } };
});

ipcMain.handle('llm:models', async (e, pid) => {
  const p = loadCfg().providers.find(x => x.id === pid);
  if (!p || !p.key) return { error: 'Avval API kalitni kiriting va saqlang.' };
  try {
    const r = await fetchT(p.base.replace(/\/$/, '') + '/models', { headers: headers(p) }, 30000);
    const t = await r.text(); if (!r.ok) return { error: r.status + ' ' + t.slice(0, 200) };
    const j = JSON.parse(t); let list = (j.data || j.models || []).map(x => ({ id: (x.id || x.name || '').replace(/^models\//, ''), free: !!(x.pricing && +x.pricing.prompt === 0 && +x.pricing.completion === 0) }));
    if (pid === 'openrouter') list = list.filter(x => x.free || /:free$/.test(x.id) || x.id === 'openrouter/free');
    return { models: list.filter(x => x.id && !/whisper|embed|tts|guard|image|vision-only|audio/i.test(x.id)).map(x => x.id) };
  } catch (err) { return { error: err.message }; }
});

ipcMain.handle('llm:test', async (e, pid) => {
  const p = loadCfg().providers.find(x => x.id === pid);
  if (!p || !p.key) return { error: 'Kalit yo\'q' };
  for (const m of p.models) {
    try {
      const r = await fetchT(p.base.replace(/\/$/, '') + '/chat/completions', { method: 'POST', headers: headers(p), body: JSON.stringify({ model: m, messages: [{ role: 'user', content: 'Faqat "OK" deb javob ber.' }], max_tokens: 20 }) }, 40000);
      const t = await r.text(); if (r.ok) return { ok: true, model: m };
      if (m === p.models[p.models.length - 1]) return { error: r.status + ' ' + t.slice(0, 200) };
    } catch (err) { if (m === p.models[p.models.length - 1]) return { error: err.message }; }
  }
  return { error: 'model yo\'q' };
});

// Ovozni matnga: o'zbek tilini Gemini eng yaxshi taniydi — kalit bo'lsa birinchi u; bo'lmasa (yoki band bo'lsa) Groq Whisper
const STT_PROMPT = "Bu audioda o'zbek (lotin yozuvida) yoki rus tilida ovozli yordamchi Jarvis'ga berilgan buyruq yoki savol bor. Aytilgan gapni AYNAN, to'liq va to'g'ri imlo bilan yozib ber: o'zbekcha bo'lsa o'zbek lotin yozuvida (o', g', sh, ch, ng, ʼ belgilari bilan), ruscha bo'lsa ruscha. Tez-tez uchraydigan so'zlar: Jarvis, dalolatnoma, nazorat o'lchovi, smeta, MTT, MFY, tuman, viloyat, Telegram, Gmail, Drive, eslatma, Loyiha, Blender. Raqamlarni raqam bilan yoz. Hech qanday izoh, tarjima yoki qo'shimcha so'z yozma. Gap bo'lmasa yoki faqat shovqin bo'lsa — bo'sh qoldir.", WHISPER_PROMPT = "Jarvis, assalomu alaykum. Dalolatnoma, nazorat o'lchovi, smeta, MTT, MFY, Sirdaryo, Guliston, Yangiyer, Xovos, Boyovut. Eslatma qo'y, xabar yoz, Telegram, Gmail.";
// ovoz uchun eng tezi: Flash-Lite (o'ylashsiz)
function sttModel(gm) { const l = gm.models || []; return l.find(m => /flash-lite/.test(m)) || l.find(m => /flash/.test(m) && !/image|tts|live|audio|thinking/i.test(m)) || 'gemini-flash-lite-latest'; }
async function geminiStt(key, model, data, mime) {
  const mk = thin => JSON.stringify({ contents: [{ parts: [{ inlineData: { mimeType: (mime || 'audio/wav').split(';')[0], data: Buffer.from(data).toString('base64') } }, { text: STT_PROMPT }] }], generationConfig: Object.assign({ temperature: 0 }, thin ? { thinkingConfig: { thinkingBudget: 0 } } : {}) });
  for (const thin of [true, false]) {
    const r = await fetchT('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: mk(thin) }, 45000);
    const t = await r.text(); if (r.status === 400 && thin) continue; if (!r.ok) return { error: 'Gemini STT: ' + r.status + ' ' + t.slice(0, 150) };
    const j = JSON.parse(t); const parts = (((j.candidates || [])[0] || {}).content || {}).parts || [];
    return { text: parts.filter(x => !x.thought).map(x => x.text || '').join(' ').trim() };
  }
  return { error: 'Gemini STT: 400' };
}
ipcMain.handle('stt', async (e, { data, mime }) => {
  const cfg = loadCfg(); const errs = []; const gm = cfg.providers.find(p => p.id === 'gemini'), g = cfg.providers.find(p => p.id === 'groq');
  if (gm && gm.key && gm.enabled !== false) { try { const r = await geminiStt(gm.key, sttModel(gm), data, mime); if (!r.error) return r; errs.push(r.error); } catch (err) { errs.push('Gemini: ' + err.message); } }
  if (g && g.key) {
    try {
      const fd = new FormData();
      fd.append('file', new Blob([Buffer.from(data)], { type: mime || 'audio/webm' }), /wav/.test(mime || '') ? 'audio.wav' : 'audio.webm');
      fd.append('model', 'whisper-large-v3'); fd.append('temperature', '0'); fd.append('prompt', WHISPER_PROMPT);
      if (cfg.sttLang && cfg.sttLang !== 'auto') fd.append('language', cfg.sttLang);
      fd.append('response_format', 'json');
      const r = await fetchT('https://api.groq.com/openai/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: 'Bearer ' + g.key }, body: fd }, 60000);
      const t = await r.text(); if (r.ok) return { text: (JSON.parse(t).text || '').trim() }; errs.push('Groq: ' + r.status + ' ' + t.slice(0, 200));
    } catch (err) { errs.push('Groq: ' + err.message); }
  }
  return { error: errs.length ? errs.join(' | ') : 'Ovozni tanish uchun Google Gemini (eng yaxshisi) yoki Groq kaliti kerak (⚙ Modellar).' };
});

ipcMain.handle('cfg:get', () => { const c = loadCfg(); return { ...c, google: { clientId: gcfg().clientId || '', hasSecret: !!gcfg().clientSecret }, providers: c.providers.map(p => ({ ...p, hasKey: !!p.key, key: p.key ? '••••' + p.key.slice(-4) : '' })) }; });
ipcMain.handle('cfg:set', (e, upd) => {
  const c = loadCfg(); let keysChanged = false;
  if (upd.sttLang) c.sttLang = upd.sttLang;
  if (upd.order) c.order = upd.order;
  for (const u of upd.providers || []) {
    const p = c.providers.find(x => x.id === u.id); if (!p) continue;
    if (typeof u.enabled === 'boolean') p.enabled = u.enabled;
    if (typeof u.key === 'string' && !u.key.startsWith('••••') && u.key.trim() !== p.key) { p.key = u.key.trim(); keysChanged = true; }
    if (Array.isArray(u.models)) p.models = u.models.filter(Boolean);
  }
  if (upd.order) c.providers.sort((a, b) => upd.order.indexOf(a.id) - upd.order.indexOf(b.id));
  saveCfg({ providers: c.providers.map(({ id, key, enabled, models }) => ({ id, key, enabled, models })), sttLang: c.sttLang, order: c.providers.map(p => p.id), keysAt: keysChanged ? Date.now() : (rawCfg().keysAt || 0) });
  return true;
});
ipcMain.handle('store:get', () => { try { return JSON.parse(fs.readFileSync(STORE_FILE(), 'utf8')); } catch (e) { return null; } });
ipcMain.handle('store:set', (e, v) => { fs.mkdirSync(path.dirname(STORE_FILE()), { recursive: true }); fs.writeFileSync(STORE_FILE(), JSON.stringify(v)); return true; });
ipcMain.handle('open', (e, url) => { if (/^https?:\/\//.test(url)) shell.openExternal(url); });


/* ================= GOOGLE (OAuth loopback + PKCE) & DRIVE ================= */
const G_FILE = () => path.join(app.getPath('userData'), 'jarvis-google.bin');
const G_CFG = () => path.join(app.getPath('userData'), 'jarvis-google.json');
function gcfg() { try { return JSON.parse(fs.readFileSync(G_CFG(), 'utf8')); } catch (e) { return {}; } }
function sgcfg(c) { fs.mkdirSync(path.dirname(G_CFG()), { recursive: true }); fs.writeFileSync(G_CFG(), JSON.stringify(c)); }
function readTok() { try { const b = fs.readFileSync(G_FILE()); return JSON.parse(safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(b) : b.toString()); } catch (e) { return null; } }
function writeTok(t) { fs.mkdirSync(path.dirname(G_FILE()), { recursive: true }); const s = JSON.stringify(t); fs.writeFileSync(G_FILE(), safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(s) : Buffer.from(s)); }
const SCOPES = 'https://www.googleapis.com/auth/drive https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.compose https://www.googleapis.com/auth/calendar openid email';
const b64u = b => b.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
ipcMain.handle('g:setClient', (e, { clientId, clientSecret }) => { const c = gcfg(); if (/^JRV1:/.test((clientId || '').trim())) { try { const j = JSON.parse(Buffer.from(clientId.trim().slice(5), 'base64').toString()); clientId = j.i; clientSecret = j.s; } catch (er) {} } if (clientId) c.clientId = clientId.trim(); if (clientSecret && !clientSecret.startsWith('••')) c.clientSecret = clientSecret.trim(); sgcfg(c); return true; });
ipcMain.handle('g:status', async () => { const t = readTok(); const sc = (t && t.scope) || ''; return { configured: !!(gcfg().clientId && gcfg().clientSecret), loggedIn: !!(t && t.refresh_token), email: t && t.email || '', gmail: /gmail/.test(sc), calendar: /calendar/.test(sc), drive: /auth\/drive/.test(sc) || (t && !t.scope) }; });
ipcMain.handle('g:logout', () => { try { fs.unlinkSync(G_FILE()); } catch (e) {} return true; });
ipcMain.handle('g:login', async () => {
  const c = gcfg(); if (!c.clientId || !c.clientSecret) return { error: 'Avval Google Client ID va Client Secret kiriting.' };
  const verifier = b64u(crypto.randomBytes(48)), challenge = b64u(crypto.createHash('sha256').update(verifier).digest()), state = b64u(crypto.randomBytes(16));
  return await new Promise(resolve => {
    const srv = http.createServer(async (req, res) => {
      const u = new URL(req.url, 'http://127.0.0.1'); const code = u.searchParams.get('code');
      if (!code && !u.searchParams.get('error')) { res.end(); return; }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      const gerr = u.searchParams.get('error');
      res.end(gerr ? '<html><body style="font-family:sans-serif;background:#03080f;color:#ffd27a;padding:60px;max-width:760px;margin:auto;line-height:1.6"><h2>JARVIS: Google ruxsat bermadi (' + gerr + ')</h2><p>Bu odatda <b>403 access_denied</b> — Google loyihangiz "Testing" holatida va sizning hisobingiz sinovchilar ro\'yxatida yo\'q.</p><ol><li><a style="color:#8be9ff" href="https://console.cloud.google.com/auth/audience">console.cloud.google.com/auth/audience</a> ni oching</li><li><b>Test users → + Add users</b> → o\'z Gmail manzilingizni yozib <b>Save</b></li><li>(yoki <b>Publish app</b> tugmasini bosing)</li><li>Jarvisga qaytib, <b>Google bilan kirish</b> ni qayta bosing</li></ol><p>"Google hasn\'t verified this app" chiqsa: <b>Advanced → Go to … (unsafe)</b> → barcha belgilarni qo\'ying → <b>Continue</b>.</p></body></html>'
        : '<html><body style="font-family:sans-serif;background:#03080f;color:#8be9ff;text-align:center;padding-top:80px"><h2>JARVIS: Google ulandi ✓</h2><p>Bu oynani yopib, Jarvisga qaytishingiz mumkin.</p></body></html>');
      srv.close();
      if (u.searchParams.get('state') !== state || !code) return resolve({ error: u.searchParams.get('error') === 'access_denied' ? '403 access_denied — Google Cloud → Audience → Test users ga o\'z Gmail\'ingizni qo\'shing (yoki Publish app), keyin qayta kiring. Batafsil yo\'riqnoma brauzerda ochildi.' : (u.searchParams.get('error') || 'state xato') });
      try {
        const r = await fetchT('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ code, client_id: c.clientId, client_secret: c.clientSecret, redirect_uri: redirect, grant_type: 'authorization_code', code_verifier: verifier }) }, 30000);
        const t = await r.json(); if (!t.refresh_token) return resolve({ error: 'Token olinmadi: ' + JSON.stringify(t).slice(0, 200) });
        let email = ''; try { email = JSON.parse(Buffer.from(t.id_token.split('.')[1], 'base64').toString()).email || ''; } catch (e) {}
        writeTok({ refresh_token: t.refresh_token, access_token: t.access_token, exp: Date.now() + (t.expires_in - 60) * 1000, email, scope: t.scope || '' });
        resolve({ ok: true, email });
      } catch (err) { resolve({ error: err.message }); }
    });
    let redirect = '';
    srv.listen(0, '127.0.0.1', () => {
      redirect = 'http://127.0.0.1:' + srv.address().port;
      const url = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: c.clientId, redirect_uri: redirect, response_type: 'code', scope: SCOPES, code_challenge: challenge, code_challenge_method: 'S256', state, access_type: 'offline', prompt: 'consent' });
      shell.openExternal(url);
    });
    setTimeout(() => { try { srv.close(); } catch (e) {} resolve({ error: 'Vaqt tugadi (5 daqiqa)' }); }, 300000);
  });
});
async function gToken() {
  const t = readTok(); if (!t || !t.refresh_token) throw Object.assign(new Error('Google\'ga kirilmagan'), { code: 'no_login' });
  if (t.access_token && t.exp > Date.now()) return t.access_token;
  const c = gcfg();
  const r = await fetchT('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: c.clientId, client_secret: c.clientSecret, refresh_token: t.refresh_token, grant_type: 'refresh_token' }) }, 20000);
  const j = await r.json(); if (!j.access_token) throw Object.assign(new Error('Token yangilanmadi: ' + (j.error_description || j.error)), { code: j.error === 'invalid_grant' ? 'relogin' : 'auth' });
  t.access_token = j.access_token; t.exp = Date.now() + (j.expires_in - 60) * 1000; writeTok(t); return t.access_token;
}
async function gfetch(url, opts = {}) {
  const tok = await gToken();
  const r = await fetchT(url, { ...opts, headers: { ...(opts.headers || {}), Authorization: 'Bearer ' + tok } }, 60000);
  if (!r.ok) { const t = await r.text();
    if (r.status === 403) { let j = {}; try { j = JSON.parse(t); } catch (e) {} const det = JSON.stringify(j); const svc = (det.match(/"service":"([^"]+)"/) || [])[1] || (url.match(/googleapis\.com\/(\w+)/) || [])[1] || ''; const act = (det.match(/"activationUrl":"([^"]+)"/) || [])[1];
      if (/SERVICE_DISABLED|accessNotConfigured|has not been used|is disabled/i.test(t)) throw Object.assign(new Error('403: Google Cloud loyihangizda ' + (svc || 'bu API') + ' yoqilmagan. Oching: ' + (act || ('https://console.cloud.google.com/apis/library/' + (svc || ''))) + ' → "Enable / Включить" ni bosing, 2-3 daqiqa kuting va qayta urinib ko\'ring.'), { code: 'api_disabled' });
      if (/insufficient|ACCESS_TOKEN_SCOPE_INSUFFICIENT|insufficientPermissions/i.test(t)) throw Object.assign(new Error('403: Google\'ga kirishda hamma ruxsatlar berilmagan. ⚙ Sozlash → Google → "Chiqish" qiling va qayta kirib, Drive, Gmail, Calendar belgilarining hammasini qo\'ying.'), { code: 'relogin' });
      if (/quota|rateLimit/i.test(t)) throw Object.assign(new Error('403: Google limitiga yetildi — birozdan keyin urinib ko\'ring.'), { code: 'quota' }); }
    throw Object.assign(new Error(r.status + ' ' + t.slice(0, 200)), { code: /storageQuota|quotaExceeded/.test(t) ? 'quota' : 'drive' }); }
  return r;
}
const MEM_FILE = 'jarvis_xotira.json', MEM_FOLDER = 'Jarvis xotira';
async function memFolder() {
  const q = encodeURIComponent(`name = '${MEM_FOLDER}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`);
  const j = await (await gfetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id)&pageSize=5`)).json();
  if (j.files && j.files[0]) return j.files[0].id;
  const c = await (await gfetch('https://www.googleapis.com/drive/v3/files?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: MEM_FOLDER, mimeType: 'application/vnd.google-apps.folder' }) })).json();
  return c.id;
}
async function memFiles(folder) {
  const q = encodeURIComponent(`name = '${MEM_FILE}' and '${folder}' in parents and trashed = false`);
  return ((await (await gfetch(`https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=modifiedTime desc&fields=files(id,modifiedTime)&pageSize=10`)).json()).files || []);
}
ipcMain.handle('g:pull', async () => {
  try { const folder = await memFolder(); const files = await memFiles(folder); if (!files.length) return { empty: true };
    const t = await (await gfetch(`https://www.googleapis.com/drive/v3/files/${files[0].id}?alt=media`)).text();
    return { content: t, id: files[0].id, modified: files[0].modifiedTime };
  } catch (e) { return { error: e.message, code: e.code || (/fetch failed|ENOTFOUND|ECONN|timeout|abort/i.test(e.message) ? 'offline' : 'drive') }; }
});
ipcMain.handle('g:push', async (e, content) => {
  try { const folder = await memFolder(); const files = await memFiles(folder);
    if (files[0]) {
      await gfetch(`https://www.googleapis.com/upload/drive/v3/files/${files[0].id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: content });
      for (const f of files.slice(2)) { try { await gfetch(`https://www.googleapis.com/drive/v3/files/${f.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ trashed: true }) }); } catch (er) {} }
      return { ok: true, id: files[0].id };
    }
    const boundary = 'jrv' + Date.now();
    const body = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: MEM_FILE, parents: [folder], mimeType: 'application/json' })}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${content}\r\n--${boundary}--`;
    const r = await (await gfetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + boundary }, body })).json();
    return { ok: true, id: r.id };
  } catch (e) { return { error: e.message, code: e.code || (/fetch failed|ENOTFOUND|ECONN|timeout|abort/i.test(e.message) ? 'offline' : 'drive') }; }
});

/* ================= API KEYS: parol bilan shifrlash (AES-256-GCM + scrypt) ================= */
ipcMain.handle('sec:export', (e, arg) => {
  const pass = typeof arg === 'string' ? arg : arg.pass, extra = typeof arg === 'string' ? null : arg.extra;
  if (!pass || pass.length < 6) return { error: 'Parol kamida 6 belgi bo\'lsin' };
  const c = loadCfg(); const data = JSON.stringify({ extra, keys: c.providers.filter(p => p.key).map(p => ({ id: p.id, key: p.key, models: p.models, enabled: p.enabled })), google: gcfg(), sttLang: c.sttLang, order: c.order });
  const salt = crypto.randomBytes(16), iv = crypto.randomBytes(12), key = crypto.scryptSync(pass, salt, 32, { N: 16384 });
  const ci = crypto.createCipheriv('aes-256-gcm', key, iv); const enc = Buffer.concat([ci.update(data, 'utf8'), ci.final()]);
  return { blob: { v: 1, salt: salt.toString('base64'), iv: iv.toString('base64'), tag: ci.getAuthTag().toString('base64'), data: enc.toString('base64') }, count: c.providers.filter(p => p.key).length };
});

/* ================= KALITLAR: Google hisobi bilan avtomatik (parolsiz) ================= */
// Kalitlar Google Drive'dagi "Jarvis xotira/jarvis_kalitlar.json" faylida, Google hisobingizga bog'langan kalit bilan shifrlangan holda turadi.
// Shu Google hisob bilan kirilgan har qanday kompyuter yoki telefon ularni o'zi yuklab oladi.
const KEY_FILE = 'jarvis_kalitlar.json';
const autoKey = email => crypto.createHash('sha256').update('jarvis-auto-v1|' + String(email).toLowerCase().trim()).digest();
function encAuto(email, obj) { const iv = crypto.randomBytes(12); const ci = crypto.createCipheriv('aes-256-gcm', autoKey(email), iv); const d = Buffer.concat([ci.update(JSON.stringify(obj), 'utf8'), ci.final()]);
  return { v: 1, iv: iv.toString('base64'), tag: ci.getAuthTag().toString('base64'), data: d.toString('base64') }; }
function decAuto(email, b) { const dc = crypto.createDecipheriv('aes-256-gcm', autoKey(email), Buffer.from(b.iv, 'base64')); dc.setAuthTag(Buffer.from(b.tag, 'base64'));
  return JSON.parse(Buffer.concat([dc.update(Buffer.from(b.data, 'base64')), dc.final()]).toString('utf8')); }
function mergeKeys(local, remote) {
  // local/remote: {at, keys:[{id,key,models,enabled}], google:{clientId,clientSecret}}
  const out = { at: Math.max(local.at || 0, remote.at || 0), keys: [], google: {} }; const newer = (remote.at || 0) > (local.at || 0) ? remote : local, older = newer === remote ? local : remote;
  const ids = new Set([...(local.keys || []), ...(remote.keys || [])].map(k => k.id));
  for (const id of ids) { const a = (newer.keys || []).find(k => k.id === id && k.key), b = (older.keys || []).find(k => k.id === id && k.key); if (a || b) out.keys.push(a || b); }
  out.google = (newer.google && newer.google.clientId) ? newer.google : (older.google || {});
  return out;
}
const keysSig = b => JSON.stringify((b.keys || []).map(k => [k.id, k.key, k.enabled, (k.models || []).join(',')]).sort()) + '|' + ((b.google || {}).clientId || '') + ((b.google || {}).clientSecret || '');
ipcMain.handle('keys:sync', async () => {
  const t = readTok(); if (!t || !t.refresh_token || !t.email) return { skip: true };
  try {
    const folder = await memFolder();
    const q = encodeURIComponent(`name = '${KEY_FILE}' and '${folder}' in parents and trashed = false`);
    const files = ((await (await gfetch(`https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=modifiedTime desc&fields=files(id)&pageSize=5`)).json()).files || []);
    let remote = { at: 0, keys: [], google: {} };
    if (files[0]) { try { remote = decAuto(t.email, JSON.parse(await (await gfetch(`https://www.googleapis.com/drive/v3/files/${files[0].id}?alt=media`)).text())); } catch (e) { logw('KEYS decrypt: ' + e.message); } }
    const c = loadCfg(), r0 = rawCfg();
    const local = { at: r0.keysAt || 0, keys: c.providers.filter(p => p.key && !p.local).map(p => ({ id: p.id, key: p.key, models: p.models, enabled: p.enabled })), google: { clientId: gcfg().clientId || '', clientSecret: gcfg().clientSecret || '' } };
    const m = mergeKeys(local, remote);
    let pulled = 0;
    for (const k of m.keys) { const p = c.providers.find(x => x.id === k.id); if (!p) continue; if (p.key !== k.key) { p.key = k.key; pulled++; } if (k.models && k.models.length) p.models = k.models; if (typeof k.enabled === 'boolean') p.enabled = k.enabled; }
    saveCfg({ providers: c.providers.map(({ id, key, enabled, models }) => ({ id, key, enabled, models })), sttLang: c.sttLang, order: c.providers.map(p => p.id), keysAt: m.at });
    if (m.google.clientId && m.google.clientSecret) sgcfg({ ...gcfg(), clientId: m.google.clientId, clientSecret: m.google.clientSecret });
    let pushed = false;
    if (keysSig(m) !== keysSig(remote) && m.keys.length) {
      const body = JSON.stringify(encAuto(t.email, m));
      if (files[0]) await gfetch(`https://www.googleapis.com/upload/drive/v3/files/${files[0].id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body });
      else { const bd = 'jrv' + Date.now(); await gfetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + bd },
        body: `--${bd}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: KEY_FILE, parents: [folder], mimeType: 'application/json' })}\r\n--${bd}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${bd}--` }); }
      pushed = true;
    }
    return { ok: true, pulled, pushed, count: m.keys.length };
  } catch (e) { logw('KEYS: ' + e.message); return { error: e.message }; }
});
// telefon uchun ulanish kodi (Client ID + Secret) — faqat siz bosganingizda
ipcMain.handle('g:phoneCode', () => { const c = gcfg(); if (!c.clientId || !c.clientSecret) return { error: 'Avval Google Client ID/Secret kiriting' }; return { code: 'JRV1:' + Buffer.from(JSON.stringify({ i: c.clientId, s: c.clientSecret })).toString('base64') }; });

ipcMain.handle('sec:import', (e, { blob, pass }) => {
  try {
    const key = crypto.scryptSync(pass, Buffer.from(blob.salt, 'base64'), 32, { N: 16384 });
    const d = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(blob.iv, 'base64')); d.setAuthTag(Buffer.from(blob.tag, 'base64'));
    const j = JSON.parse(Buffer.concat([d.update(Buffer.from(blob.data, 'base64')), d.final()]).toString('utf8'));
    const c = loadCfg();
    for (const k of j.keys || []) { const p = c.providers.find(x => x.id === k.id); if (p) { p.key = k.key; if (k.models) p.models = k.models; if (typeof k.enabled === 'boolean') p.enabled = k.enabled; } }
    saveCfg({ providers: c.providers.map(({ id, key, enabled, models }) => ({ id, key, enabled, models })), sttLang: j.sttLang || c.sttLang, order: j.order || c.order });
    if (j.google && j.google.clientId) { const g = gcfg(); sgcfg({ ...g, ...j.google }); }
    return { ok: true, count: (j.keys || []).length, extra: j.extra || null };
  } catch (err) { return { error: 'Parol noto\'g\'ri yoki ma\'lumot buzilgan' }; }
});


/* ================= TINIQ OVOZ: Gemini TTS ================= */
let ttsCool=0;
ipcMain.handle('tts:gemini', async (e, { text, voice }) => {
  const c = loadCfg(); const g = c.providers.find(p => p.id === 'gemini'); const raw = (() => { try { return JSON.parse(fs.readFileSync(CFG_FILE(), 'utf8')); } catch (er) { return {}; } })();
  if (raw.ttsOn === false) return { error: 'off' };
  if (!g || !g.key) return { error: 'no_key' };
  if (ttsCool > Date.now()) return { error: 'cooldown' };
  const model = raw.ttsModel || 'gemini-2.5-flash-preview-tts';
  try {
    const r = await fetchT(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': g.key },
      body: JSON.stringify({ contents: [{ parts: [{ text }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice || 'Charon' } } } } }) }, 60000);
    const t = await r.text();
    if (!r.ok) { if (r.status === 429) ttsCool = Date.now() + 10 * 60 * 1000; return { error: r.status + ' ' + t.slice(0, 160) }; }
    const j = JSON.parse(t); const part = (((j.candidates || [])[0] || {}).content || {}).parts || [];
    const d = part.find(x => x.inlineData); if (!d) return { error: 'audio yo\'q' };
    const m = /rate=(\d+)/.exec(d.inlineData.mimeType || ''); return { pcm: d.inlineData.data, rate: m ? +m[1] : 24000 };
  } catch (err) { return { error: err.message }; }
});
ipcMain.handle('tts:cfg', (e, upd) => { let raw = {}; try { raw = JSON.parse(fs.readFileSync(CFG_FILE(), 'utf8')); } catch (er) {}
  if (upd) { if (typeof upd.ttsOn === 'boolean') raw.ttsOn = upd.ttsOn; if (upd.ttsModel) raw.ttsModel = upd.ttsModel.trim(); fs.mkdirSync(path.dirname(CFG_FILE()), { recursive: true }); fs.writeFileSync(CFG_FILE(), JSON.stringify(raw, null, 1)); ttsCool = 0; }
  return { ttsOn: raw.ttsOn !== false, ttsModel: raw.ttsModel || 'gemini-2.5-flash-preview-tts' }; });


/* ================= KOMPYUTERNI BOSHQARISH ================= */
const os = require('os'); const { execFile } = require('child_process');
const APPS = { word: 'winword', excel: 'excel', powerpoint: 'powerpnt', chrome: 'chrome', edge: 'msedge', firefox: 'firefox', 'fayl': 'explorer', explorer: 'explorer', provodnik: 'explorer',
  kalkulyator: 'calc', calculator: 'calc', bloknot: 'notepad', notepad: 'notepad', paint: 'mspaint', telegram: 'telegram', autocad: 'acad', photoshop: 'photoshop', 'sozlamalar': 'ms-settings:', settings: 'ms-settings:', 'vazifalar': 'taskmgr', taskmgr: 'taskmgr', cmd: 'cmd', powershell: 'powershell' };
const HOME = os.homedir(), ROOTS = ['Desktop', 'Documents', 'Downloads', 'OneDrive', 'Pictures', 'Videos', 'Music'].map(d => path.join(HOME, d)).concat(process.platform === 'win32' ? 'DEFGHIJ'.split('').map(l => l + ':\\') : []).filter(d => { try { return fs.existsSync(d); } catch (e) { return false; } });
function walk(dir, q, out, depth) { if (depth > 5 || out.length >= 60) return; let ents = []; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return; }
  for (const e of ents) { if (out.length >= 60) return; if (e.name.startsWith('.') || e.name === 'node_modules' || e.name === 'AppData') continue; const f = path.join(dir, e.name);
    if (e.name.toLowerCase().includes(q)) { let st = {}; try { st = fs.statSync(f); } catch (er) {} out.push({ path: f, dir: e.isDirectory(), size: st.size, modified: st.mtime }); }
    if (e.isDirectory()) walk(f, q, out, depth + 1); } }
async function pcAct(a) {
  try {
    switch (a.action) {
      case 'open_app': { const n = String(a.name || '').toLowerCase().trim(); const target = APPS[n] || a.name;
        if (/^https?:\/\//.test(target)) { shell.openExternal(target); return { ok: true }; }
        await new Promise((res, rej) => execFile('cmd', ['/c', 'start', '""', target], { windowsHide: true }, er => er ? rej(er) : res())); return { ok: true, opened: target }; }
      case 'open_path': { const r = await shell.openPath(a.path); return r ? { error: r } : { ok: true }; }
      case 'show_in_folder': shell.showItemInFolder(a.path); return { ok: true };
      case 'list_dir': { const d = a.path || HOME; return fs.readdirSync(d, { withFileTypes: true }).slice(0, 200).map(x => ({ name: x.name, dir: x.isDirectory() })); }
      case 'find_files': { const q = String(a.query || '').toLowerCase(); if (!q) return { error: 'query kerak' }; const out = []; for (const r of (a.root ? [a.root] : ROOTS)) walk(r, q, out, 0); return out; }
      case 'read_file': { const st = fs.statSync(a.path); if (!/\.(txt|csv|md|json|log|xml|html|ini)$/i.test(a.path)) return { error: 'Faqat matnli fayllar o\'qiladi; boshqasini open_path bilan oching.' };
        return { size: st.size, text: fs.readFileSync(a.path, 'utf8').slice(0, 20000) }; }
      case 'write_text_file': { const f = a.path || path.join(HOME, 'Desktop', a.name || 'jarvis.txt'); fs.writeFileSync(f, a.text || '', 'utf8'); return { ok: true, path: f }; }
      case 'system_info': { let disk = null; try { const s = fs.statfsSync(HOME); disk = { freeGB: +(s.bavail * s.bsize / 1e9).toFixed(1), totalGB: +(s.blocks * s.bsize / 1e9).toFixed(1) }; } catch (er) {}
        return { os: os.type() + ' ' + os.release(), host: os.hostname(), user: os.userInfo().username, cpu: os.cpus()[0] && os.cpus()[0].model, cores: os.cpus().length, ramGB: +(os.totalmem() / 1e9).toFixed(1), freeRamGB: +(os.freemem() / 1e9).toFixed(1), uptimeH: +(os.uptime() / 3600).toFixed(1), disk, roots: ROOTS }; }
      case 'powershell': return await new Promise(res => execFile('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', a.command], { timeout: 30000, windowsHide: true, maxBuffer: 2e6 },
        (er, so, se) => res({ code: er ? (er.code || 1) : 0, stdout: String(so).slice(0, 8000), stderr: String(se).slice(0, 2000) })));
      default: return { error: 'Noma\'lum amal' };
    }
  } catch (err) { return { error: err.message }; }
}
ipcMain.handle('pc', (e, a) => pcAct(a));



/* ================= MASOFAVIY KIRISH: telefon → Google Drive → shu kompyuter =================
   Telefondagi Jarvis "Jarvis masofaviy" papkasiga so'rov fayli qo'yadi; bu yerdagi Jarvis har 4 s da tekshirib,
   bajaradi va javobni o'sha papkaga yozadi. Faqat sizning Google hisobingiz; PowerShell masofadan YO'Q. */
const RELAY_NAME = 'Jarvis masofaviy'; let relayFid = null, relayBusy = false, relayBeat = 0;
const REMOTE_F = () => path.join(app.getPath('userData'), 'remote.json');
function remoteOn() { try { return JSON.parse(fs.readFileSync(REMOTE_F(), 'utf8')).on !== false; } catch (e) { return true; } }
ipcMain.handle('remote:get', () => ({ on: remoteOn(), host: os.hostname(), last: relayBeat }));
ipcMain.handle('remote:set', (e, on) => { fs.writeFileSync(REMOTE_F(), JSON.stringify({ on: !!on })); return { on: !!on }; });
async function relayFolderD() {
  if (relayFid) return relayFid;
  const q = encodeURIComponent(`name = '${RELAY_NAME}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`);
  const j = await (await gfetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id)&pageSize=5`)).json();
  if (j.files && j.files[0]) return (relayFid = j.files[0].id);
  const c = await (await gfetch('https://www.googleapis.com/drive/v3/files?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: RELAY_NAME, mimeType: 'application/vnd.google-apps.folder' }) })).json();
  return (relayFid = c.id);
}
async function relayPut(fid, name, buf, mime, existingId) {
  if (existingId) return (await gfetch(`https://www.googleapis.com/upload/drive/v3/files/${existingId}?uploadType=media&fields=id`, { method: 'PATCH', headers: { 'Content-Type': mime }, body: buf })).json();
  const bd = 'jrv' + Date.now(); const head = Buffer.from(`--${bd}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name, parents: [fid] })}\r\n--${bd}\r\nContent-Type: ${mime}\r\n\r\n`);
  const body = Buffer.concat([head, Buffer.isBuffer(buf) ? buf : Buffer.from(buf), Buffer.from(`\r\n--${bd}--\r\n`)]);
  return (await gfetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink,size', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + bd }, body })).json();
}
async function relayExec(req) {
  const a = req.args || {}; const act = req.action;
  if (act === 'status') { const inf = await pcAct({ action: 'system_info' }); return { ok: true, host: os.hostname(), info: inf }; }
  if (act === 'find_files') { const r = await pcAct({ action: 'find_files', query: a.query, root: a.root }); if (!Array.isArray(r)) return r;
    r.sort((x, y) => new Date(y.modified) - new Date(x.modified)); return { ok: true, count: r.length, files: r.slice(0, 25).map(f => ({ path: f.path, dir: f.dir, sizeKB: f.size ? Math.round(f.size / 1024) : 0, modified: f.modified })) }; }
  if (act === 'list_dir') { const r = await pcAct({ action: 'list_dir', path: a.path }); return Array.isArray(r) ? { ok: true, path: a.path || os.homedir(), items: r.slice(0, 120) } : r; }
  if (act === 'open_path') return pcAct({ action: 'open_path', path: a.path });
  if (act === 'open_app') return pcAct({ action: 'open_app', name: a.name });
  if (act === 'read_file') return pcAct({ action: 'read_file', path: a.path });
  if (act === 'get_file') {
    const st = fs.statSync(a.path); if (st.isDirectory()) return { error: 'Bu papka — ichidagi faylni tanlang' };
    if (st.size > 40 * 1024 * 1024) return { error: `Fayl katta (${Math.round(st.size / 1048576)} MB). 40 MB gacha yuboriladi — kompyuterda ochishni so'rang.` };
    const fid = await relayFolderD(); const ext = path.extname(a.path).toLowerCase();
    const mime = { '.pdf': 'application/pdf', '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.txt': 'text/plain' }[ext] || 'application/octet-stream';
    const up = await relayPut(fid, path.basename(a.path), fs.readFileSync(a.path), mime);
    return { ok: true, file: { id: up.id, name: up.name || path.basename(a.path), link: up.webViewLink || ('https://drive.google.com/file/d/' + up.id + '/view'), sizeKB: Math.round(st.size / 1024) } };
  }
  if (act === 'screenshot') {
    const d = eScreen.getPrimaryDisplay().size; const w = Math.min(1600, d.width);
    const src = (await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: w, height: Math.round(w * d.height / d.width) } }))[0]; if (!src) return { error: 'ekran olinmadi' };
    const up = await relayPut(await relayFolderD(), 'ekran-' + new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.jpg', src.thumbnail.toJPEG(82), 'image/jpeg');
    return { ok: true, file: { id: up.id, name: up.name, link: up.webViewLink || ('https://drive.google.com/file/d/' + up.id + '/view') } };
  }
  return { error: 'Masofadan bu amal ruxsat etilmagan: ' + act };
}
async function relayTick() {
  if (relayBusy || !remoteOn() || !readTok()) return; relayBusy = true;
  try {
    const fid = await relayFolderD();
    const list = async q => ((await (await gfetch(`https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(`'${fid}' in parents and trashed = false and ` + q)}&fields=files(id,name,createdTime)&pageSize=20`)).json()).files || []);
    if (Date.now() - relayBeat > 60000) {
      const ex = await list(`name = 'jv-pc-status.json'`); await relayPut(fid, 'jv-pc-status.json', JSON.stringify({ host: os.hostname(), at: Date.now(), on: true }), 'application/json', ex[0] && ex[0].id); relayBeat = Date.now();
    }
    for (const f of await list(`name contains 'jv-req-'`)) {
      let req = null; try { req = JSON.parse(await (await gfetch(`https://www.googleapis.com/drive/v3/files/${f.id}?alt=media`)).text()); } catch (e) {}
      try { await gfetch(`https://www.googleapis.com/drive/v3/files/${f.id}`, { method: 'DELETE' }); } catch (e) {}
      if (!req || !req.id || Date.now() - (req.at || 0) > 120000) continue;
      let res; try { res = await relayExec(req); } catch (e) { res = { error: e.message }; }
      await relayPut(fid, 'jv-res-' + req.id + '.json', JSON.stringify({ id: req.id, at: Date.now(), host: os.hostname(), result: res }), 'application/json');
      try { new Notification({ title: 'Jarvis — telefondan so\'rov', body: (req.action || '') + (req.args && (req.args.query || req.args.path || req.args.name) ? ': ' + (req.args.query || req.args.path || req.args.name) : '') }).show(); } catch (e) {}
    }
  } catch (e) { if (!/offline|fetch failed/i.test(e.message)) logw && logw('RELAY: ' + e.message); }
  finally { relayBusy = false; }
}
app.whenReady().then(() => setInterval(relayTick, 4000));

/* ================= INTERNET: ob-havo, yangiliklar, sahifa, vikipediya ================= */
const strip = s => String(s).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
const FEEDS = { kun: 'https://kun.uz/news/rss', daryo: 'https://daryo.uz/feed/', gazeta: 'https://www.gazeta.uz/uz/rss/', 'uza': 'https://uza.uz/uz/rss' };
const WMO = { 0: 'ochiq', 1: 'asosan ochiq', 2: 'qisman bulutli', 3: 'bulutli', 45: 'tuman', 48: 'qirovli tuman', 51: 'mayda shivalama', 53: 'shivalama', 55: 'kuchli shivalama', 61: 'yengil yomg\'ir', 63: 'yomg\'ir', 65: 'kuchli yomg\'ir', 71: 'yengil qor', 73: 'qor', 75: 'kuchli qor', 80: 'jala', 81: 'kuchli jala', 82: 'juda kuchli jala', 95: 'momaqaldiroq', 96: 'do\'lli momaqaldiroq', 99: 'kuchli do\'l' };
  /* ---------- QIDIRUV: veb, rasm, video (kalitsiz) ---------- */
const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36';
const UAD = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const ent = s => String(s || '').replace(/&quot;/g, '"').replace(/&#0?39;|&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n)).replace(/&amp;/g, '&');
const untag = s => ent(String(s || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
async function getText(url, headers) { const r = await fetchT(url, { headers: Object.assign({ 'User-Agent': UAD, 'Accept-Language': 'uz,ru;q=0.9,en;q=0.8' }, headers || {}) }, 20000); return { status: r.status, text: await r.text() }; }
async function searchWeb(q, n) {
  n = Math.min(n || 8, 15); const out = [];
  try { // DuckDuckGo (HTML)
    const r = await getText('https://html.duckduckgo.com/html/?kl=wt-wt&q=' + encodeURIComponent(q));
    const blocks = r.text.split(/<div class="result results_links/).slice(1);
    for (const b of blocks) {
      const a = /<a[^>]*class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/.exec(b); if (!a) continue;
      let url = ent(a[1]); const m = /[?&]uddg=([^&]+)/.exec(url); if (m) url = decodeURIComponent(m[1]); if (url.startsWith('//')) url = 'https:' + url;
      if (/duckduckgo\.com\/y\.js|ad_provider/.test(url)) continue;
      const sn = /class="result__snippet"[^>]*>([\s\S]*?)<\/(a|div)>/.exec(b);
      out.push({ title: untag(a[2]), url, site: host(url), snippet: sn ? untag(sn[1]) : '' }); if (out.length >= n) break;
    }
  } catch (e) {}
  if (out.length < 3) try { // zaxira: Bing
    const r = await getText('https://www.bing.com/search?setlang=uz&q=' + encodeURIComponent(q));
    for (const b of r.text.split('<li class="b_algo"').slice(1)) {
      const a = /<h2[^>]*>\s*<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/.exec(b); if (!a) continue;
      let url = ent(a[1]); const u = /[?&]u=a1([^&]+)/.exec(url); if (/bing\.com\/ck\//.test(url) && u) { try { url = atob(u[1].replace(/-/g, '+').replace(/_/g, '/')); } catch (e) {} }
      const p = /<p[^>]*>([\s\S]*?)<\/p>/.exec(b) || /class="b_lineclamp\d"[^>]*>([\s\S]*?)<\/(p|div)>/.exec(b);
      if (!out.some(x => x.url === url)) out.push({ title: untag(a[2]), url, site: host(url), snippet: p ? untag(p[1]) : '' }); if (out.length >= n) break;
    }
  } catch (e) {}
  return out;
}
async function searchImages(q, n) {
  n = Math.min(n || 12, 30); const out = [];
  const r = await getText('https://www.bing.com/images/async?first=0&count=35&mmasync=1&q=' + encodeURIComponent(q));
  const re = /class="iusc"[^>]*?\sm="([^"]+)"/g; let m;
  while ((m = re.exec(r.text)) && out.length < n) {
    try { const j = JSON.parse(ent(m[1])); if (!j.murl) continue; out.push({ title: untag(j.t || ''), image: j.murl, thumb: j.turl || j.murl, page: j.purl || j.murl, site: host(j.purl || j.murl) }); } catch (e) {}
  }
  if (!out.length) { // zaxira: DuckDuckGo rasmlari
    try {
      const p = await getText('https://duckduckgo.com/?ia=images&iax=images&q=' + encodeURIComponent(q)); const v = /vqd=["']?([\d-]+)/.exec(p.text);
      if (v) { const j = JSON.parse((await getText('https://duckduckgo.com/i.js?o=json&l=wt-wt&p=1&q=' + encodeURIComponent(q) + '&vqd=' + v[1], { Referer: 'https://duckduckgo.com/' })).text);
        (j.results || []).slice(0, n).forEach(x => out.push({ title: x.title || '', image: x.image, thumb: x.thumbnail || x.image, page: x.url, site: host(x.url) })); }
    } catch (e) {}
  }
  if (out.length < 4) { // zaxira: Wikimedia Commons (doim ochiq)
    try { const j = JSON.parse((await getText('https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=' + n + '&prop=imageinfo&iiprop=url&iiurlwidth=360&gsrsearch=' + encodeURIComponent(q))).text);
      Object.values((j.query && j.query.pages) || {}).forEach(pg => { const ii = (pg.imageinfo || [])[0]; if (ii && /\.(jpe?g|png|webp|gif)$/i.test(ii.url)) out.push({ title: (pg.title || '').replace(/^File:|\.\w+$/g, ''), image: ii.url, thumb: ii.thumburl || ii.url, page: ii.descriptionurl || ii.url, site: 'commons.wikimedia.org' }); }); } catch (e) {}
  }
  return out;
}
async function searchVideos(q, n) {
  n = Math.min(n || 6, 15); const out = [];
  const r = await getText('https://www.youtube.com/results?hl=uz&search_query=' + encodeURIComponent(q), { Cookie: 'CONSENT=YES+1; SOCS=CAI' });
  const m = /var ytInitialData\s*=\s*(\{[\s\S]*?\});\s*<\/script>/.exec(r.text) || /ytInitialData"\]\s*=\s*(\{[\s\S]*?\});/.exec(r.text);
  if (m) {
    const walk = o => { if (!o || typeof o !== 'object' || out.length >= n) return; if (o.videoRenderer) { const v = o.videoRenderer; const t = (v.title && (v.title.runs ? v.title.runs.map(x => x.text).join('') : v.title.simpleText)) || '';
        out.push({ id: v.videoId, title: t, url: 'https://www.youtube.com/watch?v=' + v.videoId, thumb: 'https://i.ytimg.com/vi/' + v.videoId + '/hqdefault.jpg', duration: (v.lengthText && v.lengthText.simpleText) || '', channel: (v.ownerText && v.ownerText.runs && v.ownerText.runs[0].text) || '', views: (v.shortViewCountText && v.shortViewCountText.simpleText) || (v.viewCountText && v.viewCountText.simpleText) || '' }); return; }
      for (const k in o) walk(o[k]); };
    try { walk(JSON.parse(m[1])); } catch (e) {}
  }
  if (!out.length) { const re = /"videoId":"([\w-]{11})"/g; const seen = new Set(); let x; while ((x = re.exec(r.text)) && out.length < n) { if (seen.has(x[1])) continue; seen.add(x[1]); out.push({ id: x[1], title: '', url: 'https://www.youtube.com/watch?v=' + x[1], thumb: 'https://i.ytimg.com/vi/' + x[1] + '/hqdefault.jpg' }); } }
  return out;
}
async function httpReq(a) {
  if (!/^https?:\/\//.test(a.url || '')) return { error: 'URL noto\'g\'ri' };
  const r = await fetchT(a.url, { method: a.method || 'GET', headers: Object.assign({ 'User-Agent': UAD }, a.headers || {}), body: a.body == null ? undefined : (typeof a.body === 'string' ? a.body : JSON.stringify(a.body)) }, Math.min(a.timeout || 30000, 60000));
  const t = await r.text(); let json = null; try { json = JSON.parse(t); } catch (e) {}
  return { status: r.status, ok: r.ok, json, text: json ? undefined : t.slice(0, 200000) };
}

  /* ---------- RASM: Lens qidiruv, AI tahrir; HUJJAT: PDF o'qish ---------- */
async function geminiKey() { const g = loadCfg().providers.find(p => p.id === 'gemini'); return g && g.key ? g : null; }
async function imgEdit({ b64, mime, prompt, images }) {
  const g = await geminiKey(); if (!g) return { error: 'Buning uchun Google Gemini kaliti kerak' };
  const model = (rawCfg().imgModel) || 'gemini-2.5-flash-image';
  try {
    const r = await fetchT(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': g.key },
      body: JSON.stringify({ contents: [{ parts: [...(b64 ? [{ inlineData: { mimeType: mime || 'image/jpeg', data: b64 } }] : []), ...((images || []).filter(x => x && x.b64).slice(0, 3).map(x => ({ inlineData: { mimeType: x.mime || 'image/jpeg', data: x.b64 } }))), { text: prompt }] }], generationConfig: { responseModalities: ['TEXT', 'IMAGE'] } }) }, 150000);
    const t = await r.text(); if (!r.ok) return { error: r.status === 429 ? 'Bepul limit tugadi — birozdan keyin urinib ko\'ring' : r.status + ' ' + t.slice(0, 160) };
    const parts = (((JSON.parse(t).candidates || [])[0] || {}).content || {}).parts || []; const im = parts.find(x => x.inlineData);
    if (!im) return { error: parts.map(x => x.text || '').join(' ').slice(0, 200) || 'Rasm qaytmadi' };
    return { b64: im.inlineData.data, mime: im.inlineData.mimeType };
  } catch (err) { return { error: err.message }; }
}
async function docRead({ b64, mime, name }) {
  const g = await geminiKey(); if (!g) return { error: 'PDF va skaner hujjatlarni o\'qish uchun Google Gemini kaliti kerak' };
  if (!/pdf|image/.test(mime || '')) return { error: 'Bu fayl turi qo\'llanmaydi: ' + (name || mime) };
  try {
    const r = await fetchT(`https://generativelanguage.googleapis.com/v1beta/models/${g.models[0] || 'gemini-flash-latest'}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': g.key },
      body: JSON.stringify({ contents: [{ parts: [{ inlineData: { mimeType: mime, data: b64 } }, { text: 'Bu hujjatning to\'liq matnini AYNAN, asl tilida chiqarib ber. Jadvallarni | belgisi bilan qator-qator yoz. Hech qanday izoh qo\'shma.' }] }], generationConfig: { temperature: 0 } }) }, 180000);
    const t = await r.text(); if (!r.ok) return { error: r.status + ' ' + t.slice(0, 160) };
    const parts = (((JSON.parse(t).candidates || [])[0] || {}).content || {}).parts || []; return { text: parts.map(x => x.text || '').join('') };
  } catch (err) { return { error: err.message }; }
}

async function lens({ b64, mime }) {
  const buf = Buffer.from(b64, 'base64');
  try {
    const fd = new FormData(); fd.append('encoded_image', new Blob([buf], { type: mime || 'image/jpeg' }), 'image.jpg'); fd.append('processed_image_dimensions', '1000,1000');
    const r = await fetchT('https://lens.google.com/v3/upload?hl=uz&re=df&ep=gsbubb&st=' + Date.now(), { method: 'POST', body: fd, redirect: 'manual', headers: { 'User-Agent': UAD } }, 30000);
    let loc = r.headers.get('location'); if (!loc) { const t = await r.text(); const m = /(https:\/\/lens\.google\.com\/search\?[^"'<\s]+)/.exec(t) || /URL='?([^"'>]+)/i.exec(t); if (m) loc = ent(m[1]); }
    if (loc) { if (loc.startsWith('/')) loc = 'https://lens.google.com' + loc; return { url: loc, site: 'lens.google.com' }; }
  } catch (e) { logw('LENS: ' + e.message); }
  try {
    const fd = new FormData(); fd.append('upfile', new Blob([buf], { type: mime || 'image/jpeg' }), 'image.jpg');
    const r = await fetchT('https://yandex.ru/images/search?rpt=imageview&format=json&request=' + encodeURIComponent('{"blocks":[{"block":"b-page_type_search-by-image__link"}]}'), { method: 'POST', body: fd, headers: { 'User-Agent': UAD } }, 30000);
    const j = await r.json(); const u = j.blocks && j.blocks[0] && j.blocks[0].params && j.blocks[0].params.url; if (u) return { url: 'https://yandex.ru/images/search?' + u, site: 'yandex.ru' };
  } catch (e) { logw('YANDEX-IMG: ' + e.message); }
  return { error: 'Rasm bo\'yicha qidiruv xizmatlari javob bermadi' };
}
ipcMain.handle('img:lens', (e, a) => lens(a || {}));
ipcMain.handle('img:edit', (e, a) => imgEdit(a || {}));
ipcMain.handle('doc:read', (e, a) => docRead(a || {}));
ipcMain.handle('file:save', async (e, { b64, name, share }) => {
  try { const dir = path.join(app.getPath('documents'), 'Jarvis'); fs.mkdirSync(dir, { recursive: true });
    let f = path.join(dir, String(name || 'fayl').replace(/[\\/:*?"<>|]+/g, ' ')); if (fs.existsSync(f)) { const ext = path.extname(f); f = f.slice(0, -ext.length || undefined) + ' (' + Date.now() % 100000 + ')' + ext; }
    fs.writeFileSync(f, Buffer.from(b64, 'base64'));
    if (share || /\.(jpe?g|png|webp)$/i.test(f)) shell.showItemInFolder(f); else shell.openPath(f);
    return { ok: true, path: f };
  } catch (err) { return { error: err.message }; }
});
/* ---------- NAMUNALAR: Google Drive'da (hamma qurilmada) ---------- */
const tplFile = (n, k) => (k || 'namuna') + '__' + String(n).replace(/['\\\/:*?"<>|]+/g, '_').slice(0, 80) + '.json';
async function tplFind(folder, n, k) { const q = encodeURIComponent(`name = '${tplFile(n, k)}' and '${folder}' in parents and trashed = false`); return ((await (await gfetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id)&pageSize=3`)).json()).files || [])[0]; }
async function tplPut({ name, json, kind }) {
  try { const folder = await memFolder(); const ex = await tplFind(folder, name, kind); let desc = ''; try { desc = (JSON.parse(json).desc || '').slice(0, 200); } catch (e) {}
    if (ex) { await gfetch(`https://www.googleapis.com/upload/drive/v3/files/${ex.id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: json }); return { ok: true }; }
    const bd = 'jrv' + Date.now();
    await gfetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + bd },
      body: `--${bd}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: tplFile(name, kind), parents: [folder], mimeType: 'application/json', description: name + (desc ? ' — ' + desc : ''), appProperties: { jarvisTpl: '1' } })}\r\n--${bd}\r\nContent-Type: application/json\r\n\r\n${json}\r\n--${bd}--` });
    return { ok: true };
  } catch (e) { return { error: e.message }; }
}
async function tplList(a) { const kind = (a && a.kind) || 'namuna';
  try { const folder = await memFolder(); const q = encodeURIComponent(`name contains '${kind}__' and '${folder}' in parents and trashed = false`);
    const fl = ((await (await gfetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,description,modifiedTime)&pageSize=100`)).json()).files || []);
    return { items: fl.map(f => { const d = f.description || ''; const i = d.indexOf(' — '); return { name: i > 0 ? d.slice(0, i) : (d || f.name.replace(new RegExp('^' + kind + '__|\\.json$', 'g'), '')), desc: i > 0 ? d.slice(i + 3) : '', at: Date.parse(f.modifiedTime) || 0 }; }) };
  } catch (e) { return { error: e.message }; }
}
async function tplGet({ name, kind }) { try { const folder = await memFolder(); const ex = await tplFind(folder, name, kind); if (!ex) return { error: 'yo\'q' }; return { json: await (await gfetch(`https://www.googleapis.com/drive/v3/files/${ex.id}?alt=media`)).text() }; } catch (e) { return { error: e.message }; } }
async function tplDel({ name, kind }) { try { const folder = await memFolder(); const ex = await tplFind(folder, name, kind); if (ex) await gfetch(`https://www.googleapis.com/drive/v3/files/${ex.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ trashed: true }) }); return { ok: true }; } catch (e) { return { error: e.message }; } }
ipcMain.handle('tpl:put', (e, a) => tplPut(a || {}));
ipcMain.handle('tpl:list', (e, a) => tplList(a));
ipcMain.handle('tpl:get', (e, a) => tplGet(a || {}));
ipcMain.handle('tpl:del', (e, a) => tplDel(a || {}));
ipcMain.handle('http', async (e, a) => { try { return await httpReq(a || {}); } catch (err) { return { error: err.message }; } });
ipcMain.handle('openInApp', (e, url) => {
  if (!/^https?:\/\//.test(url || '')) return false;
  const w = new BrowserWindow({ width: 1150, height: 820, autoHideMenuBar: true, backgroundColor: '#03080f', title: 'JARVIS — ' + url, webPreferences: { contextIsolation: true, sandbox: true } });
  w.loadURL(url); w.webContents.setWindowOpenHandler(({ url: u }) => { w.loadURL(u); return { action: 'deny' }; }); return true;
});
ipcMain.handle('web', async (e, a) => {
  try {
    if (a.action === 'search') { const r = await searchWeb(a.query || '', a.limit); return r.length ? { results: r } : { error: 'Hech narsa topilmadi yoki qidiruv xizmati javob bermadi' }; }
    if (a.action === 'images') { const r = await searchImages(a.query || '', a.limit); return r.length ? { images: r } : { error: 'Rasm topilmadi' }; }
    if (a.action === 'videos') { const r = await searchVideos(a.query || '', a.limit); return r.length ? { videos: r } : { error: 'Video topilmadi' }; }
    if (a.action === 'weather') {
      const g = await (await fetchT('https://geocoding-api.open-meteo.com/v1/search?count=1&language=ru&name=' + encodeURIComponent(a.city || 'Guliston'), {}, 15000)).json();
      const pl = g.results && g.results[0]; if (!pl) return { error: 'Shahar topilmadi' };
      const w = await (await fetchT(`https://api.open-meteo.com/v1/forecast?latitude=${pl.latitude}&longitude=${pl.longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=4`, {}, 15000)).json();
      return { place: pl.name + ', ' + (pl.country || ''), now: { temp: w.current.temperature_2m, feels: w.current.apparent_temperature, humidity: w.current.relative_humidity_2m, wind_kmh: w.current.wind_speed_10m, sky: WMO[w.current.weather_code] || w.current.weather_code },
        days: w.daily.time.map((d, i) => ({ date: d, min: w.daily.temperature_2m_min[i], max: w.daily.temperature_2m_max[i], rain_pct: w.daily.precipitation_probability_max[i], sky: WMO[w.daily.weather_code[i]] || w.daily.weather_code[i] })) };
    }
    if (a.action === 'news') {
      const srcs = a.source && FEEDS[a.source] ? [a.source] : Object.keys(FEEDS); const out = [];
      await Promise.all(srcs.map(async s => { try { const x = await (await fetchT(FEEDS[s], {}, 15000)).text();
        (x.match(/<item[\s\S]*?<\/item>/g) || []).slice(0, a.limit || 8).forEach(it => { const t = (it.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || ''; const l = (it.match(/<link>([\s\S]*?)<\/link>/) || [])[1] || ''; const d = (it.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1] || '';
          out.push({ source: s, title: strip(t.replace(/<!\[CDATA\[|\]\]>/g, '')), link: l.replace(/<!\[CDATA\[|\]\]>/g, '').trim(), date: d }); }); } catch (er) { out.push({ source: s, error: er.message }); } }));
      return out;
    }
    if (a.action === 'fetch_url') { if (!/^https?:\/\//.test(a.url || '')) return { error: 'URL noto\'g\'ri' }; const r = await fetchT(a.url, { headers: { 'User-Agent': 'Mozilla/5.0 Jarvis' } }, 20000); return { status: r.status, text: strip(await r.text()).slice(0, 12000) }; }
    if (a.action === 'wiki') { const L = a.lang || 'uz'; const s = await (await fetchT(`https://${L}.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=3&srsearch=${encodeURIComponent(a.query || '')}`, {}, 15000)).json();
      const hits = (s.query && s.query.search) || []; if (!hits.length) return { error: 'Topilmadi' };
      const sum = await (await fetchT(`https://${L}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(hits[0].title)}`, {}, 15000)).json();
      return { title: sum.title, summary: sum.extract, url: sum.content_urls && sum.content_urls.desktop.page, other: hits.slice(1).map(x => x.title) }; }
    return { error: 'Noma\'lum amal' };
  } catch (err) { return { error: /fetch failed|ENOTFOUND|abort/i.test(err.message) ? 'Internet yo\'q' : err.message }; }
});

/* ================= TELEGRAM: telefondan Jarvisga yozish / ovozli xabar ================= */
const TG = { on: false, offset: 0, code: '', polling: false, pending: new Map(), win: null };
function tgCfg() { try { return JSON.parse(fs.readFileSync(CFG_FILE(), 'utf8')).tg || {}; } catch (e) { return {}; } }
function tgSave(t) { let raw = {}; try { raw = JSON.parse(fs.readFileSync(CFG_FILE(), 'utf8')); } catch (e) {} raw.tg = { ...(raw.tg || {}), ...t }; fs.mkdirSync(path.dirname(CFG_FILE()), { recursive: true }); fs.writeFileSync(CFG_FILE(), JSON.stringify(raw, null, 1)); }
async function tgApi(m, body) { const t = tgCfg().token; const r = await fetchT(`https://api.telegram.org/bot${t}/${m}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) }, 65000); return r.json(); }
async function tgSend(chat, text) { const s = String(text || '…'); for (let i = 0; i < s.length; i += 3900) await tgApi('sendMessage', { chat_id: chat, text: s.slice(i, i + 3900) }); }
async function tgVoiceToText(fileId) {
  const f = await tgApi('getFile', { file_id: fileId }); if (!f.ok) throw new Error('fayl yo\'q');
  const buf = Buffer.from(await (await fetchT(`https://api.telegram.org/file/bot${tgCfg().token}/${f.result.file_path}`, {}, 30000)).arrayBuffer());
  const cfg = loadCfg(); const g = cfg.providers.find(p => p.id === 'groq'); if (!g || !g.key) throw new Error('Ovozni tanish uchun Groq kaliti kerak');
  const fd = new FormData(); fd.append('file', new Blob([buf], { type: 'audio/ogg' }), 'voice.ogg'); fd.append('model', 'whisper-large-v3'); if (cfg.sttLang && cfg.sttLang !== 'auto') fd.append('language', cfg.sttLang);
  const r = await fetchT('https://api.groq.com/openai/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: 'Bearer ' + g.key }, body: fd }, 60000); const j = await r.json(); return (j.text || '').trim();
}
async function tgLoop() {
  if (TG.polling) return; TG.polling = true;
  while (TG.on && tgCfg().token) {
    try {
      const u = await tgApi('getUpdates', { offset: TG.offset, timeout: 50, allowed_updates: ['message'] });
      if (!u.ok) {
          if (u.error_code === 409) { // shu bot boshqa qurilmada ham ishlayapti — bir-biriga xalaqit bermaslik uchun biri chetga chiqadi
            const now = Date.now(); TG.conf = (TG.conf || []).filter(t => now - t < 600000); TG.conf.push(now);
            if (TG.conf.length >= 3) { TG.on = false; TG.conflict = true; logw('TG: bot boshqa qurilmada ishlayapti — bu qurilmada to\'xtatildi'); break; }
            await new Promise(r => setTimeout(r, 30000 + Math.random() * 60000)); continue; }
          await new Promise(r => setTimeout(r, 10000)); continue; }
        TG.conf = [];
      for (const up of u.result) { TG.offset = up.update_id + 1; const m = up.message; if (!m) continue; const chat = m.chat.id; const owner = tgCfg().owner;
        const txt0 = (m.text || '').trim();
        if (!owner) { if (TG.code && txt0 === TG.code) { tgSave({ owner: chat, ownerName: (m.from.first_name || '') }); TG.code = ''; await tgSend(chat, '✅ Ulandingiz, ser. Endi menga yozing yoki ovozli xabar yuboring.'); TG.win && TG.win.webContents.send('tg:paired', m.from.first_name || ''); }
          else await tgSend(chat, 'Jarvis: ulanish kodini yuboring (Jarvis → ⚙ Modellar → Telegram).'); continue; }
        if (chat !== owner) { await tgSend(chat, '⛔ Bu Jarvis faqat egasi uchun ishlaydi.'); continue; }
        let text = txt0 || (m.caption || '').trim(); let file = null;
        try { if (m.voice || m.audio) { await tgApi('sendChatAction', { chat_id: chat, action: 'typing' }); text = await tgVoiceToText((m.voice || m.audio).file_id); if (text) await tgSend(chat, '🎙 ' + text); }
          else if (m.photo || m.document) { const fo = m.photo ? m.photo[m.photo.length - 1] : m.document; if ((fo.file_size || 0) > 20e6) throw new Error('Fayl 20 MB dan katta'); await tgApi('sendChatAction', { chat_id: chat, action: 'upload_document' });
            const fi = await tgApi('getFile', { file_id: fo.file_id }); if (!fi.ok) throw new Error('Faylni olib bo\'lmadi');
            const buf = Buffer.from(await (await fetchT(`https://api.telegram.org/file/bot${tgCfg().token}/${fi.result.file_path}`, {}, 60000)).arrayBuffer());
            file = { name: m.document ? (m.document.file_name || 'fayl') : 'rasm.jpg', mime: m.document ? (m.document.mime_type || '') : 'image/jpeg', b64: buf.toString('base64') };
            if (!text) text = m.photo ? 'Bu rasmda nima bor?' : 'Shu faylni o\'qib, qisqa mazmunini ayt.'; } }
        catch (er) { await tgSend(chat, '✕ ' + er.message); continue; }
        if (!text) continue; await tgApi('sendChatAction', { chat_id: chat, action: 'typing' });
        const id = 'tg' + up.update_id; const p = new Promise(res => { TG.pending.set(id, res); setTimeout(() => { if (TG.pending.has(id)) { TG.pending.delete(id); res('⌛ Jarvis javob bermadi (dastur ochiqmi?).'); } }, 180000); });
        if (TG.win && !TG.win.isDestroyed()) TG.win.webContents.send('tg:in', { id, text, file }); else TG.pending.get(id)('Jarvis oynasi yopiq.');
        p.then(ans => tgSend(chat, ans).catch(() => {}));
      }
    } catch (er) { await new Promise(r => setTimeout(r, 8000)); }
  }
  TG.polling = false;
}
ipcMain.handle('tg:file', async (e, { name, b64, mime, caption }) => { const t = tgCfg(); if (!t.token || !t.owner) return false;
  try { const fd = new FormData(); fd.append('chat_id', String(t.owner)); if (caption) fd.append('caption', caption.slice(0, 1000)); fd.append('document', new Blob([Buffer.from(b64, 'base64')], { type: mime || 'application/octet-stream' }), name);
    const r = await (await fetchT(`https://api.telegram.org/bot${t.token}/sendDocument`, { method: 'POST', body: fd }, 120000)).json(); return !!r.ok; } catch (er) { logw('TG file: ' + er.message); return false; } });
ipcMain.handle('tg:notify', async (e, text) => { const t = tgCfg(); if (!t.token || !t.owner || t.enabled === false) return false; try { await tgSend(t.owner, text); return true; } catch (er) { return false; } });
ipcMain.handle('tg:reply', (e, { id, text }) => { const f = TG.pending.get(id); if (f) { TG.pending.delete(id); f(text); } return true; });
ipcMain.handle('tg:get', () => { const t = tgCfg(); return { hasToken: !!t.token, on: TG.on, owner: !!t.owner, ownerName: t.ownerName || '', code: TG.code, enabled: t.enabled !== false, conflict: !!TG.conflict }; });
ipcMain.handle('tg:set', async (e, a) => {
  if (a.token) { const tok = a.token.trim(); const r = await (await fetchT(`https://api.telegram.org/bot${tok}/getMe`, {}, 15000)).json().catch(() => ({})); if (!r.ok) return { error: 'Token noto\'g\'ri yoki internet yo\'q' }; tgSave({ token: tok, owner: null, bot: r.result.username }); }
  if (a.unpair) tgSave({ owner: null });
  if (typeof a.enabled === 'boolean') tgSave({ enabled: a.enabled });
  const t = tgCfg(); TG.on = !!(t.token && t.enabled !== false); TG.conflict = false; TG.conf = [];
  if (TG.on && !t.owner) TG.code = String(Math.floor(100000 + Math.random() * 900000));
  if (TG.on) tgLoop();
  return { ok: true, bot: t.bot, code: TG.code, owner: !!t.owner };
});


/* ================= GEMINI LIVE: kalit va ekran rasmi ================= */
ipcMain.handle('live:cfg', () => { const c = loadCfg(); const g = c.providers.find(p => p.id === 'gemini'); let raw = {}; try { raw = JSON.parse(fs.readFileSync(CFG_FILE(), 'utf8')); } catch (e) {}
  return { key: g && g.key || '', model: raw.liveModel || 'gemini-2.5-flash-native-audio-latest', voice: raw.liveVoice || 'Charon' }; });
ipcMain.handle('live:set', (e, u) => { let raw = {}; try { raw = JSON.parse(fs.readFileSync(CFG_FILE(), 'utf8')); } catch (er) {} if (u.model) raw.liveModel = u.model.trim(); if (u.voice) raw.liveVoice = u.voice; fs.writeFileSync(CFG_FILE(), JSON.stringify(raw, null, 1)); return true; });
ipcMain.handle('screen:shot', async () => { try { const d = eScreen.getPrimaryDisplay().size; const s = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: Math.min(1600, d.width), height: Math.round(Math.min(1600, d.width) * d.height / d.width) } });
  const img = s[0].thumbnail; return { jpeg: img.toJPEG(80).toString('base64'), w: img.getSize().width, h: img.getSize().height }; } catch (err) { return { error: err.message }; } });


/* ================= GOOGLE: Gmail, Calendar, Drive (exe uchun) ================= */
const DRV = 'https://www.googleapis.com/drive/v3', GML = 'https://gmail.googleapis.com/gmail/v1/users/me', CAL = 'https://www.googleapis.com/calendar/v3';
const qs = o => Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
const gj = async (url, opts) => (await gfetch(url, opts)).json();
const hdr = (m, n) => ((m.payload && m.payload.headers) || []).find(x => x.name.toLowerCase() === n)?.value || '';
function b64d(s) { return Buffer.from(String(s || '').replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'); }
function msgText(p) { if (!p) return ''; if (p.mimeType === 'text/plain' && p.body && p.body.data) return b64d(p.body.data);
  for (const x of p.parts || []) { const t = msgText(x); if (t) return t; } if (p.mimeType === 'text/html' && p.body && p.body.data) return strip(b64d(p.body.data)); return ''; }
const fixQ = q => String(q || '').replace(/\btitle\b/g, 'name');
const FIELDS = 'files(id,name,mimeType,modifiedTime,size,webViewLink,owners(displayName),parents)';
async function readDrive(id) {
  const m = await gj(`${DRV}/files/${id}?fields=id,name,mimeType,size,webViewLink`);
  const ex = { 'application/vnd.google-apps.document': 'text/plain', 'application/vnd.google-apps.spreadsheet': 'text/csv', 'application/vnd.google-apps.presentation': 'text/plain' }[m.mimeType];
  let text = '';
  if (ex) text = await (await gfetch(`${DRV}/files/${id}/export?mimeType=${encodeURIComponent(ex)}`)).text();
  else if (/^text\/|json|xml|csv/.test(m.mimeType)) text = await (await gfetch(`${DRV}/files/${id}?alt=media`)).text();
  else if (/wordprocessingml|msword|pdf|spreadsheetml|presentationml/.test(m.mimeType)) {
    // nusxa: Google Docs formatiga aylantirib, matnini olamiz, so'ng vaqtinchalik nusxani o'chiramiz
    const target = /spreadsheetml/.test(m.mimeType) ? 'application/vnd.google-apps.spreadsheet' : /presentationml/.test(m.mimeType) ? 'application/vnd.google-apps.presentation' : 'application/vnd.google-apps.document';
    const c = await gj(`${DRV}/files/${id}/copy?fields=id`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: '~jarvis_tmp_' + m.name, mimeType: target }) });
    try { text = await (await gfetch(`${DRV}/files/${c.id}/export?mimeType=${encodeURIComponent(target.endsWith('spreadsheet') ? 'text/csv' : 'text/plain')}`)).text(); }
    finally { try { await gfetch(`${DRV}/files/${c.id}`, { method: 'DELETE' }); } catch (er) {} }
  } else text = '(Bu fayl turini matn sifatida o\'qib bo\'lmaydi: ' + m.mimeType + ')';
  return { id: m.id, title: m.name, mimeType: m.mimeType, link: m.webViewLink, content: text.slice(0, 60000) };
}
const GAPI = {
  'Google Drive': {
    search_files: a => gj(`${DRV}/files?${qs({ q: fixQ(a.query) || 'trashed = false', pageSize: a.pageSize || 25, orderBy: a.orderBy, fields: FIELDS })}`).then(r => ({ files: (r.files || []).map(f => ({ ...f, title: f.name })) })),
    list_recent_files: a => gj(`${DRV}/files?${qs({ q: 'trashed = false', pageSize: a.pageSize || 20, orderBy: 'modifiedTime desc', fields: FIELDS })}`).then(r => ({ files: (r.files || []).map(f => ({ ...f, title: f.name })) })),
    read_file_content: a => readDrive(a.fileId || a.id),
    get_file_metadata: a => gj(`${DRV}/files/${a.fileId || a.id}?fields=*`),
    create_file: async a => { const meta = { name: a.title || a.name || 'Jarvis', mimeType: a.mimeType || (a.contentMimeType && !a.disableConversionToGoogleType && /text\/plain|markdown/.test(a.contentMimeType) ? 'application/vnd.google-apps.document' : undefined), parents: a.parentId ? [a.parentId] : undefined };
      if (!a.textContent) return gj(`${DRV}/files?fields=id,name,webViewLink`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(meta) });
      const bd = 'jrv' + Date.now(); const body = `--${bd}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${bd}\r\nContent-Type: ${a.contentMimeType || 'text/plain'}; charset=UTF-8\r\n\r\n${a.textContent}\r\n--${bd}--`;
      return gj(`https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink`, { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + bd }, body }); },
    trash_file: a => gj(`${DRV}/files/${a.fileId || a.id}?fields=id,trashed`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ trashed: true }) })
  },
  'Gmail': {
    search_threads: async a => { const r = await gj(`${GML}/threads?${qs({ q: a.query || 'in:inbox', maxResults: Math.min(a.pageSize || a.maxResults || 20, 40) })}`);
      const th = await Promise.all((r.threads || []).map(async t => { const d = await gj(`${GML}/threads/${t.id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`); const m = (d.messages || [])[0] || {}; const l = (d.messages || []).slice(-1)[0] || m;
        return { id: t.id, subject: hdr(m, 'subject'), from: hdr(l, 'from'), date: hdr(l, 'date'), snippet: l.snippet || t.snippet, messages: (d.messages || []).length, unread: (l.labelIds || []).includes('UNREAD') }; }));
      return { threads: th }; },
    get_thread: async a => { const d = await gj(`${GML}/threads/${a.threadId || a.id}?format=full`);
      return { id: d.id, messages: (d.messages || []).map(m => ({ id: m.id, from: hdr(m, 'from'), to: hdr(m, 'to'), date: hdr(m, 'date'), subject: hdr(m, 'subject'), plainText: msgText(m.payload).slice(0, 15000) })) }; },
    get_message: async a => { const m = await gj(`${GML}/messages/${a.messageId || a.id}?format=full`); return { id: m.id, from: hdr(m, 'from'), to: hdr(m, 'to'), date: hdr(m, 'date'), subject: hdr(m, 'subject'), plainText: msgText(m.payload).slice(0, 15000) }; },
    list_labels: () => gj(`${GML}/labels`),
    create_draft: async a => { const raw = [`To: ${a.to || ''}`, a.cc ? `Cc: ${a.cc}` : '', `Subject: =?UTF-8?B?${Buffer.from(a.subject || '').toString('base64')}?=`, 'MIME-Version: 1.0', 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', Buffer.from(a.body || a.text || '').toString('base64')].filter(x => x !== '').join('\r\n').replace('Content-Transfer-Encoding: base64\r\n', 'Content-Transfer-Encoding: base64\r\n\r\n');
      return gj(`${GML}/drafts`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: { raw: Buffer.from(raw).toString('base64url'), threadId: a.threadId } }) }); }
  },
  'Google Calendar': {
    list_calendars: () => gj(`${CAL}/users/me/calendarList`).then(r => ({ calendars: (r.items || []).map(c => ({ id: c.id, summary: c.summary, primary: !!c.primary })) })),
    list_events: a => gj(`${CAL}/calendars/${encodeURIComponent(a.calendarId || 'primary')}/events?${qs({ timeMin: a.timeMin || new Date().toISOString(), timeMax: a.timeMax, maxResults: a.maxResults || 50, singleEvents: true, orderBy: 'startTime' })}`).then(r => ({ events: (r.items || []).map(e => ({ id: e.id, summary: e.summary, start: e.start, end: e.end, location: e.location, description: (e.description || '').slice(0, 500) })) })),
    search_events: a => gj(`${CAL}/calendars/primary/events?${qs({ q: a.query, timeMin: a.timeMin, timeMax: a.timeMax, maxResults: 30, singleEvents: true, orderBy: 'startTime' })}`).then(r => ({ events: (r.items || []).map(e => ({ id: e.id, summary: e.summary, start: e.start, end: e.end, location: e.location })) })),
    get_event: a => gj(`${CAL}/calendars/primary/events/${a.eventId || a.id}`),
    create_event: a => { const tz = 'Asia/Tashkent'; const t = v => /T/.test(v || '') ? { dateTime: v, timeZone: tz } : { date: v };
      return gj(`${CAL}/calendars/primary/events`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ summary: a.summary || a.title, description: a.description, location: a.location, start: t(a.start || a.startTime), end: t(a.end || a.endTime || a.start), reminders: { useDefault: true } }) }); }
  }
};
const GSCHEMA = {
  search_files: { query: 'Drive qidiruv sintaksisi: name contains \'...\', fullText contains \'...\', mimeType = \'...\'', pageSize: 'number', orderBy: 'masalan modifiedTime desc' }, list_recent_files: { pageSize: 'number' },
  read_file_content: { fileId: '*fayl id' }, get_file_metadata: { fileId: '*' }, create_file: { title: '*nomi', textContent: 'matn', contentMimeType: 'text/plain', parentId: '' }, trash_file: { fileId: '*' },
  search_threads: { query: 'Gmail qidiruv: from:, subject:, newer_than:7d, is:unread', pageSize: 'number' }, get_thread: { threadId: '*' }, get_message: { messageId: '*' }, list_labels: {},
  create_draft: { to: '*email', subject: '*', body: '*matn', cc: '', threadId: 'javob uchun' },
  list_calendars: {}, list_events: { timeMin: 'ISO sana-vaqt', timeMax: 'ISO', maxResults: 'number' }, search_events: { query: '*', timeMin: '', timeMax: '' }, get_event: { eventId: '*' },
  create_event: { summary: '*', start: '*2026-11-12T09:00:00 yoki 2026-11-12', end: '*', description: '', location: '' }
};
ipcMain.handle('gapi:list', async () => { const t = readTok(); if (!t || !t.refresh_token) return { servers: [] }; const sc = t.scope || 'drive';
  return { servers: Object.keys(GAPI).filter(s => s === 'Google Drive' ? true : s === 'Gmail' ? /gmail/.test(sc) : /calendar/.test(sc)).map(s => ({ server: s, authStatus: 'connected', tools: Object.keys(GAPI[s]).map(name => ({ name, description: '' })) })) }; });
ipcMain.handle('gapi:describe', (e, { tool }) => { const s = GSCHEMA[tool]; if (!s) return null; const props = {}, req = [];
  for (const k in s) { props[k] = { type: s[k] === 'number' ? 'number' : 'string', description: String(s[k]).replace(/^\*/, '') }; if (String(s[k]).startsWith('*')) req.push(k); }
  return { inputSchema: { type: 'object', properties: props, required: req } }; });
ipcMain.handle('gapi:call', async (e, { server, tool, input }) => {
  const f = GAPI[server] && GAPI[server][tool]; if (!f) return { error: { code: 'not_in_manifest', message: 'Bunday vosita yo\'q' } };
  try { return { payload: await f(input || {}) }; }
  catch (err) { const m = String(err.message || err); return { error: { code: err.code === 'no_login' ? 'server_not_connected' : /\b401\b|invalid_grant|relogin/.test(m) || err.code === 'relogin' ? 'needs_reauth' : /fetch failed|ENOTFOUND|abort/i.test(m) ? 'server_unavailable' : 'tool_error', message: m.slice(0, 400) } }; }
});


/* ================= OLLAMA: o'rnatish va model yuklash ================= */
const OLL = 'http://127.0.0.1:11434';
ipcMain.handle('ollama:status', async () => { let installed = false; try { installed = fs.existsSync(path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Ollama', 'ollama.exe')); } catch (e) {}
  try { const r = await fetchT(OLL + '/api/tags', {}, 3000); const j = await r.json(); return { running: true, installed: true, models: (j.models || []).map(m => m.name) }; } catch (e) { return { running: false, installed, models: [] }; } });
ipcMain.handle('ollama:install', async e => {
  try { const send = s => TG.win && TG.win.webContents.send('ollama:progress', s);
    const f = path.join(app.getPath('temp'), 'OllamaSetup.exe'); send({ status: 'Ollama yuklab olinmoqda…' });
    const r = await fetchT('https://ollama.com/download/OllamaSetup.exe', {}, 900000); if (!r.ok) return { error: 'Yuklab bo\'lmadi: ' + r.status };
    const total = +r.headers.get('content-length') || 0; const out = fs.createWriteStream(f); let got = 0; const rd = r.body.getReader();
    for (;;) { const { done, value } = await rd.read(); if (done) break; out.write(Buffer.from(value)); got += value.length; if (got % (5 << 20) < value.length) send({ status: 'Ollama yuklab olinmoqda', completed: got, total }); }
    await new Promise(res => out.end(res)); send({ status: 'O\'rnatilmoqda…' });
    await new Promise((res, rej) => execFile(f, ['/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART'], { windowsHide: true }, er => er ? rej(er) : res()));
    for (let i = 0; i < 30; i++) { try { await fetchT(OLL + '/api/tags', {}, 2000); return { ok: true }; } catch (er) { await new Promise(r2 => setTimeout(r2, 2000)); } }
    try { execFile(path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Ollama', 'ollama app.exe'), [], { windowsHide: true }); } catch (er) {}
    return { ok: true };
  } catch (err) { return { error: err.message }; } });
ipcMain.handle('ollama:pull', async (e, model) => {
  try { const r = await fetchT(OLL + '/api/pull', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model, stream: true }) }, 3600000);
    if (!r.ok) return { error: 'Ollama javob bermadi (' + r.status + ')' };
    const rd = r.body.getReader(); let buf = '', last = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; buf += Buffer.from(value).toString(); let i;
      while ((i = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); try { const j = JSON.parse(line); if (j.error) return { error: j.error };
        if (Date.now() - last > 400 || j.status === 'success') { last = Date.now(); TG.win && TG.win.webContents.send('ollama:progress', { status: j.status, completed: j.completed || 0, total: j.total || 0 }); } } catch (er) {} } }
    // oflayn modelni ro'yxatga qo'yish
    const c = loadCfg(); const p = c.providers.find(x => x.id === 'ollama'); if (p) { p.models = [model, ...p.models.filter(m => m !== model)]; p.enabled = true; saveCfg({ providers: c.providers.map(({ id, key, enabled, models }) => ({ id, key, enabled, models })), sttLang: c.sttLang, order: c.order }); }
    return { ok: true };
  } catch (err) { return { error: /ECONNREFUSED|fetch failed/.test(err.message) ? 'Ollama ishlamayapti — avval o\'rnating' : err.message }; } });


/* ================= 🩺 DIAGNOSTIKA + JURNAL ================= */
const LOG_FILE = () => path.join(app.getPath('userData'), 'jarvis-log.txt');
function logw(m) { try { const f = LOG_FILE(); if (fs.existsSync(f) && fs.statSync(f).size > 400000) fs.renameSync(f, f + '.old'); fs.appendFileSync(f, new Date().toISOString() + ' ' + String(m).replace(/(key=|Bearer |gsk_|AIza|sk-)[\w-]{6,}/g, '$1***') + '\n'); } catch (e) {} }
ipcMain.handle('log:write', (e, m) => { logw(m); return true; });
ipcMain.handle('log:read', () => { try { return fs.readFileSync(LOG_FILE(), 'utf8').split('\n').slice(-120).join('\n'); } catch (e) { return ''; } });
ipcMain.handle('diag', async () => {
  const items = []; const add = (name, ok, msg, fix) => { items.push({ name, ok, msg, fix }); if (!ok) logw('DIAG ' + name + ': ' + msg); };
  const on = await online(); add('Internet', on, on ? 'bor' : 'yo\'q', on ? '' : 'Internetga ulaning (oflayn rejimda faqat Ollama AI ishlaydi)');
  const c = loadCfg(); const active = c.providers.filter(p => p.enabled && (p.key || p.local));
  if (!active.some(p => p.key)) add('AI kalitlari', false, 'birorta kalit kiritilmagan', '⚙ Modellar → Google Gemini yoki Groq → 🔑 Kalit olish → joylang → Saqlash');
  for (const p of active) {
    let ok = false, msg = '';
    for (const m of p.models.slice(0, 2)) { try { const r = await fetchT(p.base.replace(/\/$/, '') + '/chat/completions', { method: 'POST', headers: headers(p), body: JSON.stringify({ model: m, messages: [{ role: 'user', content: 'OK deb yoz' }], max_tokens: 10 }) }, 25000);
      const t = await r.text(); if (r.ok) { ok = true; msg = m + ' ishlayapti'; break; } msg = m + ': ' + r.status + ' ' + t.slice(0, 140); } catch (err) { msg = m + ': ' + err.message; } }
    add('AI: ' + p.name, ok, msg, ok ? '' : p.local ? 'Ollama o\'rnatilmagan/ishlamayapti — ⚙ Modellar → INTERNETSIZ AI' : /401|403|invalid|API key/i.test(msg) ? 'Kalit noto\'g\'ri — qayta oling' : /404|not found|does not exist/i.test(msg) ? 'Model nomi eskirgan — "⬇ Modellarni yuklash" bilan yangisini tanlang' : /429/.test(msg) ? 'Limit tugagan — keyinroq yoki boshqa xizmat' : 'Internet yoki xizmat muammosi');
  }
  const g = c.providers.find(p => p.id === 'groq'), gm = c.providers.find(p => p.id === 'gemini');
  add('Ovozni tanish (STT)', !!((g && g.key) || (gm && gm.key)), g && g.key ? 'Groq Whisper' : gm && gm.key ? 'Gemini' : 'kalit yo\'q', 'Groq yoki Gemini kaliti kerak');
  const t = readTok(); const gc = gcfg();
  add('Google kirish', !!(t && t.refresh_token), t && t.refresh_token ? 'kirilgan: ' + (t.email || '') + (t.scope && !/gmail/.test(t.scope) ? ' (Gmail ruxsati yo\'q — qayta kiring)' : '') : gc.clientId ? 'kirilmagan' : 'Client ID kiritilmagan', '⚙ Modellar → GOOGLE XOTIRA → 1-qadam va "🔑 Google bilan kirish"');
  if (t && t.refresh_token) { try { await gToken(); const r = await (await gfetch('https://www.googleapis.com/drive/v3/about?fields=storageQuota,user')).json(); const q = r.storageQuota || {}; const full = q.limit && +q.usage >= +q.limit * 0.99;
      add('Google Drive', !full, full ? 'XOTIRA TO\'LGAN (' + (q.usage / 1e9).toFixed(1) + ' / ' + (q.limit / 1e9).toFixed(1) + ' GB)' : 'ishlayapti', full ? 'one.google.com/storage da joy bo\'shating — aks holda sinxron ishlamaydi' : '');
      try { await gfetch('https://gmail.googleapis.com/gmail/v1/users/me/labels'); add('Gmail', true, 'ishlayapti'); } catch (er) { add('Gmail', false, er.message.slice(0, 120), 'Chiqib, qayta "Google bilan kirish" (Gmail ruxsatini bering)'); }
      try { await gfetch('https://www.googleapis.com/calendar/v3/users/me/calendarList?maxResults=1'); add('Kalendar', true, 'ishlayapti'); } catch (er) { add('Kalendar', false, er.message.slice(0, 120), 'Google Cloud\'da Calendar API ni yoqing va qayta kiring'); }
    } catch (er) { add('Google token', false, er.message.slice(0, 160), /invalid_grant|relogin/.test(er.message) ? 'Qayta "Google bilan kirish"' : 'Google Cloud sozlamasini tekshiring'); } }
  try { const r = await fetchT(OLL + '/api/tags', {}, 2500); const j = await r.json(); add('Internetsiz AI (Ollama)', (j.models || []).length > 0, (j.models || []).map(m => m.name).join(', ') || 'model yo\'q', 'Modelni yuklang'); } catch (er) { add('Internetsiz AI (Ollama)', false, 'o\'rnatilmagan', 'Ixtiyoriy: ⚙ Modellar → INTERNETSIZ AI'); }
  const tg = tgCfg(); if (tg.token) add('Telegram', !!tg.owner && TG.on, TG.conflict ? 'bu bot boshqa qurilmada ishlayapti — bu yerda to\'xtatildi' : tg.owner ? (TG.on ? 'ishlayapti' : 'o\'chiq') : 'ulanmagan (kodni botga yuboring)', TG.conflict ? 'Telegram faqat bitta qurilmada yoqilsin (kompyuter tavsiya). Shu qurilmada kerak bo\'lsa — Telegram sozlamasida qayta yoqing' : '');
  return { items };
});

/* ===== LOYIHA: Blender orqali fotoreal render ===== */
let BLENDER_CACHE = null;
function blenderExe() {
  if (BLENDER_CACHE && fs.existsSync(BLENDER_CACHE)) return BLENDER_CACHE;
  const cands = [];
  for (const base of [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], 'C:\\Program Files', path.join(process.env.LOCALAPPDATA || '', 'Programs')]) {
    try { const d = path.join(base || '', 'Blender Foundation'); for (const v of fs.readdirSync(d)) { const f = path.join(d, v, 'blender.exe'); if (fs.existsSync(f)) cands.push(f); } } catch (e) {}
  }
  try { const d = path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Steam', 'steamapps', 'common', 'Blender', 'blender.exe'); if (fs.existsSync(d)) cands.push(d); } catch (e) {}
  cands.sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
  if (!cands.length && process.platform === 'win32') { try { const o = require('child_process').execFileSync('where', ['blender'], { windowsHide: true, encoding: 'utf8', timeout: 5000 }).split(/\r?\n/)[0].trim(); if (o && fs.existsSync(o)) cands.push(o); } catch (e) {} }
  BLENDER_CACHE = cands[0] || process.env.JARVIS_BLENDER || ''; return BLENDER_CACHE;
}
ipcMain.handle('blender:status', () => ({ path: blenderExe() }));
ipcMain.handle('blender:install', async () => {
  if (process.platform !== 'win32') return { error: 'Faqat Windows' };
  BLENDER_CACHE = null; if (blenderExe()) return { ok: true, already: true };
  const r = await new Promise(res => execFile('winget', ['install', '-e', '--id', 'BlenderFoundation.Blender', '--accept-package-agreements', '--accept-source-agreements', '--silent', '--disable-interactivity'], { windowsHide: true, timeout: 30 * 60000, maxBuffer: 1 << 24 }, (err, out, se) => res({ err, out: String(out || '') + String(se || '') })));
  logw('BLENDER winget: ' + (r.err ? r.err.message : 'ok') + ' ' + r.out.slice(-300));
  BLENDER_CACHE = null; if (blenderExe()) return { ok: true };
  shell.openExternal('https://www.blender.org/download/');
  return { error: 'Avtomatik o\'rnatilmadi — blender.org sahifasi ochildi, u yerdan o\'rnating' };
});
ipcMain.handle('blender:paths', (e, { name, view }) => {
  const dir = path.join(app.getPath('documents'), 'Jarvis', 'Loyihalar', String(name || 'Loyiha').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 60) || 'Loyiha');
  fs.mkdirSync(dir, { recursive: true }); const ts = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
  return { dir, out: path.join(dir, `render-${view || 'old'}-${ts}.png`), blend: path.join(dir, 'model.blend') };
});
let BLENDER_PROC = null;
ipcMain.handle('blender:render', async (e, { script, out }) => {
  const exe = blenderExe(); if (!exe) return { error: 'no_blender' };
  const f = path.join(app.getPath('temp'), 'jarvis-loyiha-' + Date.now() + '.py'); fs.writeFileSync(f, script);
  const t0 = Date.now(); let dev = '', lastErr = '';
  const code = await new Promise(res => {
    try { BLENDER_PROC = require('child_process').spawn(exe, ['-b', '--factory-startup', '-P', f], { windowsHide: true }); } catch (err) { lastErr = err.message; return res(-1); }
    const onData = d => { const t = String(d); const m = t.match(/Sample (\d+)\/(\d+)/g); if (m) { const [a, b] = m[m.length - 1].replace('Sample ', '').split('/').map(Number); try { e.sender.send('blender:progress', { p: a / b }); } catch (er) {} }
      const dv = t.match(/JARVIS_DEVICE (\w+)/); if (dv) dev = dv[1]; if (/Error|Traceback/.test(t)) lastErr = (lastErr + t).slice(-600); };
    BLENDER_PROC.stdout.on('data', onData); BLENDER_PROC.stderr.on('data', onData);
    const to = setTimeout(() => { try { BLENDER_PROC.kill(); } catch (er) {} }, 40 * 60000);
    BLENDER_PROC.on('close', c => { clearTimeout(to); res(c); }); BLENDER_PROC.on('error', err => { lastErr = err.message; res(-1); });
  });
  BLENDER_PROC = null; try { fs.unlinkSync(f); } catch (er) {}
  if (!fs.existsSync(out)) return { error: 'Render chiqmadi (kod ' + code + ')' + (lastErr ? ': ' + lastErr.slice(-300) : '') };
  return { ok: true, b64: fs.readFileSync(out).toString('base64'), out, device: dev, secs: Math.round((Date.now() - t0) / 1000) };
});
// ===== Loyiha kutubxonasi (Poly Haven CC0 + foydalanuvchi papkasi) =====
const ASSET_URL = 'https://github.com/Murodjonbest/jarvis-apk/releases/download/loyiha-assets/loyiha-assets.zip';
const ASSET_DIR = () => path.join(app.getPath('userData'), 'assets', 'loyiha');
const ULIB_DIR = () => path.join(app.getPath('documents'), 'Jarvis', 'Kutubxona');
function ulibEnsure() {
  const d = ULIB_DIR(); const info = { mashina: 'Avtomobil modellari', odam: 'Odam figuralari', daraxt: 'Daraxtlar', mebel: 'Mebel (kesma ko\'rinishda mehmonxonaga qo\'yiladi)' };
  try { for (const k of Object.keys(info)) fs.mkdirSync(path.join(d, k), { recursive: true });
    const rd = path.join(d, 'O\'QING.txt'); if (!fs.existsSync(rd)) fs.writeFileSync(rd, 'Jarvis Loyiha kutubxonasi\r\n\r\nBu papkalarga .blend, .glb, .gltf, .fbx yoki .obj modellarni tashlang — Blender render ularni avtomatik joylaydi:\r\n' + Object.entries(info).map(([k, v]) => '  ' + k + '\\  — ' + v).join('\r\n') + '\r\n\r\nO\'lcham o\'zi moslanadi (mashina 4,7 m, odam 1,75 m, daraxt loyihaga qarab).\r\nBepul modellar: BlenderKit (Blender ichida), Sketchfab (CC litsenziya), Quaternius, Kenney (CC0).\r\n');
  } catch (e) {}
  return d;
}
function assetStatus() {
  const d = ASSET_DIR(); let man = null; try { man = JSON.parse(fs.readFileSync(path.join(d, 'manifest.json'), 'utf8')); } catch (e) {}
  const lib = ulibEnsure(); const user = {};
  for (const k of ['mashina', 'odam', 'daraxt', 'mebel']) { try { user[k] = fs.readdirSync(path.join(lib, k)).filter(f => /\.(blend|glb|gltf|fbx|obj)$/i.test(f)).length; } catch (e) { user[k] = 0; } }
  return { have: !!(man && fs.existsSync(path.join(d, 'kutubxona.blend'))), dir: d, lib, user, models: man ? man.models.length : 0, tex: man ? man.tex.length : 0, hdri: man ? Object.keys(man.hdri).length : 0 };
}
function dlFollow(url, dest, onProg, depth = 0) {
  return new Promise((res, rej) => {
    const mod = url.startsWith('https') ? require('https') : require('http');
    mod.get(url, { headers: { 'User-Agent': 'Jarvis' } }, r => {
      if ([301, 302, 303, 307, 308].includes(r.statusCode) && r.headers.location && depth < 6) { r.resume(); return dlFollow(new URL(r.headers.location, url).href, dest, onProg, depth + 1).then(res, rej); }
      if (r.statusCode !== 200) { r.resume(); return rej(new Error('HTTP ' + r.statusCode)); }
      const tot = +r.headers['content-length'] || 0; let got = 0; const f = fs.createWriteStream(dest);
      r.on('data', c => { got += c.length; if (tot) onProg(got / tot, got, tot); }); r.pipe(f); f.on('finish', () => f.close(() => res(got))); r.on('error', rej); f.on('error', rej);
    }).on('error', rej);
  });
}
let ASSET_BUSY = null;
ipcMain.handle('assets:status', () => assetStatus());
ipcMain.handle('assets:get', async (e) => {
  if (ASSET_BUSY) return ASSET_BUSY;
  ASSET_BUSY = (async () => {
    const d = ASSET_DIR(), tmp = path.join(app.getPath('temp'), 'jarvis-loyiha-assets.zip');
    try {
      fs.mkdirSync(d, { recursive: true });
      await dlFollow(ASSET_URL, tmp, (p, a, b) => { try { e.sender.send('assets:progress', { p, mb: Math.round(a / 1048576), tot: Math.round(b / 1048576) }); } catch (er) {} });
      try { e.sender.send('assets:progress', { p: 1, unpack: true }); } catch (er) {}
      const run = (cmd, args) => new Promise(r => { const pr = require('child_process').spawn(cmd, args, { windowsHide: true }); pr.on('close', c => r(c)); pr.on('error', () => r(-1)); });
      let c = await run('tar', ['-xf', tmp, '-C', d]);
      if (c !== 0) c = await run('powershell', ['-NoProfile', '-Command', `Expand-Archive -LiteralPath '${tmp.replace(/'/g, "''")}' -DestinationPath '${d.replace(/'/g, "''")}' -Force`]);
      try { fs.unlinkSync(tmp); } catch (er) {}
      const st = assetStatus(); return st.have ? { ok: true, ...st } : { error: 'Arxiv ochilmadi (kod ' + c + ')' };
    } catch (err) { return { error: err.message }; } finally { ASSET_BUSY = null; }
  })();
  return ASSET_BUSY;
});
ipcMain.handle('assets:openlib', () => { const d = ulibEnsure(); shell.openPath(d); return d; });
ipcMain.handle('blender:stop', () => { try { BLENDER_PROC && BLENDER_PROC.kill(); } catch (e) {} return true; });
ipcMain.handle('blender:show', (e, { p }) => { try { shell.showItemInFolder(p); } catch (er) {} return true; });

/* ===== USTAXONA: Jarvisni tuzatish/tahrirlash/kuchaytirish — o'zgarishlar alohida qatlamda (override), zaxira va avtomatik qaytarish bilan ===== */
const OVR = () => path.join(app.getPath('userData'), 'usta', 'override');
const HIST = () => path.join(app.getPath('userData'), 'usta', 'history');
const USTA_EDIT = ['index.html', 'shim.js', 'ui.js', 'ui.css', 'notiq.html', 'oqi/index.html', 'oqi/app.js'];
const BOOT = { ok: 0, t: null, lastOk: 0, safeAt: 0, lastErr: '' };
let USTAWIN = null;
function baseFile(rel) { for (const d of [__dirname, BASE_APP]) { const f = path.join(d, rel); if (fs.existsSync(f)) return f; } return null; }
function ustaRead(rel) { const o = path.join(OVR(), rel); if (fs.existsSync(o)) return { text: fs.readFileSync(o, 'utf8'), changed: true }; const b = baseFile(rel); return { text: b ? fs.readFileSync(b, 'utf8') : '', changed: false }; }
function ustaCheck(rel, text) {
  const vm = require('vm'); const errs = [];
  const chk = (code, where) => { try { new vm.Script(code, { filename: where }); } catch (e) { errs.push(where + ': ' + e.message); } };
  if (/\.js$/.test(rel)) chk(text, rel);
  else if (/\.html$/.test(rel)) { let i = 0; text.replace(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/gi, (m, attr, code) => { i++; if (!/module|text\/plain|json/i.test(attr)) chk(code, rel + ' #' + i); return m; }); if (!/<\/html>\s*$/i.test(text.trim()) && !/<\/body>/i.test(text)) errs.push(rel + ': HTML oxiri yo\'q'); }
  return errs;
}
function ustaSnapshot(note) { const ts = new Date().toISOString().replace(/[:.]/g, '-'); const d = path.join(HIST(), ts); fs.mkdirSync(d, { recursive: true });
  for (const rel of USTA_EDIT) { const o = path.join(OVR(), rel); if (fs.existsSync(o)) { fs.mkdirSync(path.dirname(path.join(d, rel)), { recursive: true }); fs.copyFileSync(o, path.join(d, rel)); } }
  fs.writeFileSync(path.join(d, 'izoh.txt'), String(note || '')); return ts; }
function ustaSafe(why) {
  if (!fs.existsSync(OVR()) || !fs.readdirSync(OVR()).length) return;
  if (Date.now() - BOOT.safeAt < 60000) return; BOOT.safeAt = Date.now(); BOOT.lastErr = why;
  try { ustaSnapshot('Avtomatik qaytarishdan oldin: ' + why); fs.rmSync(OVR(), { recursive: true, force: true }); } catch (e) {}
  logw('USTA: xavfsiz rejim — ' + why);
  try { new Notification({ title: 'Jarvis o\'zini tikladi', body: why + '. Oxirgi o\'zgarishlar olib tashlandi (Ustaxona → Tarix orqali qaytarish mumkin).' }).show(); } catch (e) {}
  try { MAINWIN && MAINWIN.webContents.reload(); } catch (e) {}
  try { USTAWIN && USTAWIN.webContents.send('usta:event', { type: 'rollback', why }); } catch (e) {}
}
ipcMain.handle('app:ok', () => { BOOT.ok = Date.now(); BOOT.lastOk = Date.now(); clearTimeout(BOOT.t); return true; });
ipcMain.handle('usta:files', () => USTA_EDIT.map(rel => { const r = ustaRead(rel); return { rel, size: r.text.length, changed: r.changed }; }));
ipcMain.handle('usta:read', (e, { rel }) => USTA_EDIT.includes(rel) ? ustaRead(rel) : { error: 'ruxsat yo\'q' });
ipcMain.handle('usta:write', (e, { files, note }) => {
  try { const errs = []; for (const f of files || []) { if (!USTA_EDIT.includes(f.rel)) return { error: f.rel + ' ni o\'zgartirish mumkin emas' }; errs.push(...ustaCheck(f.rel, f.text)); }
    if (errs.length) return { error: 'Kodda xato bor, saqlanmadi:\n' + errs.join('\n') };
    const ts = ustaSnapshot('O\'zgarishdan oldin: ' + (note || ''));
    for (const f of files) { const o = path.join(OVR(), f.rel); fs.mkdirSync(path.dirname(o), { recursive: true }); fs.writeFileSync(o, f.text); }
    fs.appendFileSync(path.join(app.getPath('userData'), 'usta', 'jurnal.txt'), new Date().toLocaleString('ru-RU') + ' — ' + (note || '') + ' [' + files.map(f => f.rel).join(', ') + ']\n');
    return { ok: true, backup: ts };
  } catch (err) { return { error: String(err.message || err) }; }
});
ipcMain.handle('usta:history', () => { try { return fs.readdirSync(HIST()).sort().reverse().slice(0, 40).map(ts => { let note = ''; try { note = fs.readFileSync(path.join(HIST(), ts, 'izoh.txt'), 'utf8'); } catch (e) {} return { ts, note }; }); } catch (e) { return []; } });
ipcMain.handle('usta:restore', (e, { ts }) => { try { const d = path.join(HIST(), ts); if (!fs.existsSync(d)) return { error: 'topilmadi' }; ustaSnapshot('Tiklashdan oldin'); fs.rmSync(OVR(), { recursive: true, force: true });
  for (const rel of USTA_EDIT) { const f = path.join(d, rel); if (fs.existsSync(f)) { const o = path.join(OVR(), rel); fs.mkdirSync(path.dirname(o), { recursive: true }); fs.copyFileSync(f, o); } } return { ok: true }; } catch (err) { return { error: String(err.message || err) }; } });
ipcMain.handle('usta:reset', () => { try { ustaSnapshot('Asl holatga qaytarishdan oldin'); fs.rmSync(OVR(), { recursive: true, force: true }); return { ok: true }; } catch (err) { return { error: String(err.message || err) }; } });
ipcMain.handle('usta:reload', async () => { if (!MAINWIN) return { error: 'Jarvis oynasi yo\'q' }; BOOT.ok = 0; MAINWIN.webContents.reload(); for (let i = 0; i < 80 && !BOOT.ok; i++) await new Promise(r => setTimeout(r, 250)); return BOOT.ok ? { ok: true } : { error: 'Jarvis 20 soniyada javob bermadi' }; });
ipcMain.handle('usta:status', () => { let jur = ''; try { jur = fs.readFileSync(path.join(app.getPath('userData'), 'usta', 'jurnal.txt'), 'utf8').split('\n').slice(-15).join('\n'); } catch (e) {} let log = ''; try { log = fs.readFileSync(LOG_FILE(), 'utf8').slice(-4000); } catch (e) {}
  return { version: require('./package.json').version, lastOk: BOOT.lastOk, lastErr: BOOT.lastErr, jurnal: jur, log }; });
function openUstaxona() {
  if (USTAWIN && !USTAWIN.isDestroyed()) { USTAWIN.show(); USTAWIN.focus(); return; }
  const f = [path.join(BASE_APP, 'ustaxona.html'), path.join(__dirname, 'ustaxona.html')].find(x => fs.existsSync(x));
  USTAWIN = new BrowserWindow({ width: 1280, height: 860, minWidth: 900, minHeight: 600, backgroundColor: '#070d16', title: 'Jarvis Ustaxona', autoHideMenuBar: true, icon: path.join(BASE_APP, 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
  USTAWIN.loadFile(f); USTAWIN.on('closed', () => { USTAWIN = null; });
}
ipcMain.handle('usta:open', () => { openUstaxona(); return true; });
/* 📦 Yaratilgan sahifani alohida .exe dasturga aylantirish (Jarvis'ning o'z dvigatelidan nusxa) */
ipcMain.handle('build:exe', async (e, { name, html }) => {
  try {
    if (process.platform !== 'win32') return { error: 'Faqat Windows' };
    const safe = String(name || 'Dastur').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 60) || 'Dastur';
    const srcDir = path.dirname(process.execPath); const out = path.join(app.getPath('desktop'), safe);
    if (fs.existsSync(out)) fs.rmSync(out, { recursive: true, force: true });
    fs.mkdirSync(out, { recursive: true });
    for (const ent of fs.readdirSync(srcDir, { withFileTypes: true })) {
      if (ent.name === 'resources') continue; const a = path.join(srcDir, ent.name), b = path.join(out, ent.name);
      if (ent.isDirectory()) fs.cpSync(a, b, { recursive: true }); else fs.copyFileSync(a, b);
    }
    const exeName = path.basename(process.execPath); fs.renameSync(path.join(out, exeName), path.join(out, safe + '.exe'));
    const ad = path.join(out, 'resources', 'app'); fs.mkdirSync(ad, { recursive: true });
    fs.writeFileSync(path.join(ad, 'package.json'), JSON.stringify({ name: 'jarvis-made-app', productName: safe, version: '1.0.0', main: 'main.js' }));
    fs.writeFileSync(path.join(ad, 'main.js'), `const {app,BrowserWindow,Menu}=require('electron');const path=require('path');Menu.setApplicationMenu(null);app.whenReady().then(()=>{const w=new BrowserWindow({width:1200,height:820,title:${JSON.stringify(safe)},autoHideMenuBar:true,webPreferences:{contextIsolation:true,sandbox:true}});w.loadFile(path.join(__dirname,'index.html'))});app.on('window-all-closed',()=>app.quit());`);
    fs.writeFileSync(path.join(ad, 'index.html'), String(html || ''));
    try { const ico = path.join(BASE_APP, 'icon.png'); if (fs.existsSync(ico)) fs.copyFileSync(ico, path.join(ad, 'icon.png')); } catch (er) {}
    const exe = path.join(out, safe + '.exe');
    try { await psRun(`$s=(New-Object -ComObject WScript.Shell).CreateShortcut([Environment]::GetFolderPath('Desktop')+'\\${safe.replace(/'/g, "''")}.lnk');$s.TargetPath='${exe.replace(/'/g, "''")}';$s.WorkingDirectory='${out.replace(/'/g, "''")}';$s.Save()`, 30000); } catch (er) {}
    return { ok: true, dir: out, exe };
  } catch (err) { return { error: String(err.message || err) }; }
});

function createWindow() {
  const win = new BrowserWindow({
    width: 1400, height: 900, minWidth: 900, minHeight: 600, backgroundColor: '#03080f', title: 'JARVIS',
    autoHideMenuBar: true,
    show: !process.argv.includes('--hidden') && !process.argv.includes('--notiq') && !process.argv.includes('--ustaxona'), icon: path.join(BASE_APP, 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false }
  });
  MAINWIN = win;
  win.on('close', e => { if (!app.__quitting) { e.preventDefault(); win.hide(); if (!trayTipShown) { trayTipShown = true; try { new Notification({ title: 'JARVIS fonda ishlayapti', body: '"Jarvis" deb chaqiring yoki pastdagi belgini bosing. To\'liq chiqish — belgi ustida o\'ng tugma → Chiqish.' }).show(); } catch (er) {} } } });
  makeTray();
  // NAFIS: Web Bluetooth (soat/uzuk puls datchigi) — Chromium filtrlagan birinchi qurilmani tanlaydi
  { let btCb = null, btT = null, btTo = null;
    win.webContents.on('select-bluetooth-device', (e, list, cb) => { e.preventDefault();
      if (btCb !== cb) { btCb = cb; clearTimeout(btTo); btTo = setTimeout(() => { if (btCb === cb) { btCb = null; try { cb(''); } catch (er) {} } }, 20000); }
      if (list && list.length) { clearTimeout(btT); btT = setTimeout(() => { if (btCb !== cb) return; btCb = null; clearTimeout(btTo); const d = list.find(x => x.deviceName) || list[0]; try { cb(d.deviceId); } catch (er) {} }, 1200); } });
    try { ipcMain.on('nafis:bt-cancel', () => { if (btCb) { const c = btCb; btCb = null; try { c(''); } catch (er) {} } }); } catch (er) {} }
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (url.startsWith('jarvis:')) return; e.preventDefault(); if (url.startsWith('file:')) { try { const { fileURLToPath } = require('url'); win.webContents.send('drop:path', fileURLToPath(url)); } catch (er) {} return; } shell.openExternal(url); });
  win.webContents.on('did-finish-load', () => { BOOT.ok = 0; clearTimeout(BOOT.t); BOOT.t = setTimeout(() => { if (!BOOT.ok) ustaSafe('Jarvis 40 soniyada ishga tushmadi'); }, 40000); });
  win.webContents.on('render-process-gone', (e, d) => ustaSafe('Jarvis oynasi yiqildi (' + (d && d.reason) + ')'));
  win.loadURL('jarvis://app/index.html');
  TG.win = win; const t = tgCfg(); if (t.token && t.owner && t.enabled !== false) { TG.on = true; tgLoop(); }
  if (process.argv.includes('--notiq')) openNotiq();
  if (process.argv.includes('--ustaxona')) openUstaxona();
}
app.whenReady().then(() => {
  protocol.handle('jarvis', req => { const u = new URL(req.url); const rel = decodeURIComponent(u.pathname); { const o = path.normalize(path.join(OVR(), rel)); if (o.startsWith(OVR()) && USTA_EDIT.includes(rel.replace(/^\/+/, '')) && fs.existsSync(o)) return net.fetch(pathToFileURL(o).toString()); } let f = path.normalize(path.join(__dirname, rel)); if (!f.startsWith(__dirname)) return new Response('no', { status: 403 }); if (!fs.existsSync(f) && BASE_APP !== __dirname) { const g = path.normalize(path.join(BASE_APP, rel)); if (g.startsWith(BASE_APP)) f = g; } return net.fetch(pathToFileURL(f).toString()); });
  session.defaultSession.webRequest.onBeforeSendHeaders({ urls: ['*://*.youtube.com/*', '*://*.youtube-nocookie.com/*', '*://*.googlevideo.com/*', '*://*.ytimg.com/*'] }, (d, cb) => { const h = d.requestHeaders; if (!h.Referer || /^jarvis:/.test(h.Referer)) h.Referer = 'https://jarvis.uz/'; cb({ requestHeaders: h }); });
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(['media', 'clipboard-sanitized-write', 'clipboard-read', 'notifications'].includes(perm)));
  session.defaultSession.setPermissionCheckHandler((wc, perm) => ['media', 'clipboard-sanitized-write'].includes(perm));
  createWindow();
});
app.on('window-all-closed', () => { if (app.__quitting) app.quit(); });
app.on('before-quit', () => { app.__quitting = true; });
let MAINWIN = null, TRAY = null, trayTipShown = false;
function showMain() { if (!MAINWIN) return; if (MAINWIN.isMinimized()) MAINWIN.restore(); MAINWIN.show(); MAINWIN.focus(); }
function makeTray() {
  if (TRAY) return;
  try {
    TRAY = new Tray(nativeImage.createFromPath(path.join(BASE_APP, 'icon.png')).resize({ width: 16, height: 16 }));
    const menu = () => Menu.buildFromTemplate([
      { label: "JARVIS'ni ochish", click: showMain },
      { label: 'Windows bilan birga ishga tushsin', type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin, click: it => { app.setLoginItemSettings({ openAtLogin: it.checked, args: ['--hidden'] }); } },
      { type: 'separator' },
      { label: 'Chiqish', click: () => { app.__quitting = true; app.quit(); } }]);
    TRAY.setToolTip('JARVIS — "Jarvis" deb chaqiring'); TRAY.setContextMenu(menu()); TRAY.on('click', showMain); TRAY.on('right-click', () => TRAY.setContextMenu(menu()));
  } catch (e) { logw('TRAY: ' + e.message); }
}
ipcMain.handle('win:show', () => { showMain(); return true; });
/* ================= NOTIQ: taqdimotni gapirib beruvchi (alohida oyna) ================= */
let NOTIQWIN = null;
function openNotiq() {
  if (NOTIQWIN && !NOTIQWIN.isDestroyed()) { if (NOTIQWIN.isMinimized()) NOTIQWIN.restore(); NOTIQWIN.show(); NOTIQWIN.focus(); return; }
  NOTIQWIN = new BrowserWindow({ width: 1360, height: 860, minWidth: 820, minHeight: 560, backgroundColor: '#050b12', title: 'NOTIQ — taqdimotni gapirib beruvchi', autoHideMenuBar: true, icon: path.join(BASE_APP, 'notiq.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false } });
  NOTIQWIN.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  NOTIQWIN.loadURL('jarvis://app/notiq.html'); NOTIQWIN.on('closed', () => { NOTIQWIN = null; });
}
ipcMain.handle('notiq:open', () => { openNotiq(); return true; });
const psRun = (script, timeout) => new Promise(res => execFile('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', script], { timeout: timeout || 180000, windowsHide: true, maxBuffer: 1 << 24 }, (err, out, se) => res({ err, out: String(out || ''), se: String(se || '') })));
// PowerPoint (yoki WPS) orqali slaydlarni asl ko'rinishda PNG qilish
ipcMain.handle('notiq:render', async (e, { b64, name }) => {
  if (process.platform !== 'win32') return { error: 'PowerPoint faqat Windows\'da' };
  const dir = path.join(app.getPath('temp'), 'notiq-' + Date.now()); fs.mkdirSync(dir, { recursive: true });
  const inp = path.join(dir, 'in.pptx'); fs.writeFileSync(inp, Buffer.from(b64, 'base64'));
  const q = s => s.replace(/'/g, "''");
  const script = `$ErrorActionPreference='Stop'
$in='${q(inp)}'; $out='${q(dir)}'
function Exp($app){ $p=$app.Presentations.Open($in,$true,$false,$false); $w=[double]$p.PageSetup.SlideWidth; $h=[double]$p.PageSetup.SlideHeight; $W=1920; $H=[int]([math]::Round(1920*$h/$w)); $i=1; foreach($s in $p.Slides){ $s.Export((Join-Path $out ("s{0:D3}.png" -f $i)),'PNG',$W,$H); $i++ }; $p.Close() }
$ok=$false
try { $pp=New-Object -ComObject PowerPoint.Application; Exp $pp; try{$pp.Quit()}catch{}; $ok=$true } catch { $e1=$_.Exception.Message }
if(-not $ok){ try { $wp=New-Object -ComObject KWPP.Application; Exp $wp; try{$wp.Quit()}catch{}; $ok=$true } catch { $e2=$_.Exception.Message } }
if($ok){ 'OK' } else { 'ERR: ' + $e1 + ' | ' + $e2 }`;
  const r = await psRun(script, 240000);
  try {
    const files = fs.readdirSync(dir).filter(f => /^s\d+\.png$/i.test(f)).sort();
    if (!files.length) { logw('NOTIQ render: ' + (r.out + r.se).slice(0, 400)); return { error: /ERR/.test(r.out) && /class not registered|80040154|ProgID/i.test(r.out) ? 'Kompyuterda PowerPoint topilmadi' : 'PowerPoint slaydlarni ocholmadi' }; }
    return { slides: files.map(f => fs.readFileSync(path.join(dir, f)).toString('base64')) };
  } finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (er) {} }
});
// MP4 video: har slayd rasmi + ovozi → ffmpeg
ipcMain.handle('notiq:video', async (e, { name, slides }) => {
  const ffUser = path.join(app.getPath('userData'), 'ffmpeg', 'ffmpeg.exe');
  let ff = [path.join(BASE_APP, 'vendor', 'ffmpeg', 'ffmpeg.exe'), path.join(__dirname, 'vendor', 'ffmpeg', 'ffmpeg.exe'), ffUser].find(f => fs.existsSync(f));
  if (!ff) { // eski o'rnatmada yo'q bo'lsa — bir marta yuklab olamiz (~30 MB)
    try { if (NOTIQWIN && !NOTIQWIN.isDestroyed()) NOTIQWIN.setProgressBar(2);
      const r = await fetchT('https://github.com/eugeneware/ffmpeg-static/releases/download/b6.0/ffmpeg-win32-x64.gz', { headers: { 'User-Agent': 'Jarvis' } }, 600000); if (!r.ok) throw new Error('HTTP ' + r.status);
      const buf = require('zlib').gunzipSync(Buffer.from(await r.arrayBuffer())); fs.mkdirSync(path.dirname(ffUser), { recursive: true }); fs.writeFileSync(ffUser, buf); ff = ffUser; }
    catch (err) { return { error: 'Video dasturi (ffmpeg) yuklab olinmadi: ' + err.message }; } }
  const dir = path.join(app.getPath('temp'), 'notiqv-' + Date.now()); fs.mkdirSync(dir, { recursive: true });
  const run = args => new Promise((res, rej) => execFile(ff, args, { windowsHide: true, maxBuffer: 1 << 24, timeout: 600000 }, (err, o, se) => err ? rej(new Error(String(se || err.message).split('\n').filter(Boolean).slice(-2).join(' '))) : res()));
  try {
    const list = [];
    for (let i = 0; i < slides.length; i++) {
      const s = slides[i]; const img = path.join(dir, `i${i}.${s.imgType || 'png'}`), wav = path.join(dir, `a${i}.wav`), seg = path.join(dir, `s${i}.mp4`);
      fs.writeFileSync(img, Buffer.from(s.img, 'base64')); const wb = Buffer.from(s.wav, 'base64'); fs.writeFileSync(wav, wb);
      let dur = 5; try { const br = wb.readUInt32LE(28); const dl = wb.length - 44; if (br > 0) dur = dl / br; } catch (er) {}
      await run(['-y', '-loop', '1', '-framerate', '30', '-i', img, '-i', wav, '-t', (dur + 0.8).toFixed(2), '-vf', 'scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=black,format=yuv420p',
        '-af', 'apad', '-c:v', 'libx264', '-preset', 'veryfast', '-tune', 'stillimage', '-crf', '20', '-r', '30', '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-ac', '2', seg]);
      list.push(`file '${seg.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`);
      if (NOTIQWIN && !NOTIQWIN.isDestroyed()) NOTIQWIN.setProgressBar((i + 1) / (slides.length + 1));
    }
    fs.writeFileSync(path.join(dir, 'list.txt'), list.join('\n'));
    const outDir = path.join(app.getPath('videos'), 'Notiq'); fs.mkdirSync(outDir, { recursive: true });
    let out = path.join(outDir, String(name || 'taqdimot').replace(/[\\/:*?"<>|]+/g, ' ').trim() + '.mp4'); if (fs.existsSync(out)) out = out.replace(/\.mp4$/, ` (${Date.now() % 100000}).mp4`);
    await run(['-y', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'), '-c', 'copy', '-movflags', '+faststart', out]);
    if (NOTIQWIN && !NOTIQWIN.isDestroyed()) NOTIQWIN.setProgressBar(-1);
    shell.showItemInFolder(out); return { ok: true, path: out };
  } catch (err) { logw('NOTIQ video: ' + err.message); if (NOTIQWIN && !NOTIQWIN.isDestroyed()) NOTIQWIN.setProgressBar(-1); return { error: err.message.slice(0, 300) }; }
  finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (er) {} }
});
// Microsoft Azure — eng tabiiy o'zbek ovozi (ixtiyoriy, o'z kalitingiz bilan)
ipcMain.handle('tts:azure', async (e, { key, region, voice, text, rate }) => {
  try {
    const lang = (voice || 'uz-UZ-SardorNeural').split('-').slice(0, 2).join('-'); const pct = Math.round(((rate || 1) - 1) * 100);
    const ssml = `<speak version="1.0" xml:lang="${lang}"><voice name="${voice}"><prosody rate="${pct >= 0 ? '+' : ''}${pct}%">${String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</prosody></voice></speak>`;
    const r = await fetchT(`https://${region || 'westeurope'}.tts.speech.microsoft.com/cognitiveservices/v1`, { method: 'POST', headers: { 'Ocp-Apim-Subscription-Key': key, 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'riff-24khz-16bit-mono-pcm', 'User-Agent': 'Notiq' }, body: ssml }, 60000);
    if (!r.ok) return { error: r.status === 401 ? 'kalit noto\'g\'ri' : r.status + ' ' + (await r.text()).slice(0, 120) };
    return { b64: Buffer.from(await r.arrayBuffer()).toString('base64') };
  } catch (err) { return { error: err.message }; }
});
// ish stoli va Pusk menyusida alohida "Notiq" belgisi (bir marta)
ipcMain.handle('file:read', async (e, { path: p } = {}) => { try { const st = fs.statSync(p); if (!st.isFile()) return { error: 'Bu fayl emas' }; if (st.size > 80 * 1024 * 1024) return { error: 'Fayl juda katta (80 MB dan ortiq)' };
  const ext = path.extname(p).toLowerCase(); const mime = { '.pdf': 'application/pdf', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.txt': 'text/plain' }[ext] || '';
  return { b64: fs.readFileSync(p).toString('base64'), name: path.basename(p), mime }; } catch (err) { return { error: String(err.message || err) }; } });
/* ===== Hujjatni Word/PowerPoint orqali PDF ga aylantirish — ko'rinish aynan asl fayldagidek bo'lishi uchun ===== */
const PDFCACHE = new Map();
async function docToPdf(buf, ext) {
  if (process.platform !== 'win32') return { error: 'Faqat Windows' };
  ext = String(ext || '').toLowerCase().replace(/^\./, '');
  const key = crypto.createHash('sha1').update(buf).digest('hex'); if (PDFCACHE.has(key)) return { pdf: PDFCACHE.get(key) };
  const dir = path.join(app.getPath('temp'), 'jpdf-' + Date.now()); fs.mkdirSync(dir, { recursive: true });
  const inp = path.join(dir, 'in.' + ext), out = path.join(dir, 'out.pdf'); fs.writeFileSync(inp, buf);
  const q = s => s.replace(/'/g, "''"); const isP = /^(pptx|ppt|pps|ppsx)$/.test(ext);
  const script = `$ErrorActionPreference='Stop'
$in='${q(inp)}'; $out='${q(out)}'; $ok=$false; $err=''
${isP ? `foreach($pid0 in @('PowerPoint.Application','KWPP.Application')){ if($ok){break}; try { $a=New-Object -ComObject $pid0; $p=$a.Presentations.Open($in,$true,$false,$false); $p.SaveAs($out,32); $p.Close(); try{$a.Quit()}catch{}; $ok=$true } catch { $err+=$_.Exception.Message+' | ' } }`
         : `foreach($pid0 in @('Word.Application','KWps.Application')){ if($ok){break}; try { $a=New-Object -ComObject $pid0; $a.Visible=$false; $a.DisplayAlerts=0; $d=$a.Documents.Open($in,$false,$true,$false); $d.ExportAsFixedFormat($out,17); $d.Close($false); try{$a.Quit()}catch{}; $ok=$true } catch { $err+=$_.Exception.Message+' | ' } }`}
if($ok -and (Test-Path $out)){ 'OK' } else { 'ERR: '+$err }`;
  try {
    const r = await psRun(script, 120000);
    if (!fs.existsSync(out)) return { error: /80040154|not registered|ProgID/i.test(r.out + r.se) ? (isP ? 'PowerPoint' : 'Word') + ' topilmadi' : 'Aylantirib bo\'lmadi' };
    const pdf = fs.readFileSync(out); PDFCACHE.set(key, pdf); if (PDFCACHE.size > 20) PDFCACHE.delete(PDFCACHE.keys().next().value); return { pdf };
  } catch (err) { return { error: String(err.message || err) }; } finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (er) {} }
}
ipcMain.handle('doc:topdf', async (e, { b64, ext } = {}) => { const r = await docToPdf(Buffer.from(b64 || '', 'base64'), ext); return r.pdf ? { b64: r.pdf.toString('base64') } : r; });

/* ===== O'QI: hujjatni asl ko'rinishda ochib, Edge'ning tabiiy o'zbek ovozida (Madina/Sardor) o'qish ===== */
let OQI = null;
function oqiRoot() { const a = path.join(__dirname, 'oqi'); return fs.existsSync(path.join(a, 'index.html')) ? a : path.join(BASE_APP, 'oqi'); }
function oqiServer() {
  if (OQI) return Promise.resolve(OQI);
  return new Promise((res, rej) => {
    const st = { token: crypto.randomBytes(16).toString('hex'), queue: [], waiters: [], mem: {}, ping: 0, V: { q: [], w: [], cw: [], done: {}, ping: 0, voices: [], ready: false, proc: null } };
    const srv = http.createServer(async (req, resp) => {
      try {
        const u = new URL(req.url, 'http://x'); const send = (code, body, ct) => { resp.writeHead(code, { 'Content-Type': ct || 'text/plain', 'Cache-Control': 'no-cache' }); resp.end(body); };
        const json = o => send(200, JSON.stringify(o), 'application/json');
        if (u.pathname.startsWith('/api/')) {
          if (u.searchParams.get('k') !== st.token) return send(403, 'no');
          if (!/^\/api\/(say|ctl|said|voices)$/.test(u.pathname)) st.ping = Date.now();
          if (u.pathname === '/api/ping') return send(200, 'jarvis');
          if (u.pathname === '/api/next') {
            if (st.queue.length) return json({ path: st.queue.shift() });
            const fn = p => { clearTimeout(t); json({ path: p }); };
            const t = setTimeout(() => { st.waiters = st.waiters.filter(w => w !== fn); json({}); }, 25000);
            st.waiters.push(fn); req.on('close', () => { clearTimeout(t); st.waiters = st.waiters.filter(w => w !== fn); }); return;
          }
          if (u.pathname === '/api/say') { const V = st.V; V.ping = Date.now(); if (V.q.length) return json(V.q.shift()); const fn = o => { clearTimeout(t); json(o); }; const t = setTimeout(() => { V.w = V.w.filter(x => x !== fn); json({}); }, 25000); V.w.push(fn); req.on('close', () => { clearTimeout(t); V.w = V.w.filter(x => x !== fn); }); return; }
          if (u.pathname === '/api/ctl') { const V = st.V; V.ping = Date.now(); const fn = o => { clearTimeout(t); json(o); }; const t = setTimeout(() => { V.cw = V.cw.filter(x => x !== fn); json({}); }, 25000); V.cw.push(fn); req.on('close', () => { clearTimeout(t); V.cw = V.cw.filter(x => x !== fn); }); return; }
          if (u.pathname === '/api/said') { const V = st.V; const id = u.searchParams.get('id'); const cb = V.done[id]; if (cb) { delete V.done[id]; cb({ ok: u.searchParams.get('ok') === '1', error: u.searchParams.get('err') || '' }); } return send(200, 'ok'); }
          if (u.pathname === '/api/voices' && req.method === 'POST') { const ch = []; for await (const c of req) ch.push(c); try { st.V.voices = JSON.parse(Buffer.concat(ch).toString()); } catch (e) {} st.V.ready = true; return send(200, 'ok'); }
          if (u.pathname === '/api/topdf' && req.method === 'POST') { const ch = []; for await (const c of req) ch.push(c); const r = await docToPdf(Buffer.concat(ch), u.searchParams.get('ext')); return r.pdf ? send(200, r.pdf, 'application/pdf') : send(422, r.error || 'xato'); }
          if (u.pathname === '/api/pick') { const { dialog } = require('electron'); const r = await dialog.showOpenDialog({ title: "O'QI — hujjatni tanlang", properties: ['openFile'], filters: [{ name: 'Hujjatlar', extensions: ['pdf', 'docx', 'pptx', 'xlsx', 'txt'] }, { name: 'Barcha fayllar', extensions: ['*'] }] }); return json({ path: r.canceled ? '' : r.filePaths[0] }); }
          if (u.pathname === '/api/file') {
            const p = u.searchParams.get('path') || '';
            if (p.startsWith('mem:')) { const b = st.mem[p]; return b ? send(200, b, 'application/octet-stream') : send(404, 'no'); }
            if (!/\.(pdf|docx|pptx|xlsx|txt|md|csv|doc|ppt|xls)$/i.test(p) || !fs.existsSync(p)) return send(404, 'no');
            resp.writeHead(200, { 'Content-Type': 'application/octet-stream' }); return fs.createReadStream(p).pipe(resp);
          }
          return send(404, 'no');
        }
        const root = oqiRoot(); const f = path.normalize(path.join(root, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname)));
        if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return send(404, 'no');
        const ct = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.css': 'text/css', '.gz': 'application/gzip' }[path.extname(f).toLowerCase()] || 'application/octet-stream';
        resp.writeHead(200, { 'Content-Type': ct, 'Cache-Control': 'no-cache' }); fs.createReadStream(f).pipe(resp);
      } catch (e) { try { resp.writeHead(500); resp.end(String(e)); } catch (er) {} }
    });
    srv.once('error', () => { srv.listen(0, '127.0.0.1'); });
    srv.on('listening', () => { st.port = srv.address().port; OQI = st; res(st); });
    srv.listen(47812, '127.0.0.1');
  });
}
let EDGE_CACHE = null;
function edgeExe() {
  if (EDGE_CACHE && fs.existsSync(EDGE_CACHE)) return EDGE_CACHE;
  const ok = x => { try { return !!x && fs.statSync(x).isFile(); } catch (e) { return false; } };
  const c = [path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Microsoft\\Edge\\Application\\msedge.exe'), path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Microsoft\\Edge\\Application\\msedge.exe'), path.join(process.env.LOCALAPPDATA || '', 'Microsoft\\Edge\\Application\\msedge.exe'), 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'];
  let f = c.find(ok);
  if (!f && process.platform === 'win32') {
    for (const k of ['HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\msedge.exe', 'HKCU\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\msedge.exe', 'HKLM\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\App Paths\\msedge.exe']) {
      try { const o = require('child_process').execFileSync('reg', ['query', k, '/ve'], { windowsHide: true, encoding: 'utf8', timeout: 5000 }); const m = o.match(/REG_(?:EXPAND_)?SZ\s+(.+msedge\.exe)/i); if (m && ok(m[1].trim().replace(/^"|"$/g, ''))) { f = m[1].trim().replace(/^"|"$/g, ''); break; } } catch (e) {}
    }
    if (!f) { try { const o = require('child_process').execFileSync('where', ['msedge'], { windowsHide: true, encoding: 'utf8', timeout: 5000 }).split(/\r?\n/)[0].trim(); if (ok(o)) f = o; } catch (e) {} }
  }
  EDGE_CACHE = f || ''; return EDGE_CACHE;
}
/* ===== JARVIS OVOZI: Edge'ning tabiiy o'zbek ovozi (Madina/Sardor) — yig'ilgan Edge oynasi DevTools protokoli orqali boshqariladi ===== */
const VC = { proc: null, ws: null, id: 0, pend: {}, ready: null, voices: [] };
function vcSend(method, params = {}) { return new Promise((res, rej) => { if (!VC.ws || VC.ws.readyState !== 1) return rej(new Error('ulanmagan')); const id = ++VC.id; VC.pend[id] = { res, rej }; VC.ws.send(JSON.stringify({ id, method, params })); }); }
function vcEval(expr, timeout) { return Promise.race([vcSend('Runtime.evaluate', { expression: expr, userGesture: true, awaitPromise: true, returnByValue: true }).then(r => r && r.result ? r.result.value : null), new Promise(r => setTimeout(() => r({ ok: false, error: 'timeout' }), timeout || 30000))]); }
async function voiceUp() {
  if (VC.ws && VC.ws.readyState === 1) return { ok: true, mode: 'cdp' };
  if (OQI && Date.now() - OQI.V.ping < 30000 && VC.proc) return { ok: true, mode: 'poll' };
  if (VC.ready) return VC.ready;
  VC.ready = (async () => {
    const edge = process.env.JARVIS_EDGE || edgeExe(); if (!edge) return { ok: false, error: 'edge_not_found' };
    const st = await oqiServer(); const prof = path.join(app.getPath('userData'), 'jarvis-voice-edge');
    const VURL = `http://127.0.0.1:${st.port}/voice.html?k=${st.token}`, VPORT = 47813;
    // Avval ochiq qolgan ovoz oynasini qayta ishlatamiz (har safar yangi Edge ochib, 15–30 s kutmaslik uchun)
    const reuse = async () => {
      let l; try { l = await (await fetchT(`http://127.0.0.1:${VPORT}/json`, {}, 1500)).json(); } catch (e) { return false; }
      const pages = l.filter(t => t.type === 'page'); const tgt = pages.find(t => /voice\.html/.test(t.url)) || pages[0]; if (!tgt) return false;
      const ok = await new Promise(res => { let ws; try { ws = new WebSocket(tgt.webSocketDebuggerUrl); } catch (e) { return res(false); } ws.onopen = () => { VC.ws = ws; res(true); }; ws.onerror = () => res(false); ws.onclose = () => { if (VC.ws === ws) VC.ws = null; };
        ws.onmessage = ev => { try { const m = JSON.parse(ev.data); const p = m.id && VC.pend[m.id]; if (p) { delete VC.pend[m.id]; m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } } catch (e) {} }; setTimeout(() => res(false), 4000); });
      if (!ok) return false;
      // ortiqcha bo'sh oynalarni yopamiz, kerakli sahifani yangi kalit bilan yuklaymiz
      for (const t of pages) if (t.id !== tgt.id) { try { await fetchT(`http://127.0.0.1:${VPORT}/json/close/${t.id}`, {}, 1500); } catch (e) {} }
      if (tgt.url !== VURL) { try { await vcSend('Page.navigate', { url: VURL }); } catch (e) {} }
      for (let i = 0; i < 40; i++) { try { if (await vcEval('typeof window.jvSay', 3000) === 'function') return true; } catch (e) {} await new Promise(r => setTimeout(r, 200)); }
      return false;
    };
    if (typeof WebSocket !== 'undefined' && await reuse()) return { ok: true, mode: 'cdp' };
    const portFile = path.join(prof, 'DevToolsActivePort'); try { fs.unlinkSync(portFile); } catch (e) {}
    try { if (VC.proc) VC.proc.kill(); } catch (e) {}
    try {
      VC.proc = require('child_process').spawn(edge, ['--app=' + VURL, '--user-data-dir=' + prof, '--remote-debugging-port=' + VPORT, '--remote-allow-origins=*', '--no-first-run', '--no-default-browser-check', '--disable-features=msEdgeSidebarV2,msHubApps,msUndersideButton', '--window-size=360,180', '--window-position=0,0', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', ...(process.env.JARVIS_EDGE_ARGS ? process.env.JARVIS_EDGE_ARGS.split(' ') : [])], { stdio: 'ignore' });
    } catch (err) { logw('VOICE spawn: ' + err.message); return { ok: false, error: 'edge_start_failed: ' + err.message }; }
    VC.proc.on('error', err => logw('VOICE proc: ' + err.message));
    VC.proc.on('exit', () => { VC.proc = null; try { VC.ws && VC.ws.close(); } catch (e) {} VC.ws = null; });
    let port = 0; for (let i = 0; i < 60 && !port; i++) { await new Promise(r => setTimeout(r, 250)); try { port = +fs.readFileSync(portFile, 'utf8').split(/\r?\n/)[0]; } catch (e) {} }
    if (port && typeof WebSocket !== 'undefined') {
      let tgt = null; for (let i = 0; i < 40 && !tgt; i++) { try { const l = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); tgt = l.find(t => t.type === 'page' && /voice\.html/.test(t.url)); } catch (e) {} if (!tgt) await new Promise(r => setTimeout(r, 250)); }
      if (tgt) {
        await new Promise((res) => { let ws; try { ws = new WebSocket(tgt.webSocketDebuggerUrl); } catch (e) { return res(); } ws.onopen = () => { VC.ws = ws; res(); }; ws.onerror = () => res(); ws.onclose = () => { if (VC.ws === ws) VC.ws = null; };
          ws.onmessage = ev => { try { const m = JSON.parse(ev.data); const p = m.id && VC.pend[m.id]; if (p) { delete VC.pend[m.id]; m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } } catch (e) {} }; setTimeout(res, 8000); });
        if (VC.ws) {
          try { const w = await vcSend('Browser.getWindowForTarget', {}); await vcSend('Browser.setWindowBounds', { windowId: w.windowId, bounds: { windowState: 'minimized' } }); } catch (e) {}
          for (let i = 0; i < 40; i++) { try { if (await vcEval('typeof window.jvSay', 3000) === 'function') break; } catch (e) {} await new Promise(r => setTimeout(r, 250)); }
          return { ok: true, mode: 'cdp' };
        }
      }
      logw('VOICE: cdp ulanmadi (port ' + port + ', tgt ' + !!tgt + ', ws ' + (typeof WebSocket) + ')');
    } else logw('VOICE: DevTools porti yo\'q (' + (port || 0) + '), WebSocket ' + (typeof WebSocket));
    // zaxira: sahifa o'zi navbatdan matn olib aytadi
    for (let i = 0; i < 60 && Date.now() - st.V.ping > 30000; i++) await new Promise(r => setTimeout(r, 250));
    if (Date.now() - st.V.ping < 30000) return { ok: true, mode: 'poll' };
    return { ok: false, error: VC.proc ? 'edge_page_not_loaded' : 'edge_exited' };
  })();
  try { return await VC.ready; } finally { VC.ready = null; }
}
ipcMain.handle('voice:say', async (e, { text, voice, rate } = {}) => {
  try {
    const up = await voiceUp(); if (!up.ok) return { error: up.error };
    const t = String(text || ''); const msg = { text: t, voice: voice || 'madina', rate: rate || 1 }; const lim = Math.min(600000, t.length * 160 / (rate || 1) + 20000);
    if (up.mode === 'cdp') return (await vcEval('window.jvSay(' + JSON.stringify(msg) + ')', lim)) || { error: 'empty' };
    const V = OQI.V; const id = crypto.randomBytes(6).toString('hex'); msg.id = id;
    const p = new Promise(res => { V.done[id] = res; setTimeout(() => { if (V.done[id]) { delete V.done[id]; res({ error: 'timeout' }); } }, lim); });
    const w = V.w.shift(); if (w) w(msg); else V.q.push(msg);
    return await p;
  } catch (err) { return { error: String(err.message || err) }; }
});
ipcMain.handle('voice:stop', async () => { let viaCdp = false; try { if (VC.ws && VC.ws.readyState === 1) { await vcEval('window.jvStop()', 3000); viaCdp = true; } } catch (e) {}
  // CDP orqali to'xtatilgan bo'lsa, kechikib keladigan "stop" signalini yubormaymiz — u keyingi gapni kesib qo'yardi
  if (OQI && viaCdp) { const V = OQI.V; V.q = []; Object.keys(V.done).forEach(id => { const cb = V.done[id]; delete V.done[id]; cb({ ok: false, stopped: true }); }); return true; }
  if (OQI) { const V = OQI.V; V.q = []; Object.keys(V.done).forEach(id => { const cb = V.done[id]; delete V.done[id]; cb({ ok: false, stopped: true }); }); V.cw.splice(0).forEach(f => f({ stop: true })); } return true; });
ipcMain.handle('voice:list', async () => { try { const up = await voiceUp(); if (up.ok && up.mode === 'cdp') VC.voices = await vcEval('window.jvVoices()', 8000) || VC.voices; else if (up.ok) VC.voices = OQI.V.voices || []; else return { error: up.error }; } catch (e) {} return VC.voices || []; });
app.on('will-quit', () => { try { VC.proc && VC.proc.kill(); } catch (e) {} });

/* Edge'ni avtomatik o'rnatish: avval winget (Windows'ning o'z o'rnatuvchisi), bo'lmasa rasmiy sahifa */
ipcMain.handle('edge:install', async () => {
  if (process.platform !== 'win32') return { error: 'Faqat Windows' };
  EDGE_CACHE = null; if (edgeExe()) return { ok: true, already: true };
  const run = (cmd, args, t) => new Promise(res => execFile(cmd, args, { windowsHide: true, timeout: t, maxBuffer: 1 << 24 }, (err, out, se) => res({ err, out: String(out || '') + String(se || '') })));
  const w = await run('winget', ['install', '-e', '--id', 'Microsoft.Edge', '--accept-package-agreements', '--accept-source-agreements', '--silent', '--disable-interactivity'], 15 * 60000);
  logw('EDGE winget: ' + (w.err ? w.err.message : 'ok') + ' ' + w.out.slice(-400));
  for (let i = 0; i < 20; i++) { EDGE_CACHE = null; if (edgeExe()) return { ok: true, via: 'winget' }; await new Promise(r => setTimeout(r, 1500)); }
  shell.openExternal('https://www.microsoft.com/edge/download');
  return { error: /not recognized|ENOENT|не является/i.test((w.err && w.err.message || '') + w.out) ? 'winget yo\'q — Edge yuklab olish sahifasi ochildi, u yerdan o\'rnating' : 'avtomatik o\'rnatilmadi — Edge sahifasi ochildi, u yerdan o\'rnating' };
});

let OQIWIN = null;
ipcMain.handle('oqi:open', async (e, a = {}) => {
  try {
    const st = await oqiServer(); let p = a.path || '';
    if (a.b64) { p = 'mem:' + Date.now() + '/' + String(a.name || 'hujjat.txt').replace(/[\\/]/g, '_'); st.mem[p] = Buffer.from(a.b64, 'base64'); const ks = Object.keys(st.mem); if (ks.length > 12) delete st.mem[ks[0]]; }
    const open = Date.now() - st.ping < 35000;
    if (p) { const w = st.waiters.shift(); if (w) w(p); else st.queue.push(p); }
    if (open) { if (OQIWIN && !OQIWIN.isDestroyed()) { OQIWIN.show(); OQIWIN.focus(); } return { ok: true, reused: true }; }
    const url = `http://127.0.0.1:${st.port}/?k=${st.token}&auto=1`;
    const edge = edgeExe();
    if (edge && !a.inApp) {
      const prof = path.join(app.getPath('userData'), 'oqi-edge');
      if (!fs.existsSync(prof)) { fs.mkdirSync(path.join(prof, 'Default'), { recursive: true }); fs.writeFileSync(path.join(prof, 'Default', 'Preferences'), JSON.stringify({ browser: { has_seen_welcome_page: true }, profile: { content_settings: { exceptions: { media_stream_mic: { [`http://127.0.0.1:${st.port},*`]: { last_modified: '13370000000000000', setting: 1 } } } } } })); }
      require('child_process').spawn(edge, ['--app=' + url, '--user-data-dir=' + prof, '--no-first-run', '--no-default-browser-check', '--window-size=1280,900', '--autoplay-policy=no-user-gesture-required'], { detached: true, stdio: 'ignore' }).unref();
      return { ok: true, edge: true };
    }
    if (OQIWIN && !OQIWIN.isDestroyed()) { OQIWIN.show(); OQIWIN.focus(); return { ok: true }; }
    OQIWIN = new BrowserWindow({ width: 1280, height: 880, title: "O'QI — hujjat o'qish", autoHideMenuBar: true, icon: path.join(oqiRoot(), 'icon.png'), webPreferences: { autoplayPolicy: 'no-user-gesture-required' } });
    OQIWIN.loadURL(url); OQIWIN.on('closed', () => { OQIWIN = null; });
    return { ok: true, edge: false };
  } catch (err) { return { error: String(err.message || err) }; }
});

app.whenReady().then(() => { if (process.platform !== 'win32') return; try { const f = path.join(app.getPath('userData'), '.usta-shortcut'); if (fs.existsSync(f)) return; const exe = process.execPath.replace(/'/g, "''"); const ico = path.join(BASE_APP, 'icon.png').replace(/'/g, "''");
  psRun(`$s=New-Object -ComObject WScript.Shell; foreach($d in @([Environment]::GetFolderPath('Desktop'),(Join-Path $env:APPDATA 'Microsoft\\Windows\\Start Menu\\Programs'))){ $l=$s.CreateShortcut((Join-Path $d 'Jarvis Ustaxona.lnk')); $l.TargetPath='${exe}'; $l.Arguments='--ustaxona'; $l.Description='Jarvisni tuzatish va kuchaytirish'; $l.Save() }`, 30000).then(() => fs.writeFileSync(f, '1')).catch(() => {}); } catch (e) {} });
app.whenReady().then(() => { if (process.platform !== 'win32') return; try { const f = path.join(app.getPath('userData'), '.notiq-shortcut'); if (fs.existsSync(f)) return;
  const exe = process.execPath.replace(/'/g, "''"); const ico = path.join(BASE_APP, 'notiq.ico').replace(/'/g, "''");
  psRun(`$s=New-Object -ComObject WScript.Shell; foreach($d in @([Environment]::GetFolderPath('Desktop'),(Join-Path $env:APPDATA 'Microsoft\\Windows\\Start Menu\\Programs'))){ $l=$s.CreateShortcut((Join-Path $d 'Notiq — taqdimot.lnk')); $l.TargetPath='${exe}'; $l.Arguments='--notiq'; $l.WorkingDirectory='${path.dirname(process.execPath).replace(/'/g, "''")}'; if(Test-Path '${ico}'){ $l.IconLocation='${ico}' }; $l.Description='Taqdimotni tabiiy ovozda gapirib beradi'; $l.Save() }`, 30000)
    .then(r => { if (!r.err) fs.writeFileSync(f, '1'); else logw('NOTIQ shortcut: ' + r.se.slice(0, 200)); }); } catch (er) {} });

if (!app.requestSingleInstanceLock()) { app.__quitting = true; app.exit(0); } else app.on('second-instance', (e, argv) => { if ((argv || []).includes('--notiq')) openNotiq(); else if ((argv || []).includes('--ustaxona')) openUstaxona(); else showMain(); });
// birinchi ishga tushishda — Windows bilan birga ochilsin (fonda)
app.whenReady().then(() => { try { const f = path.join(app.getPath('userData'), '.autostart-set'); if (!fs.existsSync(f)) { app.setLoginItemSettings({ openAtLogin: true, args: ['--hidden'] }); fs.writeFileSync(f, '1'); } } catch (e) {} });

/* ================= AVTOMATIK YANGILANISH (GitHub Releases) ================= */
const UPD_API = 'https://api.github.com/repos/Murodjonbest/jarvis-apk/releases/latest';
const UPD_DIR = () => path.join(app.getPath('appData'), 'Jarvis', 'app-update');
const verArr = v => String(v || '0').replace(/^v/, '').split('.').map(n => parseInt(n, 10) || 0);
const isNewer = (a, b) => { const x = verArr(a), y = verArr(b); for (let i = 0; i < 4; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
const myVersion = () => require(path.join(__dirname, 'package.json')).version;
let UPD = { ready: false };
function unzipTo(buf, dir) {
  const zlib = require('zlib'); let e = -1; for (let i = buf.length - 22; i >= Math.max(0, buf.length - 70000); i--) if (buf.readUInt32LE(i) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('zip buzilgan'); const n = buf.readUInt16LE(e + 10); let p = buf.readUInt32LE(e + 16);
  for (let k = 0; k < n; k++) {
    const method = buf.readUInt16LE(p + 10), cs = buf.readUInt32LE(p + 20), nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), lo = buf.readUInt32LE(p + 42);
    const name = buf.slice(p + 46, p + 46 + nl).toString('utf8'); p += 46 + nl + xl + cl;
    const ln = buf.readUInt16LE(lo + 26), lx = buf.readUInt16LE(lo + 28); const raw = buf.slice(lo + 30 + ln + lx, lo + 30 + ln + lx + cs);
    const out = path.normalize(path.join(dir, name)); if (!out.startsWith(dir)) continue;
    if (name.endsWith('/')) { fs.mkdirSync(out, { recursive: true }); continue; }
    fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, method === 0 ? raw : zlib.inflateRawSync(raw));
  }
}
async function updCheck() {
  try {
    const r = await fetchT(UPD_API, { headers: { 'User-Agent': 'Jarvis', Accept: 'application/vnd.github+json' } }, 20000); if (!r.ok) return { error: 'GitHub ' + r.status };
    const j = await r.json(); const latest = String(j.tag_name || '').replace(/^v/, ''); const a = (j.assets || []).find(x => x.name === 'jarvis-desktop-update.zip');
    return { current: myVersion(), latest, available: !!a && isNewer(latest, myVersion()), url: a && a.browser_download_url, full: ((j.assets || []).find(x => x.name === 'Jarvis-Desktop.zip') || {}).browser_download_url, notes: (j.body || '').slice(0, 800) };
  } catch (e) { return { error: e.message }; }
}
async function updInstall() {
  const c = await updCheck(); if (c.error) return c; if (!c.available) return { ok: true, nothing: true, current: c.current };
  try {
    const buf = Buffer.from(await (await fetchT(c.url, { headers: { 'User-Agent': 'Jarvis' } }, 300000)).arrayBuffer());
    const tmp = UPD_DIR() + '.tmp'; fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true }); unzipTo(buf, tmp);
    const pj = JSON.parse(fs.readFileSync(path.join(tmp, 'package.json'), 'utf8')); if (!fs.existsSync(path.join(tmp, 'main.js')) || !isNewer(pj.version, myVersion())) throw new Error('yangilanish fayli noto\'g\'ri');
    fs.rmSync(UPD_DIR(), { recursive: true, force: true }); fs.renameSync(tmp, UPD_DIR()); UPD = { ready: true, version: pj.version };
    logw('UPDATE: ' + pj.version + ' tayyor'); return { ok: true, version: pj.version };
  } catch (e) { logw('UPDATE: ' + e.message); return { error: e.message }; }
}
ipcMain.handle('upd:check', () => updCheck());
ipcMain.handle('upd:install', () => updInstall());
ipcMain.handle('upd:restart', () => { app.__quitting = true; app.relaunch(); app.exit(0); });
ipcMain.handle('app:version', () => myVersion());

