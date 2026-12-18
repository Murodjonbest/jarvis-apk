/* ============ JARVIS · TEMALAR + LAUNCHER + ovozli vositalar ============ */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={g:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v}catch(e){return d}},s:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const P2=n=>String(n).padStart(2,'0');

/* ---------- TEMALAR ---------- */
const SKINS={klassik:{n:'Klassik',d:'Hozirgi nafis ko\'rinish'},hud:{n:'Aegis HUD',d:'Burchakli ramkalar, skaner chiziqlari'},neon:{n:'Neon panel',d:'Shisha panellar, yorqin nur'},
  orbital:{n:'Orbital Yer',d:'Bosh ekranda aylanuvchi 3D Yer'},minimal:{n:'Minimal',d:'Sokin, kam bezak, serif shrift'},
  mis:{n:'Mis-zumrad',d:'Mis ramkalar, zumrad nur'},radar:{n:'Radar',d:'Aylanuvchi radar, nishon chiziqlari'},oltin:{n:'Oltin neyron',d:'Qora fon, oltin ingichka chiziqlar'}};
let mini=null;
function applySkin(k){if(!SKINS[k])k='klassik';Object.keys(SKINS).forEach(x=>document.body.classList.remove('nfs-'+x));document.body.classList.add('nfs-'+k);LS.s('nafis_skin',k);
  const wrap=$('nfOrbWrap');if(!wrap)return;
  if(k==='orbital'){const go=()=>{if(mini||!window.nafisOrbit)return;const h=document.createElement('div');h.id='nfMini';wrap.appendChild(h);mini=window.nafisOrbit.mini(h)};
    if(window.nafisOrbit)go();else window.addEventListener('nafis-orbit-ready',go,{once:true})}
  else if(mini){mini.stop();mini=null;const h=$('nfMini');if(h)h.remove()}}

/* ---------- LAUNCHER ---------- */
const IC={eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3.2"/>',globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18"/>',
 cube:'<path d="M12 2l9 5v10l-9 5-9-5V7z"/><path d="M12 22V12M21 7l-9 5-9-5"/>',chat:'<path d="M4 5h16v11H8l-4 4z"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
 bell:'<path d="M6 16V11a6 6 0 1112 0v5l2 2H4z"/><path d="M10 21h4"/>',brain:'<path d="M9 4a3 3 0 00-3 3 3 3 0 00-2 5 3 3 0 002 5 3 3 0 006 1V4.5A2.5 2.5 0 009 4zM15 4a3 3 0 013 3 3 3 0 012 5 3 3 0 01-2 5 3 3 0 01-6 1"/>',
 pulse:'<path d="M3 12h4l2-6 4 12 2-6h6"/>',folder:'<path d="M3 6h6l2 2h10v11H3z"/>',users:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-4 3-6 7-6s7 2 7 6"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14c3 0 5 2 5 5"/>',
 mic:'<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v4"/>',news:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h10M7 12h10M7 16h6"/>',
 lang:'<path d="M4 5h10M9 3v2c0 4-2 7-5 9M6 9c1 2 3 4 6 5M13 21l4-9 4 9M14.5 18h5"/>',gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-2.9 1.2V21a2 2 0 11-4 0v-.1A1.7 1.7 0 008 19.4a1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1A1.7 1.7 0 003 14H3a2 2 0 110-4h.1A1.7 1.7 0 004.6 8a1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1A1.7 1.7 0 0010 3V3a2 2 0 114 0v.1a1.7 1.7 0 002.9 1.2l.1-.1a2 2 0 112.8 2.8l-.1.1A1.7 1.7 0 0021 10h0a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 scan:'<path d="M3 7V3h4M17 3h4v4M21 17v4h-4M7 21H3v-4"/><path d="M7 12h10"/>',timer:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',doc:'<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 13h8M9 17h6"/>',
 body:'<circle cx="12" cy="4" r="2.2"/><path d="M12 6.5v7M7 9l5-1.5L17 9M9 22l3-8.5 3 8.5"/>',atom:'<circle cx="12" cy="12" r="1.8"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',
 hub:'<circle cx="12" cy="12" r="3"/><circle cx="4" cy="5" r="2"/><circle cx="20" cy="5" r="2"/><circle cx="4" cy="19" r="2"/><circle cx="20" cy="19" r="2"/><path d="M6 6l4 4M18 6l-4 4M6 18l4-4M18 18l-4-4"/>',watch:'<rect x="6" y="6" width="12" height="12" rx="3"/><path d="M9 6l1-4h4l1 4M9 18l1 4h4l1-4M9 12h2l1-2 1 4 1-2h1"/>'};
