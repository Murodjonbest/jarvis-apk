/* ============ JARVIS · NAFIS qatlami ============
   Bosh ekran, sfera-orb, vidjetlar, tezkor amallar, xotira, tanishuv,
   aqlli takliflar, ob-havo/xotira kartochkalari, rang mavzusi.
   Asl kodga tegmaydi — faqat o'rab (wrap) kengaytiradi. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const LS={g:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v}catch(e){return d}},s:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const P2=n=>String(n).padStart(2,'0');
const MOB=!!window.JARVIS_MOBILE;
const ST=()=>{try{return S}catch(e){return null}};
const callAsk=(t)=>{try{ask(t)}catch(e){console.warn(e)}};
const toast=(t,h)=>{try{showToast(t,h)}catch(e){}};
const name=()=>LS.g('nafis_name','Murodjon');

/* ---------- 1) RANG MAVZUSI ---------- */
const THEMES={moviy:['#3fd2ff','#8be9ff','63,210,255'],zumrad:['#2fe3b0','#8af5d6','47,227,176'],oltin:['#ffc24a','#ffe19a','255,194,74'],binafsha:['#a98bff','#d4c6ff','169,139,255'],qizil:['#ff5d73','#ffadb9','255,93,115'],oq:['#dfe9f2','#ffffff','223,233,242']};
function applyTheme(k){const t=THEMES[k]||THEMES.moviy;const r=document.documentElement.style;r.setProperty('--cy',t[0]);r.setProperty('--cy2',t[1]);r.setProperty('--nf',t[0]);r.setProperty('--nf2',t[1]);
  try{colors.idle=t[2]}catch(e){}LS.s('nafis_theme',k)}
applyTheme(LS.g('nafis_theme','moviy'));

/* ---------- 2) BOOT ---------- */
function boot(){
  if(sessionStorage.getItem('nafis_booted'))return;sessionStorage.setItem('nafis_booted','1');
  const b=document.createElement('div');b.id='nfBoot';
  const mods=['YADRO','XOTIRA','TARMOQ','AI MODULLAR','XAVFSIZLIK'];
  b.innerHTML=`<div class="ring"><i></i><i></i><i></i><b></b></div><h1>JARVIS</h1><div class="sub">tizim ishga tushmoqda</div><div class="bar"><u></u></div><div class="mods">${mods.map(m=>`<span>${m}<em>·</em></span>`).join('')}</div>`;
  document.body.appendChild(b);const sp=b.querySelectorAll('.mods span'),u=b.querySelector('.bar u');let i=0;
  const tick=setInterval(()=>{if(i<sp.length){sp[i].classList.add('ok');sp[i].querySelector('em').textContent='✓';i++;u.style.width=(i/sp.length*100)+'%'}
    else{clearInterval(tick);b.classList.add('out');setTimeout(()=>b.remove(),650)}},260);
}

/* ---------- 3) SFERA-ORB (zarrachalar) ---------- */
function orb(cv){
  const ctx=cv.getContext('2d');const N=MOB?420:620;const pts=[];const ga=Math.PI*(3-Math.sqrt(5));
  for(let i=0;i<N;i++){const y=1-(i/(N-1))*2,r=Math.sqrt(1-y*y),t=ga*i;pts.push([Math.cos(t)*r,y,Math.sin(t)*r,Math.random()])}
  // to'liq ekranli oyna (Orbital, Laboratoriya, Koinot…) ochiq bo'lsa bosh ekran animatsiyalari chizilmaydi — telefon yengil ishlaydi
  if(!window.__fullOn){let fc=0,fv=false;window.__fullOn=()=>{const n=performance.now();if(n-fc>400){fc=n;fv=!!document.querySelector('.nfFull.on,#oqiFrame')}return fv}}
  let rot=0,amp=0,lv=0;const dpr=Math.min(2,window.devicePixelRatio||1);
  function size(){const w=cv.clientWidth||200;cv.width=w*dpr;cv.height=w*dpr}size();new ResizeObserver(size).observe(cv);
  let skip=0;
  function frame(t){
    // tejamkor: ko'rinmasa chizmaydi, yig'ilganda 2 kadrda 1 marta
    if(document.hidden||!cv.offsetParent||(window.__fullOn&&window.__fullOn())||(cv.closest('.compact')&&(skip++%2))){requestAnimationFrame(frame);return}
    const m=(ST()&&ST().mode)||'idle';let c='63,210,255';try{c=colors[m]||c}catch(e){}
    const tgt=m==='speaking'?1:m==='listening'?.75:m==='thinking'?.45:.12;amp+=(tgt-amp)*.06;
    lv=amp*(.55+.45*Math.sin(t/(m==='speaking'?110:260)));
    rot+=m==='thinking'?.018:.0045;
    const W=cv.width,H=cv.height,cx=W/2,cy=H/2,R=W*.33*(1+lv*.07);
    ctx.clearRect(0,0,W,H);
    const g=ctx.createRadialGradient(cx,cy,0,cx,cy,R*1.45);g.addColorStop(0,`rgba(${c},${.20+lv*.25})`);g.addColorStop(.55,`rgba(${c},.05)`);g.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    const cr=Math.cos(rot),sr=Math.sin(rot),tl=.38,ct=Math.cos(tl),stl=Math.sin(tl);
    for(const p of pts){let x=p[0]*cr-p[2]*sr,z=p[0]*sr+p[2]*cr,y=p[1];const y2=y*ct-z*stl;z=y*stl+z*ct;
      const wob=1+lv*.10*Math.sin(t/140+p[3]*12);const s=(z+2)/3;const px=cx+x*R*wob,py=cy+y2*R*wob;
      const a=.12+.78*((z+1)/2);ctx.fillStyle=`rgba(${c},${a})`;const r=(.6+1.5*s)*dpr*(MOB?.9:1);
      ctx.beginPath();ctx.arc(px,py,r,0,6.283);ctx.fill()}
    // ichki halqalar
    ctx.lineWidth=1*dpr;for(let k=0;k<3;k++){ctx.strokeStyle=`rgba(${c},${.10+.08*k+lv*.2})`;ctx.beginPath();
      ctx.ellipse(cx,cy,R*(1.12+k*.09),R*(1.12+k*.09)*(.28+.08*k),rot*(k%2?-1.4:1.1)+k,0,6.283);ctx.stroke()}
    const core=ctx.createRadialGradient(cx,cy,0,cx,cy,R*.32);core.addColorStop(0,`rgba(255,255,255,${.55+lv*.4})`);core.addColorStop(.35,`rgba(${c},${.45+lv*.3})`);core.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=core;ctx.beginPath();ctx.arc(cx,cy,R*.32,0,6.283);ctx.fill();
    requestAnimationFrame(frame)}
  requestAnimationFrame(frame);
}

