/* ============ JARVIS · AI MARKAZ ============
   Texnologiya/g'oya tahlili (dashboard), 24 sohali kutubxona, AI biznes sikli, "AI qanday ishlaydi" jonli sxemasi, 3D neyron yadro. */
import * as THREE from './vendor/three/three.module.min.js';

const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={g:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},s:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const toast=(t,h)=>{try{showToast(t,h)}catch(e){}};
const PAL=['#3fd2ff','#46f0a6','#ffb547','#ff5d73','#a98bff','#ffd84a','#5ee1ff','#ff7ad9'];
const ringS=(p,col,size,label)=>{const r=size/2-6,C=2*Math.PI*r,v=Math.max(0,Math.min(100,+p||0));
  return `<div class="aRing" style="width:${size}px"><svg width="${size}" height="${size}"><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="5"/><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${C*v/100} ${C}" transform="rotate(-90 ${size/2} ${size/2})" style="filter:drop-shadow(0 0 4px ${col})"/></svg><b style="top:${size/2-11}px">${Math.round(v)}</b>${label?`<span>${E(label)}</span>`:''}</div>`};
const parse=t=>window.nafisKo&&window.nafisKo.parseJSON?window.nafisKo.parseJSON(t):JSON.parse(String(t).slice(String(t).indexOf('{'),String(t).lastIndexOf('}')+1));

const DOM=[['🔬','Fan',['Kvant kompyuter','CRISPR','Termoyadro sintezi']],['🧪','Kimyo',['Grafen','Polimerlar','Katalizatorlar']],['🧬','Biologiya',['Hujayra tuzilishi','Immun tizimi','DNK']],
 ['🩺','Tibbiyot',['Aqlli soat sensorlari','Telemeditsina','MRT qanday ishlaydi']],['🏗','Qurilish',['Armaturali beton','BIM texnologiyasi','3D bosma uylar']],['⚙️','Muhandislik',['Gidravlika','Elektr dvigatel','Robototexnika']],
 ['🧱','Materiallar',['Aqlli to\'qimalar','Aerogel','Kompozit materiallar']],['💻','Kod va AI',['Katta til modellari','RAG tizimi','AI agentlar']],['🤖','Avtomatlashtirish',['Ish oqimi avtomatlashtirish','Chatbotlar','RPA']],
 ['🌐','Tarmoq',['Ma\'lumot markazi','5G','Kiberxavfsizlik']],['🛰','Kosmos',['Sun\'iy yo\'ldoshlar','Qora tuynuk','Mars missiyalari']],['⚡','Energetika',['Quyosh panellari','Litiy akkumulyator','Vodorod energiyasi']],
 ['💰','Moliya',['Blokcheyn','Kredit skoringi','Shaxsiy byudjet']],['📈','Biznes',['Bir kishilik AI biznes','Franshiza','Marketplace savdo']],['📣','Marketing',['SEO','Telegram marketing','Kontent strategiya']],
 ['🎨','Dizayn',['Glassmorphism','Brending','UI/UX']],['📚','Ta\'lim',['AI repetitor','Til o\'rganish','Tezkor o\'qish']],['🧠','Psixologiya',['Odatlar shakllantirish','Stress boshqaruvi','Motivatsiya']],
 ['⚖️','Huquq',['Mehnat kodeksi','Soliq tizimi','Intellektual mulk']],['🌍','Geografiya',['Iqlim o\'zgarishi','Orol dengizi','Suv resurslari']],['🏛','Tarix',['Buyuk ipak yo\'li','Temuriylar','Sanoat inqilobi']],
 ['📐','Matematika',['Ehtimollar nazariyasi','Statistika','Kriptografiya']],['🎵','San\'at',['Musiqa nazariyasi','Raqamli san\'at','Kino']],['🌱','Ekologiya',['Qayta ishlash','Barqaror qurilish','Suv tejash']]];
const IDEAS=[['📝','Maqola va matn yozish xizmati'],['🎬','Yuzsiz video kontent'],['🛍','Raqamli mahsulotlar (shablon, e-kitob)'],['💡','Prompt to\'plamlari'],['📊','Ma\'lumot tahlili xizmati'],['🌐','Landing sahifa yaratish'],
 ['🧾','Qurilish smetasi xizmati'],['🏠','Uy loyihasi 3D vizualizatsiya'],['🗣','Tarjima va subtitr'],['📱','Telegram kanal + reklama'],['🎓','Onlayn kurs'],['🤝','Kichik biznesga AI konsalting'],
 ['🖼','Mahsulot mockup va foto'],['📋','SOP va ish jarayonlari'],['✉️','Email/xabar avtomatlashtirish'],['🛒','Marketplace kartochkalari'],['🎨','Canva shablonlari'],['📈','Bozor tadqiqoti']];
