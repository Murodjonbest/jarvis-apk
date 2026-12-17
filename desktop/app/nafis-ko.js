/* ============ JARVIS · KO'Z (Vision) ============
   - Jonli obyekt aniqlash (COCO-SSD, qurilmada, internetsiz) — foiz bilan
   - Yuzlarni aniqlash, har bir odamni alohida ajratish, tanishlarni saqlash,
     o'xshashlik foizi va kamerada/rasmda odamni qidirish (face-api, qurilmada)
   - Chuqur tahlil (AI): har bir obyekt alohida kartochkada, ishonch o'lchagichlari,
     rang palitrasi, yorug'lik/keskinlik, matn, tavsiya va xavflar
   Shaxsni internetdan aniqlash YO'Q: faqat foydalanuvchi o'zi saqlagan tanishlar bilan solishtiriladi. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={g:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v}catch(e){return d}},s:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const toast=(t,h)=>{try{showToast(t,h)}catch(e){}};
const say=t=>{try{if(S.voice)speak(t)}catch(e){}};

const LBL={person:'Odam',bicycle:'Velosiped',car:'Mashina',motorcycle:'Mototsikl',airplane:'Samolyot',bus:'Avtobus',train:'Poyezd',truck:'Yuk mashinasi',boat:'Qayiq','traffic light':'Svetofor','fire hydrant':'Gidrant','stop sign':'STOP belgisi','parking meter':'Parkovka hisoblagichi',bench:'Skameyka',bird:'Qush',cat:'Mushuk',dog:'It',horse:'Ot',sheep:"Qo'y",cow:'Sigir',elephant:'Fil',bear:'Ayiq',zebra:'Zebra',giraffe:'Jirafa',backpack:'Ryukzak',umbrella:'Soyabon',handbag:'Sumka',tie:'Galstuk',suitcase:'Chamadon',frisbee:'Frizbi',skis:"Chang'i",snowboard:'Snoubord','sports ball':'Koptok',kite:'Varrak','baseball bat':'Beysbol tayoqchasi','baseball glove':"Beysbol qo'lqopi",skateboard:'Skeytbord',surfboard:'Serf taxtasi','tennis racket':'Tennis raketkasi',bottle:'Shisha','wine glass':'Qadah',cup:'Piyola',fork:'Vilka',knife:'Pichoq',spoon:'Qoshiq',bowl:'Kosa',banana:'Banan',apple:'Olma',sandwich:'Buterbrod',orange:'Apelsin',broccoli:'Brokkoli',carrot:'Sabzi','hot dog':'Hot-dog',pizza:'Pitsa',donut:'Donut',cake:'Tort',chair:'Stul',couch:'Divan','potted plant':'Tuvakdagi gul',bed:'Karavot','dining table':'Stol',toilet:'Unitaz',tv:'Televizor',laptop:'Noutbuk',mouse:'Sichqoncha',remote:'Pult',keyboard:'Klaviatura','cell phone':'Telefon',microwave:"Mikroto'lqinli pech",oven:'Duxovka',toaster:'Toster',sink:'Rakovina',refrigerator:'Muzlatgich',book:'Kitob',clock:'Soat',vase:'Vaza',scissors:'Qaychi','teddy bear':"O'yinchoq ayiq",'hair drier':'Fen',toothbrush:"Tish cho'tkasi"};
const PAL=['#3fd2ff','#46f0a6','#ffb547','#ff5d73','#a98bff','#ffd84a','#5ee1ff','#ff8a3d','#7dff8a','#ff6ad5'];
const colOf=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return PAL[h%PAL.length]};

/* ---------- kutubxonalar (lokal vendor) ---------- */
const loadJS=src=>new Promise((res,rej)=>{if(document.querySelector(`script[data-nf="${src}"]`))return res();const s=document.createElement('script');s.src=src;s.dataset.nf=src;s.onload=res;s.onerror=()=>rej(new Error('yuklanmadi: '+src));document.head.appendChild(s)});
let cocoP=null,faceP=null,coco=null,faceOK=false;
const _cw=console.warn;let quiet=0;console.warn=function(m){if(quiet&&/already registered|Overwriting the platform|Reusing existing backend/.test(String(m)))return;return _cw.apply(console,arguments)};
function loadCoco(){return cocoP||(cocoP=(async()=>{quiet++;try{if(!(window.tf&&tf.loadGraphModel))await loadJS('vendor/tf/tf.min.js');if(!window.cocoSsd)await loadJS('vendor/tf/coco-ssd.min.js')}finally{setTimeout(()=>quiet--,3000)}
  try{await tf.setBackend('webgl')}catch(e){}await tf.ready();coco=await cocoSsd.load({base:'lite_mobilenet_v2',modelUrl:'vendor/tf/ssd/model.json'});return coco})().catch(e=>{cocoP=null;throw e}))}
function loadFace(){return faceP||(faceP=(async()=>{quiet++;try{if(!window.faceapi)await loadJS('vendor/face-api.js')}finally{setTimeout(()=>quiet--,3000)}const M='vendor/model',n=faceapi.nets;
  if(!n.tinyFaceDetector.isLoaded)await n.tinyFaceDetector.loadFromUri(M);if(!n.faceLandmark68TinyNet.isLoaded)await n.faceLandmark68TinyNet.loadFromUri(M);
  if(!n.faceRecognitionNet.isLoaded)await n.faceRecognitionNet.loadFromUri(M);faceOK=true})().catch(e=>{faceP=null;throw e}))}

/* ---------- tanishlar (faqat shu qurilmada) ---------- */
const PEOPLE={get(){try{return JSON.parse(LS.g('nafis_faces','[]'))}catch(e){return[]}},set(a){LS.s('nafis_faces',JSON.stringify(a))}};
const dist=(a,b)=>{let s=0;for(let i=0;i<a.length;i++){const d=a[i]-b[i];s+=d*d}return Math.sqrt(s)};
const simPct=d=>Math.max(0,Math.min(100,Math.round((1-(d-0.3)/0.5)*100)));   // 0.30→100%, 0.55→50%, 0.80→0%
const MATCH=0.52;
function bestMatch(desc,list){let best=null;for(const p of list||PEOPLE.get()){for(const d of p.d){const x=dist(desc,d);if(!best||x<best.d)best={p,d:x}}}return best}
function enroll(name,desc,thumb){const all=PEOPLE.get();let p=all.find(x=>x.name.toLowerCase()===name.toLowerCase());
  const dd=Array.from(desc,v=>Math.round(v*1e4)/1e4);
  if(p){p.d.push(dd);p.d=p.d.slice(-6);if(thumb)p.img=thumb}else all.push(p={id:Date.now().toString(36),name,d:[dd],img:thumb||'',at:Date.now()});PEOPLE.set(all);return p}