/* ---------- 4) BOSH EKRAN ---------- */
const TIPS=["Bugun ob-havo qanday, soyabon kerakmi?","Ertaga 9:00 da yig'ilish haqida eslat","Kompyuterimni tekshirib, keraksiz fayllarni ayt","Dalolatnoma uchun kirish qismini yozib ber","1250 m² asfaltni 5 sm qalinlikda tonnaga hisobla","Yuklamalar papkasini tartibga solish rejasini tuz","Bugungi eng muhim 3 ishimni rejalashtirib ber","Shu haftaning asosiy yangiliklarini qisqa ayt","Menga 25 daqiqalik fokus taymeri qo'y","Ingliz tilidagi xatni o'zbekchaga tarjima qil","Smeta jadvalini Excel uchun tayyorla","Eslab qolgan narsalaringni qisqacha ko'rsat"];
let tipI=Math.floor(Math.random()*TIPS.length);
const greet=()=>{const h=new Date().getHours();return h<5?'Xayrli tun':h<12?'Xayrli tong':h<18?'Xayrli kun':'Xayrli kech'};
const MODE_TXT={idle:'Bosing yoki “Jarvis” deng',listening:'Tinglayapman',thinking:'O‘ylayapman',speaking:'Gapiryapman · to‘xtatish uchun bosing'};