const CYCLE=[['🤖','AI yordamchi',"G'oya, tadqiqot, yozish, muammo yechish",['Jarvis','ChatGPT/Claude/Gemini']],['🎨','Dizayn','Brend, post, mukova, taqdimot',['Canva','Figma']],
 ['🎬','Kontent','Video, qisqa rolik, ovoz, subtitr',['CapCut','ovoz generatorlari']],['📣','Marketing','Trafik, SEO, Telegram, reklama',['Telegram','Instagram','Google']],
 ['🛒','Sotuv','Raqamli mahsulot, xizmat, frilans',['Uzum Market','Upwork','Telegram do\'kon']],['⚙️','Avtomatlashtirish','Agentlar, jadval, CRM, hisob-faktura',['Jarvis agentlar','Make/Zapier','Notion']]];
const PIPE=[['💬','Xabar','Ovoz yoki matn qabul qilinadi'],['🎯','Niyat','Nima so\'ralgani tushuniladi'],['🧠','Xotira',"Faktlar, tarix, kontekst qo'shiladi"],['🛠','Vositalar','Ob-havo, PC, fayl, kamera, 3D…'],['✦','AI fikrlash','Model reja tuzadi va tekshiradi'],['🔊','Javob','Matn, ovoz, karta, amal']];

const H={tab:'tahlil'};
function build(){if($('nfH'))return;const el=document.createElement('div');el.id='nfH';el.className='nfFull lab';
  el.innerHTML=`<div class="vTop"><div class="vT"><span class="eye"></span><div><b>AI MARKAZ</b><small>Har qanday texnologiyani tahlil qiling · ko'ring · qo'llang</small></div></div>
   <div class="vTabs" id="hTabs">${[['tahlil','✦ Tahlil'],['kutub','📚 Kutubxona'],['biznes','💼 AI biznes'],['ichki','🧠 Qanday ishlaydi']].map(([k,n])=>`<button data-t="${k}">${n}</button>`).join('')}</div>
   <div class="vBtns"><button data-h="x" class="x">✕</button></div></div>
   <div class="hBody"><div class="hCore"><div id="hCore"></div><div class="hCoreT"><b id="hMode">TAYYOR</b><small id="hCoreS">neyron yadro</small></div></div><div class="hPane" id="hPane"></div></div>`;
  document.body.appendChild(el);
  el.addEventListener('click',e=>{const t=e.target.closest('[data-t]');if(t)return tab(t.dataset.t);const b=e.target.closest('[data-h]');if(b)return act(b.dataset.h,b)});
  core()}