/* ---------- holat ---------- */
const V={on:false,stream:null,facing:'user',mode:'all',paused:false,still:null,busy:false,objs:[],faces:[],fid:0,prev:[],iso:null,find:'',tick:0,sideAt:0};

/* ---------- UI ---------- */
function build(){
  if($('nfV'))return $('nfV');
  const el=document.createElement('div');el.id='nfV';el.className='nfFull';
  el.innerHTML=`
  <div class="vTop">
    <div class="vT"><span class="eye"></span><div><b>JARVIS · KO'Z</b><small>Ko'ring va darhol javob oling</small></div></div>
    <div class="vTabs"><button data-m="all" class="on">Hammasi</button><button data-m="obj">Obyektlar</button><button data-m="face">Odamlar</button></div>
    <div class="vBtns">
      <span class="vPill" id="vLive">● JONLI</span>
      <button data-a="flip" title="Old/orqa kamerani almashtirish">⟲ Almashtir</button>
      <button data-a="photo" title="Rasm yuklash">🖼 Rasm</button>
      <button data-a="pause" id="vPauseB">⏸ To'xtatish</button>
      <button data-a="globe" title="Kadrni 3D ko'rinishda aylantirish">◍ 3D</button>
      <select id="vFocus" title="Tahlil yo'nalishi"><option value="umumiy">Umumiy tahlil</option><option value="material">Material / qurilish</option><option value="hujjat">Hujjat / matn</option><option value="odam">Odam (tashqi ko'rinish)</option><option value="texnika">Texnika / qurilma</option></select>
      <button data-a="deep" class="pri">✦ Chuqur tahlil</button>
      <button data-a="close" class="x">✕</button>
    </div>
  </div>
  <div class="vMain">
    <div class="vStage" id="vStage">
      <video id="vVid" playsinline muted autoplay></video><img id="vImg" alt="" hidden><canvas id="vOv"></canvas>
      <i class="br tl"></i><i class="br tr"></i><i class="br bl"></i><i class="br bm"></i><div class="vScan"></div>
      <div class="vMsg" id="vMsg">Kamera ishga tushmoqda…</div>
      <div class="vHudL" id="vHudL"></div>
    </div>
    <div class="vSide">
      <div class="vSec">ANIQLANGANLAR <b id="vCnt">0</b></div><div id="vObjs" class="vList"><div class="vEmpty">—</div></div>
      <div class="vSec">ODAMLAR <b id="vFc">0</b></div><div id="vFaces" class="vList"><div class="vEmpty">—</div></div>
      <div class="vSec">QIDIRUV · ODAMNI TOPISH</div>
      <div class="vFind"><select id="vFind"></select><div id="vFindSt" class="vFindSt">Tanishlardan birini tanlang</div></div>
      <div class="vSec">TANISHLAR <button class="vLink" data-a="people">boshqarish</button></div><div id="vPeople" class="vPeople"></div>
    </div>
  </div>
  <div class="vBottom">
    <div class="vSay"><span class="eye sm"></span><div id="vSay">Obyektni kameraga ko'rsating — men nima ekanini va necha foiz ishonch bilan aniqlaganimni aytaman.</div></div>
    <div class="vAsk"><input id="vQ" placeholder="Ko'rganing haqida so'ra… (masalan: bu qanday material?)"><button data-a="ask">➤</button></div>
  </div>
  <input type="file" id="vFile" accept="image/*" hidden>`;
  document.body.appendChild(el);
  el.addEventListener('click',e=>{const b=e.target.closest('[data-a],[data-m]');if(!b)return;
    if(b.dataset.m){V.mode=b.dataset.m;el.querySelectorAll('.vTabs button').forEach(x=>x.classList.toggle('on',x===b));if(V.mode!=='obj')loadFace().catch(()=>{});return}
    act(b.dataset.a,b)});
  $('vFile').onchange=e=>{const f=e.target.files[0];if(f)useImage(f);e.target.value=''};
  $('vFind').onchange=()=>{V.find=$('vFind').value;if(V.find)loadFace().then(()=>{if(V.mode==='obj'){V.mode='all';el.querySelector('[data-m="all"]').click()}}).catch(()=>{});$('vFindSt').textContent=V.find?'Qidirilmoqda…':'Tanishlardan birini tanlang'};
  $('vQ').onkeydown=e=>{if(e.key==='Enter')act('ask')};
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('nfV')&&$('nfV').classList.contains('on')&&!$('nfA'))close()});
  new ResizeObserver(()=>{if(V.on)draw()}).observe($('vStage'));
  return el}

function renderPeople(){const all=PEOPLE.get();
  $('vFind').innerHTML='<option value="">— hech kimni qidirmaslik —</option>'+all.map(p=>`<option value="${E(p.id)}" ${V.find===p.id?'selected':''}>${E(p.name)}</option>`).join('');
  $('vPeople').innerHTML=all.length?all.map(p=>`<div class="vPp" title="${E(p.name)} · ${p.d.length} namuna">${p.img?`<img src="${p.img}">`:'<span>👤</span>'}<em>${E(p.name)}</em></div>`).join(''):'<div class="vEmpty">Hali hech kim saqlanmagan. Kameradagi yuz ostidagi “Saqlash” ni bosing.</div>'}

function msg(t){const m=$('vMsg');if(!m)return;m.textContent=t||'';m.style.display=t?'':'none'}
function sayV(t,voice){$('vSay').innerHTML=t;if(voice)say(String(t).replace(/<[^>]+>/g,''))}