function buildHome(){
  const chat=document.querySelector('#centerCol .panel.chat');if(!chat||$('nfHome'))return;
  const h=document.createElement('div');h.id='nfHome';
  h.innerHTML=`
   <div class="top">
     <div class="nfHud"><span><i class="dot" id="nfNet"></i><b id="nfNetT">Onlayn</b></span><span>🕒 <b id="nfClock">--:--</b></span><span id="nfDate"></span></div>
     <div class="tools">
       <button class="nfIco" data-a="all" title="Barcha imkoniyatlar">▦</button>
       <button class="nfIco" data-a="mem" title="Xotira">◎</button>
       <button class="nfIco" data-a="set" title="Ko'rinish va profil">⚙</button>
       <button class="nfIco" data-a="fold" title="Bosh ekranni yig'ish / ochish">⌂</button>
     </div>
   </div>
   <div id="nfOrbWrap" title="Gapirish"><canvas id="nfOrb"></canvas></div>
   <div id="nfGreet"></div>
   <div id="nfSub" data-m="idle"><span class="pulse"></span><span id="nfSubT">${MODE_TXT.idle}</span></div>
   <div class="nfCards">
     <div class="nfCard" data-a="wx"><div class="h"><span>Ob-havo</span><span id="nfWxC"></span></div><div class="v" id="nfWxV">—</div><div class="s" id="nfWxS">yuklanmoqda…</div></div>
     <div class="nfCard" data-a="today"><div class="h"><span>Bugun</span><span id="nfTodN"></span></div><div class="v" id="nfTodV">0<small>eslatma</small></div><div class="s" id="nfTodS">Bo'sh kun — chuqur ish uchun qulay</div></div>
     <div class="nfCard" data-a="sys"><div class="h"><span>Tizim</span><span id="nfSysP"></span></div><div class="v" id="nfSysV">—</div><div class="s" id="nfSysS">holat</div><div class="nfMeter"><u id="nfSysM" style="width:0"></u></div></div>
     <div class="nfCard" data-a="mem"><div class="h"><span>Xotira</span><span>AI</span></div><div class="v" id="nfMemV">0<small>fakt</small></div><div class="s" id="nfMemS">eslab qolganlarim</div></div>
   </div>
   <div class="nfQuick">
     ${[['☀️','Brifing','brief'],['👁','Ko\'z · kamera','eye'],['🌍','Orbital 3D','globe'],['⏰','Eslatma','rem'],['📰','Yangiliklar','news'],['🩺','PC tekshiruv','doc'],['▣','Launcher','launch'],['✦','Hammasi','all']]
       .map(q=>`<button class="nfQ" data-a="${q[2]}"><span>${q[0]}</span>${q[1]}</button>`).join('')}
   </div>
   <div class="nfTip" data-a="tip"><span class="k">💡 SINAB KO'RING</span><span class="t" id="nfTipT"></span><span class="n" id="nfTipN"></span><span class="n" data-a="tipnext">Boshqa →</span></div>`;
  chat.parentNode.insertBefore(h,chat);
  orb($('nfOrb'));
  $('nfOrbWrap').onclick=orbClick;
  h.addEventListener('click',e=>{const el=e.target.closest('[data-a]');if(!el||el.id==='nfOrbWrap')return;e.stopPropagation();act(el.dataset.a)});
  renderTip();refresh();setInterval(refresh,30000);clock();setInterval(clock,1000*15);
  if(((ST()&&ST().history)||[]).length>2)fold(true);
}
function orbClick(){
  const m=ST()&&ST().mode;
  if(m==='speaking'){try{stopSpeak()}catch(e){}try{setMode('idle')}catch(e){}return}
  const mic=$('mic');if(mic&&mic.style.display!=='none'){mic.click();return}
  $('inp')&&$('inp').focus();
}
function fold(on){const h=$('nfHome');if(!h)return;h.classList.toggle('compact',on==null?!h.classList.contains('compact'):on)}
function clock(){const n=new Date();if($('nfClock'))$('nfClock').textContent=P2(n.getHours())+':'+P2(n.getMinutes());
  const oy=['yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentabr','oktabr','noyabr','dekabr'],kun=['yakshanba','dushanba','seshanba','chorshanba','payshanba','juma','shanba'];
  if($('nfDate'))$('nfDate').textContent=`${n.getDate()}-${oy[n.getMonth()]}, ${kun[n.getDay()]}`;
  if($('nfGreet'))$('nfGreet').innerHTML=`${greet()}, <i>${E(name())}</i>`}
function renderTip(){if(!$('nfTipT'))return;$('nfTipT').textContent='“'+TIPS[tipI%TIPS.length]+'”';$('nfTipN').textContent=`${(tipI%TIPS.length)+1}/${TIPS.length}`}

async function refresh(){
  const s=ST();if(!s)return;
  // bugun
  const now=new Date(),end=new Date(now);end.setHours(23,59,59,999);
  const rem=(s.reminders||[]).filter(r=>!r.done&&r.at&&r.at<=+end).sort((a,b)=>a.at-b.at);
  const late=rem.filter(r=>r.at<+now).length;
  if($('nfTodV')){$('nfTodV').innerHTML=`${rem.length}<small>eslatma</small>`;
    $('nfTodS').textContent=rem.length?(late?`⚠ ${late} tasi o'tib ketgan · `:'')+'Keyingisi: '+((rem.find(r=>r.at>=+now)||rem[0]).text):'Bo\'sh kun — chuqur ish uchun qulay';
    $('nfTodN').textContent=(s.notes||[]).length+' qayd'}
  // xotira
  const f=((s.knowledge&&s.knowledge.facts)||[]);if($('nfMemV')){$('nfMemV').innerHTML=`${f.length}<small>fakt</small>`;$('nfMemS').textContent=f.length?'“'+String(f[f.length-1].text).slice(0,60)+'”':'Hali hech narsa yo\'q'}
  // tarmoq
  const on=navigator.onLine;if($('nfNet')){$('nfNet').classList.toggle('off',!on);$('nfNetT').textContent=on?'Onlayn':'Oflayn'}
  // tizim
  let bat=null,chg=false;try{if(navigator.getBattery){const b=await navigator.getBattery();bat=Math.round(b.level*100);chg=b.charging}}catch(e){}
  let mem='';try{if(performance.memory){mem=Math.round(performance.memory.usedJSHeapSize/1048576)+' MB'}else if(navigator.deviceMemory)mem=navigator.deviceMemory+' GB RAM'}catch(e){}
  const health=Math.max(40,Math.min(100,(on?50:20)+(bat==null?40:Math.round(bat*.4))+10));
  if($('nfSysV')){$('nfSysV').innerHTML=bat!=null?`${bat}%<small>${chg?'⚡ quvvatlanmoqda':'batareya'}</small>`:`${health}%<small>salomat</small>`;
    $('nfSysS').textContent=[on?'Tarmoq ✓':'Tarmoq ✗',mem?'Xotira '+mem:'',navigator.hardwareConcurrency?navigator.hardwareConcurrency+' yadro':''].filter(Boolean).join(' · ');
    $('nfSysM').style.width=(bat!=null?bat:health)+'%';$('nfSysP').textContent=health+'%'}
  // ob-havo
  if(window.weatherNow&&on){try{const w=await window.weatherNow();
    const ic=typeof WICON==='function'?WICON(w.code):'🌤';
    $('nfWxV').innerHTML=`${ic} ${w.temp}°<small>${E(w.city)}</small>`;$('nfWxS').textContent=`${w.desc} · ${w.min}°…${w.max}°${w.rain>=40?' · ☔ '+w.rain+'%':''}`;$('nfWxC').textContent=''}catch(e){$('nfWxS').textContent='ma\'lumot olinmadi'}}
  else if($('nfWxS'))$('nfWxS').textContent=on?'—':'oflayn';
}