function tab(t){H.tab=t;document.querySelectorAll('#hTabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));const P=$('hPane');
  if(t==='tahlil'){const hist=LS.g('nafis_hub_hist',[]);P.innerHTML=`<div class="hAsk"><input id="hQ" placeholder="Texnologiya, material, qurilma yoki g'oya: masalan “aqlli soat sensorlari”, “gazoblok”, “AI agentlar”"><select id="hMod"><option value="tex">Texnologiya</option><option value="biznes">Biznes g'oya</option><option value="material">Material</option><option value="qurilma">Qurilma</option></select><button data-h="go" class="pri">✦ Tahlil</button><button data-h="img" title="Rasm bo'yicha">🖼</button></div>
     <div id="hRes">${hist.length?`<div class="vSec">OXIRGI TAHLILLAR</div><div class="hHist">${hist.slice(-12).reverse().map((h,i)=>`<button data-h="hist" data-i="${hist.length-1-i}"><b>${E(h.J.nom||h.q)}</b><small>${E(h.J.turkum||'')}</small></button>`).join('')}</div>`:`<div class="hEmpty">Mavzu yozing — Jarvis uni “qanday ishlaydi” sxemasi, komponentlar, ko'rsatkichlar, afzallik/kamchilik va pul ishlash g'oyalari bilan ko'rsatadi.</div>`}</div>`;
    const q=$('hQ');q.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')act('go')};setTimeout(()=>q.focus(),50)}
  if(t==='kutub')P.innerHTML=`<div class="hDom">${DOM.map(([i,n,ts],k)=>`<div class="hD" style="--c:${PAL[k%PAL.length]}"><b><i>${i}</i>${E(n)}</b><div>${ts.map(x=>`<button data-h="topic" data-q="${E(x)}">${E(x)}</button>`).join('')}</div></div>`).join('')}</div>`;
  if(t==='biznes')P.innerHTML=`<div class="hBiz"><div class="hCyc">${cycleSvg()}</div><div class="hCycI" id="hCycI"><div class="hEmpty">Sikl bosqichini bosing — vazifalar va vositalar chiqadi.</div></div></div>
     <div class="vSec">AI BILAN DAROMAD G'OYALARI <small>bosing — to'liq tahlil (bosqichlar, vositalar, daromad salohiyati)</small></div>
     <div class="hIdeas">${IDEAS.map(([i,n],k)=>`<button data-h="idea" data-q="${E(n)}" style="--c:${PAL[k%PAL.length]}"><i>${i}</i><span>${k+1}.</span><b>${E(n)}</b></button>`).join('')}</div>`;
  if(t==='ichki')ichki()}
function cycleSvg(){const R=150;let h=`<svg viewBox="-230 -230 460 460"><circle r="${R}" fill="none" stroke="rgba(139,233,255,.25)" stroke-dasharray="4 8"/><circle r="62" fill="rgba(63,210,255,.08)" stroke="var(--nf)"/><text y="-4" text-anchor="middle" class="cT">SIZ</text><text y="16" text-anchor="middle" class="cS">rahbar · g'oya · qaror</text>`;
  CYCLE.forEach(([i,n],k)=>{const a=(k/CYCLE.length)*Math.PI*2-Math.PI/2,x=Math.cos(a)*R,y=Math.sin(a)*R,c=PAL[k];
    h+=`<line x1="0" y1="0" x2="${x}" y2="${y}" stroke="${c}" stroke-opacity=".25" stroke-dasharray="3 5"/><g class="cN" data-h="cyc" data-k="${k}" transform="translate(${x},${y})" style="--c:${c}"><circle r="46" fill="rgba(4,14,24,.92)" stroke="${c}" stroke-width="2"/><text y="-6" text-anchor="middle" class="cI">${i}</text><text y="18" text-anchor="middle" class="cL">${k+1}. ${E(n)}</text></g>`});return h+'</svg>'}
function ichki(){let tools=[];try{tools=(typeof allTools==='function'?allTools():TOOLS)||[]}catch(e){try{tools=TOOLS}catch(x){}}
  let facts=0,hist=0;try{facts=S.knowledge.facts.length;hist=S.history.length}catch(e){}
  $('hPane').innerHTML=`<div class="vSec">JARVIS ICHIDA AI QANDAY ISHLAYDI <small>jonli — holat o'zgarsa yonadi</small></div>
   <div class="hPipe" id="hPipe">${PIPE.map(([i,n,d],k)=>`<div class="hP" data-k="${k}"><i>${i}</i><b>${k+1}. ${n}</b><small>${d}</small></div>${k<PIPE.length-1?'<span class="hArr"></span>':''}`).join('')}</div>
   <div class="hStats">${[['Vositalar',tools.length],['Xotiradagi faktlar',facts],['Suhbat tarixi',hist],['Model rejimi',(()=>{try{return S.tier||'auto'}catch(e){return'auto'}})()]].map(([a,b])=>`<div class="lW"><span>${a}</span><b>${E(b)}</b></div>`).join('')}</div>
   <div class="vSec">VOSITALAR (AI chaqira oladigan amallar)</div><div class="hTools">${tools.map(t=>`<span title="${E((t.description||'').slice(0,200))}">${E(t.name)}</span>`).join('')}</div>`;pipeTick()}
function pipeTick(){const p=$('hPipe');if(!p)return;let m='idle';try{m=S.mode}catch(e){}const act={idle:[],listening:[0,1],thinking:[1,2,3,4],speaking:[5]}[m]||[];
  const k=act.length?act[Math.floor(performance.now()/700)%act.length]:-1;p.querySelectorAll('.hP').forEach(x=>x.classList.toggle('on',+x.dataset.k===k||(m==='speaking'&&+x.dataset.k===5)))}
const PROMPT=(q,mod)=>`Sen JARVIS AI tahlilchisan. Mavzu: “${q}” (tur: ${({tex:'texnologiya',biznes:"AI bilan biznes g'oyasi (O'zbekiston bozori uchun)",material:'material',qurilma:'qurilma/gadjet'})[mod]||'texnologiya'}).
FAQAT bitta JSON qaytar (markdown yo'q), o'zbek tilida (lotin), har bir qiymat qisqa:
{"nom":"","turkum":"","xulosa":"2-3 gap","qanday_ishlaydi":[{"bosqich":"","izoh":""}],"komponentlar":[{"nom":"","vazifa":"","ikon":"bitta emoji"}],
"korsatkichlar":[{"nom":"","qiymat":0}],"afzalliklar":[""],"kamchiliklar":[""],"qollanilish":[""],"pul_goyalari":[""],"kelajak":"1-2 gap","atamalar":[{"atama":"","tarif":""}]}
qanday_ishlaydi 4-6 bosqich; komponentlar 4-8; korsatkichlar 4-5 ta 0-100 (${mod==='biznes'?"Boshlash osonligi, Daromad salohiyati, Raqobat (past=yaxshi), Kerakli sarmoya (past=yaxshi), O'zbekistonda talab":"Yetuklik, Narx samaradorligi, Murakkablik, O'zbekistonda dolzarblik, Kelajak salohiyati"}); har ro'yxat 3-5 band; atamalar 3-5.`;
async function analyze(q,mod,img){tab('tahlil');$('hQ').value=q||'';if(mod)$('hMod').value=mod;const R=$('hRes');const t0=Date.now();
  R.innerHTML=`<div class="hLoad"><span class="aLoad">Jarvis tahlil qilmoqda <i>●</i><i>●</i><i>●</i></span><b id="hSec">0 s</b></div>`;const tk=setInterval(()=>{const s=$('hSec');if(s)s.textContent=Math.round((Date.now()-t0)/1000)+' s'},1000);
  try{if(typeof sample!=='function')throw new Error('AI ulanmagan');const r=await sample(PROMPT(q||'rasmdagi texnologiya',mod)+(img?'\nRasmdagi narsani aniqlab, shuni tahlil qil.':''),{cache:false,modelTier:'default',...(img?{images:[img]}:{})});
    let J;try{J=parse(r.text)}catch(e){const r2=await sample('Quyidagini FAQAT to\'g\'ri JSON ga aylantir:\n'+String(r.text).slice(0,12000),{cache:false,modelTier:'quick'});J=parse(r2.text)}
    clearInterval(tk);const hist=LS.g('nafis_hub_hist',[]);hist.push({q,mod,J,at:Date.now()});LS.s('nafis_hub_hist',hist.slice(-40));render(J);window.__nfHub=J}
  catch(e){clearInterval(tk);R.innerHTML=`<div class="hEmpty">⚠ Tahlil olinmadi: ${E(e.message||e)}</div>`}}
function render(J){const A=(x)=>Array.isArray(x)?x:[];H.J=J;const st=A(J.qanday_ishlaydi);
  $('hRes').innerHTML=`<div class="hHead aPanel"><div><span class="hCat">${E(J.turkum||'')}</span><h2>${E(J.nom||'')}</h2><p>${E(J.xulosa||'')}</p></div>
     <div class="vBtns"><button data-h="say">🔊 O'qish</button><button data-h="copy">⧉ Nusxa</button><button data-h="chat">💬 Suhbatda davom</button></div></div>
   <div class="vSec">QANDAY ISHLAYDI</div><div class="hPipe big">${st.map((s,k)=>`<div class="hP on" style="--c:${PAL[k%PAL.length]}"><i>${k+1}</i><b>${E(s.bosqich)}</b><small>${E(s.izoh)}</small></div>${k<st.length-1?'<span class="hArr"></span>':''}`).join('')}</div>
   <div class="hGrid"><div class="aPanel"><div class="aH">KO'RSATKICHLAR</div><div class="aRings">${A(J.korsatkichlar).map((k,i)=>ringS(k.qiymat,PAL[i%PAL.length],96,k.nom)).join('')}</div></div>
     <div class="aPanel"><div class="aH">KOMPONENTLAR</div><div class="hComp">${A(J.komponentlar).map((c,i)=>`<div style="--c:${PAL[i%PAL.length]}"><i>${E(c.ikon||'◆')}</i><b>${E(c.nom)}</b><small>${E(c.vazifa)}</small></div>`).join('')}</div></div></div>
   <div class="aGrid2"><div class="aPanel"><div class="aH">✓ AFZALLIKLAR</div><ul>${A(J.afzalliklar).map(x=>`<li>${E(x)}</li>`).join('')}</ul></div>
     <div class="aPanel aRisk"><div class="aH">✕ KAMCHILIKLAR</div><ul>${A(J.kamchiliklar).map(x=>`<li>${E(x)}</li>`).join('')}</ul></div>
     <div class="aPanel"><div class="aH">◎ QO'LLANILISH</div><div class="aTags">${A(J.qollanilish).map(x=>`<span>${E(x)}</span>`).join('')}</div></div>
     <div class="aPanel hMoney"><div class="aH">$ PUL ISHLASH G'OYALARI</div><ul>${A(J.pul_goyalari).map(x=>`<li>${E(x)}</li>`).join('')}</ul></div>
     <div class="aPanel"><div class="aH">➚ KELAJAK</div><p class="hP2">${E(J.kelajak||'')}</p></div>
     <div class="aPanel"><div class="aH">ATAMALAR</div><dl class="hDl">${A(J.atamalar).map(a=>`<dt>${E(a.atama)}</dt><dd>${E(a.tarif)}</dd>`).join('')}</dl></div></div>`}
function md(J){const L=x=>(Array.isArray(x)?x:[]).map(v=>'- '+v).join('\n');return `**${J.nom}** (${J.turkum})\n\n${J.xulosa}\n\n**Qanday ishlaydi:**\n${(J.qanday_ishlaydi||[]).map((s,i)=>`${i+1}. ${s.bosqich} — ${s.izoh}`).join('\n')}\n\n**Afzalliklar:**\n${L(J.afzalliklar)}\n\n**Kamchiliklar:**\n${L(J.kamchiliklar)}\n\n**Pul g'oyalari:**\n${L(J.pul_goyalari)}\n\n**Kelajak:** ${J.kelajak}`}
function act(a,b){
  if(a==='x')return close();
  if(a==='go'){const q=$('hQ').value.trim();if(!q)return toast('Mavzu yozing','AI MARKAZ');return analyze(q,$('hMod').value)}
  if(a==='img'){const i=document.createElement('input');i.type='file';i.accept='image/*';i.onchange=()=>{if(i.files[0])analyze($('hQ').value.trim(),$('hMod').value,i.files[0])};i.click();return}
  if(a==='hist'){const h=LS.g('nafis_hub_hist',[])[+b.dataset.i];if(h){$('hQ').value=h.q||'';render(h.J)}return}
  if(a==='topic')return analyze(b.dataset.q,'tex');
  if(a==='idea')return analyze(b.dataset.q,'biznes');
  if(a==='cyc'){const [i,n,d,tl]=CYCLE[+b.dataset.k];document.querySelectorAll('.cN').forEach(x=>x.classList.toggle('on',x===b));
    $('hCycI').innerHTML=`<div class="aPanel" style="--c:${PAL[+b.dataset.k]}"><div class="aH">${+b.dataset.k+1}. ${E(n.toUpperCase())}</div><p class="hP2">${E(d)}</p><div class="aTags">${tl.map(x=>`<span>${E(x)}</span>`).join('')}</div>
      <button class="bAsk" data-h="cycask" data-k="${b.dataset.k}">✦ Shu bosqich uchun menga reja tuz</button></div>`;return}
  if(a==='cycask'){const n=CYCLE[+b.dataset.k][1];close();try{ask(`Bir kishilik AI biznesimda “${n}” bosqichi uchun amaliy reja tuz: vazifalar, bepul/arzon vositalar, haftalik jadval, natijani o'lchash. Mening sohamni hisobga ol.`,{fast:true})}catch(e){}return}
  if(a==='say'&&H.J){try{speak(`${H.J.nom}. ${H.J.xulosa}`)}catch(e){}return}
  if(a==='copy'&&H.J){navigator.clipboard.writeText(md(H.J)).then(()=>toast('Nusxa olindi','AI MARKAZ'));return}
  if(a==='chat'&&H.J){const J=H.J;close();try{addMsg('j',md(J));S.history.push({role:'assistant',content:md(J)})}catch(e){}try{$('inp').value=`${J.nom} haqida yana: `;$('inp').focus()}catch(e){}return}}

/* --- neyron yadro (zarrachali halqalar) --- */
function core(){const host=$('hCore');const r=new THREE.WebGLRenderer({antialias:true,alpha:true});r.setPixelRatio(Math.min(2,devicePixelRatio||1));host.appendChild(r.domElement);
  const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(40,1,.1,50);cam.position.z=4.2;const G=new THREE.Group();sc.add(G);const mats=[];
  const ringP=(R,n,tilt,rot,col,size)=>{const g=new THREE.BufferGeometry(),p=new Float32Array(n*3);for(let i=0;i<n;i++){const a=i/n*Math.PI*2,j=(Math.random()-.5)*.05;p.set([Math.cos(a)*(R+j),(Math.random()-.5)*.03,Math.sin(a)*(R+j)],i*3)}
    g.setAttribute('position',new THREE.BufferAttribute(p,3));const m=new THREE.PointsMaterial({color:col,size,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false});mats.push(m);const pt=new THREE.Points(g,m);const o=new THREE.Group();o.rotation.set(tilt,rot,0);o.add(pt);G.add(o);return o};
  const rings=[];for(let i=0;i<7;i++)rings.push(ringP(.9+i*.12,500+i*60,Math.random()*Math.PI,Math.random()*Math.PI,i%3?0x3fd2ff:0xffb547,.022));
  const g=new THREE.BufferGeometry(),N=1400,p=new Float32Array(N*3);for(let i=0;i<N;i++){const v=new THREE.Vector3().randomDirection().multiplyScalar(Math.pow(Math.random(),.5)*.55);p.set([v.x,v.y,v.z],i*3)}
  g.setAttribute('position',new THREE.BufferAttribute(p,3));const cm=new THREE.PointsMaterial({color:0x8be9ff,size:.025,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false});mats.push(cm);const nuc=new THREE.Points(g,cm);G.add(nuc);
  const rays=new THREE.BufferGeometry(),RN=160,rp=new Float32Array(RN*6);for(let i=0;i<RN;i++){const d=new THREE.Vector3().randomDirection();const a=d.clone().multiplyScalar(.6),b=d.clone().multiplyScalar(1.6+Math.random()*.6);rp.set([a.x,a.y,a.z,b.x,b.y,b.z],i*6)}
  rays.setAttribute('position',new THREE.BufferAttribute(rp,3));const rm=new THREE.LineBasicMaterial({color:0x3fd2ff,transparent:true,opacity:.12,blending:THREE.AdditiveBlending});G.add(new THREE.LineSegments(rays,rm));
  const fit=()=>{const w=host.clientWidth||300,h=host.clientHeight||300;r.setSize(w,h,false);r.domElement.style.width=w+'px';r.domElement.style.height=h+'px';cam.aspect=w/h;cam.updateProjectionMatrix()};new ResizeObserver(fit).observe(host);fit();
  const COL={idle:[0x3fd2ff,0xffb547],listening:[0xff5a6a,0xffb547],thinking:[0xffb547,0xffd84a],speaking:[0x46f0a6,0x3fd2ff]},TXT={idle:'TAYYOR',listening:'TINGLAYAPMAN',thinking:"O'YLAYAPMAN",speaking:'GAPIRYAPMAN'};
  const loop=t=>{if(!H.on)return;H.raf=requestAnimationFrame(loop);let m='idle';try{m=S.mode}catch(e){}const sp=m==='thinking'?3:m==='speaking'?1.8:1;
    rings.forEach((o,i)=>{o.rotation.y+=.002*sp*(i%2?1:-1);o.rotation.x+=.0007*sp});nuc.rotation.y+=.004*sp;const pulse=1+(m==='speaking'?.06*Math.sin(t/90):m==='thinking'?.04*Math.sin(t/160):.015*Math.sin(t/600));nuc.scale.setScalar(pulse);
    const c=COL[m]||COL.idle;mats.forEach((mm,i)=>mm.color.setHex(i===mats.length-1?0x8be9ff:(i%3?c[0]:c[1])));rm.color.setHex(c[0]);G.rotation.y+=.001;r.render(sc,cam);
    if((t|0)%10===0){const el=$('hMode');if(el)el.textContent=TXT[m]||'TAYYOR';if(H.tab==='ichki')pipeTick()}};H.loop=loop}
function open(o){o=o||{};build();$('nfH').classList.add('on');H.on=true;cancelAnimationFrame(H.raf);H.raf=requestAnimationFrame(H.loop);tab(o.tab||H.tab||'tahlil');if(o.topic)analyze(o.topic,o.mode||'tex')}
function close(){H.on=false;cancelAnimationFrame(H.raf);const el=$('nfH');if(el)el.classList.remove('on')}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('nfH')&&$('nfH').classList.contains('on'))close()});
window.nafisHub={open,close,analyze:(q,m)=>{open();analyze(q,m||'tex')}};