/* ---------- kamera ---------- */
async function startCam(){
  stopCam();msg('Kamera ishga tushmoqda…');
  try{V.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:V.facing,width:{ideal:1280},height:{ideal:720}},audio:false});
    const v=$('vVid');v.srcObject=V.stream;await v.play().catch(()=>{});await new Promise(r=>{if(v.readyState>=2)r();else v.onloadeddata=r});
    V.still=null;$('vImg').hidden=true;v.hidden=false;V.paused=false;$('vPauseB').textContent="⏸ To'xtatish";$('vLive').classList.remove('off');$('vLive').textContent='● JONLI';msg('');return true}
  catch(e){msg('Kamera ochilmadi: '+(e.name==='NotAllowedError'?'ruxsat berilmagan':e.name==='NotFoundError'?'kamera topilmadi':e.message)+'. “🖼 Rasm” orqali surat yuklashingiz mumkin.');return false}}
function stopCam(){if(V.stream){V.stream.getTracks().forEach(t=>t.stop());V.stream=null}}

function useImage(fileOrBlob){const u=URL.createObjectURL(fileOrBlob);const im=$('vImg');im.onload=()=>{V.still=im;V.paused=true;stopCam();$('vVid').hidden=true;im.hidden=false;
    $('vLive').classList.add('off');$('vLive').textContent='◼ RASM';$('vPauseB').textContent='▶ Kamera';msg('');V.prev=[];runOnce()};im.src=u;V.blob=fileOrBlob}

function src(){return V.still||$('vVid')}
function srcSize(){const s=src();return{w:s.videoWidth||s.naturalWidth||1,h:s.videoHeight||s.naturalHeight||1}}

/* ---------- aniqlash sikli ---------- */
async function detect(){
  const s=src();const {w,h}=srcSize();if(w<2)return;
  const jobs=[];
  if(V.mode!=='face'&&coco)jobs.push(coco.detect(s,25,0.40).then(r=>{V.objs=r.map(o=>({lbl:LBL[o.class]||o.class,en:o.class,p:o.score,b:o.bbox}))}).catch(()=>{}));
  else if(V.mode==='face')V.objs=[];
  const doFace=V.mode!=='obj'&&faceOK&&(V.still||V.tick%2===0);
  if(doFace)jobs.push(faceapi.detectAllFaces(s,new faceapi.TinyFaceDetectorOptions({inputSize:V.still?512:320,scoreThreshold:0.45})).withFaceLandmarks(true).withFaceDescriptors().then(r=>{V.faces=track(r)}).catch(()=>{}));
  else if(V.mode==='obj')V.faces=[];
  await Promise.all(jobs);V.tick++}
function track(r){const people=PEOPLE.get();const out=r.map(f=>{const b=f.detection.box;let id=null;
    for(const p of V.prev){if(p.desc&&dist(p.desc,f.descriptor)<0.45){id=p.id;break}}if(id==null)id=++V.fid;
    const m=people.length?bestMatch(f.descriptor,people):null;
    return{id,b:[b.x,b.y,b.width,b.height],p:f.detection.score,desc:f.descriptor,match:m&&m.d<MATCH?{name:m.p.name,pid:m.p.id,sim:simPct(m.d)}:null,near:m?{name:m.p.name,sim:simPct(m.d)}:null}});
  V.prev=out;return out}
async function loop(){if(!V.on)return;
  if(!V.busy&&!V.paused){V.busy=true;try{await detect();draw();side()}catch(e){}V.busy=false}
  setTimeout(()=>requestAnimationFrame(loop),V.mode==='obj'?60:90)}
async function runOnce(){V.busy=true;try{await Promise.all([loadCoco().catch(()=>{}),V.mode!=='obj'?loadFace().catch(()=>{}):0]);await detect();draw();side(true);narrate()}finally{V.busy=false}}

/* ---------- chizish ---------- */
function fit(){const st=$('vStage'),{w,h}=srcSize();const W=st.clientWidth,H=st.clientHeight;const k=Math.min(W/w,H/h);return{k,ox:(W-w*k)/2,oy:(H-h*k)/2,W,H}}
function draw(){const cv=$('vOv');if(!cv)return;const f=fit();const dpr=window.devicePixelRatio||1;
  if(cv.width!==Math.round(f.W*dpr)||cv.height!==Math.round(f.H*dpr)){cv.width=Math.round(f.W*dpr);cv.height=Math.round(f.H*dpr)}
  const c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,f.W,f.H);
  const R=b=>[f.ox+b[0]*f.k,f.oy+b[1]*f.k,b[2]*f.k,b[3]*f.k];
  // ajratish rejimi: tanlangan odamdan boshqasi xiralashadi
  const isoF=V.iso!=null&&V.faces.find(x=>x.id===V.iso);
  if(isoF){const [x,y,w,h]=R(isoF.b);const pad=w*.9;c.fillStyle='rgba(2,8,16,.72)';c.fillRect(0,0,f.W,f.H);c.clearRect(x-pad*.6,y-pad*.5,w+pad*1.2,h+pad*2.6)}
  c.font='600 13px Rajdhani, sans-serif';c.textBaseline='middle';
  for(const o of V.objs){if(o.en==='person'&&V.faces.length&&V.mode==='all'){}
    const [x,y,w,h]=R(o.b);const col=colOf(o.en);box(c,x,y,w,h,col,false);tag(c,x,y,`${o.lbl}  ${Math.round(o.p*100)}%`,col)}
  for(const fc of V.faces){const [x,y,w,h]=R(fc.b);const target=V.find&&fc.match&&fc.match.pid===V.find;
    const col=target?'#ff3b5c':fc.match?'#46f0a6':'#ffd84a';box(c,x,y,w,h,col,true);
    const nm=fc.match?`${fc.match.name} · ${fc.match.sim}% o'xshash`:`Noma'lum #${fc.id}${fc.near&&fc.near.sim>25?` · ${fc.near.name}ga ${fc.near.sim}%`:''}`;
    tag(c,x,y+h+20,nm,col,true);if(target)reticle(c,x+w/2,y+h/2,Math.max(w,h)*.85)}
  const fnd=$('vFindSt');if(V.find&&fnd){const t=V.faces.find(fc=>fc.match&&fc.match.pid===V.find);const nm=(PEOPLE.get().find(p=>p.id===V.find)||{}).name||'';
    fnd.innerHTML=t?`<b class="ok">🎯 TOPILDI:</b> ${E(nm)} · ${t.match.sim}% o'xshashlik`:V.faces.length?`Kadrda ${V.faces.length} odam bor — ${E(nm)} emas`:'Qidirilmoqda… kadrda odam yo\'q';fnd.classList.toggle('hit',!!t)}
  hudL()}