/* ---------- 5) AMALLAR ---------- */
function act(a){
  switch(a){
    case 'fold':return fold();
    case 'brief':return window.morningBrief?window.morningBrief():callAsk('Bugungi kun uchun qisqa brifing ber');
    case 'wx':return callAsk('Hozirgi ob-havo va ertangi prognozni ayt');
    case 'today':return callAsk('Bugungi eslatmalarim va qaydlarimni ko\'rsat, eng muhimini birinchi qo\'y');
    case 'rem':{const i=$('inp');if(i){i.value='Eslat: ';i.focus();i.setSelectionRange(i.value.length,i.value.length)}return}
    case 'news':return callAsk('Bugungi eng muhim yangiliklarni (O\'zbekiston va dunyo) 5 bandda qisqa ayt, manbalari bilan');
    case 'doc':return callAsk('Kompyuterimni to\'liq diagnostika qil: disk bo\'sh joyi, Temp papka hajmi, batareya holati, RAM va CPU yuklamasi, tarmoq/ping. Natijani 100 balli salomatlik bahosi va aniq tavsiyalar bilan jadvalda ber. Hech narsani o\'chirma — faqat tavsiya qil.');
    case 'dl':return callAsk('Yuklamalar (Downloads) papkamni ko\'rib chiq: eng katta 10 ta fayl va fayl turlari bo\'yicha guruhlab tartiblash rejasini tuz. Ko\'chirishdan oldin mendan tasdiq so\'ra.');
    case 'ag':return window.openAgents?window.openAgents():callAsk('Agentlar ro\'yxatini ko\'rsat');
    case 'sys':return callAsk('Qurilmam holati haqida qisqa hisobot ber: batareya, xotira, tarmoq');
    case 'mem':return openMemory();
    case 'set':return openSettings();
    case 'all':return openAll();
    case 'eye':return window.nafisKo&&window.nafisKo.open();
    case 'globe':return window.nafisOrbit&&window.nafisOrbit.open();
    case 'launch':return window.nafisSkin&&window.nafisSkin.openL();
    case 'tip':return callAsk(TIPS[tipI%TIPS.length]);
    case 'tipnext':tipI++;return renderTip();
  }
}

/* ---------- 6) OYNALAR ---------- */
function win(id,title,html){let w;try{w=openWin(id,title,()=>{})}catch(e){return null}if(w&&w.body)w.body.innerHTML=html;return w}

function openMemory(){
  const s=ST();if(!s)return;const w=win('nfmem','◎ XOTIRA',`
    <input class="nfIn" data-q placeholder="Eslab qolinganlardan qidirish…">
    <div class="nfSec">Yangi fakt qo'shish</div>
    <div style="display:flex;gap:8px"><input class="nfIn" data-new placeholder="Masalan: Har kuni soat 6:00 da sport"><button class="nfBtn" data-add>Saqlash</button></div>
    <div class="nfSec" data-cnt></div><div data-list></div>
    <div class="kbm" style="margin-top:10px;opacity:.7;font-size:12px">Hammasi shu qurilmada saqlanadi. ✕ bosib o'chirishingiz mumkin.</div>`);
  if(!w)return;const B=w.body;
  const draw=()=>{const q=B.querySelector('[data-q]').value.toLowerCase().trim();const f=s.knowledge.facts;
    const rows=f.map((x,i)=>[x,i]).filter(([x])=>!q||String(x.text).toLowerCase().includes(q)).reverse();
    B.querySelector('[data-cnt]').textContent=`Faktlar · ${f.length}`;
    B.querySelector('[data-list]').innerHTML=rows.length?rows.map(([x,i])=>`<div class="nfRow"><span>${E(x.text)}</span><button class="del" data-i="${i}" title="O'chirish">✕</button></div>`).join(''):'<div class="nfRow" style="opacity:.6">Hech narsa topilmadi</div>'};
  B.querySelector('[data-q]').oninput=draw;
  const add=()=>{const i=B.querySelector('[data-new]');const t=i.value.trim();if(!t)return;s.knowledge.facts.push({text:t,at:Date.now()});try{save()}catch(e){}i.value='';draw();refresh()};
  B.querySelector('[data-add]').onclick=add;B.querySelector('[data-new]').onkeydown=e=>{if(e.key==='Enter')add()};
  B.querySelector('[data-list]').onclick=e=>{const d=e.target.closest('[data-i]');if(!d)return;s.knowledge.facts.splice(+d.dataset.i,1);try{save()}catch(e){}draw();refresh()};
  draw();
}