const svg=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${IC[k]||IC.grid}</svg>`;
const q=t=>()=>{closeL();try{ask(t)}catch(e){}};
const TILES=[
 ['eye',"Ko'z · Kamera",'Jonli aniqlash',()=>{closeL();window.nafisKo&&window.nafisKo.open()}],
 ['globe','Orbital 3D','Yerni aylantirish',()=>{closeL();window.nafisOrbit&&window.nafisOrbit.open()}],
 ['cube','Material 3D','Rasmni aylantirish',()=>{closeL();window.nafisOrbit&&window.nafisOrbit.open({mode:'material'})}],
 ['scan','Rasm tahlili','Har bir detal',()=>{closeL();const i=document.createElement('input');i.type='file';i.accept='image/*';i.onchange=()=>{const f=i.files[0];if(f&&window.nafisKo)window.nafisKo.analyze(f,'umumiy')};i.click()}],
 ['users','Odam qidirish','Tanishlar',()=>{closeL();window.nafisKo&&window.nafisKo.open({mode:'face'})}],
 ['hub','AI Markaz','Har qanday texnologiya tahlili',()=>{closeL();window.nafisHub&&window.nafisHub.open()}],
 ['watch','Qurilmalar','Soat · uzuk · ko\'zoynak',()=>{closeL();window.nafisDev&&window.nafisDev.open()}],
 ['body','Tana atlasi','3D a\'zolar, ko\'rsatkichlar',()=>{closeL();window.nafisLab&&window.nafisLab.body()}],
 ['atom','Elementlar','Mendeleyev jadvali',()=>{closeL();window.nafisLab&&window.nafisLab.elements()}],
 ['cube','3D Laboratoriya','Sochish, kesim, ichki tuzilish',()=>{closeL();window.nafisHolo&&window.nafisHolo.open()}],
 ['globe','Koinot va Yer','Quyosh tizimi, Yer ichi, orbitalar',()=>{closeL();window.nafisCosmos&&window.nafisCosmos.open()}],
 ['grid','Mening dasturlarim',"O'QI, Kitob, Dalolatnoma, Zukko…",()=>{closeL();window.nafisApps&&window.nafisApps.open()}],
 ['doc','Bilim olami','Koinot, tana, texnologiya',()=>{closeL();window.nafisBilim&&window.nafisBilim.open()}],
 ['chat','Suhbat','Yozing yoki gapiring',()=>{closeL();$('inp')&&$('inp').focus()}],
 ['sun','Brifing','Kunlik hisobot',()=>{closeL();window.morningBrief&&window.morningBrief()}],
 ['bell','Eslatmalar','Bugun',q("Bugungi eslatmalarim va qaydlarimni ko'rsat")],
 ['brain','Xotira','Eslab qolganlarim',()=>{closeL();window.nafis&&window.nafis.openMemory()}],
 ['pulse','PC diagnostika','Salomatlik',q("Kompyuterimni to'liq diagnostika qil: disk, Temp, batareya, RAM, CPU, tarmoq. 100 balli baho va tavsiyalar bilan jadvalda ber. Hech narsani o'chirma.")],
 ['folder','Yuklamalar','Tartiblash',q("Yuklamalar papkamni ko'rib chiq: eng katta 10 fayl va turlari bo'yicha tartiblash rejasini tuz. Ko'chirishdan oldin tasdiq so'ra.")],
 ['news','Yangiliklar','Bugun',q("Bugungi eng muhim yangiliklarni (O'zbekiston va dunyo) 5 bandda qisqa ayt, manbalari bilan")],
 ['lang','Tarjimon','Har qanday til',()=>{closeL();const i=$('inp');if(i){i.value='Tarjima qil: ';i.focus()}}],
 ['doc','Hujjat','Dalolatnoma, xat',q("Menga rasmiy hujjat tayyorlashda yordam ber — avval qanaqa hujjat kerakligini so'ra")],
 ['timer','Fokus','25 daqiqa',q("25 daqiqalik fokus taymerini qo'y va tugaganda eslat")],
 ['gear','Sozlamalar','Tema, profil',()=>{closeL();window.nafis&&window.nafis.openSettings()}]];
const DOCK=[['Telegram','https://web.telegram.org','#2aabee','✈'],['YouTube','https://www.youtube.com','#ff3b3b','▶'],['Gmail','https://mail.google.com','#ea4335','✉'],['Xarita','https://maps.google.com','#34a853','⌖'],['Drive','https://drive.google.com','#f9ab00','△'],['Kalendar','https://calendar.google.com','#4285f4','▦'],['Lex.uz','https://lex.uz','#3fd2ff','§']];
const openU=u=>{try{jarvisNative.open(u)}catch(e){window.open(u,'_blank')}};
let lClock=0;
function openL(){let el=$('nfL');
  if(!el){el=document.createElement('div');el.id='nfL';el.className='nfFull';
    el.innerHTML=`<div class="lTop"><div class="vT"><span class="eye"></span><div><b>JARVIS</b><small>AI ASSISTANT · ko'ring, so'rang, buyuring</small></div></div>
      <div class="lClock"><b id="lTime">--:--</b><span id="lDate"></span></div><button class="lX" data-x>Suhbatga ⌄</button></div>
      <div class="lWid"><div class="lW" data-w="wx"><span>OB-HAVO</span><b id="lWx">—</b><small id="lWxS"></small></div><div class="lW"><span>BATAREYA</span><b id="lBat">—</b><small id="lNet"></small></div>
        <div class="lW" data-w="rem"><span>BUGUN</span><b id="lRem">0</b><small>eslatma</small></div><div class="lW" data-w="mem"><span>XOTIRA</span><b id="lMem">0</b><small>fakt</small></div></div>
      <div class="lGrid">${TILES.map((t,i)=>`<button class="lT" data-t="${i}"><i>${svg(t[0])}</i><b>${E(t[1])}</b><small>${E(t[2])}</small></button>`).join('')}</div>
      <div class="lOrb"><div class="lOrbC" id="lOrbC"></div><b>Bosing va gapiring</b><small id="lSt">“Jarvis” deng yoki shu yerni bosing</small></div>
      <div class="lDock">${DOCK.map((d,i)=>`<button data-d="${i}" title="${E(d[0])}" style="--c:${d[2]}"><i>${d[3]}</i><span>${E(d[0])}</span></button>`).join('')}</div>`;
    document.body.appendChild(el);
    el.addEventListener('click',e=>{const t=e.target.closest('[data-t]'),d=e.target.closest('[data-d]'),w=e.target.closest('[data-w]');
      if(e.target.closest('[data-x]'))return closeL();if(t)return TILES[+t.dataset.t][3]();if(d)return openU(DOCK[+d.dataset.d][1]);
      if(w){closeL();if(w.dataset.w==='mem')window.nafis&&window.nafis.openMemory();else if(w.dataset.w==='wx'){try{ask('Hozirgi ob-havo va ertangi prognozni ayt')}catch(x){}}else{try{ask("Bugungi eslatmalarimni ko'rsat")}catch(x){}}}
      if(e.target.closest('.lOrbC,.lOrb b')){const m=$('mic');if(m&&m.style.display!=='none'){closeL();m.click()}else{closeL();$('inp')&&$('inp').focus()}}});
    // orb
    const host=$('lOrbC');const go=()=>{if(host.dataset.ok)return;host.dataset.ok=1;
      if(LS.g('nafis_skin','')==='orbital'&&window.nafisOrbit)window.nafisOrbit.mini(host);else{const c=document.createElement('canvas');host.appendChild(c);window.nafis&&window.nafis.orb&&window.nafis.orb(c)}};
    if(LS.g('nafis_skin','')!=='orbital'||window.nafisOrbit)go();else window.addEventListener('nafis-orbit-ready',go,{once:true})}
  el.classList.add('on');tickL();clearInterval(lClock);lClock=setInterval(tickL,10000);dataL()}
function closeL(){const el=$('nfL');if(el)el.classList.remove('on');clearInterval(lClock)}
function tickL(){const n=new Date();const oy=['yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentabr','oktabr','noyabr','dekabr'],kun=['yakshanba','dushanba','seshanba','chorshanba','payshanba','juma','shanba'];
  if($('lTime'))$('lTime').textContent=P2(n.getHours())+':'+P2(n.getMinutes());if($('lDate'))$('lDate').textContent=`${n.getDate()}-${oy[n.getMonth()]}, ${kun[n.getDay()]}`;
  try{$('lSt').textContent={idle:'“Jarvis” deng yoki shu yerni bosing',listening:'Tinglayapman…',thinking:"O'ylayapman…",speaking:'Gapiryapman…'}[S.mode]||''}catch(e){}}
async function dataL(){try{const w=await window.weatherNow();$('lWx').textContent=w.temp+'°';$('lWxS').textContent=w.city+' · '+w.desc}catch(e){}
  try{const b=await navigator.getBattery();$('lBat').textContent=Math.round(b.level*100)+'%';}catch(e){}$('lNet').textContent=navigator.onLine?'onlayn':'oflayn';
  try{const end=new Date();end.setHours(23,59,59);$('lRem').textContent=S.reminders.filter(r=>!r.done&&r.at&&r.at<=+end).length;$('lMem').textContent=S.knowledge.facts.length}catch(e){}}

/* ---------- AI vositalari (ovoz bilan ochish) ---------- */
const MY=[
 {name:'open_vision',description:"Kamera orqali ko'rish (Jarvis Ko'z): jonli obyekt aniqlash foiz bilan, yuzlarni ajratish, tanishlarni qidirish. Foydalanuvchi 'kamerani och', 'nima ko'ryapsan', 'bu nima', 'odamni top', 'ko'z' desa ishlat. mode: all|obj|face. analyze=true — darhol chuqur tahlil.",
  inputSchema:{type:'object',properties:{mode:{type:'string',enum:['all','obj','face']},analyze:{type:'boolean'}}},
  execute:async({mode,analyze})=>{if(!window.nafisKo)return{ok:false};window.nafisKo.open({mode:mode||'all',analyze:!!analyze});return{ok:true,note:"Ko'z oynasi ochildi. Natijalar ekranda ko'rinadi."}}},
 {name:'open_globe',description:"3D Orbital Yer sharini ochadi; place berilsa o'sha joyga uchib boradi va belgilaydi. mode=material — rasmni 3D ko'rinishda aylantirish rejimi. 'Yerni ko'rsat', 'xaritada ko'rsat 3D', 'Parij qayerda' kabi so'rovlarda ishlat.",
  inputSchema:{type:'object',properties:{place:{type:'string'},mode:{type:'string',enum:['earth','material']}}},
  execute:async({place,mode})=>{if(!window.nafisOrbit)return{ok:false,error:'3D modul yuklanmagan'};window.nafisOrbit.open({place,mode:mode||'earth'});return{ok:true}}},
 {name:'open_body',description:"3D Tana atlasini ochadi: aylanadigan gologramma odam, a'zolar (miya, yurak, o'pka, jigar, oshqozon, buyrak, ichak, skelet, mushak, qalqonsimon bez) haqida ma'lumot va hayotiy ko'rsatkichlar paneli. organ — miya|qalqon|opka|yurak|jigar|oshqozon|buyrak|ichak|skelet|mushak.",
  inputSchema:{type:'object',properties:{organ:{type:'string'}}},execute:async({organ})=>{if(!window.nafisLab)return{ok:false};window.nafisLab.body({organ});return{ok:true,note:'Tibbiy maslahat emas.'}}},
 {name:'open_lab3d',description:"3D Laboratoriyani ochadi (modellar: yurak, ko'z, quloq, tish, bosh qatlamlari — sochdan miyagacha, o'pka qatlamlari, qo'l va oyoq qatlamlari — teri, yog', mushak, pay, tomir-nerv, boylam, suyak, tirnoq qatlamlari, arteriya — sog'lom va ateroskleroz, transformator, Yer, hujayra, yo'l): jismni 3D aylantirish, kattalashtirish, sochib tashlash (explode) va qayta yig'ish, kesim (ichki ko'rinish: yarim, chorak, beshdan bir, sakkizdan bir yoki qatlam bo'yicha), qismni olib tashlash/yakkalash/boshqasiga almashtirish, ichki jarayonlar animatsiyasi. model: yurak (haqiqiy anatomik yurak, qon oqimi, klapanlar, koronar tomirlar) | trafo (kuch transformatori) | yer (Yer qatlamlari) | hujayra | yol (avtomobil yo'li to'shamasi qatlamlari). cut: yoq|yarim|uchdan|chorak|beshdan|sakkiz|qatlam. explode=true — sochilgan holda. style: real|holo|xray. part — tanlanadigan qism nomi (masalan 'mitral', 'chulg'am', 'yadro'). 'Yurakni 3D ko'rsat', 'transformator ichini ko'rsat', 'Yerni kesib ko'rsat' kabi so'rovlarda ishlat.",
  inputSchema:{type:'object',properties:{model:{type:'string',enum:['yurak','koz','quloq','tish','bosh','opka','qol','oyoq','tirnoq','arteriya','trafo','yer','hujayra','yol']},cut:{type:'string',enum:['yoq','yarim','uchdan','chorak','beshdan','sakkiz','qatlam']},explode:{type:'boolean'},style:{type:'string',enum:['real','holo','xray']},part:{type:'string'}}},
  execute:async(a)=>{if(!window.nafisHolo)return{ok:false,error:'3D modul yuklanmagan'};await window.nafisHolo.open(a||{});return{ok:true,note:"3D Laboratoriya ekranda ochildi. Foydalanuvchi qismlarni bosib, sochib, kesib ko'rishi mumkin."}}},
 {name:'open_cosmos',description:"KOINOT VA YER 3D bo'limini ochadi. scene: tizim (Quyosh tizimi — sayyoralar, orbital davrlar, Yerdan masofalar, Oy, asteroid va Koyper kamarlari) | yer (Yerning ichki qatlamlari: po'stloq, mantiya, o'tish zonasi, tashqi va ichki yadro — kesim va sochish; Yer, qit'alar, okeanlar haqida faktlar) | atmos (atmosfera qatlamlari: troposfera, stratosfera/ozon, mezosfera/meteorlar, termosfera/qutb shafag'i/XKS, ekzosfera) | yoldosh (sun'iy yo'ldoshlar turlari, LEO/MEO/GEO/HEO orbitalari, GPS, Starlink, XKS, Xabbl, orbital halqalar, kosmik agentliklar va missiyalar) | oq (Yer o'qi 23,5°, osmon sferasi, ekliptika, tengkunliklar, presessiya 26 000 yil, Polyaris–Vega) | olcham (0D–11D o'lchamlar, 4D tesserakt; dim — 0..11) | olam (logarifmik olam xaritasi: yulduzlar, tumanliklar, Somon yo'li, Andromeda). focus — jism nomi (masalan Mars, Saturn, Oy, Ichki yadro, Ozon qatlami, XKS, Vega). Koinot, sayyora, Yer tuzilishi, atmosfera, yo'ldosh, o'lcham haqida so'ralsa — shuni och va qisqa tushuntir.",
  inputSchema:{type:'object',properties:{scene:{type:'string',enum:['tizim','yer','atmos','yoldosh','oq','olcham','olam']},focus:{type:'string'},dim:{type:'number'}}},
  execute:async(a)=>{if(!window.nafisCosmos)return{ok:false,error:'3D modul yuklanmagan'};await window.nafisCosmos.open(a||{});return{ok:true,note:"Koinot va Yer bo'limi ekranda ochildi."}}},

 {name:'open_elements',description:"Mendeleyev davriy jadvalini (118 element, atom modeli) ochadi. symbol — element belgisi, nomi yoki raqami (Fe, temir, 26).",
  inputSchema:{type:'object',properties:{symbol:{type:'string'}}},execute:async({symbol})=>{if(!window.nafisLab)return{ok:false};window.nafisLab.elements({symbol});return{ok:true}}},
 {name:'open_ai_hub',description:"AI Markazni ochadi: texnologiya, material, qurilma yoki biznes g'oyasini vizual dashboard ko'rinishida tahlil qiladi (qanday ishlaydi sxemasi, komponentlar, ko'rsatkichlar, afzallik/kamchilik, pul g'oyalari). topic berilsa darhol tahlil boshlaydi. mode: tex|biznes|material|qurilma. tab: tahlil|kutub|biznes|ichki.",
  inputSchema:{type:'object',properties:{topic:{type:'string'},mode:{type:'string',enum:['tex','biznes','material','qurilma']},tab:{type:'string',enum:['tahlil','kutub','biznes','ichki']}}},
  execute:async({topic,mode,tab})=>{if(!window.nafisHub)return{ok:false};window.nafisHub.open({topic,mode,tab});return{ok:true,note:'Natija ekranda chiziladi.'}}},
 {name:'open_devices',description:"Qurilmalar markazini ochadi: G Band va Huawei soat (puls Bluetooth orqali jonli, skrinshotdan o'qish), Zikr uzugi (iQibla: zikr hisoblagich, qibla, namoz vaqtlari), Cyan ko'zoynak (yozuv/rasm tahlili, tarjima). device: gband|huawei|zikr|cyan.",
  inputSchema:{type:'object',properties:{device:{type:'string',enum:['gband','huawei','zikr','cyan']}}},execute:async({device})=>{if(!window.nafisDev)return{ok:false};window.nafisDev.open({device});return{ok:true}}},
 {name:'open_launcher',description:"Jarvis launcher (bosh menyu, barcha ilovalar plitkalari) ni ochadi.",inputSchema:{type:'object',properties:{}},execute:async()=>{openL();return{ok:true}}},
 {name:'set_theme',description:"Jarvis ko'rinishini o'zgartiradi. skin: klassik|hud|neon|orbital|minimal|mis|radar|oltin. color: moviy|zumrad|oltin|binafsha|qizil|oq.",
  inputSchema:{type:'object',properties:{skin:{type:'string',enum:Object.keys(SKINS)},color:{type:'string'}}},
  execute:async({skin,color})=>{if(skin)applySkin(skin);if(color&&window.nafis&&window.nafis.theme)window.nafis.theme(color);return{ok:true}}}];
try{MY.forEach(t=>{if(!TOOLS.some(x=>x.name===t.name))TOOLS.push(t)});
  const _lt=localTools;localTools=function(){const t=_lt.apply(this,arguments);return MY.filter(m=>!t.some(x=>x&&x.name===m.name)).concat(t)}}catch(e){console.warn('nafis tools',e)}
try{const _sp=sysPrompt;sysPrompt=function(){return _sp.apply(this,arguments)+`\n- Kamera/ko'rish/“bu nima”/odamni topish so'ralsa — open_vision. Yer, joy yoki rasmni 3D aylantirish so'ralsa — open_globe. Tema/ko'rinishni o'zgartirish — set_theme. Bosh menyu — open_launcher. Tana/a'zo — open_body. Kimyoviy element — open_elements. Texnologiya/g'oya/biznesni vizual tahlil — open_ai_hub. Soat, puls, uzuk, zikr, qibla, ko'zoynak — open_devices.`}}catch(e){}

/* ---------- ishga tushirish ---------- */
function start(){applySkin(LS.g('nafis_skin','klassik'));
  if(LS.g('nafis_launch','0')==='1')setTimeout(openL,1800);
  document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==='l'){e.preventDefault();$('nfL')&&$('nfL').classList.contains('on')?closeL():openL()}
    if(e.key==='Escape'&&$('nfL')&&$('nfL').classList.contains('on'))closeL()})}
window.nafisSkin={SKINS,applySkin,openL,closeL};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else setTimeout(start,0);
})();