function box(c,x,y,w,h,col,round){c.save();c.strokeStyle=col;c.lineWidth=2;c.shadowColor=col;c.shadowBlur=10;
  if(round){c.beginPath();c.roundRect?c.roundRect(x,y,w,h,10):c.rect(x,y,w,h);c.stroke()}
  else{const k=Math.min(18,w/4,h/4);c.beginPath();[[x,y,1,1],[x+w,y,-1,1],[x,y+h,1,-1],[x+w,y+h,-1,-1]].forEach(([px,py,sx,sy])=>{c.moveTo(px+sx*k,py);c.lineTo(px,py);c.lineTo(px,py+sy*k)});c.stroke();
    c.globalAlpha=.35;c.lineWidth=1;c.strokeRect(x,y,w,h)}
  c.globalAlpha=.07;c.fillStyle=col;c.fillRect(x,y,w,h);c.restore()}
function tag(c,x,y,t,col,below){const w=c.measureText(t).width+16,h=22;let ty=below?y-h/2:y-h-4;if(ty<2)ty=y+4;
  c.save();c.fillStyle='rgba(4,14,24,.88)';c.strokeStyle=col;c.lineWidth=1.2;c.beginPath();c.roundRect?c.roundRect(x,ty,w,h,6):c.rect(x,ty,w,h);c.fill();c.stroke();
  c.fillStyle=col;c.fillRect(x,ty,3,h);c.fillStyle='#eafcff';c.fillText(t,x+9,ty+h/2+1);c.restore()}
function reticle(c,cx,cy,r){const t=performance.now()/600;c.save();c.strokeStyle='#ff3b5c';c.lineWidth=1.5;c.shadowColor='#ff3b5c';c.shadowBlur=12;
  c.beginPath();c.arc(cx,cy,r,t,t+1.2);c.stroke();c.beginPath();c.arc(cx,cy,r,t+Math.PI,t+Math.PI+1.2);c.stroke();
  [[0,-1],[0,1],[-1,0],[1,0]].forEach(([a,b])=>{c.beginPath();c.moveTo(cx+a*r*1.1,cy+b*r*1.1);c.lineTo(cx+a*r*.8,cy+b*r*.8);c.stroke()});c.restore()}
function hudL(){const el=$('vHudL');if(!el)return;const {w,h}=srcSize();
  el.innerHTML=`<div>REJIM <b>${{all:'HAMMASI',obj:'OBYEKT',face:'ODAM'}[V.mode]}</b></div><div>OBYEKT <b>${V.objs.length}</b></div><div>ODAM <b>${V.faces.length}</b></div><div>KADR <b>${w}×${h}</b></div><div>MODEL <b>${coco?'COCO-SSD':'…'}${faceOK?' + YUZ':''}</b></div>`}

/* ---------- yon panel ---------- */
function thumb(b,size){const s=src();const c=document.createElement('canvas');const sz=size||72;c.width=sz;c.height=sz;const x=c.getContext('2d');
  const [bx,by,bw,bh]=b;const m=Math.max(bw,bh)*1.25;const cx=bx+bw/2,cy=by+bh/2;try{x.drawImage(s,cx-m/2,cy-m/2,m,m,0,0,sz,sz)}catch(e){}return c.toDataURL('image/jpeg',.82)}
function side(force){const now=Date.now();if(!force&&now-V.sideAt<700)return;V.sideAt=now;
  const g={};V.objs.forEach(o=>{const k=o.en;(g[k]=g[k]||{lbl:o.lbl,n:0,p:0,en:k}).n++;g[k].p=Math.max(g[k].p,o.p)});
  const arr=Object.values(g).sort((a,b)=>b.p-a.p);$('vCnt').textContent=V.objs.length;
  $('vObjs').innerHTML=arr.length?arr.map(o=>`<div class="vRow"><i style="background:${colOf(o.en)}"></i><span>${E(o.lbl)}${o.n>1?` <small>×${o.n}</small>`:''}</span><b>${Math.round(o.p*100)}%</b><u><s style="width:${Math.round(o.p*100)}%;background:${colOf(o.en)}"></s></u></div>`).join(''):'<div class="vEmpty">Hech narsa aniqlanmadi</div>';
  $('vFc').textContent=V.faces.length;
  $('vFaces').innerHTML=V.faces.length?V.faces.map(f=>`<div class="vFace ${V.iso===f.id?'iso':''}" data-id="${f.id}"><img src="${thumb(f.b)}"><div class="i"><b>${f.match?E(f.match.name):'Noma\'lum #'+f.id}</b>
      <small>${f.match?`O'xshashlik ${f.match.sim}%`:f.near?`Eng yaqini: ${E(f.near.name)} · ${f.near.sim}%`:'Tanishlarda yo\'q'} · yuz ${Math.round(f.p*100)}%</small>
      <div class="bt"><button data-f="save">${f.match?'+ namuna':'Saqlash'}</button><button data-f="iso">${V.iso===f.id?'Hammasi':'Ajratish'}</button><button data-f="copy">Kesib olish</button><button data-f="deep">Tahlil</button></div></div></div>`).join(''):'<div class="vEmpty">Kadrda yuz yo\'q</div>';
  $('vFaces').onclick=e=>{const b=e.target.closest('[data-f]');if(!b)return;const id=+b.closest('[data-id]').dataset.id;const f=V.faces.find(x=>x.id===id);if(!f)return;faceAct(b.dataset.f,f,b)}}
async function faceAct(a,f,btn){
  if(a==='iso'){V.iso=V.iso===f.id?null:f.id;draw();side(true);return}
  if(a==='copy'){const c=document.createElement('canvas');const [x,y,w,h]=f.b;const m=1.6;c.width=Math.round(w*m);c.height=Math.round(h*m*1.15);
    c.getContext('2d').drawImage(src(),x-w*(m-1)/2,y-h*(m-1)/2,w*m,h*m*1.15,0,0,c.width,c.height);
    c.toBlob(async b=>{try{await navigator.clipboard.write([new ClipboardItem({'image/png':b})]);toast('Odam kesib olindi — nusxa buferda','KO\'Z')}catch(e){toast('Buferga yozib bo\'lmadi','KO\'Z')}},'image/png');return}
  if(a==='deep'){const c=document.createElement('canvas');const [x,y,w,h]=f.b;const m=2.2;c.width=Math.round(w*m);c.height=Math.round(h*m*1.4);
    c.getContext('2d').drawImage(src(),x-w*(m-1)/2,y-h*(m-1)/3,w*m,h*m*1.4,0,0,c.width,c.height);c.toBlob(b=>analyze(b,'odam'),'image/jpeg',.9);return}
  if(a==='save'){const box=btn.closest('.vFace');const old=box.querySelector('.nm');if(old){old.querySelector('input').focus();return}
    const d=document.createElement('div');d.className='nm';d.innerHTML=`<input placeholder="Ism (masalan: Akmal)" value="${f.match?E(f.match.name):''}"><button>✓</button>`;box.querySelector('.i').appendChild(d);
    const inp=d.querySelector('input');inp.focus();const ok=()=>{const n=inp.value.trim();if(!n)return;const p=enroll(n,f.desc,thumb(f.b,96));V.prev=[];renderPeople();toast(`${n} saqlandi (${p.d.length} namuna). Ko'proq namuna — aniqroq taniydi.`,'TANISHLAR');side(true)};
    d.querySelector('button').onclick=ok;inp.onkeydown=e=>{if(e.key==='Enter')ok();e.stopPropagation()};V.sideAt=Date.now()+15000}}