function openSettings(){
  const cur=LS.g('nafis_theme','moviy');
  const w=win('nfset','⚙ KO\'RINISH VA PROFIL',`
    <div class="nfSec">Profil</div>
    <div class="nfRow"><span>Ismingiz<br><small style="opacity:.6">Jarvis sizni shunday chaqiradi</small></span><input class="nfIn" data-name style="max-width:200px" value="${E(name())}"></div>
    <div class="nfRow"><span>Shahar<br><small style="opacity:.6">Ob-havo uchun</small></span><input class="nfIn" data-city style="max-width:200px" value="${E(LS.g('jarvis_city','Guliston'))}"></div>
    <div class="nfRow"><span>Faoliyat sohasi</span><input class="nfIn" data-work style="max-width:200px" value="${E(LS.g('nafis_work',''))}" placeholder="Qurilish, IT…"></div>
    <div class="nfSec">Orb va mavzu rangi</div>
    <div class="nfSw">${Object.keys(THEMES).map(k=>`<button data-t="${k}" title="${k}" class="${k===cur?'on':''}" style="background:${THEMES[k][0]}"></button>`).join('')}</div>
    <div class="nfSec">Dizayn (tema)</div>
    <div class="nfSkins">${window.nafisSkin?Object.entries(window.nafisSkin.SKINS).map(([k,v])=>`<button data-sk="${k}" class="${(localStorage.getItem('nafis_skin')||'klassik')===k?'on':''}"><b>${v.n}</b><small>${v.d}</small></button>`).join(''):''}</div>
    <div class="nfRow"><span>Ishga tushganda Launcher ochilsin</span><input type="checkbox" data-lch ${LS.g('nafis_launch','0')==='1'?'checked':''}></div>
    <div class="nfSec">Bosh ekran</div>
    <div class="nfRow"><span>Takliflar (javob oxirida keyingi savollar)</span><input type="checkbox" data-sug ${LS.g('nafis_sug','1')==='1'?'checked':''}></div>
    <div style="margin-top:14px;text-align:right"><button class="nfBtn" data-save>Saqlash</button></div>`);
  if(!w)return;const B=w.body;
  const sk=B.querySelector('.nfSkins');if(sk)sk.onclick=e=>{const b=e.target.closest('[data-sk]');if(!b)return;window.nafisSkin.applySkin(b.dataset.sk);sk.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b))};
  B.querySelector('.nfSw').onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;applyTheme(b.dataset.t);B.querySelectorAll('.nfSw button').forEach(x=>x.classList.toggle('on',x===b))};
  B.querySelector('[data-save]').onclick=()=>{LS.s('nafis_name',B.querySelector('[data-name]').value.trim()||'Murodjon');
    const c=B.querySelector('[data-city]').value.trim();if(c)LS.s('jarvis_city',c);LS.s('nafis_work',B.querySelector('[data-work]').value.trim());
    LS.s('nafis_sug',B.querySelector('[data-sug]').checked?'1':'0');LS.s('nafis_launch',B.querySelector('[data-lch]').checked?'1':'0');clock();refresh();toast('Sozlamalar saqlandi','PROFIL');try{closeWin('nfset')}catch(e){}};
}

const FEATS=[['✦','AI Markaz',()=>window.nafisHub&&window.nafisHub.open()],['⌚','Qurilmalar',()=>window.nafisDev&&window.nafisDev.open()],['🫀','Tana atlasi',()=>window.nafisLab&&window.nafisLab.body()],['⚛','Elementlar',()=>window.nafisLab&&window.nafisLab.elements()],['🧬','3D Laboratoriya',()=>window.nafisHolo&&window.nafisHolo.open()],['👁','Ko\'z · kamera',()=>window.nafisKo&&window.nafisKo.open()],['🌍','Orbital 3D Yer',()=>window.nafisOrbit&&window.nafisOrbit.open()],['🧊','Material 3D',()=>window.nafisOrbit&&window.nafisOrbit.open({mode:'material'})],['🔬','Rasm tahlili',()=>{const i=document.createElement('input');i.type='file';i.accept='image/*';i.onchange=()=>{if(i.files[0]&&window.nafisKo)window.nafisKo.analyze(i.files[0],'umumiy')};i.click()}],['🎯','Odam qidirish',()=>window.nafisKo&&window.nafisKo.open({mode:'face'})],['▣','Launcher',()=>window.nafisSkin&&window.nafisSkin.openL()],['💬','Suhbat',()=>{$('inp')&&$('inp').focus()}],['☀️','Brifing',()=>act('brief')],['🌤','Ob-havo',()=>act('wx')],['⏰','Eslatmalar',()=>act('today')],
  ['📝','Qaydlar',()=>callAsk('Qaydlarimni ko\'rsat')],['◎','Xotira',openMemory],['🩺','PC diagnostika',()=>act('doc')],['🗂','Yuklamalar',()=>act('dl')],
  ['🔎','Katta fayllar',()=>callAsk('Kompyuterimdagi eng katta 15 ta faylni top va ro\'yxatini ber (o\'chirma)')],['📰','Yangiliklar',()=>act('news')],
  ['🌐','Tarjimon',()=>{const i=$('inp');if(i){i.value='Tarjima qil: ';i.focus()}}],['🧮','Hisoblash',()=>{const i=$('inp');if(i){i.value='Hisobla: ';i.focus()}}],
  ['📄','Hujjat yozish',()=>callAsk('Menga rasmiy hujjat tayyorlashda yordam ber — avval qanaqa hujjat kerakligini so\'ra')],['🎙','Podkast tahlil',openPodcast],
  ['🎵','Musiqa',()=>callAsk('Ishlash uchun tinch fon musiqasini YouTube Music\'da och')],['👥','Agentlar',()=>act('ag')],['⏱','Fokus taymer',()=>callAsk('25 daqiqalik fokus taymerini qo\'y va tugaganda eslat')],['⚙','Sozlamalar',openSettings]];
