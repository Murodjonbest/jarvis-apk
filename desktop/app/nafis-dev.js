/* ============ JARVIS · QURILMALAR: G Band, Huawei soat, Zikr Ring (iQibla), Cyan Glasses ============
   Ma'lumot olish yo'llari: (1) Bluetooth puls — standart Heart Rate xizmati; (2) ilova skrinshotidan AI o'qiydi;
   (3) qo'lda kiritish. Hammasi faqat shu kompyuterda (localStorage) saqlanadi. */
(function(){'use strict';
const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={g:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},s:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const toast=(t,h)=>{try{showToast(t,h||'QURILMALAR')}catch(e){}};
const P2=n=>String(n).padStart(2,'0');const today=()=>{const d=new Date();return `${d.getFullYear()}-${P2(d.getMonth()+1)}-${P2(d.getDate())}`};
const parse=t=>window.nafisKo&&window.nafisKo.parseJSON?window.nafisKo.parseJSON(t):JSON.parse(String(t).slice(String(t).indexOf('{'),String(t).lastIndexOf('}')+1));

const DEV=[
 {k:'gband',n:'G Band · VITRO',app:'G Band',ic:'⌚',c:'#3fd2ff',d:"Qadam, puls, bosim, SpO₂, harorat, glyukoza, HRV, stress, uyqu",hint:"G Band ilovasi ma'lumotini boshqa dasturlarga bermaydi. Shuning uchun: (1) G Band ekranlarining skrinshotini shu yerga tashlang (Ctrl+V yoki 📷) — Jarvis barcha raqamlarni o'qib saqlaydi; (2) soat telefonga ulanmagan paytda «Soatga ulanish» — soat standart puls xizmatini bersa, jonli puls keladi."},
 {k:'huawei',n:'Huawei soat',app:'Huawei Health',ic:'⌚',c:'#ff5d73',d:"Puls, SpO₂, stress, uyqu, faollik",hint:"Soatda: Sozlamalar → Yurak urishi → “Yurak urishi ma'lumotlarini ulashish” (HR data broadcasts) ni yoqing — Jarvis jonli pulsni oladi. Boshqa ma'lumotlar uchun Huawei Health skrinshoti."},
 {k:'zikr',n:'Zikr uzugi',app:'iQibla Life',ic:'💍',c:'#46f0a6',d:"Zikr soni, qibla, namoz vaqtlari",hint:"Uzukdagi zikr sonini iQibla ilovasi skrinshoti orqali yuboring yoki shu yerda hisoblang (Probel/bosish)."},
 {k:'cyan',n:'Cyan ko\'zoynak',app:'Cyan Glasses',ic:'🕶',c:'#a98bff',d:"Rasm, video, yozuv, tarjima",hint:"Ko'zoynakdagi rasm/yozuvlarni telefonga, so'ng kompyuterga o'tkazing (Telegram/kabel) — Jarvis tahlil qiladi va tarjima qiladi."}];
DEV.splice(1,0,{k:'dfit',n:'dFit',app:'dFit',ic:'💪',c:'#5ee0c8',d:"Puls zonalari, SpO₂, vazn/BMI, mashg'ulot, suv, meditatsiya",hint:"dFit ma'lumotlarini skrinshot orqali yuboring (Bugun sahifasi: puls, SpO₂, vazn, trening). Suv hisobi, puls zonalari, nafas mashqi va mashg'ulot rejasi shu yerda ishlaydi."});
const D={sel:'gband',hr:null};

function build(){if($('nfD'))return;const el=document.createElement('div');el.id='nfD';el.className='nfFull lab';
  el.innerHTML=`<div class="vTop"><div class="vT"><span class="eye"></span><div><b>QURILMALAR</b><small>Soat · uzuk · ko'zoynak — ma'lumotlar faqat shu kompyuterda</small></div></div>
   <div class="vBtns"><button data-d="shot" class="pri">📷 Skrinshotdan o'qish</button><button data-d="body">🫀 Tana atlasi</button><button data-d="x" class="x">✕</button></div></div>
   <div class="dDevs" id="dDevs"></div><div class="dBody" id="dBody"></div>`;
  document.body.appendChild(el);
  el.addEventListener('click',e=>{const s=e.target.closest('[data-dev]');if(s){D.sel=s.dataset.dev;return render()}const b=e.target.closest('[data-d]');if(b)act(b.dataset.d,b)});
  document.addEventListener('paste',e=>{if(!el.classList.contains('on'))return;const f=[...(e.clipboardData||{}).files||[]].find(f=>/^image\//.test(f.type));if(f){e.preventDefault();readShot([f])}});
  document.addEventListener('keydown',e=>{if(!el.classList.contains('on'))return;if(e.key==='Escape')return close();
    if(D.sel==='zikr'&&(e.code==='Space'||e.key==='Enter')&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){e.preventDefault();zikrAdd()}})}
function devCards(){$('dDevs').innerHTML=DEV.map(d=>{const st=status(d.k);return `<button class="dDev${D.sel===d.k?' on':''}" data-dev="${d.k}" style="--c:${d.c}"><i>${d.ic}</i><div><b>${E(d.n)}</b><small>${E(d.app)} · ${E(d.d)}</small></div><em class="${st[1]}">${E(st[0])}</em></button>`}).join('')}
function status(k){if((k==='gband'||k==='huawei'||k==='dfit')&&D.hr&&D.hr.dev===k)return[D.hr.bpm?D.hr.bpm+' bpm':'ulanmoqda…','live'];
  const H=LS.g('nafis_vitals',[]).filter(r=>r.src===k);if(k==='zikr'){const z=LS.g('nafis_zikr',{})[today()];return[z?z.total+' bugun':'bugun 0','']}
  if(k==='cyan')return[(LS.g('nafis_cyan',[]).length||0)+' yozuv',''];return[H.length?'oxirgi: '+new Date(H[H.length-1].at).toLocaleDateString('uz'):'ma\'lumot yo\'q','']}
function render(){devCards();const d=DEV.find(x=>x.k===D.sel);const B=$('dBody');
  const hint=`<div class="dHint" style="--c:${d.c}">ⓘ ${E(d.hint)}</div>`;
  if(d.k==='gband'||d.k==='huawei'||d.k==='dfit'){const H=LS.g('nafis_vitals',[]).filter(r=>r.src===d.k);const last={};H.forEach(r=>Object.assign(last,r.v));
    B.innerHTML=`${hint}<div class="dGrid"><div class="aPanel dLive" style="--c:${d.c}"><div class="aH">JONLI PULS · BLUETOOTH</div>
      <div class="dBpm"><b id="dBpm">${D.hr&&D.hr.dev===d.k&&D.hr.bpm?D.hr.bpm:'--'}</b><span>urish/daq</span><em id="dZone"></em></div><canvas id="dEcg" width="560" height="110"></canvas>
      <div class="dRow"><span>Min <b id="dMin">—</b></span><span>O'rtacha <b id="dAvg">—</b></span><span>Max <b id="dMax">—</b></span><span>Batareya <b id="dBat">—</b></span><span id="dName"></span></div>
      <div class="vBtns">${D.hr&&D.hr.dev===d.k?'<button data-d="hrstop">■ To\'xtatish va saqlash</button>':'<button data-d="hr" class="pri">⟟ Soatga ulanish</button>'}</div></div>
     <div class="aPanel"><div class="aH">OXIRGI KO'RSATKICHLAR (${E(d.app)})</div>${metrics(last)}
      <div class="vBtns" style="margin-top:10px"><button data-d="shot">📷 ${E(d.app)} skrinshoti</button><button data-d="ai">✦ AI xulosa</button></div></div></div>
     <div class="aPanel"><div class="aH">TARIX</div>${hist(H)}</div>`;if(d.k==='dfit')B.insertAdjacentHTML('beforeend',fitHTML(last));drawEcg()}
  if(d.k==='zikr'){const Z=LS.g('nafis_zikr',{});const t=Z[today()]||{total:0,by:{}};const cur=LS.g('nafis_zikr_cur',{w:'SubhanAlloh',goal:33,n:0});
    const days=[...Array(7)].map((_,i)=>{const x=new Date(Date.now()-(6-i)*864e5);const k=`${x.getFullYear()}-${P2(x.getMonth()+1)}-${P2(x.getDate())}`;return[k.slice(5),(Z[k]||{}).total||0]});const mx=Math.max(1,...days.map(x=>x[1]));
    B.innerHTML=`${hint}<div class="dGrid"><div class="aPanel dZikr" style="--c:${d.c}"><div class="aH">ZIKR HISOBLAGICH</div>
      <select id="dZw">${['SubhanAlloh','Alhamdulillah','Allohu akbar','La ilaha illalloh','Astag\'firulloh','Salovat'].map(w=>`<option${w===cur.w?' selected':''}>${w}</option>`).join('')}</select>
      <div class="dZbtn" data-d="zplus"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="88" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="10"/><circle cx="100" cy="100" r="88" fill="none" stroke="${d.c}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${553*Math.min(1,cur.n/cur.goal)} 553" transform="rotate(-90 100 100)"/></svg><b id="dZn">${cur.n}</b><small>/ ${cur.goal} · bosing yoki Probel</small></div>
      <div class="vBtns"><select id="dZg">${[33,99,100,500,1000].map(g=>`<option${g===cur.goal?' selected':''}>${g}</option>`).join('')}</select><button data-d="zreset">↺ Yangi davra</button><button data-d="shot">📷 iQibla skrinshoti</button></div>
      <div class="dRow"><span>Bugun jami <b>${t.total}</b></span>${Object.entries(t.by||{}).map(([w,n])=>`<span>${E(w)} <b>${n}</b></span>`).join('')}</div>
      <div class="dBars">${days.map(([k,v])=>`<div><u style="height:${v/mx*100}%"></u><small>${k}</small><b>${v}</b></div>`).join('')}</div></div>
     <div class="aPanel"><div class="aH">QIBLA VA NAMOZ VAQTLARI</div><div id="dQibla" class="dQibla"><span class="aLoad">hisoblanmoqda <i>●</i><i>●</i><i>●</i></span></div></div></div>`;
    $('dZw').onchange=()=>{cur.w=$('dZw').value;cur.n=0;LS.s('nafis_zikr_cur',cur);render()};$('dZg').onchange=()=>{cur.goal=+$('dZg').value;LS.s('nafis_zikr_cur',cur);render()};qibla()}
  if(d.k==='cyan'){const C=LS.g('nafis_cyan',[]);
    B.innerHTML=`${hint}<div class="dGrid"><div class="aPanel" style="--c:${d.c}"><div class="aH">KO'ZOYNAKDAN OLINGAN MATERIALLAR</div>
      <div class="dDrop" data-d="cfile"><b>⇪ Rasm, matn yoki subtitr faylini tanlang</b><small>.jpg .png — chuqur tahlil (har bir detal) · .txt .srt — tarjima va xulosa</small></div>
      <div class="dList">${C.slice(-8).reverse().map(x=>`<div><i>${x.t==='img'?'🖼':'📝'}</i><b>${E(x.n)}</b><small>${new Date(x.at).toLocaleString('uz')}</small></div>`).join('')||'<div class="hEmpty">Hali hech narsa yo\'q</div>'}</div></div>
     <div class="aPanel"><div class="aH">JONLI TARJIMON</div><textarea id="dTr" placeholder="Matn kiriting yoki ko'zoynak yozuvidan nusxa qo'ying…"></textarea>
      <div class="vBtns"><select id="dTo">${[['uz',"O'zbekcha"],['ru','Ruscha'],['en','Inglizcha'],['tr','Turkcha'],['ar','Arabcha'],['zh','Xitoycha'],['ko','Koreyscha'],['de','Nemischa']].map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select><button data-d="tr" class="pri">⇄ Tarjima</button><button data-d="trsay">🔊</button></div>
      <div id="dTrOut" class="dTrOut"></div></div></div>`}}
function metrics(v){const R=[['puls','Puls','bpm',60,100],['spo2','SpO₂','%',95,100],['sys','Bosim',"mmHg",90,120],['temp','Harorat','°C',36.1,37.2],['uyqu','Uyqu','soat',7,9],['qadam','Qadam','',7000,1e9],['stress','Stress','',0,50],['hrv','HRV','ms',20,200],['kaloriya','Kaloriya','kkal',0,1e9],['masofa_km','Masofa','km',0,1e9],['glyu','Glyukoza','mmol/L',3.9,5.5],['vazn','Vazn','kg',0,1e9],['bmi','BMI','',18.5,24.9],['trening_min','Trening','daq',0,1e9]];
  return `<div class="dMet">${R.map(([k,n,u,a,b])=>{let x=v[k];if(x==null)return'';let disp=x;if(k==='sys'&&v.dia!=null)disp=`${x}/${v.dia}`;const cl=x<a?'lo':x>b?'hi':'ok';return `<div class="${cl}"><span>${n}</span><b>${E(disp)}<small> ${u}</small></b></div>`}).join('')||'<div class="hEmpty">Hali ma\'lumot yo\'q — ulaning yoki skrinshot yuboring.</div>'}</div>`}
function hist(H){if(!H.length)return'<div class="hEmpty">Tarix bo\'sh</div>';const pts=H.filter(r=>r.v.puls!=null).slice(-30);let svg='';
  if(pts.length>1){const mn=Math.min(...pts.map(r=>r.v.puls)),mx=Math.max(...pts.map(r=>r.v.puls));const w=600,h=90;svg=`<svg viewBox="0 0 ${w} ${h}" class="dHs"><polyline fill="none" stroke="var(--nf)" stroke-width="2" points="${pts.map((r,i)=>`${i/(pts.length-1)*w},${h-8-(mx===mn?.5:(r.v.puls-mn)/(mx-mn))*(h-16)}`).join(' ')}"/></svg><small>Puls dinamikasi: ${mn}–${mx} bpm</small>`}
  return svg+`<div class="dTbl">${H.slice(-8).reverse().map(r=>`<div><b>${new Date(r.at).toLocaleString('uz')}</b><span>${Object.entries(r.v).map(([k,x])=>`${k}: ${x}`).join(' · ')}</span></div>`).join('')}</div>`}
function saveV(src,v){const c={};for(const k in v)if(v[k]!=null&&v[k]!==''&&!isNaN(+v[k]))c[k]=+v[k];if(!Object.keys(c).length)return false;const H=LS.g('nafis_vitals',[]);H.push({at:Date.now(),src,v:c});LS.s('nafis_vitals',H.slice(-300));return true}

/* --- Bluetooth puls --- */
async function hrConnect(){if(!navigator.bluetooth)return toast("Bu kompyuterda Bluetooth (Web Bluetooth) mavjud emas");
  const dev=D.sel;D.hr={dev,bpm:0,s:[],t0:Date.now()};render();toast('Soat qidirilmoqda… soatda puls o\'lchash yoki “ulashish” yoqilgan bo\'lsin');
  try{const bt=await navigator.bluetooth.requestDevice({filters:[{services:['heart_rate']}],optionalServices:['battery_service']});D.hr.name=bt.name||'soat';
    bt.addEventListener('gattserverdisconnected',()=>{if(D.hr&&D.hr.bt===bt){toast('Soat uzildi');hrStop(true)}});D.hr.bt=bt;
    const g=await bt.gatt.connect();const s=await g.getPrimaryService('heart_rate');const ch=await s.getCharacteristic('heart_rate_measurement');
    ch.addEventListener('characteristicvaluechanged',e=>{const v=e.target.value;const f=v.getUint8(0);const bpm=f&1?v.getUint16(1,true):v.getUint8(1);if(!D.hr)return;D.hr.bpm=bpm;D.hr.s.push([Date.now(),bpm]);upd()});
    await ch.startNotifications();try{const bs=await g.getPrimaryService('battery_service');const bl=await (await bs.getCharacteristic('battery_level')).readValue();D.hr.bat=bl.getUint8(0)}catch(e){}
    toast('Ulandi: '+D.hr.name);render()}
  catch(e){D.hr=null;render();toast(/cancel|chosen|not found/i.test(e.message)?"Puls xizmatini beruvchi soat topilmadi. Soatda “Yurak urishini ulashish”ni yoqing yoki skrinshot usulidan foydalaning.":'Ulanmadi: '+e.message)}}
function upd(){const h=D.hr;if(!h||D.sel!==h.dev||!$('dBpm'))return devCards();const a=h.s.map(x=>x[1]);$('dBpm').textContent=h.bpm;$('dMin').textContent=Math.min(...a);$('dMax').textContent=Math.max(...a);
  $('dAvg').textContent=Math.round(a.reduce((s,x)=>s+x,0)/a.length);$('dBat').textContent=h.bat!=null?h.bat+'%':'—';$('dName').textContent=h.name||'';
  const z=h.bpm<60?['Tinch / past','lo']:h.bpm<=100?['Me\'yorda','ok']:h.bpm<=140?['Faol','mid']:['Yuqori yuklama','hi'];const el=$('dZone');el.textContent=z[0];el.className=z[1];devCards()}
function drawEcg(){const cv=$('dEcg');if(!cv)return;const g=cv.getContext('2d');let x=0;cancelAnimationFrame(D.ecg);
  const step=()=>{if(!$('dEcg')||!$('nfD').classList.contains('on'))return;D.ecg=requestAnimationFrame(step);const bpm=(D.hr&&D.hr.bpm)||0;const W=cv.width,H=cv.height;
    g.fillStyle='rgba(3,10,18,.18)';g.fillRect(x,0,6,H);g.fillStyle='rgba(3,10,18,1)';g.fillRect((x+6)%W,0,4,H);
    const per=bpm?60000/bpm:1e9,ph=(performance.now()%per)/per;let y=H/2;if(bpm){if(ph<.04)y-=ph/.04*8;else if(ph<.08)y+=4;else if(ph<.1)y-=40;else if(ph<.13)y+=22;else if(ph<.3)y-=Math.sin((ph-.13)/.17*Math.PI)*8}
    g.strokeStyle=bpm?'#46f0a6':'rgba(94,225,255,.35)';g.lineWidth=2;g.shadowColor=g.strokeStyle;g.shadowBlur=8;g.beginPath();g.moveTo(x,D.ly==null?y:D.ly);g.lineTo(x+2,y);g.stroke();D.ly=y;x=(x+2)%W;if(x<2)D.ly=null};step()}
function hrStop(silent){const h=D.hr;if(!h)return;try{h.bt&&h.bt.gatt.disconnect()}catch(e){}D.hr=null;if(h.s.length){const a=h.s.map(x=>x[1]);saveV(h.dev,{puls:Math.round(a.reduce((s,x)=>s+x,0)/a.length),puls_min:Math.min(...a),puls_max:Math.max(...a)});if(!silent)toast(`Saqlandi: o'rtacha ${Math.round(a.reduce((s,x)=>s+x,0)/a.length)} bpm`)}render()}

/* --- skrinshotdan o'qish --- */
function pick(accept,multi,cb){const i=document.createElement('input');i.type='file';i.accept=accept;i.multiple=!!multi;i.onchange=()=>cb([...i.files]);i.click()}
async function readShot(files){if(!files.length)return;if(typeof sample!=='function')return toast('AI ulanmagan');const d=DEV.find(x=>x.k===D.sel);
  const B=$('dBody');const box=document.createElement('div');box.className='aPanel dShot';box.innerHTML=`<div class="aH">SKRINSHOT O'QILMOQDA</div><span class="aLoad">AI raqamlarni ajratmoqda <i>●</i><i>●</i><i>●</i></span>`;B.prepend(box);
  try{const r=await sample(`Bu sog'liq/fitness yoki zikr ilovasining skrinshoti (masalan G Band, Huawei Health, dFit, iQibla Life). Ko'rinayotgan raqamlarni aniq o'qi. FAQAT JSON qaytar, yo'q bo'lsa null:
{"ilova":"","sana":"","puls":null,"puls_min":null,"puls_max":null,"sys":null,"dia":null,"spo2":null,"temp":null,"qadam":null,"masofa_km":null,"kaloriya":null,"uyqu":null,"chuqur_uyqu":null,"stress":null,"hrv":null,"glyu":null,"vazn":null,"bmi":null,"trening_min":null,"zikr":null,"izoh":"qisqa"}
uyqu — soatlarda o'nlik son (7 soat 30 daqiqa = 7.5). Taxmin qilma, faqat ko'ringan qiymat.`,{images:files.slice(0,4),cache:false,modelTier:'default'});
    const J=parse(r.text);const keys=Object.keys(J).filter(k=>!['ilova','sana','izoh'].includes(k)&&J[k]!=null);
    box.innerHTML=`<div class="aH">SKRINSHOTDAN O'QILDI · ${E(J.ilova||d.app)} ${J.sana?'· '+E(J.sana):''}</div>${keys.length?`<div class="dMet">${keys.map(k=>`<div class="ok"><span>${E(k)}</span><b>${E(J[k])}</b></div>`).join('')}</div>`:'<div class="hEmpty">Raqam topilmadi</div>'}
      <p class="hP2">${E(J.izoh||'')}</p><div class="vBtns">${keys.length?'<button data-d="shotsave" class="pri">✓ Saqlash</button>':''}<button data-d="shotx">Bekor</button></div>`;D.shot=J}
  catch(e){box.innerHTML=`<div class="hEmpty">⚠ O'qib bo'lmadi: ${E(e.message||e)}</div>`}}

/* --- zikr / qibla --- */
function zikrAdd(){const cur=LS.g('nafis_zikr_cur',{w:'SubhanAlloh',goal:33,n:0});cur.n++;const Z=LS.g('nafis_zikr',{});const t=Z[today()]||(Z[today()]={total:0,by:{}});t.total++;t.by[cur.w]=(t.by[cur.w]||0)+1;
  LS.s('nafis_zikr',Z);if(cur.n>=cur.goal){toast(`${cur.w} × ${cur.goal} — davra tugadi`,'ZIKR');try{navigator.vibrate&&navigator.vibrate(80)}catch(e){}cur.n=0}LS.s('nafis_zikr_cur',cur);render()}
async function home(){if(D.home)return D.home;const city=(typeof myCity==='function'?myCity():localStorage.getItem('jarvis_city'))||'Guliston';
  const g=(await (await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&name='+encodeURIComponent(city))).json()).results[0];return D.home={lat:g.latitude,lon:g.longitude,name:g.name}}
async function qibla(){const el=$('dQibla');try{const h=await home();const R=Math.PI/180,K=[21.4225,39.8262];const f1=h.lat*R,f2=K[0]*R,dl=(K[1]-h.lon)*R;
  const brg=(Math.atan2(Math.sin(dl)*Math.cos(f2),Math.cos(f1)*Math.sin(f2)-Math.sin(f1)*Math.cos(f2)*Math.cos(dl))/R+360)%360;
  const dist=Math.round(6371*Math.acos(Math.sin(f1)*Math.sin(f2)+Math.cos(f1)*Math.cos(f2)*Math.cos(dl)));
  let T=null;try{const d=new Date();const j=await (await fetch(`https://api.aladhan.com/v1/timings/${P2(d.getDate())}-${P2(d.getMonth()+1)}-${d.getFullYear()}?latitude=${h.lat}&longitude=${h.lon}&method=3&school=1`)).json();T=j.data.timings}catch(e){}
  const NM=[['Fajr','Bomdod'],['Sunrise','Quyosh'],['Dhuhr','Peshin'],['Asr','Asr'],['Maghrib','Shom'],['Isha','Xufton']];const now=new Date();let next=null;
  if(T)for(const [k,n] of NM){const [hh,mm]=T[k].split(':').map(Number);const t=new Date();t.setHours(hh,mm,0,0);if(t>now&&k!=='Sunrise'){next=[n,t];break}}
  el.innerHTML=`<div class="dComp"><svg viewBox="-110 -110 220 220"><circle r="100" fill="none" stroke="rgba(139,233,255,.25)"/>${[...Array(72)].map((_,i)=>{const a=i*5*R;const r1=i%18?94:86;return`<line x1="${Math.sin(a)*r1}" y1="${-Math.cos(a)*r1}" x2="${Math.sin(a)*100}" y2="${-Math.cos(a)*100}" stroke="rgba(139,233,255,${i%18?.3:.8})"/>`}).join('')}
    <text y="-70" text-anchor="middle" class="cq">N</text><text x="72" y="5" text-anchor="middle" class="cq">E</text><text y="80" text-anchor="middle" class="cq">S</text><text x="-72" y="5" text-anchor="middle" class="cq">W</text>
    <g transform="rotate(${brg.toFixed(1)})"><path d="M0,-84 L9,0 L0,12 L-9,0Z" fill="#46f0a6" style="filter:drop-shadow(0 0 6px #46f0a6)"/><text y="-90" text-anchor="middle" font-size="14">🕋</text></g><circle r="5" fill="#fff"/></svg>
    <div><b>${brg.toFixed(1)}°</b><span>Qibla yo'nalishi (shimoldan soat mili bo'yicha)</span><small>${E(h.name)} → Makka · ${dist.toLocaleString('ru')} km</small></div></div>
   ${T?`<div class="dPray">${NM.map(([k,n])=>`<div class="${next&&next[0]===n?'on':''}"><span>${n}</span><b>${T[k]}</b></div>`).join('')}</div>${next?`<div class="dNext">Keyingi: <b>${next[0]}</b> — ${Math.floor((next[1]-now)/36e5)} soat ${Math.floor((next[1]-now)/6e4)%60} daqiqadan so'ng</div>`:''}<small class="eNote">Vaqtlar taxminiy (MWL, Hanafiy asr) — mahalliy masjid jadvali bilan solishtiring.</small>`:'<div class="hEmpty">Namoz vaqtlari olinmadi (internet?)</div>'}`}
  catch(e){el.innerHTML='<div class="hEmpty">Hisoblab bo\'lmadi: '+E(e.message)+'</div>'}}

/* --- dFit: suv, puls zonalari, nafas mashqi, shovqin, mashg'ulotlar --- */
const WK=[['Vazn tashlash',[['Qorin press · boshlang\'ich',1,13],['Yog\' yoqish intervali',1,5],['Kardio zinapoya',2,18]]],
 ['Mushak',[['Qo\'l kuchi',2,14],['Yelka gantel bilan',2,11],['Ko\'krak kuchi',3,17]]],
 ['Oyoq va son',[['Oyoq · boshlang\'ich',1,14],['Oyoq · ilg\'or',2,26]]],
 ['Bel va umurtqa',[['Bel · boshlang\'ich',1,11],['Bel · ilg\'or',2,19]]],
 ['Kor (markaz)',[['Kor asoslari',1,16],['Kor · ilg\'or',2,24]]],
 ['Ko\'krak',[['Ko\'krakka kirish',1,9],['Ko\'krak · ilg\'or',2,12]]]];
const BR=[['Kvadrat nafas',[['Nafas oling',4],['Ushlang',4],['Chiqaring',4],['Ushlang',4]],'Diqqat va xotirjamlik'],
 ['4-7-8 uyqu',[['Nafas oling',4],['Ushlang',7],['Chiqaring',8]],'Uxlashdan oldin'],
 ['Tinchlanish',[['Nafas oling',4],['Chiqaring',6]],'Stress va hayajonda']];
function suv(){const S=LS.g('nafis_suv',{});return{S,t:S[today()]||{ml:0,log:[]},goal:LS.g('nafis_suv_goal',2000)}}
function fitHTML(last){const {t,goal}=suv();const pc=Math.min(100,Math.round(t.ml/goal*100));const age=LS.g('nafis_age',30);const mx=220-age;
  const Z=[['Yengil',.5],['Yog\' yoqish',.6],['Aerob',.7],['Anaerob',.8],['Maksimal',.9]];const p=last.puls;const pos=p?Math.max(0,Math.min(100,(p-mx*.5)/(mx*.5)*100)):null;
  return `<div class="dGrid"><div class="aPanel dWater"><div class="aH">SUV ICHISH · MAQSAD ${goal} ml</div>
    <div class="dGlass"><div class="dGl"><u style="height:${pc}%"></u><b>${pc}%</b></div><div><b class="dMl">${t.ml}<small> ml</small></b>
     <div class="vBtns">${[100,200,250,400].map(m=>`<button data-d="fitw" data-m="${m}">+${m}</button>`).join('')}<button data-d="fitwu" title="Oxirgisini bekor qilish">↶</button></div>
     <div class="vBtns"><select id="dWg">${[1500,2000,2500,3000].map(g=>`<option${g===goal?' selected':''}>${g}</option>`).join('')}</select><span class="eNote">kunlik maqsad</span></div>
     <div class="dList">${t.log.slice(-5).reverse().map(([at,m])=>`<div><i>💧</i><b>${m} ml</b><small>${new Date(at).toLocaleTimeString('uz',{hour:'2-digit',minute:'2-digit'})}</small></div>`).join('')||'<div class="hEmpty">Bugun hali suv ichilmadi</div>'}</div></div></div></div>
   <div class="aPanel"><div class="aH">YURAK URISHI ZONALARI</div>
    <div class="vBtns"><span class="eNote">Yosh:</span><input id="dAge" type="number" min="10" max="99" value="${age}" style="width:64px"><span class="eNote">maks. puls ≈ ${mx}</span></div>
    <div class="dZones">${Z.map(([n,f],i)=>`<div style="--z:${i}"><b>${Math.round(mx*f)}</b><span>${n}</span></div>`).join('')}${pos!=null?`<i style="left:${pos}%" title="oxirgi puls ${p}"></i>`:''}</div>
    <small class="eNote">${p?`Oxirgi puls: ${p} bpm. `:''}Zonalar 220−yosh formulasi bo'yicha taxminiy.</small></div></div>
  <div class="dGrid"><div class="aPanel"><div class="aH">NAFAS MASHQI · MEDITATSIYA</div>
    <div class="dBreath"><div class="dBc" id="dBc"><b id="dBt">Boshlash</b><small id="dBs"></small></div>
     <div class="dBl">${BR.map((x,i)=>`<button data-d="fitb" data-i="${i}"><b>${x[0]}</b><small>${x[2]}</small></button>`).join('')}
      <div class="vBtns">${[['oq','Oq shovqin'],['jigar','Yomg\'ir (jigarrang)'],['pushti','Pushti shovqin']].map(([k,n])=>`<button data-d="fitn" data-k="${k}"${D.noise&&D.noise.k===k?' class="pri"':''}>${n}</button>`).join('')}<button data-d="fitstop">■</button></div></div></div></div>
   <div class="aPanel"><div class="aH">MASHG'ULOT REJALARI</div><div class="dWk">${WK.map(([c,L])=>`<div><h5>${c}</h5>${L.map(([n,l,m])=>`<button data-d="fitk" data-n="${E(n)}" data-l="${l}" data-m="${m}"><em class="L${l}">L${l}</em><b>${E(n)}</b><small>${m} daq</small></button>`).join('')}</div>`).join('')}</div>
    <small class="eNote">Mashg'ulotni bossangiz, Jarvis bosqichma-bosqich reja tuzadi.</small></div></div>`}
function breathStop(){clearTimeout(D.br);D.br=null;const c=$('dBc');if(c){c.style.transform='scale(.7)';$('dBt').textContent='Boshlash';$('dBs').textContent=''}}
function breath(i){breathStop();const [n,S]=BR[i];let k=0,cyc=0;const run=()=>{const c=$('dBc');if(!c)return breathStop();const [ph,s]=S[k];
  c.style.transition=`transform ${s}s ease-in-out`;c.style.transform=/oling/.test(ph)?'scale(1)':/Chiqaring/.test(ph)?'scale(.7)':c.style.transform;
  $('dBt').textContent=ph;$('dBs').textContent=`${n} · ${s} s · davra ${cyc+1}`;k=(k+1)%S.length;if(!k)cyc++;if(cyc>=8)return D.br=setTimeout(()=>{breathStop();toast('Nafas mashqi tugadi','dFit')},s*1000);D.br=setTimeout(run,s*1000)};run()}
function noiseStop(){if(D.noise){try{D.noise.src.stop();D.noise.ctx.close()}catch(e){}D.noise=null}}
function noise(k){noiseStop();const ctx=new (window.AudioContext||window.webkitAudioContext)();const len=ctx.sampleRate*4,buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0);
  let l=0,b0=0,b1=0,b2=0;for(let i=0;i<len;i++){const w=Math.random()*2-1;if(k==='oq')d[i]=w*.25;else if(k==='jigar'){l=(l+.02*w)/1.02;d[i]=l*3}else{b0=.99765*b0+w*.099;b1=.963*b1+w*.2965;b2=.57*b2+w*1.0526;d[i]=(b0+b1+b2+w*.1848)*.06}}
  const src=ctx.createBufferSource();src.buffer=buf;src.loop=true;const g=ctx.createGain();g.gain.value=.5;src.connect(g).connect(ctx.destination);src.start();D.noise={k,ctx,src}}
function fitAct(a,b){
  if(a==='fitw'||a==='fitwu'){const {S,t}=suv();if(a==='fitw'){const m=+b.dataset.m;t.ml+=m;t.log.push([Date.now(),m])}else if(t.log.length){t.ml-=t.log.pop()[1]}S[today()]=t;LS.s('nafis_suv',S);
    const g=suv().goal;if(a==='fitw'&&t.ml>=g&&t.ml-(+b.dataset.m)<g)toast('Bugungi suv maqsadi bajarildi 💧','dFit');return render()}
  if(a==='fitb')return breath(+b.dataset.i);
  if(a==='fitn'){if(D.noise&&D.noise.k===b.dataset.k)noiseStop();else noise(b.dataset.k);return render()}
  if(a==='fitstop'){breathStop();noiseStop();return render()}
  if(a==='fitk'){const H=LS.g('nafis_vitals',[]);const last={};H.forEach(r=>Object.assign(last,r.v));close();
    try{ask(`"${b.dataset.n}" mashg'uloti (daraja L${b.dataset.l}, ${b.dataset.m} daqiqa) uchun uyda bajariladigan bosqichma-bosqich reja tuz: isinish, mashqlar (nomi, takror/soniya, dam olish), yakuniy cho'zilish. Jadval qil. Mening oxirgi ko'rsatkichlarim: ${JSON.stringify(last)}. Ehtiyot choralarini qo'sh, tibbiy maslahat emasligini eslat.`,{fast:true})}catch(e){}}}
document.addEventListener('change',e=>{if(e.target.id==='dWg'){LS.s('nafis_suv_goal',+e.target.value);render()}if(e.target.id==='dAge'){const v=+e.target.value;if(v>=10&&v<=99){LS.s('nafis_age',v);render()}}});

/* --- Cyan glasses --- */
function cyanAdd(n,t){const C=LS.g('nafis_cyan',[]);C.push({n,t,at:Date.now()});LS.s('nafis_cyan',C.slice(-100))}
async function translate(){const t=$('dTr').value.trim();if(!t)return;const to=$('dTo').selectedOptions[0].textContent;const o=$('dTrOut');o.innerHTML='<span class="aLoad">tarjima <i>●</i><i>●</i><i>●</i></span>';
  try{const r=await sample(`Quyidagi matnni ${to} tiliga aniq va tabiiy tarjima qil. Faqat tarjimani qaytar:\n\n${t}`,{cache:false,modelTier:'quick'});o.textContent=(r.text||'').trim();D.tr=o.textContent}catch(e){o.textContent='Xato: '+e.message}}

function act(a,b){
  if(a==='x')return close();
  if(a==='body'){close();window.nafisLab&&window.nafisLab.body();return}
  if(a==='hr')return hrConnect();
  if(a==='hrstop')return hrStop();
  if(a==='shot')return pick('image/*',true,readShot);
  if(a==='shotx'){b.closest('.dShot').remove();return}
  if(a==='shotsave'){const J=D.shot||{};if(J.zikr!=null){const Z=LS.g('nafis_zikr',{});const t=Z[today()]||(Z[today()]={total:0,by:{}});t.total=Math.max(t.total,+J.zikr);t.by['uzuk (iQibla)']=+J.zikr;LS.s('nafis_zikr',Z)}
    const v={...J};['ilova','sana','izoh','zikr'].forEach(k=>delete v[k]);const src=D.sel==='zikr'||D.sel==='cyan'?(/huawei/i.test(J.ilova||'')?'huawei':'gband'):D.sel;saveV(src,v);toast("Saqlandi — Tana atlasida ham ko'rinadi");render();return}
  if(a==='ai'){const H=LS.g('nafis_vitals',[]).filter(r=>r.src===D.sel).slice(-10);close();try{ask(`Soatimdagi oxirgi ko'rsatkichlar: ${JSON.stringify(H.map(r=>({sana:new Date(r.at).toLocaleString('uz'),...r.v})))}. Umumiy me'yorlar bilan solishtirib, tendensiya, jadval va 5 ta amaliy tavsiya ber. Tashxis qo'yma, tibbiy maslahat emasligini eslat.`,{fast:true})}catch(e){}return}
  if(a==='zplus')return zikrAdd();
  if(a.startsWith('fit'))return fitAct(a,b);
  if(a==='zreset'){const cur=LS.g('nafis_zikr_cur',{});cur.n=0;LS.s('nafis_zikr_cur',cur);return render()}
  if(a==='cfile')return pick('image/*,.txt,.srt,.vtt,.md',true,async fs=>{for(const f of fs){if(/^image\//.test(f.type)){cyanAdd(f.name,'img');close();window.nafisKo&&window.nafisKo.analyze(f,'umumiy');return}
      const t=await f.text();cyanAdd(f.name,'txt');close();try{ask(`Ko'zoynak yozuvi (${f.name}) matni. O'zbek tiliga tarjima qil, qisqa xulosa va muhim nuqtalarni ajrat:\n\n${t.slice(0,15000)}`,{fast:true})}catch(e){}return}});
  if(a==='tr')return translate();
  if(a==='trsay'){if(D.tr)try{speak(D.tr)}catch(e){}return}}
function open(o){o=o||{};build();$('nfD').classList.add('on');if(o.device&&DEV.some(d=>d.k===o.device))D.sel=o.device;render()}
function close(){const el=$('nfD');if(el)el.classList.remove('on');cancelAnimationFrame(D.ecg);breathStop();noiseStop()}
window.nafisDev={open,close,_D:D};
})();