function narrate(){const parts=[];const g={};V.objs.forEach(o=>{g[o.lbl]=Math.max(g[o.lbl]||0,o.p)});
  Object.entries(g).sort((a,b)=>b[1]-a[1]).slice(0,5).forEach(([k,p])=>parts.push(`<b>${E(k)}</b> ${Math.round(p*100)}%`));
  const known=V.faces.filter(f=>f.match).map(f=>`<b>${E(f.match.name)}</b> (${f.match.sim}% o'xshash)`);
  let t=parts.length?'Men ko\'ryapman: '+parts.join(', ')+'.':'Aniq obyekt ko\'rmadim.';
  if(V.faces.length)t+=` Kadrda ${V.faces.length} ta yuz${known.length?': '+known.join(', '):''}.`;
  sayV(t+' Batafsil uchun “✦ Chuqur tahlil”.',false)}

/* ---------- amallar ---------- */
async function act(a){
  if(a==='close')return close();
  if(a==='flip'){V.facing=V.facing==='user'?'environment':'user';return startCam()}
  if(a==='photo')return $('vFile').click();
  if(a==='pause'){if(V.still){return startCam()}V.paused=!V.paused;$('vPauseB').textContent=V.paused?'▶ Davom':"⏸ To'xtatish";$('vLive').classList.toggle('off',V.paused);$('vLive').textContent=V.paused?'⏸ PAUZA':'● JONLI';if(V.paused){side(true);narrate()}return}
  if(a==='deep'){const b=await frameBlob();if(b)analyze(b,$('vFocus').value);return}
  if(a==='globe'){const b=await frameBlob();if(b&&window.nafisOrbit)window.nafisOrbit.open({material:b});return}
  if(a==='people')return managePeople();
  if(a==='ask'){const q=$('vQ').value.trim()||'Nimani ko\'ryapsan? Batafsil ayt.';$('vQ').value='';const b=await frameBlob();if(!b)return;
    if(typeof sample!=='function')return sayV('AI ulanmagan — Sozlash bo\'limida kalitni tekshiring.');
    sayV('⏳ Ko\'ryapman…');try{const r=await sample(`Sen JARVIS'san, foydalanuvchiga kamera/rasm orqali yordam beryapsan. Rasmga qarab o'zbek tilida (lotin) qisqa va aniq javob ber (2-5 gap). Odamning kimligini aniqlashga urinma. Savol: ${q}`,{images:[b],cache:false,modelTier:'default'});
      const t=(r.text||'').trim();sayV(E(t).replace(/\n/g,'<br>'),true)}catch(e){sayV('Javob olinmadi: '+E(e.message||e))}}}
function frameBlob(){return new Promise(res=>{const s=src();const {w,h}=srcSize();if(w<2){toast('Kadr yo\'q','KO\'Z');return res(null)}
  const c=document.createElement('canvas');const k=Math.min(1,1600/Math.max(w,h));c.width=Math.round(w*k);c.height=Math.round(h*k);c.getContext('2d').drawImage(s,0,0,c.width,c.height);c.toBlob(res,'image/jpeg',.9)})}

function managePeople(){let w;try{w=openWin('nfppl','👥 TANISHLAR',()=>{})}catch(e){return}
  const draw=()=>{const all=PEOPLE.get();w.body.innerHTML=`<div class="kbm" style="opacity:.75;margin-bottom:8px">Yuz namunalari faqat shu qurilmada saqlanadi va internetga yuborilmaydi. Bir odam uchun turli burchakdan 3–6 namuna saqlasangiz aniqlik oshadi.</div>`+
    (all.length?all.map((p,i)=>`<div class="nfRow"><span style="display:flex;align-items:center;gap:10px">${p.img?`<img src="${p.img}" style="width:40px;height:40px;border-radius:10px;object-fit:cover">`:'👤'}<b>${E(p.name)}</b> <small style="opacity:.6">${p.d.length} namuna</small></span><span><button class="nfBtn" data-r="${i}" style="padding:4px 10px">✎</button> <button class="del" data-x="${i}">✕</button></span></div>`).join(''):'<div class="nfRow" style="opacity:.6">Hali hech kim yo\'q</div>');
    w.body.onclick=e=>{const all=PEOPLE.get();const x=e.target.closest('[data-x]'),r=e.target.closest('[data-r]');
      if(x){all.splice(+x.dataset.x,1);PEOPLE.set(all);draw();renderPeople()}
      if(r){const p=all[+r.dataset.r];const n=prompt('Yangi ism',p.name);if(n&&n.trim()){p.name=n.trim();PEOPLE.set(all);draw();renderPeople()}}}};draw()}