function openAll(){const w=win('nfall','▦ BARCHA IMKONIYATLAR',`<div class="nfGrid">${FEATS.map((f,i)=>`<div class="nfTile" data-i="${i}"><span>${f[0]}</span>${f[1]}</div>`).join('')}</div>`);
  if(!w)return;w.body.onclick=e=>{const t=e.target.closest('[data-i]');if(!t)return;try{closeWin('nfall')}catch(x){}FEATS[+t.dataset.i][2]()}}

/* Podkast: ikki nuqtai nazar — Ustoz va Jarvis tanqidiy tahlili */
function openPodcast(){const w=win('nfpod','🎙 PODKAST · CHUQUR TAHLIL',`
  <div class="nfSec">Qaysi masalani muhokama qilamiz?</div>
  <textarea class="nfIn" data-t rows="4" placeholder="Masalani batafsil yozing: shaxsiy, iqtisod, biznes, huquq, oila, karyera…"></textarea>
  <div class="nfSec">Davomiyligi</div>
  <div style="display:flex;gap:8px"><button class="nfBtn" data-d="5">5 daqiqa</button><button class="nfBtn" data-d="10" style="opacity:.6">10 daqiqa</button></div>
  <div style="margin-top:14px"><button class="nfBtn" data-go style="width:100%">PODKASTNI BOSHLASH</button></div>`);
  if(!w)return;let d=5;const B=w.body;
  B.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{d=+b.dataset.d;B.querySelectorAll('[data-d]').forEach(x=>x.style.opacity=x===b?1:.6)});
  B.querySelector('[data-go]').onclick=()=>{const t=B.querySelector('[data-t]').value.trim();if(!t)return toast('Avval masalani yozing','PODKAST');try{closeWin('nfpod')}catch(e){}
    callAsk(`PODKAST rejimi (~${d} daqiqa o'qishga). Ikki boshlovchi: USTOZ (tajribali, amaliy maslahat) va JARVIS (tanqidiy tahlil, xavf va ziddiyatlarni ko'rsatadi). Masala: "${t}". Dialog shaklida yoz (**Ustoz:** / **Jarvis:**), oxirida 3–5 bandli aniq harakat rejasi ber.`)}}

/* ---------- 7) AQLLI TAKLIFLAR + KARTOCHKALAR ---------- */
const SUG_RE=/\[\[\s*taklif\s*:([^\]]*)\]\]/i;
const stripSug=t=>String(t||'').replace(/\[\[\s*taklif\s*:[^\]]*\]\]/gi,'').replace(/\[\[[^\]]*$/,'').trimEnd();
try{const _sp=sysPrompt;sysPrompt=function(){let p=_sp.apply(this,arguments);
  p+=`\n- Foydalanuvchi ismi: ${name()}.${LS.g('nafis_work','')?' Faoliyat sohasi: '+LS.g('nafis_work','')+'.':''}`;
  if(LS.g('nafis_sug','1')==='1')p+=`\n- Har bir to'liq javobing OXIRIDA, alohida qatorda, foydalanuvchi keyin so'rashi mumkin bo'lgan 2–3 ta qisqa (3–6 so'z) davom savolini shu formatda yoz: [[taklif: birinchi | ikkinchi | uchinchi]]. Bu qator ekranda tugma bo'lib chiqadi va ovozda o'qilmaydi. Qisqa tasdiqlarda (masalan "bajarildi") taklif yozma.`;
  p+=`\n- Murakkab vazifalarda: avval rejani 1 qatorda ayt, so'ng vositalardan foydalanib bajar, oxirida natijani tekshirib qisqa xulosa ber. Xavfli/qaytarib bo'lmas amallardan (o'chirish, yuborish, to'lov) oldin har doim tasdiq so'ra.`;
  return p}}catch(e){console.warn('nafis sysPrompt',e)}

try{const _sb=setBody;setBody=function(d,text){
  const raw=String(text||'');const m=raw.match(SUG_RE);_sb.call(this,d,stripSug(raw));d._text=stripSug(raw);
  if(m&&d&&!d.querySelector('.nfChips')){const items=m[1].split('|').map(x=>x.trim()).filter(Boolean).slice(0,3);
    if(items.length){const c=document.createElement('div');c.className='nfChips';
      items.forEach(t=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>{c.remove();callAsk(t)};c.appendChild(b)});d.appendChild(c)}}
  }}catch(e){console.warn('nafis setBody',e)}

try{const _speak=speak;speak=function(t){const a=[].slice.call(arguments);a[0]=stripSug(t);return _speak.apply(this,a)}}catch(e){}