/* ---------- CHUQUR TAHLIL (HUD) ---------- */
const FOCUS={umumiy:'Umumiy: sahna, har bir obyekt, holati, xususiyatlari.',
  material:"MATERIAL/QURILISH tahlili: har bir material turi (beton, g'isht, metall, yog'och, asfalt, plitka, armatura va h.k.), taxminiy markasi/sinfi, sifati, nuqsonlar (yoriq, zang, namlik, korroziya, deformatsiya, chok sifati), xavfsizlik va QMQ/SNiP me'yorlariga taxminiy muvofiqligi, tavsiya etiladigan chora.",
  hujjat:"HUJJAT/MATN: rasmdagi barcha yozuvlarni to'liq o'qi (matn maydoniga), hujjat turi, muhim raqamlar, sanalar, imzo/muhr bor-yo'qligi.",
  odam:"ODAM (faqat tashqi ko'rinish): kiyim, rang, holat/pozitsiya, harakat, atrofdagi narsalar, xavfsizlik vositalari (kaska, jilet). Shaxsini, ismini, millatini yoki yoshini taxmin qilma.",
  texnika:"TEXNIKA/QURILMA: qurilma turi, taxminiy model/marka, holati, ko'rinadigan nosozliklar, ulanishlar, xavfsizlik."};
function prompt2(focus){return `Rasmni juda sinchiklab tahlil qil. Yo'nalish — ${FOCUS[focus]||FOCUS.umumiy}
FAQAT bitta JSON obyekt qaytar (markdown, izoh yoki \`\`\` ishlatma), barcha matnlar o'zbek tilida (lotin):
{"sahna":"qisqa nom","xulosa":"2-4 gaplik aniq xulosa","umumiy_ishonch":0-100,
 "obyektlar":[{"nom":"","turkum":"","ishonch":0-100,"box":[ymin,xmin,ymax,xmax],"tafsilotlar":{"rang":"","material":"","holati":"","olcham":"","belgi":""},"izoh":""}],
 "matn":"rasmdagi yozuvlar yoki bo'sh","odamlar_soni":0,"tavsiyalar":["..."],"xavflar":["..."],"teglar":["..."]}
box — 0..1000 oralig'idagi normallashtirilgan koordinatalar [yuqori, chap, past, o'ng]. 10 tagacha eng muhim obyekt, har biri ALOHIDA; har bir qiymat qisqa (1-6 so'z), xulosa va izohlar ixcham. tafsilotlar — faqat ko'rinadigan, aniq ma'lumot; bilmasang kalitni qo'yma. Odamlarning shaxsini aniqlashga urinma.`}
function fixJSON(s){// satr ichidagi yangi qatorlar, aqlli qo'shtirnoq, ortiqcha vergul
  let o='',inS=false,esc=false;for(const ch of s){if(inS){if(esc){esc=false;o+=ch;continue}if(ch==='\\'){esc=true;o+=ch;continue}if(ch==='"'){inS=false;o+=ch;continue}if(ch==='\n'){o+='\\n';continue}if(ch==='\r'||ch==='\t'){o+=' ';continue}o+=ch}else{if(ch==='"')inS=true;o+=ch}}
  return o.replace(/[\u201C\u201D]/g,'\\"').replace(/,\s*([}\]])/g,'$1')}
function closeJSON(s){// kesilib qolgan javobni yopish
  const st=[];let inS=false,esc=false,last=0;for(let i=0;i<s.length;i++){const ch=s[i];if(inS){if(esc)esc=false;else if(ch==='\\')esc=true;else if(ch==='"')inS=false;continue}
    if(ch==='"')inS=true;else if(ch==='{'||ch==='[')st.push(ch==='{'?'}':']');else if(ch==='}'||ch===']'){st.pop();if(!st.length)last=i}else if(ch===','&&st.length)last=i}
  if(!st.length)return s;let cut=s.slice(0,s.lastIndexOf(',')>0?s.lastIndexOf(','):s.length);
  const st2=[];inS=false;esc=false;for(const ch of cut){if(inS){if(esc)esc=false;else if(ch==='\\')esc=true;else if(ch==='"')inS=false;continue}if(ch==='"')inS=true;else if(ch==='{'||ch==='[')st2.push(ch==='{'?'}':']');else if(ch==='}'||ch===']')st2.pop()}
  return cut+st2.reverse().join('')}
function parseJSON(t){t=String(t||'').replace(/```(json)?/g,'').trim();const a=t.indexOf('{');if(a<0)throw new Error('JSON topilmadi');const b=t.lastIndexOf('}');
  const tries=[()=>JSON.parse(t.slice(a,b+1)),()=>JSON.parse(fixJSON(t.slice(a,b+1))),()=>JSON.parse(closeJSON(fixJSON(t.slice(a)))),()=>JSON.parse(closeJSON(fixJSON(t.slice(a,b+1))))];
  let err;for(const f of tries){try{const j=f();if(j&&typeof j==='object')return j}catch(e){err=e}}window.__nfRaw=t;throw err}
function ring(p,col,size,label){const r=size/2-6,C=2*Math.PI*r,v=Math.max(0,Math.min(100,p||0));
  return `<div class="aRing" style="width:${size}px"><svg width="${size}" height="${size}"><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="5"/>
  <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${C*v/100} ${C}" transform="rotate(-90 ${size/2} ${size/2})" style="filter:drop-shadow(0 0 4px ${col})"/></svg><b>${Math.round(v)}%</b>${label?`<span>${E(label)}</span>`:''}</div>`}
async function imgStats(img){const c=document.createElement('canvas');const k=Math.min(1,220/Math.max(img.naturalWidth,img.naturalHeight));c.width=Math.max(1,Math.round(img.naturalWidth*k));c.height=Math.max(1,Math.round(img.naturalHeight*k));
  const x=c.getContext('2d');x.drawImage(img,0,0,c.width,c.height);const d=x.getImageData(0,0,c.width,c.height).data;const hist={};let lum=0,n=0;const L=[];
  for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2];const l=.299*r+.587*g+.114*b;lum+=l;n++;L.push(l);const key=(r>>5)+','+(g>>5)+','+(b>>5);const hh=hist[key]||(hist[key]={c:0,r:0,g:0,b:0});hh.c++;hh.r+=r;hh.g+=g;hh.b+=b}
  // keskinlik: laplas dispersiyasi
  const W=c.width;let s=0,s2=0,m=0;for(let y=1;y<c.height-1;y++)for(let xx=1;xx<W-1;xx++){const i=y*W+xx;const v=4*L[i]-L[i-1]-L[i+1]-L[i-W]-L[i+W];s+=v;s2+=v*v;m++}
  const varL=m?s2/m-(s/m)**2:0;const pal=Object.values(hist).sort((a,b)=>b.c-a.c).slice(0,6).map(h=>{const r=Math.round(h.r/h.c),g=Math.round(h.g/h.c),b=Math.round(h.b/h.c);return{hex:'#'+[r,g,b].map(v=>v.toString(16).padStart(2,'0')).join(''),p:Math.round(h.c/n*100)}});
  return{light:Math.round(lum/n/2.55),sharp:Math.max(3,Math.min(100,Math.round(Math.sqrt(varL)*2.2))),pal}}

async function analyze(blob,focus){
  focus=focus||'umumiy';const url=URL.createObjectURL(blob);
  const old=$('nfA');if(old)old.remove();
  const el=document.createElement('div');el.id='nfA';el.className='nfFull on';
  el.innerHTML=`<div class="aTop"><div class="vT"><span class="eye"></span><div><b>✦ TAHLIL · JARVIS</b><small>${new Date().toLocaleString('uz-UZ')} · ${E(({umumiy:'Umumiy',material:'Material / qurilish',hujjat:'Hujjat / matn',odam:'Odam',texnika:'Texnika'})[focus])}</small></div></div>
    <div class="vBtns"><button data-a="voice">🔊 O'qib berish</button><button data-a="copy">⧉ Nusxa</button><button data-a="chat">💬 Suhbatga</button><button data-a="3d">◍ 3D</button><button data-a="close" class="x">✕</button></div></div>
   <div class="aGrid">
     <div class="aPanel aImg"><div class="aH">KADR · BELGILANGAN OBYEKTLAR</div><div class="aPic"><img src="${url}"><canvas></canvas><div class="vScan"></div></div><div class="aPal" data-pal></div></div>
     <div class="aCol">
       <div class="aPanel"><div class="aH">XULOSA <span data-scene></span></div><div class="aSum" data-sum><span class="aLoad">AI tahlil qilmoqda<i>.</i><i>.</i><i>.</i></span></div><div class="aTags" data-tags></div></div>
       <div class="aPanel"><div class="aH">KO'RSATKICHLAR</div><div class="aRings" data-rings></div></div>
       <div class="aPanel"><div class="aH">ISHONCH · HAR BIR OBYEKT</div><div class="aBars" data-bars><div class="vEmpty">kutilmoqda…</div></div></div>
     </div>
   </div>
   <div class="aH aH2">TAFSILOTLAR · HAR BIR OBYEKT ALOHIDA</div>
   <div class="aCards" data-cards></div>
   <div class="aGrid2"><div class="aPanel" data-txt hidden><div class="aH">RASMDAGI MATN</div><pre></pre></div><div class="aPanel" data-rec hidden><div class="aH">TAVSIYALAR</div><ul></ul></div><div class="aPanel aRisk" data-risk hidden><div class="aH">XAVFLAR</div><ul></ul></div></div>`;
  document.body.appendChild(el);
  const q=s=>el.querySelector(s);let J=null;
  el.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
    if(a==='close'){el.remove();URL.revokeObjectURL(url)}
    if(a==='voice'&&J)speak(J.xulosa||'');
    if(a==='copy'&&J)navigator.clipboard.writeText(report(J)).then(()=>toast('Hisobot nusxalandi','TAHLIL')).catch(()=>{});
    if(a==='chat'&&J){try{addMsg('j',report(J))}catch(x){}el.remove()}
    if(a==='3d'&&window.nafisOrbit)window.nafisOrbit.open({material:blob})});
  const img=q('.aPic img');const okImg=await new Promise(r=>{if(img.complete&&img.naturalWidth)return r(true);img.onload=()=>r(true);img.onerror=()=>r(false);setTimeout(()=>r(!!img.naturalWidth),15000)});
  if(!okImg){q('[data-sum]').innerHTML='⚠ Rasmni ochib bo\'lmadi (fayl buzilgan yoki rasm emas). Boshqa rasm tanlang.';return}
  // lokal tezkor ko'rsatkichlar
  const st=await imgStats(img);
  q('[data-pal]').innerHTML=st.pal.map(p=>`<div style="--c:${p.hex}"><i></i><b>${p.hex.toUpperCase()}</b><span>${p.p}%</span></div>`).join('');
  const rings=(conf,objs,ppl)=>q('[data-rings]').innerHTML=ring(conf,'#3fd2ff',92,'Ishonch')+ring(Math.min(100,objs*8.33),'#46f0a6',92,objs+' obyekt')+ring(st.light,'#ffb547',92,"Yorug'lik")+ring(st.sharp,'#a98bff',92,'Keskinlik')+ring(Math.min(100,ppl*20),'#ff5d73',92,ppl+' odam');
  // lokal obyektlar (darhol)
  let local=[];try{await loadCoco();local=(await coco.detect(img,20,0.4)).map(o=>({nom:LBL[o.class]||o.class,ishonch:Math.round(o.score*100),bbox:o.bbox,turkum:'lokal model'}))}catch(e){}
  rings(local.length?local.reduce((s,o)=>s+o.ishonch,0)/local.length:0,local.length,local.filter(o=>o.nom==='Odam').length);
  paint(local);bars(local);
  if(typeof sample!=='function'){q('[data-sum]').textContent='AI ulanmagan — faqat qurilmadagi model natijalari ko\'rsatildi.';cards(local);return}
  try{cards(local)}catch(e){}
  try{const tA=Date.now();const tick=setInterval(()=>{const el=q('[data-sum]');if(el&&!J)el.innerHTML=`<span class="aLoad">AI har bir detalni tahlil qilmoqda <i>●</i><i>●</i><i>●</i></span> · ${Math.round((Date.now()-tA)/1000)} s`},1000);let r;try{r=await sample(prompt2(focus),{images:[blob],cache:false,modelTier:'default'})}finally{clearInterval(tick)}window.__nfTiming={total:Date.now()-tA};window.__nfRaw=r.text;try{J=parseJSON(r.text)}catch(pe){q('[data-sum]').innerHTML='Javob tuzatilmoqda…';const r2=await sample('Quyidagi matnni FAQAT to\'g\'ri JSON ko\'rinishiga keltir (hech qanday izohsiz, qo\'shtirnoqlarni ekranla):\n'+String(r.text).slice(0,12000),{cache:false,modelTier:'quick'});J=parseJSON(r2.text)}}
  catch(e){q('[data-sum]').innerHTML='AI javobini o\'qib bo\'lmadi: '+E(e.message||e)+'<br>Qurilmadagi model natijalari ko\'rsatildi.';cards(local);return}
  const W=img.naturalWidth,H=img.naturalHeight;
  const objs=(J.obyektlar||[]).map(o=>{const b=Array.isArray(o.box)&&o.box.length===4?o.box.map(Number):null;
    return Object.assign({},o,{bbox:b?[b[1]/1000*W,b[0]/1000*H,(b[3]-b[1])/1000*W,(b[2]-b[0])/1000*H]:null})});
  q('[data-scene]').textContent=J.sahna?'· '+J.sahna:'';q('[data-sum]').textContent=J.xulosa||'';
  q('[data-tags]').innerHTML=(J.teglar||[]).slice(0,10).map(t=>`<span>#${E(t)}</span>`).join('');
  const conf=J.umumiy_ishonch||(objs.length?objs.reduce((s,o)=>s+(+o.ishonch||0),0)/objs.length:0);
  rings(conf,objs.length,+J.odamlar_soni||0);paint(objs);bars(objs);cards(objs);
  if(J.matn&&String(J.matn).trim()){q('[data-txt]').hidden=false;q('[data-txt] pre').textContent=J.matn}
  if((J.tavsiyalar||[]).length){q('[data-rec]').hidden=false;q('[data-rec] ul').innerHTML=J.tavsiyalar.map(x=>`<li>${E(x)}</li>`).join('')}
  if((J.xavflar||[]).length){q('[data-risk]').hidden=false;q('[data-risk] ul').innerHTML=J.xavflar.map(x=>`<li>${E(x)}</li>`).join('')}
  el.querySelector('.aPic .vScan').remove();say(J.xulosa||'');
  window.__nfLastAnalysis=J;

  function paint(list){const cv=q('.aPic canvas');const im=q('.aPic img');const k=im.clientWidth/im.naturalWidth;const dpr=window.devicePixelRatio||1;
    cv.width=im.clientWidth*dpr;cv.height=im.clientHeight*dpr;cv.style.width=im.clientWidth+'px';cv.style.height=im.clientHeight+'px';const c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);
    c.font='700 12px Rajdhani, sans-serif';c.textBaseline='middle';
    list.forEach((o,i)=>{if(!o.bbox)return;const col=PAL[i%PAL.length];const [x,y,w,h]=o.bbox.map(v=>v*k);box(c,x,y,w,h,col,false);
      c.save();c.fillStyle=col;c.beginPath();c.arc(x+12,y+12,10,0,7);c.fill();c.fillStyle='#02121c';c.textAlign='center';c.fillText(i+1,x+12,y+13);c.restore()})}
  function bars(list){q('[data-bars]').innerHTML=list.length?list.map((o,i)=>`<div class="aBar"><span><i style="background:${PAL[i%PAL.length]}">${i+1}</i>${E(o.nom)}</span><u><s style="width:${+o.ishonch||0}%;background:${PAL[i%PAL.length]}"></s></u><b>${Math.round(+o.ishonch||0)}%</b></div>`).join(''):'<div class="vEmpty">Obyekt topilmadi</div>'}
  function cards(list){q('[data-cards]').innerHTML=list.length?list.map((o,i)=>{const col=PAL[i%PAL.length];
      let th='';if(o.bbox){const c=document.createElement('canvas');c.width=c.height=120;const [x,y,w,h]=o.bbox;const m=Math.max(w,h)*1.1;try{c.getContext('2d').drawImage(img,x+w/2-m/2,y+h/2-m/2,m,m,0,0,120,120);th=c.toDataURL('image/jpeg',.85)}catch(e){}}
      const det=Object.entries(o.tafsilotlar||{}).filter(([k,v])=>v&&String(v).trim());
      return `<div class="aCard" style="--c:${col}"><div class="aCh"><i>${i+1}</i><div><b>${E(o.nom)}</b><small>${E(o.turkum||'')}</small></div>${ring(+o.ishonch||0,col,62)}</div>
        ${th?`<img src="${th}">`:''}${det.length?`<dl>${det.map(([k,v])=>`<dt>${E(k)}</dt><dd>${E(v)}</dd>`).join('')}</dl>`:''}${o.izoh?`<p>${E(o.izoh)}</p>`:''}</div>`}).join(''):'<div class="vEmpty">Obyekt topilmadi</div>'}
}
function report(J){return `**✦ Tahlil: ${J.sahna||''}**\n\n${J.xulosa||''}\n\n`+(J.obyektlar||[]).map((o,i)=>`${i+1}. **${o.nom}** — ${Math.round(+o.ishonch||0)}%`+(o.tafsilotlar?' · '+Object.entries(o.tafsilotlar).filter(([k,v])=>v).map(([k,v])=>`${k}: ${v}`).join(', '):'')+(o.izoh?` — ${o.izoh}`:'')).join('\n')
  +(J.matn?`\n\n**Matn:** ${J.matn}`:'')+((J.tavsiyalar||[]).length?`\n\n**Tavsiyalar:**\n`+J.tavsiyalar.map(x=>'- '+x).join('\n'):'')+((J.xavflar||[]).length?`\n\n**Xavflar:**\n`+J.xavflar.map(x=>'- '+x).join('\n'):'')}

/* ---------- ochish / yopish ---------- */
async function open(o){o=o||{};build();const el=$('nfV');el.classList.add('on');renderPeople();V.on=true;V.iso=null;
  if(o.mode){V.mode=o.mode;el.querySelectorAll('.vTabs button').forEach(x=>x.classList.toggle('on',x.dataset.m===o.mode))}
  msg('Modellar yuklanmoqda…');
  const ps=[loadCoco().then(()=>{}).catch(e=>toast('Obyekt modeli yuklanmadi: '+e.message,'KO\'Z'))];if(V.mode!=='obj')ps.push(loadFace().catch(e=>toast('Yuz modeli yuklanmadi: '+e.message,'KO\'Z')));
  if(o.image)useImage(o.image);else await startCam();
  await Promise.all(ps);if(!V.still&&V.stream)msg('');
  if(!V.loopOn){V.loopOn=true;loop()}
  if(o.analyze){setTimeout(()=>act('deep'),1200)}}
function close(){V.on=false;V.loopOn=false;stopCam();const el=$('nfV');if(el)el.classList.remove('on')}

window.nafisKo={open,close,analyze,people:PEOPLE,enroll,bestMatch,_V:V,loadCoco,loadFace,parseJSON,ring};
})();