function logAppend(el){const l=$('log');if(!l)return;l.appendChild(el);l.scrollTop=1e9}
function wrapTool(n,fn){try{const t=(TOOLS||[]).find(x=>x&&x.name===n);if(!t||t._nf)return;const ex=t.execute;t._nf=1;
  t.execute=async function(a){const r=await ex.apply(this,arguments);try{fn(a||{},r)}catch(e){}return r}}catch(e){}}
wrapTool('remember_fact',(a)=>{const d=document.createElement('div');d.className='nfMem';
  d.innerHTML=`<div class="h">🧠 ESLAB QOLDIM</div><div class="t">${E(a.text)}</div><div class="x">Xotirani boshqarish</div>`;
  d.querySelector('.x').onclick=openMemory;logAppend(d);refresh()});
wrapTool('weather_now',(a,w)=>{if(!w||w.temp==null)return;const ic=typeof WICON==='function'?WICON(w.code):'🌤';const d=document.createElement('div');d.className='nfWx';
  d.innerHTML=`<div class="c">${E(w.city)} · hozir</div><div class="m"><div class="i">${ic}</div><div class="tp">${w.temp}°</div><div class="d">${E(w.desc)}<br><span style="opacity:.7">his qilinadi ${w.feels}°</span></div></div>
   <div class="g"><div>BUGUN<b>${w.min}°…${w.max}°</b></div><div>YOG'IN<b>${w.rain??'—'}%</b></div><div>SHAMOL<b>${w.wind} km/s</b></div><div>ERTAGA<b>${w.tmin}°…${w.tmax}°</b></div></div>`;logAppend(d)});

/* ---------- 8) HOLAT (mode) ---------- */
let thinkT=null,thinkAt=0;
try{const _sm=setMode;setMode=function(m){const r=_sm.apply(this,arguments);
  const s=$('nfSub');if(s){s.dataset.m=m;$('nfSubT').textContent=MODE_TXT[m]||''}
  clearInterval(thinkT);
  if(m==='thinking'){fold(true);thinkAt=Date.now();thinkT=setInterval(()=>{const sec=Math.round((Date.now()-thinkAt)/1000);
    if($('nfSubT'))$('nfSubT').textContent=MODE_TXT.thinking+' · '+sec+' s'+(sec>20?' — murakkab savol, biroz kuting':'')},1000)}
  if(m==='idle')refresh();return r}}catch(e){}

/* ---------- 8b) TEZKOR JAVOBLAR (AI'siz, darhol) ---------- */
function calc(src){let i=0;const s=src.replace(/\s+/g,'');
  const num=()=>{const m=/^\d+(\.\d+)?/.exec(s.slice(i));if(!m)throw 0;i+=m[0].length;return parseFloat(m[0])};
  const atom=()=>{if(s[i]==='-'){i++;return -atom()}if(s[i]==='+'){i++;return atom()}if(s[i]==='('){i++;const v=add();if(s[i++]!==')')throw 0;return v}return num()};
  const pow=()=>{let v=atom();if(s[i]==='^'){i++;v=Math.pow(v,pow())}return v};
  const pct=()=>{let v=pow();while(s[i]==='%'){i++;v=v/100}return v};
  const mul=()=>{let v=pct();while(s[i]==='*'||s[i]==='/'){const o=s[i++];const r=pct();v=o==='*'?v*r:v/r}return v};
  const add=()=>{let v=mul();while(s[i]==='+'||s[i]==='-'){const o=s[i++];const r=mul();v=o==='+'?v+r:v-r}return v};
  const v=add();if(i!==s.length||!isFinite(v))throw 0;return v}
const fmtN=v=>{const r=Math.round(v*1e8)/1e8;const [a,b]=String(Math.abs(r)).split('.');return (r<0?'-':'')+a.replace(/\B(?=(\d{3})+(?!\d))/g,' ')+(b?','+b:'')};
function quick(text){
  const t=String(text).toLowerCase().replace(/[ʻ’`‘]/g,"'").replace(/\s+/g,' ').trim();if(t.length>80)return null;
  const n=new Date();
  if(/^(hozir )?(soat|vaqt) (necha|nechchi|qancha)( bo'ldi)?\??$|^soat necha\??$/.test(t))return `Hozir soat ${P2(n.getHours())}:${P2(n.getMinutes())}.`;
  if(/^bugun (nechanchi|qaysi kun|qanaqa kun|necha)( sana)?\??$|^(bugungi )?sana (qanaqa|nechanchi)\??$|^bugun hafta(ning)? qaysi kuni\??$/.test(t)){
    const oy=['yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentabr','oktabr','noyabr','dekabr'],kun=['yakshanba','dushanba','seshanba','chorshanba','payshanba','juma','shanba'];
    return `Bugun ${n.getFullYear()}-yil ${n.getDate()}-${oy[n.getMonth()]}, ${kun[n.getDay()]}.`}
  // arifmetika: "2+2", "15*4 nechchi?", "2 ga 2 ni qo'sh", "100 dan 35 ni ayir", "12 karra 4"
  let e=t.replace(/^(jarvis,? )?(hisobla:?|hisoblab ber:?)\s*/,'');
  let m=/^(-?[\d.,]+) ?(ga|dan|ni)? (-?[\d.,]+) ?(ni|ga)? (qo'sh|ayir|ko'paytir|bo'l)\w*\??$/.exec(e);
  if(m)e=m[1]+({"qo'sh":'+',ayir:'-',"ko'paytir":'*',"bo'l":'/'}[m[5]])+m[3];
  e=e.replace(/\b(plyus|plus|qo'shuv)\b/g,'+').replace(/\b(minus|ayiruv)\b/g,'-').replace(/\b(karra|marta|ko'paytirilsa)\b|×|\bx\b/g,'*').replace(/\b(bo'linsa|bo'lingan)\b|÷/g,'/')
       .replace(/\s*(=|\?)\s*$/,'').replace(/\s*(necha|nechchi|nechta|qancha)?\s*(bo'ladi|boladi|chiqadi|teng)?\s*\??\s*$/,'').replace(/(\d),(\d)/g,'$1.$2');
  if(/^[\d\s+\-*/().^%]+$/.test(e)&&/\d/.test(e)&&/[+\-*/^%]/.test(e.replace(/^\s*-/,''))){try{const v=calc(e);return `${e.replace(/\*/g,' × ').replace(/\//g,' ÷ ').replace(/(\d)\.(\d)/g,'$1,$2').replace(/\s+/g,' ').trim()} = **${fmtN(v)}**`}catch(x){}}
  return null}
window.__nfQuick=quick;
try{const _ask=ask;ask=async function(text,opt){
  try{const noAtt=!(typeof ATT!=='undefined'&&ATT.items&&ATT.items.length)&&!(opt&&opt.images&&opt.images.length);
    const a=noAtt?quick(text):null;
    if(a){addMsg('u',String(text).trim());if($('inp'))$('inp').value='';addMsg('j',a);
      try{chatLog('u',String(text).trim());chatLog('j',a)}catch(e){}
      try{S.history.push({role:'user',content:String(text).trim()},{role:'assistant',content:a})}catch(e){}
      if(ST().voice&&!(opt&&opt.typed)){try{speak(a.replace(/\*/g,''))}catch(e){}}return}}catch(e){}
  return _ask.apply(this,arguments)}}catch(e){console.warn('nafis ask',e)}

/* ---------- 8c) KLAVIATURA ---------- */
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==='k'){e.preventDefault();openAll()}
  if((e.ctrlKey||e.metaKey)&&e.shiftKey&&e.key.toLowerCase()==='m'){e.preventDefault();openMemory()}});

/* ---------- 9) TANISHUV (birinchi ochilish) ---------- */
function onboard(){
  if(LS.g('nafis_onb','')==='1')return;
  const o=document.createElement('div');o.id='nfOnb';document.body.appendChild(o);
  const works=['Qurilish va muhandislik','Texnologiya va fan','Moliya va boshqaruv','Ta\'lim va tadqiqot','Savdo va xizmat','Sog\'liq','San\'at va madaniyat','Talaba'];
  let work=LS.g('nafis_work','');
  const s1=()=>{o.innerHTML=`<div class="in"><div class="st">1-QADAM · 2 DAN</div><h2>Jarvis sizni qanday <i>chaqirsin?</i></h2><p>Har bir salom sizniki bo'lsin.</p>
    <input data-n value="${E(name())}" maxlength="30"><button class="go" data-go>Davom etish →</button><button class="skip" data-sk>O'tkazib yuborish</button></div>`;
    const i=o.querySelector('[data-n]');i.focus();i.select();
    const go=()=>{LS.s('nafis_name',i.value.trim()||'Murodjon');s2()};o.querySelector('[data-go]').onclick=go;i.onkeydown=e=>{if(e.key==='Enter')go()};o.querySelector('[data-sk]').onclick=done};
  const s2=()=>{o.innerHTML=`<div class="in"><div class="st">2-QADAM · 2 DAN</div><h2>Qanday <i>ish bilan</i> shug'ullanasiz?</h2><p>Jarvis sizga mos misollar bilan boshlaydi.</p>
    <div class="opts">${works.map(w=>`<button class="${w===work?'on':''}">${w}</button>`).join('')}</div><button class="go" data-go ${work?'':'disabled'}>Boshlash →</button></div>`;
    o.querySelectorAll('.opts button').forEach(b=>b.onclick=()=>{work=b.textContent;o.querySelectorAll('.opts button').forEach(x=>x.classList.toggle('on',x===b));o.querySelector('[data-go]').disabled=false});
    o.querySelector('[data-go]').onclick=()=>{LS.s('nafis_work',work);done()}};
  function done(){LS.s('nafis_onb','1');o.style.opacity='0';o.style.transition='opacity .4s';setTimeout(()=>o.remove(),420);clock()}
  s1();
}

/* ---------- ISHGA TUSHIRISH ---------- */
function start(){boot();buildHome();setTimeout(onboard,1700);
  window.addEventListener('online',refresh);window.addEventListener('offline',refresh);
  window.nafis={openMemory,openSettings,openAll,openPodcast,fold,refresh,orb,theme:applyTheme}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
