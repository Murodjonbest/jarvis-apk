/* ============ JARVIS · LAB: 3D Tana atlasi + Elementlar jadvali ============
   Original vizual: gologramma odam three.js primitivlaridan quriladi. Tibbiy maslahat emas. */
import * as THREE from './vendor/three/three.module.min.js';
import { OrbitControls } from './vendor/three/OrbitControls.js';

const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={g:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},s:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const askJ=t=>{try{ask(t,{fast:true})}catch(e){}};

/* =================== 1. TANA ATLASI =================== */
const ORG={
 miya:{n:'Miya',s:'Asab tizimi',c:0xff7ad9,p:[0,1.65,0],t:"Butun organizmni boshqaradi: fikrlash, xotira, nutq, harakat, sezgilar.",
   f:["Og'irligi ≈ 1,3–1,4 kg","≈ 86 mlrd neyron","Tana energiyasining ≈ 20% ini sarflaydi"],m:[["Uyqu (kattalar)","7–9 soat"]],tp:["Yetarli uxlash","Suv ichish","Har kuni jismoniy faollik","Yangi narsa o'rganish"]},
 qalqon:{n:'Qalqonsimon bez',s:'Endokrin tizim',c:0x9d8cff,p:[0,1.47,.04],t:"T3/T4 gormonlari orqali modda almashinuvi tezligini boshqaradi.",
   f:["Yod bilan ishlaydi","Bo'yin old qismida joylashgan"],m:[["TTG (umumiy oraliq)","≈ 0,4–4,0 mME/L"]],tp:["Yodlangan tuz","Muntazam tahlil (shifokor tavsiyasi bilan)"]},
 opka:{n:"O'pka",s:'Nafas tizimi',c:0x6fd3ff,p:[.075,1.3,0],t:"Qonni kislorod bilan boyitadi, karbonat angidridni chiqaradi.",
   f:["O'ngda 3 ta, chapda 2 ta bo'lak","Yuz millionlab alveolalar"],m:[["Nafas soni","12–20 /daq"],["SpO₂","95–100%"]],tp:["Chekmaslik","Toza havo","Kardio mashqlar"]},
 yurak:{n:'Yurak',s:'Qon aylanish',c:0xff4d6d,p:[.03,1.27,.03],t:"Qonni butun tanaga haydaydigan mushak nasos.",
   f:["Og'irligi ≈ 250–350 g","Kuniga ≈ 100 000 marta uradi"],m:[["Tinch puls","60–100 urish/daq"],["Qon bosimi","< 120/80 mmHg"]],tp:["Kam tuz","Haftasiga 150 daq faollik","Stressni kamaytirish"]},
 jigar:{n:'Jigar',s:"Hazm / tozalash",c:0xb5562f,p:[-.06,1.14,.03],t:"Zararli moddalarni zararsizlantiradi, o't ishlab chiqaradi, energiya zaxiralaydi.",
   f:["Eng katta ichki a'zo ≈ 1,5 kg","Yuzlab vazifalar bajaradi","Qayta tiklanish qobiliyati bor"],m:[],tp:["Spirtli ichimliklardan saqlanish","Yog'li ovqatni kamaytirish"]},
 oshqozon:{n:'Oshqozon',s:'Hazm tizimi',c:0xffb547,p:[.07,1.13,.04],t:"Ovqatni kislota va fermentlar bilan parchalaydi.",
   f:["Hajmi ≈ 1–1,5 L, cho'ziladi","Kislotaligi pH ≈ 1,5–3,5"],m:[["Och qoringa glyukoza","3,9–5,5 mmol/L"]],tp:["Vaqtida ovqatlanish","Yaxshi chaynash"]},
 buyrak:{n:'Buyraklar',s:'Siydik ajratish',c:0xc9633b,p:[.065,1.07,-.05],t:"Qonni filtrlab, ortiqcha suv va chiqindilarni chiqaradi, bosimni boshqaradi.",
   f:["Kuniga ≈ 180 L qonni filtrlaydi","Kuniga ≈ 1–2 L siydik"],m:[["Suv (umumiy)","≈ 1,5–2,5 L/kun"]],tp:["Yetarli suv","Kam tuz","Og'riq dorilarini me'yorida"]},
 ichak:{n:'Ichaklar',s:'Hazm tizimi',c:0xff9e80,p:[0,.98,.03],t:"Ozuqa moddalarni so'radi; foydali mikroflora yashaydi.",
   f:["Ingichka ichak ≈ 6–7 m","Yo'g'on ichak ≈ 1,5 m"],m:[],tp:["Kletchatka (sabzavot, don)","Fermentlangan mahsulotlar"]},
 skelet:{n:'Skelet / umurtqa',s:'Tayanch-harakat',c:0xe8f4ff,p:[0,1.25,-.07],t:"Tanaga tayanch, ichki a'zolarga himoya beradi; suyak iligida qon hosil bo'ladi.",
   f:["Kattalarda 206 ta suyak","Umurtqa pog'onasi 33–34 umurtqa"],m:[],tp:["Kalsiy va D vitamini","To'g'ri o'tirish","Kuch mashqlari"]},
 mushak:{n:'Mushaklar',s:'Tayanch-harakat',c:0xff6b6b,p:[.25,1.27,.02],t:"Harakat, holat va issiqlik hosil qiladi.",
   f:["600 dan ortiq mushak","Tana vaznining ≈ 35–40%"],m:[],tp:["Oqsil","Kuch mashqlari haftada 2+","Tiklanish uchun uyqu"]}};
const VIT=[ // key, nom, birlik, min, max, ikon
 ['puls','Puls','urish/daq',60,100,'♥'],['sys','Bosim (yuqori)','mmHg',90,120,'⇡'],['dia','Bosim (pastki)','mmHg',60,80,'⇣'],
 ['temp','Harorat','°C',36.1,37.2,'🌡'],['glyu','Glyukoza','mmol/L',3.9,5.5,'◆'],['spo2','Kislorod','%',95,100,'O₂'],
 ['uyqu','Uyqu','soat',7,9,'☾'],['suv','Suv','L',1.5,2.5,'💧'],['qadam','Qadam','',7000,1e9,'👣'],['vazn','Vazn','kg',0,1e9,'⚖'],['boy','Bo\'y','sm',0,1e9,'↕']];
const LVL=[['aql','Fikrlash'],['sog','Salomatlik'],['kon',"Ko'nikma"],['mol','Moliya'],['erk','Erkinlik']];

const B={on:false};
function bodyBuild(){if($('nfB'))return;
  const el=document.createElement('div');el.id='nfB';el.className='nfFull lab';
  el.innerHTML=`<div class="vTop"><div class="vT"><span class="eye"></span><div><b>TANA ATLASI · 3D</b><small>A'zoni bosing · aylantiring · kattalashtiring</small></div></div>
    <div class="vBtns"><button data-b="spin" class="on">⟳ Avto</button><button data-b="xray">◐ Rentgen</button><button data-b="add" class="pri">＋ Ko'rsatkich kiritish</button><button data-b="ai">✦ AI xulosa</button><button data-b="x" class="x">✕</button></div></div>
  <div class="bMain">
    <div class="bL"><div class="vSec">TIZIMLAR</div><div id="bList"></div>
      <div class="vSec" style="margin-top:12px">HAYOT DARAJASI</div><div id="bLvl"></div>
      <div class="vSec" style="margin-top:12px">QATLAMLI 3D MODELLAR</div><div class="bLay">${[['yurak','🫀','Yurak'],['koz','👁',"Ko'z"],['quloq','👂','Quloq'],['tish','🦷','Tish'],['bosh','🧠','Bosh'],['opka','🫁',"O'pka"],['qol','💪',"Qo'l"],['oyoq','🦶','Oyoq'],['tirnoq','💅','Tirnoq'],['arteriya','🩸','Arteriya'],['hujayra','🦠','Hujayra']].map(([k,i,n])=>`<button data-b="h:${k}"><i>${i}</i>${n}</button>`).join('')}</div></div>
    <div class="bC"><div id="bCv"></div><div id="bLbl"></div><div id="bRuler" class="bRuler" style="display:none"></div><div class="bHud"><span>SKANER</span><b id="bScan">FAOL</b></div><svg id="bHudS" class="bHudS"></svg><div id="bHudC" class="bHudC"></div>
      <div class="bModes">${MODES.map(([k,n,ly])=>`<button data-b="m:${k}"${ly?' class="ly"':''}>${n}</button>`).join('')}</div></div>
    <div class="bR" id="bInfo"></div></div>
  <div class="bVit" id="bVit"></div>
  <div class="bNote">ⓘ Umumiy ma'lumot, tibbiy maslahat emas. Shikoyat bo'lsa shifokorga murojaat qiling. · 3D model: BodyParts3D 4.0 © DBCLS, CC BY 4.0</div>
  <div class="bModal" id="bModal" hidden></div>`;
  document.body.appendChild(el);
  el.addEventListener('click',e=>{const b=e.target.closest('[data-b]');if(b&&b.dataset.b.startsWith('h:')){bodyClose();if(window.nafisHolo)window.nafisHolo.open({model:b.dataset.b.slice(2)});return}if(b)bAct(b.dataset.b,b);const o=e.target.closest('[data-o]');if(o)sel(o.dataset.o)});
  $('bList').innerHTML=Object.entries(ORG).map(([k,o])=>`<button data-o="${k}" style="--c:#${o.c.toString(16).padStart(6,'0')}"><i></i><b>${E(o.n)}</b><small>${E(o.s)}</small></button>`).join('');
  lvl();vit();init3()}
function init3(){const host=$('bCv');const r=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});r.setPixelRatio(Math.min((matchMedia('(pointer:coarse)').matches||innerWidth<760)?1.4:2,devicePixelRatio||1));host.appendChild(r.domElement);
  const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(34,1,.01,50);cam.position.set(0,1.0,2.55);
  const ctl=new OrbitControls(cam,r.domElement);ctl.target.set(0,.93,0);ctl.enableDamping=true;ctl.autoRotate=true;ctl.autoRotateSpeed=1.1;ctl.minDistance=.6;ctl.maxDistance=5;
  const holo=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(0x37e6ff)},k:{value:1},t:{value:0},pat:{value:0},fill:{value:-1},wc:{value:new THREE.Color(0x2f8cff)}},
    vertexShader:'varying vec3 n;varying vec3 v;varying vec3 wp;void main(){n=normalize(normalMatrix*normal);wp=(modelMatrix*vec4(position,1.)).xyz;vec4 m=modelViewMatrix*vec4(position,1.);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
    fragmentShader:'uniform vec3 c;uniform vec3 wc;uniform float k;uniform float t;uniform float pat;uniform float fill;varying vec3 n;varying vec3 v;varying vec3 wp;void main(){float f=pow(1.0-abs(dot(n,v)),2.0);vec3 col=c;float a=(f*0.85+0.035)*k;if(pat>0.5&&pat<1.5){float g=step(0.93,fract(wp.y*55.0))+step(0.93,fract((wp.x+wp.z)*55.0));a+=g*0.16*k;}if(pat>1.5&&pat<2.5){float s=pow(0.5+0.5*sin(wp.y*38.0-t*3.0),8.0);a+=s*0.28*k;}if(pat>2.5){float s=step(0.965,fract(wp.y*14.0+sin(wp.x*20.0)*0.1));a+=s*0.4*k;col=mix(col,vec3(1.0),s*0.5);}if(wp.y<fill){float w=0.5+0.5*sin(wp.x*60.0+t*2.0);col=mix(col,wc,0.8);a+=0.07+0.03*w;if(abs(wp.y-fill)<0.006)a+=0.5;}gl_FragColor=vec4(col,a);}'});
  const wire=new THREE.LineBasicMaterial({color:0x37e6ff,transparent:true,opacity:.055,blending:THREE.AdditiveBlending,depthWrite:false});
  const body=new THREE.Group();sc.add(body);
  sc.add(new THREE.HemisphereLight(0xcfefff,0x1a2030,1.1));const dl=new THREE.DirectionalLight(0xffffff,2.2);dl.position.set(1.5,3,2.5);sc.add(new THREE.AmbientLight(0xffffff,.6));const dl3=new THREE.DirectionalLight(0xfff0e6,1.2);dl3.position.set(-1.2,1.5,3);sc.add(dl3);sc.add(dl);const dl2=new THREE.DirectionalLight(0x7fdcff,.6);dl2.position.set(-2,1,-2);sc.add(dl2);
  const V2=(r,y)=>new THREE.Vector2(r,y),V3=(x,y,z)=>new THREE.Vector3(x,y,z);
  const lathe=(pts,seg)=>new THREE.LatheGeometry(pts.map(([r,y])=>V2(r,y)),seg||48);
  const skins=[];const skinMat=new THREE.MeshPhysicalMaterial({color:0xf0bfa2,emissive:0x3a1d12,roughness:.5,metalness:0,sheen:.6,sheenColor:new THREE.Color(0xffc9a8),clearcoat:.15,clearcoatRoughness:.6,transparent:true,opacity:.5,depthWrite:false});
  const skin=(g,parent,x,y,z,sx,sy,sz)=>{const m=new THREE.Mesh(g,holo);skins.push(m);m.position.set(x||0,y||0,z||0);m.scale.set(sx||1,sy||1,sz||1);m.add(new THREE.LineSegments(new THREE.WireframeGeometry(g),wire));(parent||body).add(m);return m};
  const deform=(g,f)=>{const p=g.attributes.position,v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);f(v);p.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();return g};
  const tube=(pts,r,seg,rs)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(a=>V3(...a))),seg||48,r,rs||8,false);
  // --- teri: anatomik siluet (lathe profillar) ---
  skin(lathe([[0,.84],[.09,.845],[.15,.875],[.172,.93],[.172,.98],[.158,1.03],[.138,1.08],[.134,1.12],[.146,1.18],[.164,1.25],[.178,1.32],[.19,1.38],[.192,1.42],[.165,1.455],[.11,1.48],[.058,1.495],[.05,1.54],[.048,1.565],[0,1.57]]),null,0,0,0,1,1,.62);
  const head=skin(lathe([[0,1.545],[.035,1.552],[.056,1.575],[.07,1.61],[.082,1.65],[.09,1.70],[.091,1.735],[.085,1.77],[.068,1.80],[.04,1.818],[0,1.824]]),null,0,0,.006,.92,1,1.12);
  skin(new THREE.ConeGeometry(.012,.03,10),null,0,1.69,.098).rotation.x=Math.PI/2.2;
  for(const s of[-1,1])skin(new THREE.SphereGeometry(.016,12,10),null,.085*s,1.69,-.005,.45,1.25,.8);
  for(const s of[-1,1]){
    skin(lathe([[0,.005],[.032,.01],[.038,.05],[.031,.085],[.038,.13],[.047,.2],[.05,.26],[.043,.33],[.04,.42],[.045,.46],[.055,.5],[.068,.58],[.079,.68],[.086,.77],[.088,.83],[.07,.87],[0,.875]]),null,.088*s,0,0,1,1,.95);
    skin(new THREE.SphereGeometry(.05,20,14),null,.09*s,.025,.045,.82,.5,2.1);
    const arm=new THREE.Group();arm.position.set(.188*s,1.43,-.005);arm.rotation.z=.11*s;body.add(arm);
    skin(lathe([[0,-.6],[.02,-.598],[.025,-.57],[.03,-.5],[.036,-.42],[.039,-.37],[.033,-.31],[.038,-.27],[.044,-.2],[.047,-.13],[.05,-.07],[.052,-.03],[.04,-.005],[0,0]]),arm,0,0,0,1,1,.9);
    skin(new THREE.SphereGeometry(.04,18,12),arm,0,-.655,.004,.75,1.55,.42);
    for(let f=0;f<4;f++)skin(new THREE.CapsuleGeometry(.0075,.045,4,8),arm,(-.018+f*.012)*s,-.73+Math.abs(f-1.5)*.006,.004);
    skin(new THREE.CapsuleGeometry(.008,.035,4,8),arm,.03*s,-.66,.02).rotation.z=.5*s;
    B['arm'+s]=arm}
  // --- a'zolar ---
  const organs=[];const om=(k,g,pos,sc3,parent,op)=>{const o=ORG[k];const c=new THREE.Color(o.c);
    const m=new THREE.Mesh(g,new THREE.MeshPhongMaterial({color:c,emissive:c.clone().multiplyScalar(.28),specular:0x99ddff,shininess:55,transparent:true,opacity:.85,side:THREE.DoubleSide}));
    m.position.set(...(pos||[0,0,0]));if(sc3)m.scale.set(...sc3);m.userData.k=k;m.userData.op=op||.85;(parent||body).add(m);organs.push(m);return m};
  // miya: burmalar + yarim sharlar orasidagi egat, miyacha, miya poyasi
  om('miya',deform(new THREE.SphereGeometry(.078,96,64),v=>{const n=1+.035*Math.sin(v.x*160)*Math.sin(v.y*140+v.z*60)*Math.sin(v.z*150);v.multiplyScalar(n);if(Math.abs(v.x)<.008&&v.y>-.02)v.y-=.012*(1-Math.abs(v.x)/.008);v.set(v.x*.9,v.y*.74,v.z*1.12)}),[0,1.712,.004]);
  om('miya',deform(new THREE.SphereGeometry(.034,48,24),v=>{v.multiplyScalar(1+.05*Math.sin(v.y*500))}),[0,1.655,-.05],[1.5,.75,1]);
  om('miya',new THREE.CylinderGeometry(.012,.009,.07,12),[0,1.61,-.02]);
  // qalqonsimon bez: kapalak shakli
  for(const s of[-1,1])om('qalqon',new THREE.SphereGeometry(.011,16,12),[.012*s,1.478,.032],[.8,1.7,.7]);om('qalqon',new THREE.CylinderGeometry(.005,.005,.02,8),[0,1.472,.036],[1,1,1]).rotation.z=Math.PI/2;
  // o'pka: medial tomoni yassi, pastki tomoni diafragma bo'yicha botiq; traxeya, bronxlar
  for(const s of[-1,1]){om('opka',deform(new THREE.SphereGeometry(.1,40,30),v=>{if(v.x*s<0)v.x*=.35;if(v.y<-.04)v.y=-.04+(v.y+.04)*.3;if(v.y>0){const t=v.y/.1;v.x*=1-.45*t*t;v.z*=1-.4*t*t}}),[.072*s,1.3,0],[.78,1.25,.82]);
    om('opka',tube([[0,1.39,.01],[.02*s,1.36,.008],[.05*s,1.33,.005]],.0065,16,8))}
  om('opka',new THREE.CylinderGeometry(.009,.009,.11,14,1,true),[0,1.445,.015]);
  // yurak: konus uchli shakl, qiyshaygan; aorta, kovak venalar, asosiy arteriyalar
  const hg=deform(new THREE.SphereGeometry(.045,40,30),v=>{if(v.y<0){const t=-v.y/.045;v.x*=1-.55*t;v.z*=1-.5*t;v.y*=1.35}else{v.x*=1.08}});
  const ht=om('yurak',hg,[.022,1.265,.04]);ht.rotation.set(.25,0,-.55);
  om('yurak',tube([[.01,1.3,.035],[.012,1.36,.03],[0,1.39,0],[-.01,1.37,-.04],[-.006,1.3,-.055],[-.004,1.1,-.055],[0,.93,-.045]],.0085,64),[0,0,0]);
  for(const s of[-1,1]){om('yurak',tube([[0,.93,-.045],[.04*s,.88,-.02],[.085*s,.8,0],[.09*s,.5,.005],[.095*s,.2,0],[.09*s,.06,.02]],.0055,48),[0,0,0]);
    om('yurak',tube([[.008*s,1.385,.01],[.022*s,1.47,.02],[.03*s,1.56,.02],[.04*s,1.62,.0]],.0045,24),[0,0,0]);
    om('yurak',tube([[.05*s,1.39,0],[.12*s,1.42,0]],.0045,8),[0,0,0]);
    om('yurak',tube([[0,0,0],[.02*s,-.15,.008],[.03*s,-.32,.01],[.032*s,-.5,.012],[.02*s,-.62,.006]],.0035,32),[0,0,0],null,B['arm'+s])}
  om('yurak',tube([[-.03,1.24,.04],[-.035,1.32,.02],[-.025,1.42,.015]],.007,16),[0,0,0]);
  // jigar: o'ngda katta, chapga ponasimon ingichkalashadi
  om('jigar',deform(new THREE.SphereGeometry(.1,48,32),v=>{v.set(v.x*1.25,v.y*.6,v.z*.75);const f=Math.min(1,Math.max(0,(v.x+.12)/.24));v.y*=1.25-.85*f;v.z*=1.1-.45*f;if(v.y<0)v.y*=.6}),[-.035,1.16,.03]);
  // oshqozon: J-shakl
  om('oshqozon',tube([[.02,1.2,.02],[.06,1.19,.035],[.09,1.155,.045],[.095,1.115,.045],[.075,1.085,.045],[.035,1.08,.04],[0,1.095,.035],[-.02,1.105,.03]],.026,48,14));
  om('oshqozon',tube([[0,1.29,-.03],[.01,1.24,0],[.02,1.2,.02]],.006,12));
  // buyraklar: loviya shakli, buyrak usti bezlari
  for(const s of[-1,1]){const k=om('buyrak',deform(new THREE.SphereGeometry(.03,32,24),v=>{v.set(v.x*.75,v.y*1.45,v.z*.6);if(v.x*s<0&&Math.abs(v.y)<.02)v.x*=.45}),[.062*s,1.055+(s<0?-.012:0),-.05]);k.rotation.z=-.2*s;
    om('buyrak',tube([[.052*s,1.04,-.045],[.045*s,.98,-.04],[.035*s,.9,-.02],[.02*s,.86,.02]],.0025,24),[0,0,0])}
  // ichaklar: ingichka ichak spirali + yo'g'on ichak ramkasi
  const sp=[];for(let i=0;i<=240;i++){const u=i/240*Math.PI*2;sp.push([.072*Math.sin(5*u)*Math.cos(u*.5),.99+.048*Math.sin(4*u+.6),.03+.022*Math.cos(7*u)])}
  om('ichak',tube(sp,.0095,600,8));
  om('ichak',tube([[-.07,.925,.03],[-.09,.96,.035],[-.095,1.03,.04],[-.085,1.075,.045],[-.03,1.065,.055],[.03,1.07,.055],[.085,1.085,.045],[.098,1.03,.04],[.095,.96,.035],[.07,.91,.03],[.03,.89,.02],[.005,.87,0]],.017,96,12));
  // skelet: S-umurtqa, qovurg'alar, to'sh, o'mrov, chanoq, son/boldir/yelka suyaklari
  const bone=(g,pos,par)=>{const m=om('skelet',g,pos,null,par,.55);return m};
  for(let i=0;i<33;i++){const y=.9+i*.02;const z=-.07+.012*Math.sin((y-.9)/.65*Math.PI*1.5);bone(new THREE.CylinderGeometry(.013-(i>24?.004:0),.014-(i>24?.004:0),.013,10),[0,y,z])}
  for(let i=0;i<12;i++){const y0=1.4-i*.022,rx=.1+.042*Math.sin((i+2)/14*Math.PI),rz=.075+.025*Math.sin((i+2)/14*Math.PI),end=i<7?.93:i<10?.8:.5;
    for(const s of[-1,1]){const pts=[];for(let j=0;j<=14;j++){const f=j/14*end*Math.PI;pts.push([s*rx*Math.sin(f),y0-.055*(f/Math.PI)+.01*Math.sin(f),-.07+rz*(1-Math.cos(f))])}
      bone(tube(pts,.0045,28,5),[0,0,0])}}
  bone(new THREE.BoxGeometry(.022,.15,.01),[0,1.31,.095]);
  for(const s of[-1,1])bone(tube([[.01*s,1.425,.085],[.08*s,1.44,.06],[.16*s,1.445,.0]],.006,16),[0,0,0]);
  bone(new THREE.TorusGeometry(.08,.018,12,40),[0,.94,0]).rotation.x=Math.PI/2.3;
  for(const s of[-1,1]){bone(new THREE.SphereGeometry(.05,20,14),[.08*s,.97,-.01],null).scale.set(.9,1.1,.5);
    bone(tube([[.075*s,.9,0],[.085*s,.7,.01],[.09*s,.48,.005]],.012,24),[0,0,0]);bone(tube([[.09*s,.45,.005],[.09*s,.25,0],[.09*s,.06,-.005]],.01,24),[0,0,0]);
    bone(new THREE.SphereGeometry(.022,14,10),[.09*s,.465,.03]);
    bone(tube([[0,-.02,0],[.01*s,-.2,0],[.015*s,-.31,0]],.008,16),[0,0,0],B['arm'+s]);bone(tube([[.015*s,-.32,0],[.012*s,-.48,.003],[.01*s,-.6,.004]],.006,16),[0,0,0],B['arm'+s])}
  // mushaklar: ikki boshli mushak (bitseps), son to'rt boshli mushagi, ko'krak mushagi chizig'i
  for(const s of[-1,1]){const m1=om('mushak',deform(new THREE.SphereGeometry(.03,24,16),v=>{v.y*=3.2}),[0,-.2,.022],null,B['arm'+s],.22);
    om('mushak',deform(new THREE.SphereGeometry(.05,24,16),v=>{v.y*=3.6;v.z*=.7}),[.09*s,.66,.03],null,null,.22);}
  // poydevor halqalari + skaner
  const rings=[];for(const [r1,o]of[[.38,.7],[.5,.35],[.62,.18]]){const m=new THREE.Mesh(new THREE.RingGeometry(r1,r1+.008,96),new THREE.MeshBasicMaterial({color:0x37e6ff,transparent:true,opacity:o,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));m.rotation.x=-Math.PI/2;sc.add(m);rings.push(m)}
  const scan=new THREE.Mesh(new THREE.RingGeometry(.0,.34,64),new THREE.MeshBasicMaterial({color:0x37e6ff,transparent:true,opacity:.08,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false}));scan.rotation.x=-Math.PI/2;sc.add(scan);
  const pg=new THREE.BufferGeometry();const N=400,pp=new Float32Array(N*3);for(let i=0;i<N;i++){const a=Math.random()*6.28,rr=.3+Math.random()*1.2;pp.set([Math.cos(a)*rr,Math.random()*2.2,Math.sin(a)*rr],i*3)}
  pg.setAttribute('position',new THREE.BufferAttribute(pp,3));const dust=new THREE.Points(pg,new THREE.PointsMaterial({color:0x8be9ff,size:.008,transparent:true,opacity:.6}));sc.add(dust);
  buildExtra({body,sc,tube,om,V3});B.L.skelet=organs.filter(m=>m.userData.k==='skelet');B.L.skelet.forEach(m=>m.visible=false);
  Object.assign(B,{r,sc,cam,ctl,holo,wire,organs,rings,scan,dust,skins,skinMat});setSkin(LS.g('nafis_skinmode','teri')==='teri');setTimeout(loadReal,60);
  const ray=new THREE.Raycaster(),mv=new THREE.Vector2();let down=null;
  r.domElement.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});
  r.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;const bb=r.domElement.getBoundingClientRect();
    mv.set((e.clientX-bb.left)/bb.width*2-1,-(e.clientY-bb.top)/bb.height*2+1);ray.setFromCamera(mv,cam);if(B.L&&B.L.bogim[0].visible){const j=ray.intersectObjects(B.jtHit)[0];if(j)return jointInfo(j.object.userData.n)}const h=ray.intersectObjects(B.organs.filter(m=>m.visible&&(!m.parent||m.parent.visible)))[0];if(h)sel(h.object.userData.k,partAt(h))});
  const fit=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;r.setSize(w,h,false);r.domElement.style.width=w+'px';r.domElement.style.height=h+'px';cam.aspect=w/h;cam.updateProjectionMatrix()};new ResizeObserver(fit).observe(host);fit()}
function bLoop(t){if(!B.on)return;B.raf=requestAnimationFrame(bLoop);B.ctl.update();const s=t/1000;
  B.rings.forEach((m,i)=>m.rotation.z+=.003*(i%2?-1:1));B.scan.position.y=.95+Math.sin(s*.9)*.85;B.scan.scale.setScalar(.75+.25*Math.cos(s*.9));B.dust.rotation.y+=.0008;
  B.organs.forEach(m=>{const on=B.sel===m.userData.k||(B.multi&&B.multi.has(m.userData.k));m.material.opacity=(B.sel||B.multi)?(on?.97:.1):m.userData.op;m.material.emissiveIntensity=on?1.6+.6*Math.sin(s*5):1});
  if(B.real3)for(const k of['hazm','sezgi']){const m=B.real3[k];if(m)m.material.opacity=((B.sel||B.multi)&&!(B.keepS&&k==='sezgi'))?.06:m.userData.op}
  if(B.cells&&B.cells.visible)cellsLoop(t/1000);
  extraLoop(s);B.r.render(B.sc,B.cam);
  if((t|0)%3===0){hudUpd();const W=B.r.domElement.clientWidth,H=B.r.domElement.clientHeight,v=new THREE.Vector3();if(B.ruler)rulerUpd(W,H);let h='';const seen={};
    B.organs.forEach(m=>{const k=m.userData.k;if(seen[k]||!m.visible)return;seen[k]=1;(m.userData.c?v.copy(m.userData.c):m.getWorldPosition(v)).project(B.cam);const x=(v.x+1)/2*W,y=(1-v.y)/2*H;const left=x<W/2;
      h+=`<div class="bl${B.sel===k?' on':''}${left?' l':''}" data-o="${k}" style="left:${x}px;top:${y}px;--c:#${ORG[k].c.toString(16).padStart(6,'0')}"><i></i><span>${E(ORG[k].n)}</span></div>`});$('bLbl').innerHTML=h}}
function sel(k,part){const o=ORG[k];if(!o)return;B.sel=k;if((k==='skelet'||k==='mushak')&&B.L&&B.L[k]&&B.L[k][0]&&!B.L[k][0].visible)layer(k,true);if(B.mode&&PANEL_MODES.includes(B.mode))setMode(null);B.multi=null;orgFocus(k);document.querySelectorAll('#bList button').forEach(b=>b.classList.toggle('on',b.dataset.o===k));
  const col='#'+o.c.toString(16).padStart(6,'0');
  $('bInfo').innerHTML=`<div class="aPanel bCard" style="--c:${col}"><div class="bCh"><i></i><div><b>${E(o.n)}</b><small>${E(o.s)}</small></div></div>
    <p>${E(o.t)}</p>${part?`<div class="aH">TANLANGAN QISM</div><p class="bPart">${E(part)}</p>`:''}${orgVit(k)}<div class="aH">FAKTLAR</div><ul>${o.f.map(x=>`<li>${E(x)}</li>`).join('')}</ul>
    ${o.m.length?`<div class="aH">ME'YORLAR (UMUMIY)</div><dl>${o.m.map(([a,b])=>`<dt>${E(a)}</dt><dd>${E(b)}</dd>`).join('')}</dl>`:''}
    <div class="aH">FOYDALI ODATLAR</div><div class="aTags">${o.tp.map(x=>`<span>${E(x)}</span>`).join('')}</div>
    <div class="bSym"><div class="aH">🩺 SHIKOYAT — QAYERINGIZ BEZOVTA?</div>
      <textarea id="bSymT" placeholder="Masalan: chap tizzam zinadan tushganda og'riydi, 3 kundan beri"></textarea>
      <div class="chips">${["Og'riyapti","Shishgan","Harakatda og'riydi","Uvishadi","Qizargan","Achishadi","Qichishadi","Bir haftadan beri"].map(x=>`<button data-sy="${E(x)}">${E(x)}</button>`).join('')}</div>
      <button class="bAsk" data-b="sym">🩺 Sabablari va nima qilish kerak</button></div>
    <button class="bAsk" data-b="askorg">✦ Jarvisdan batafsil so'rash</button></div>`;
  const tb=$('bInfo').querySelector('.bSym');if(tb)tb.addEventListener('click',e=>{const c=e.target.closest('[data-sy]');if(!c)return;e.stopPropagation();const t=$('bSymT');t.value=(t.value.trim()?t.value.trim()+', ':'')+c.dataset.sy.toLowerCase();t.focus()});
  B.part=part||''}
function lvl(){const L=LS.g('nafis_level',{aql:70,sog:70,kon:70,mol:60,erk:60});const avg=Math.round(LVL.reduce((a,[k])=>a+(+L[k]||0),0)/LVL.length);
  $('bLvl').innerHTML=LVL.map(([k,n])=>`<label class="bLv"><span>${n}<b>${L[k]}%</b></span><input type="range" min="0" max="100" value="${L[k]}" data-lv="${k}"><u><s style="width:${L[k]}%"></s></u></label>`).join('')+
    `<div class="bOver"><span>UMUMIY DARAJA</span><b>${avg}</b><small>${avg>=85?'Afsona yo\'lida':avg>=70?'Kuchli o\'sish':avg>=50?'Barqaror':'Boshlanish'}</small></div>`;
  $('bLvl').querySelectorAll('[data-lv]').forEach(i=>i.oninput=()=>{L[i.dataset.lv]=+i.value;LS.s('nafis_level',L);const lab=i.closest('.bLv');lab.querySelector('b').textContent=i.value+'%';lab.querySelector('s').style.width=i.value+'%';
    const a=Math.round(LVL.reduce((s,[k])=>s+(+L[k]||0),0)/LVL.length);$('bLvl').querySelector('.bOver b').textContent=a});}
function stat(k,v){const d=VIT.find(x=>x[0]===k);if(v==null||v===''||isNaN(v))return['—',''];if(v<d[3])return['past','lo'];if(v>d[4])return['yuqori','hi'];return['me\'yorda','ok']}
function spark(arr){if(arr.length<2)return'';const mn=Math.min(...arr),mx=Math.max(...arr),w=90,h=24;const p=arr.map((v,i)=>`${(i/(arr.length-1)*w).toFixed(1)},${(h-2-(mx===mn?.5:(v-mn)/(mx-mn))*(h-4)).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><polyline points="${p}" fill="none" stroke="var(--c)" stroke-width="1.6"/></svg>`}
function vit(){const H=LS.g('nafis_vitals',[]);const last={};H.forEach(r=>Object.assign(last,r.v));
  const show=VIT.filter(v=>!['vazn','boy'].includes(v[0]));let bmi='';if(last.vazn&&last.boy){const b=last.vazn/Math.pow(last.boy/100,2);bmi=b.toFixed(1)}
  $('bVit').innerHTML=`<div class="vSec" style="grid-column:1/-1">HAYOTIY KO'RSATKICHLAR <small>${H.length?'oxirgi: '+new Date(H[H.length-1].at).toLocaleString('uz'):'hali kiritilmagan — “＋ Ko\'rsatkich kiritish”'}</small></div>`+
   show.map(([k,n,u,,,ic])=>{const v=last[k];const [st,cl]=stat(k,v);const series=H.map(r=>r.v[k]).filter(x=>x!=null&&!isNaN(x)).slice(-14);
     return `<div class="bV ${cl}" style="--c:${cl==='ok'?'#46f0a6':cl==='hi'?'#ff5d73':cl==='lo'?'#ffb547':'#5ee1ff'}"><span><i>${ic}</i>${E(n)}</span><b>${v!=null&&v!==''?E(v):'—'}<small> ${E(u)}</small></b><em>${st}</em>${spark(series)}</div>`}).join('')+
   `<div class="bV ${bmi?(bmi<18.5?'lo':bmi>24.9?'hi':'ok'):''}" style="--c:${bmi?(bmi<18.5?'#ffb547':bmi>24.9?'#ff5d73':'#46f0a6'):'#5ee1ff'}"><span><i>⚖</i>TVI (BMI)</span><b>${bmi||'—'}</b><em>${bmi?(bmi<18.5?'past':bmi>24.9?'yuqori':'me\'yorda'):'vazn+bo\'y kiriting'}</em></div>`}
function form(){const m=$('bModal');const H=LS.g('nafis_vitals',[]);const last={};H.forEach(r=>Object.assign(last,r.v));m.hidden=false;
  m.innerHTML=`<div class="bForm aPanel"><div class="aH">BUGUNGI KO'RSATKICHLAR <span>(bilganingizni kiriting)</span></div><div class="bFg">${VIT.map(([k,n,u])=>`<label><span>${E(n)} <small>${E(u)}</small></span><input type="number" step="any" data-v="${k}" value="${last[k]!=null&&['vazn','boy'].includes(k)?last[k]:''}"></label>`).join('')}</div>
   <div class="bFb"><button data-b="save" class="pri">Saqlash</button><button data-b="cancel">Bekor</button>${H.length?'<button data-b="clear">Tarixni tozalash</button>':''}</div></div>`}
function bAct(a,btn){
  if(a==='x')return bodyClose();
  if(a.startsWith('m:'))return modeAct(a.slice(2),btn);
  if(a.startsWith('p:'))return panelAct(a.slice(2),btn);
  if(a==='spin'){B.ctl.autoRotate=!B.ctl.autoRotate;btn.classList.toggle('on',B.ctl.autoRotate);return}
  if(a==='xray'){const on=btn.classList.toggle('on');
    if(B.realG){B.xray=on;setSkin(!on);B.holo.uniforms.c.value.set(on?0xcfdde8:0x37e6ff);B.holo.uniforms.k.value=on?.8:1;layer('skelet',on);const s=B.real3.skelet;if(s){s.material.opacity=on?.28:.95;s.material.depthWrite=!on;s.userData.op=s.material.opacity}return}
    B.holo.uniforms.k.value=on?.35:1;B.wire.opacity=on?.02:.055;return}
  if(a==='add')return form();
  if(a==='cancel'){$('bModal').hidden=true;return}
  if(a==='clear'){if(confirm("Barcha kiritilgan ko'rsatkichlar tarixi o'chirilsinmi?")){LS.s('nafis_vitals',[]);$('bModal').hidden=true;vit()}return}
  if(a==='save'){const v={};$('bModal').querySelectorAll('[data-v]').forEach(i=>{if(i.value!=='')v[i.dataset.v]=+i.value});if(Object.keys(v).length){const H=LS.g('nafis_vitals',[]);H.push({at:Date.now(),v});LS.s('nafis_vitals',H.slice(-120))}$('bModal').hidden=true;vit();return}
  if(a==='askcell'){bodyClose();askJ("Qon tarkibini sodda tushuntir: eritrotsit, leykotsit turlari, trombotsit, gemoglobin va plazma vazifalari, umumiy qon tahlilida nimalarga qaraladi. Tashxis qo'yma, tibbiy maslahat emasligini eslat.");return}
  if(a==='sym'&&B.sel){const o=ORG[B.sel];const t=($('bSymT')&&$('bSymT').value||'').trim();if(!t){const x=$('bSymT');x&&x.focus();return}
    bodyClose();askJ(`Shikoyatim: "${t}". Joyi: ${o.n} (${o.s})${B.part?', '+B.part:''}. Tibbiy ma'lumotnoma sifatida javob ber, tashxis qo'yma: 1) eng ko'p uchraydigan ehtimoliy sabablar (3–6 ta; har biriga qaysi belgilar ishora qilishini bir gapda); 2) XAVFLI BELGILAR — qachon darhol 103 (tez yordam) ga qo'ng'iroq qilish yoki shu kuni shifokorga borish kerak; 3) qaysi mutaxassisga borish (masalan travmatolog, revmatolog, nevrolog, terapevt) va odatda qanday tekshiruvlar buyuriladi; 4) uyda xavfsiz yengillatish choralari (dori nomi va dozasiz). Qisqa, aniq, sarlavhali, o'zbek lotinida. Oxirida: bu tashxis emas, shifokorga murojaat qiling.`);return}
  if(a==='askorg'&&B.sel){const o=ORG[B.sel];bodyClose();askJ(`${o.n} (${o.s}) haqida sodda va aniq tushuntir: tuzilishi, vazifasi, eng ko'p uchraydigan muammolar va ularning oldini olish. Oxirida tibbiy maslahat emasligini eslat.`);return}
  if(a==='ai'){const H=LS.g('nafis_vitals',[]);const last={};H.forEach(r=>Object.assign(last,r.v));const L=LS.g('nafis_level',{});
    bodyClose();askJ(`Mening ko'rsatkichlarim: ${VIT.filter(v=>last[v[0]]!=null).map(v=>`${v[1]} ${last[v[0]]} ${v[2]}`).join(', ')||"hali kiritilmagan"}. Hayot darajalarim: ${LVL.map(([k,n])=>n+' '+(L[k]??'?')+'%').join(', ')}. Umumiy me'yorlar bilan solishtirib, qisqa jadval va 5 ta amaliy tavsiya ber. Tashxis qo'yma, tibbiy maslahat emasligini eslat.`)}}
function bodyOpen(o){o=o||{};const fresh=!$('nfB');bodyBuild();if(fresh){const si=LS.g('nafis_style',0);if(si&&STY[si]){B.holo.uniforms.c.value.set(STY[si][2]);B.holo.uniforms.pat.value=STY[si][3];B.wire.color.set(STY[si][2])}}$('nfB').classList.add('on');B.on=true;cancelAnimationFrame(B.raf);B.raf=requestAnimationFrame(bLoop);
  window.dispatchEvent(new Event('resize'));if(o.organ){const k=Object.keys(ORG).find(k=>k===o.organ||ORG[k].n.toLowerCase().startsWith(String(o.organ).toLowerCase().slice(0,4)));if(k)sel(k)}else if(!B.sel)sel('yurak')}
function bodyClose(){B.on=false;clearInterval(B.play);cancelAnimationFrame(B.raf);const el=$('nfB');if(el)el.classList.remove('on')}

/* ---------- 1b. Qatlamlar, yo'llar, HUD, suv, kiyim, ma'lumot oqimi ---------- */
const MODES=[['teri','🧍 Teri',1],['skelet','🦴 Skelet',1],['mushak','💪 Mushak',1],['nerv','⚡ Nerv',1],['tomir','🩸 Qon tomir',1],['bogim','◉ Bo\'g\'imlar',1],['hud','▦ HUD',1],['nafas','🌬 Nafas yo\'li'],['hazm','🍽 Hazm yo\'li'],['suv','💧 Suv'],['kiyim','👕 Kiyim'],['oqim','🔐 Ma\'lumot oqimi'],['gormon','⚗ Gormonlar'],['koz','👁 Ko\'z'],['umurtqa','🦴 Umurtqa–a\'zo'],['raqam','🔢 Tana raqamlari'],['anat','🫀 Anatomiya',1],['qon','🔴 Qon hujayralari'],['emo','🧠 Emotsiya'],['boy','📏 Bo\'y',1],['umumiy','⤢ Umumiy',1]];
const PANEL_MODES=['nafas','hazm','suv','kiyim','oqim','bogim','qon','emo','gormon','koz','umurtqa','raqam'];
const PATH={nafas:{t:"NAFAS YO'LI",c:'#6fd3ff',org:'opka',s:[
  ["Burun bo'shlig'i","Havo isitiladi va namlanadi; tukchalar va shilliq chang, gulchang va mikroblarni ushlab qoladi.",[0,1.69,.09]],
  ["Halqum","Burun va og'izdan kelgan havo hamda ovqat uchun umumiy yo'l.",[0,1.63,.01]],
  ["Hiqildoq","Ovoz paylari shu yerda; yutganda nafas yo'lini yopib himoya qiladi.",[0,1.5,.03]],
  ["Traxeya","C-shaklli tog'ay halqalar ochiq tutadigan naycha — havoni o'pkaga olib boradi.",[0,1.43,.015]],
  ["Bronxlar","Traxeya o'ng va chap asosiy bronxlarga bo'linadi.",[.03,1.37,.008]],
  ["Bronxiolalar","Minglab ingichka tarmoqlar havoni chuqurga yetkazadi.",[.075,1.3,0]],
  ["Alveolalar","Mayda havo pufakchalari: kislorod qonga o'tadi, karbonat angidrid chiqariladi.",[.09,1.24,.01]]]},
 hazm:{t:"HAZM YO'LI",c:'#ffb547',org:'oshqozon',s:[
  ["Og'iz","Ovqat chaynaladi, so'lak fermentlari uglevodlarni parchalashni boshlaydi.",[0,1.62,.08]],
  ["Qizilo'ngach","Mushak to'lqinlari ovqatni oshqozonga suradi (≈ 25 sm).",[0,1.4,-.035]],
  ["Oshqozon","Kislota va fermentlar oqsillarni parchalaydi; ovqat 2–4 soat turadi.",[.085,1.13,.045]],
  ["Jigar va o't pufagi","O't yog'larni maydalaydi; jigar so'rilgan moddalarni qayta ishlaydi.",[-.05,1.15,.06]],
  ["Ingichka ichak","Ozuqa moddalarning asosiy qismi shu yerda qonga so'riladi (≈ 6–7 m).",[0,.99,.045]],
  ["Yo'g'on ichak","Suv va tuzlar so'riladi; mikroflora ayrim vitaminlarni hosil qiladi.",[-.09,1.03,.04]],
  ["To'g'ri ichak","Hazm bo'lmagan qoldiqlar tanadan chiqariladi.",[0,.88,0]]]}};
const LOBES=[['Peshona bo\'lagi','#2fe0c8',"Rejalashtirish, qaror, iroda, nutq (Broka sohasi), harakatni boshqarish"],['Tepa bo\'lagi','#a98bff',"Teginish, og'riq, harorat sezgisi; fazoda mo'ljal olish"],
  ['Chakka bo\'lagi','#7be36a',"Eshitish, nutqni tushunish, xotira (gippokamp)"],['Ensa bo\'lagi','#ffb547',"Ko'rish ma'lumotlarini qayta ishlash"],['Miyacha','#ff7ad9',"Muvozanat, harakat aniqligi, koordinatsiya"]];
const JOINTS={"Bo'yin":"Umurtqaning eng harakatchan qismi; uzoq telefonga egilish bosimni bir necha barobar oshiradi.","Yelka":"Eng keng harakat diapazoniga ega shar-chuqurcha bo'g'im.",
  "Tirsak":"G'altaksimon bo'g'im: bukish-yozish va bilakni burash.","Bilak (kaft usti)":"8 ta mayda suyakdan iborat; uzoq yozishda dam berib turing.","Son-chanoq":"Tananing og'irligini ko'taruvchi chuqur shar-chuqurcha bo'g'im.",
  "Tizza":"Eng katta bo'g'im; menisklar zarbni yumshatadi. Ortiqcha vazn yukni oshiradi.","To'piq":"Yurishda tana og'irligidan bir necha barobar ko'p yuk tushadi.","Bel (L4–L5)":"Eng ko'p yuk tushadigan umurtqalar; og'ir narsani tizzani bukib ko'taring."};
const STY=[['holo','Gologramma','#37e6ff',0],['zen','Zen oq','#f3efe6',1],['urban','Urban tech','#9b7bff',3],['klassik','Klassik kostyum','#7aa2c8',3],['sport','Sport','#46f0a6',2],['tun','Tun oqimi','#ff4fd8',2],['oltin','Oltin','#ffc857',1]];
const WATER=[['🧠','Miya',"Diqqat, xotira va hushyorlik uchun zarur"],['❤','Yurak',"Qon hajmini saqlaydi, yurakka yuk kamayadi"],['🫁',"O'pka","Nafas yo'llari shilliq qavatini nam tutadi"],['🫘','Buyrak',"Chiqindilarni filtrlaydi, tosh xavfini kamaytiradi"],
  ['🍽','Hazm',"Ovqatni parchalash va ich qotishining oldini olish"],['✋','Teri',"Elastiklik va namlik"],['🦴',"Bo'g'imlar","Bo'g'im suyuqligi va tog'aylarni moylaydi"],['🌡','Harorat',"Terlash orqali tanani sovutadi"]];
let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;

function buildExtra({body,sc,tube,om,V3}){B.L={nerv:[],tomir:[],bogim:[]};const reg=(l,o)=>{o.visible=false;B.L[l].push(o);return o};
  const v3=a=>V3(...a);
  // miya bo'laklari — vertex ranglar
  // bronx daraxti (o'pka ichida)
  const br=(a,d,len,r,dep)=>{const b=a.clone().addScaledVector(d,len);om('opka',new THREE.TubeGeometry(new THREE.LineCurve3(a,b),1,r,5,false),[0,0,0],null,null,.75);if(dep<=0)return;
    for(const s of[-1,1]){const ax=new THREE.Vector3(rnd()-.5,rnd()-.5,rnd()-.5).normalize();br(b,d.clone().applyAxisAngle(ax,.55*s+(rnd()-.5)*.3).normalize(),len*.74,r*.7,dep-1)}};
  for(const s of[-1,1])br(V3(.05*s,1.33,.005),V3(.45*s,-1,(rnd()-.5)*.3).normalize(),.045,.0042,4);
  // qizilo'ngach
  om('oshqozon',tube([[0,1.6,.055],[0,1.56,-.005],[0,1.46,-.03],[0,1.33,-.04],[.008,1.25,-.015],[.02,1.2,.02]],.0062,40));
  // --- nerv tizimi ---
  const nm=new THREE.MeshBasicMaterial({color:0xffc857,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false});B.curves=[];
  const nerve=(pts,r,par)=>{const c=new THREE.CatmullRomCurve3(pts.map(v3));reg('nerv',new THREE.Mesh(new THREE.TubeGeometry(c,Math.max(8,pts.length*8),r,5,false),nm));par.add(B.L.nerv[B.L.nerv.length-1]);B.curves.push({c,par});return c};
  const fork=(c,par,n,len)=>{for(let i=0;i<n;i++){const p=c.getPoint(.1+.8*rnd());const d=new THREE.Vector3(rnd()-.5,rnd()-.5,(rnd()-.5)*.6).normalize();
    const m=p.clone().addScaledVector(d,len*.5).add(V3((rnd()-.5)*.01,(rnd()-.5)*.01,0));nerve([p.toArray(),m.toArray(),p.clone().addScaledVector(d,len).toArray()],.0009,par)}};
  const sp=nerve([[0,1.6,-.03],[0,1.5,-.056],[0,1.3,-.072],[0,1.1,-.066],[0,.93,-.06]],.004,body);fork(sp,body,10,.05);
  for(const s of[-1,1]){const arm=B['arm'+s];
    nerve([[0,1.42,-.06],[.1*s,1.445,-.03],[.188*s,1.43,-.005]],.0028,body);
    const a=nerve([[0,0,-.01],[.004*s,-.15,.012],[.006*s,-.31,.015],[.004*s,-.45,.01],[0,-.6,.006],[0,-.66,.006]],.0022,arm);fork(a,arm,8,.04);
    for(let f=0;f<4;f++)nerve([[0,-.66,.006],[(-.018+f*.012)*s,-.71,.004],[(-.018+f*.012)*s,-.76,.004]],.001,arm);
    const l=nerve([[0,.93,-.06],[.05*s,.88,-.04],[.08*s,.75,-.02],[.09*s,.47,-.01],[.09*s,.25,-.02],[.09*s,.06,0],[.09*s,.02,.08]],.003,body);fork(l,body,12,.05);
    for(let i=0;i<9;i++){const y=1.39-i*.026,rx=.1+.03*Math.sin((i+2)/12*Math.PI),pts=[];for(let j=0;j<=10;j++){const f=j/10*.85*Math.PI;pts.push([s*rx*Math.sin(f),y-.05*(f/Math.PI),-.068+.07*(1-Math.cos(f))])}nerve(pts,.0009,body)}}
  { // miyadagi neyron tarmoq
    const P=[];for(let i=0;i<140;i++){const u=rnd()*6.28,w=Math.acos(2*rnd()-1),r=.07*Math.cbrt(rnd());P.push(V3(r*Math.sin(w)*Math.cos(u)*.9,1.712+r*Math.cos(w)*.74,r*Math.sin(w)*Math.sin(u)*1.12))}
    const seg=[];P.forEach((p,i)=>{P.map((q,j)=>[p.distanceTo(q),j]).sort((a,b)=>a[0]-b[0]).slice(1,4).forEach(([,j])=>{if(j>i)seg.push(p,P[j])})});
    const g=new THREE.BufferGeometry().setFromPoints(seg);body.add(reg('nerv',new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xffd98a,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false}))))}
  const NP=220;B.sig=[...Array(NP)].map(()=>({ci:Math.floor(rnd()*B.curves.length),t:rnd(),sp:.15+rnd()*.35}));
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(NP*3),3));
  B.sigPts=reg('nerv',new THREE.Points(sg,new THREE.PointsMaterial({color:0xfff1c1,size:.011,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false})));sc.add(B.sigPts);
  // --- venalar + kapillyarlar ---
  const vm=new THREE.MeshBasicMaterial({color:0x4d7dff,transparent:true,opacity:.85,depthWrite:false}),am=new THREE.MeshBasicMaterial({color:0xff4d6d,transparent:true,opacity:.75,depthWrite:false});
  const vt=(pts,r,par,m)=>{const c=new THREE.CatmullRomCurve3(pts.map(v3));const o=reg('tomir',new THREE.Mesh(new THREE.TubeGeometry(c,pts.length*8,r,5,false),m||vm));par.add(o);return c};
  const cap=(c,par,n,len,m)=>{for(let i=0;i<n;i++){const p=c.getPoint(rnd());let q=p.clone(),d=new THREE.Vector3(rnd()-.5,rnd()-.5,(rnd()-.5)*.5).normalize();const pts=[q.toArray()];
    for(let k=0;k<3;k++){d.applyAxisAngle(V3(0,0,1),(rnd()-.5)*.9);q=q.clone().addScaledVector(d,len/3);pts.push(q.toArray())}vt(pts,.0007,par,m)}};
  for(const s of[-1,1]){const arm=B['arm'+s];
    const lv=vt([[.012*s-.0*s,.93,-.035],[.055*s,.88,-.01],[.075*s,.8,.012],[.078*s,.5,.016],[.082*s,.2,.012],[.08*s,.06,.03]],.0055,body);cap(lv,body,16,.06);
    const la=new THREE.CatmullRomCurve3([[.04*s,.88,-.02],[.085*s,.8,0],[.09*s,.5,.005],[.095*s,.2,0]].map(v3));cap(la,body,16,.06,am);
    const av=vt([[0,-.02,-.012],[.012*s,-.2,-.012],[.02*s,-.4,-.01],[.012*s,-.62,-.004]],.0032,arm);cap(av,arm,12,.05);
    cap(new THREE.CatmullRomCurve3([[0,0,0],[.02*s,-.15,.008],[.03*s,-.32,.01],[.032*s,-.5,.012]].map(v3)),arm,12,.05,am);
    vt([[.026*s,1.6,.012],[.03*s,1.5,.006],[.024*s,1.42,0],[-.02,1.4,.01]],.0045,body)}
  vt([[-.02,1.4,.01],[-.028,1.3,.025],[-.03,1.24,.04]],.007,body);vt([[-.03,1.22,.03],[-.022,1.1,-.035],[-.012,.93,-.035]],.0075,body);
  // --- bo'g'imlar ---
  B.jtHit=[];const jm=new THREE.MeshBasicMaterial({color:0x8be9ff,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false}),hm=new THREE.MeshBasicMaterial({color:0x37e6ff,transparent:true,opacity:.22,blending:THREE.AdditiveBlending,depthWrite:false});
  const jt=(n,pos,par)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.014,14,10),jm);m.position.set(...pos);m.userData.n=n;const h=new THREE.Mesh(new THREE.SphereGeometry(.032,14,10),hm);h.userData.n=n;m.add(h);par.add(reg('bogim',m));B.jtHit.push(m,h)};
  jt("Bo'yin",[0,1.5,-.045],body);jt("Bel (L4–L5)",[0,.98,-.07],body);
  for(const s of[-1,1]){const arm=B['arm'+s];jt('Yelka',[0,-.01,0],arm);jt('Tirsak',[0,-.31,0],arm);jt('Bilak (kaft usti)',[0,-.6,.004],arm);
    jt('Son-chanoq',[.08*s,.9,0],body);jt('Tizza',[.09*s,.465,.03],body);jt("To'piq",[.09*s,.06,0],body)}
  // --- marker, havo zarralari ---
  B.mark=new THREE.Mesh(new THREE.SphereGeometry(.016,16,12),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  B.mark.add(new THREE.Mesh(new THREE.SphereGeometry(.026,16,12),new THREE.MeshBasicMaterial({color:0x8be9ff,transparent:true,opacity:.25,blending:THREE.AdditiveBlending,depthWrite:false})));B.mark.visible=false;body.add(B.mark);
  B.air=new THREE.CatmullRomCurve3([[0,1.69,.1],[0,1.665,.05],[0,1.63,.01],[0,1.56,.025],[0,1.5,.03],[0,1.43,.015],[.03,1.37,.008],[.06,1.33,.004],[.08,1.29,0],[.09,1.24,.01]].map(v3));
  B.food=new THREE.CatmullRomCurve3([[0,1.62,.08],[0,1.59,.04],[0,1.53,-.015],[0,1.42,-.035],[.008,1.27,-.02],[.04,1.19,.03],[.085,1.14,.045],[.075,1.085,.045],[0,1.1,.035],[-.03,1.05,.04],[.03,1.0,.05],[-.04,.97,.04],[-.09,.96,.035],[-.092,1.06,.04],[.0,1.07,.055],[.095,1.04,.04],[.07,.91,.03],[0,.87,0]].map(v3));
  const ag=new THREE.BufferGeometry();ag.setAttribute('position',new THREE.BufferAttribute(new Float32Array(60*3),3));B.flowPts=new THREE.Points(ag,new THREE.PointsMaterial({color:0xffffff,size:.014,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false}));B.flowPts.visible=false;body.add(B.flowPts);
  // miya bo'laklari ranglari
  const bm=B.organs0=body.children.find(o=>o.userData&&o.userData.k==='miya');
  if(bm){const g=bm.geometry,p=g.attributes.position,col=new Float32Array(p.count*3),cc=new THREE.Color();
    for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);const L=z>.035?0:z<-.045?3:(y<-.005&&Math.abs(x)>.045)?2:1;cc.set(LOBES[L][1]);col.set([cc.r,cc.g,cc.b],i*3)}
    g.setAttribute('color',new THREE.BufferAttribute(col,3));bm.material.vertexColors=true;bm.material.color.set(0xffffff);bm.material.emissive.set(0x221122);bm.material.needsUpdate=true}
  const cb=body.children.filter(o=>o.userData&&o.userData.k==='miya')[1];if(cb){cb.material.color.set(LOBES[4][1]);cb.material.emissive.set(0x331133)}}

const _tmp=new THREE.Vector3();
function extraLoop(s){B.holo.uniforms.t.value=s;
  if(B.sigPts&&B.sigPts.visible){const a=B.sigPts.geometry.attributes.position;B.sig.forEach((q,i)=>{q.t+=q.sp*.012;if(q.t>1){q.t=0;q.ci=Math.floor(Math.random()*B.curves.length)}const C=B.curves[q.ci];C.c.getPoint(q.t,_tmp);C.par.localToWorld(_tmp);a.setXYZ(i,_tmp.x,_tmp.y,_tmp.z)});a.needsUpdate=true}
  if(B.flowPts.visible&&B.flowC){const a=B.flowPts.geometry.attributes.position;for(let i=0;i<60;i++){const u=((s*.12+i/60)%1);B.flowC.getPoint(u,_tmp);a.setXYZ(i,_tmp.x,_tmp.y,_tmp.z)}a.needsUpdate=true}
  if(B.mark.visible){const k=1+.25*Math.sin(s*6);B.mark.scale.setScalar(k)}
  if(B.L&&B.L.bogim[0].visible)B.L.bogim.forEach((m,i)=>m.children[0].scale.setScalar(1+.3*Math.sin(s*3+i)));
  if(B.focus){B.ctl.target.lerp(B.focus,.06);if(B.ctl.target.distanceTo(B.focus)<.002)B.focus=null}
  if(B.hudOn)hudWave(s)}

// ---- REAL ANATOMIYA: BodyParts3D 4.0 (© DBCLS, CC BY 4.0) ----
const RB={teri:[0xe9b496,.5],miya:[0xf2a7c3,.95],qalqon:[0x9d8cff,.95],opka:[0xf08a8a,.6],yurak:[0xd9363e,.95],jigar:[0x8e3b22,.95],oshqozon:[0xe8a06a,.95],buyrak:[0xa8432a,.95],ichak:[0xf2a385,.9],
  skelet:[0xeee6d2,.95],mushak:[0xb8443c,.6],mushakT:[0xb8443c,.6],nerv:[0xffd54a,.95],arter:[0xe23040,.95],vena:[0x3d6fe0,.95],hazm:[0xe8b08a,.85],sezgi:[0xf4f4f4,.9],boshqa:[0xd8c8b8,.6]};
function rBucket(p){const n=p.name.toLowerCase(),s=p.system;
  if(s==='integumentary')return/pubic/.test(n)?'boshqa':'teri';if(s==='skeletal')return'skelet';if(s==='muscular'){const b=p.bounds,cx=(b[0][0]+b[1][0])/2,cy=(b[0][1]+b[1][1])/2,cz=(b[0][2]+b[1][2])/2;return(!/diaphragm/.test(n)&&Math.abs(cx)<.17&&cy>.88&&cy<1.5&&cz>-.02)?'mushakT':'mushak'}if(s==='cardiac')return p.bounds[0][1]>1.5?'miya':'yurak';
  if(s==='respiratory')return'opka';if(s==='urinary')return'buyrak';if(s==='endocrine')return'qalqon';
  if(s==='digestive'){if(/mesent|mesocol|mesoappend|omentum|periton/.test(n))return'hazm';if(/liver|hepat|gall|biliar|bile|cystic/.test(n))return'jigar';if(/stomach|esophag|oesophag/.test(n))return'oshqozon';if(/intestin|colon|ileum|jejun|duoden|cecum|caecum|rectum|append|anal|sigmoid|taenia|ileocecal/.test(n))return'ichak';return'hazm'}
  if(s==='nervous')return p.bounds[0][1]>1.5?'miya':'nerv';if(s==='arterial')return'arter';if(s==='venous')return'vena';if(s==='sensory')return'sezgi';return'boshqa'}
async function loadReal(){if(B.realG)return;try{$('bScan').textContent='REAL MODEL…';
  const A=await(await fetch('models/body/atlas.json')).json();const bins=await Promise.all(A.chunks.map((c,i)=>fetch('models/body/body-'+i+'.bin').then(r=>r.arrayBuffer())));
  const G={};for(const p of A.parts){const k=rBucket(p);(G[k]=G[k]||[]).push(p)}
  const g=new THREE.Group();g.name='real';const mk={};
  for(const [k,ps] of Object.entries(G)){let nv=0,ni=0;ps.forEach(p=>{nv+=p.vertexCount;ni+=p.indexCount});
    const pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),vc=new Float32Array(nv*3),idx=new Uint32Array(ni),rng=[];let vo=0,io=0;const base=new THREE.Color((RB[k]||RB.boshqa)[0]),tc=new THREE.Color();
    let big=ps[0];for(const p of ps){if(p.vertexCount>big.vertexCount)big=p;const b=bins[p.chunk];const pcv=pc(k,p.name);tc.copy(pcv==null?base:new THREE.Color(pcv));for(let i=0;i<p.vertexCount;i++){vc[(vo+i)*3]=tc.r;vc[(vo+i)*3+1]=tc.g;vc[(vo+i)*3+2]=tc.b}pos.set(new Float32Array(b,p.positions,p.vertexCount*3),vo*3);const q=new Int16Array(b,p.normals,p.vertexCount*3);for(let i=0;i<q.length;i++)nor[vo*3+i]=q[i]/32767;
      const ix=new Uint32Array(b,p.indices,p.indexCount);for(let i=0;i<ix.length;i++)idx[io+i]=ix[i]+vo;rng.push([io/3,p.name]);vo+=p.vertexCount;io+=p.indexCount}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));geo.setAttribute('color',new THREE.BufferAttribute(vc,3));geo.setIndex(new THREE.BufferAttribute(idx,1));geo.computeBoundingBox();geo.computeBoundingSphere();
    const [col,op]=RB[k]||RB.boshqa;const c=new THREE.Color(col);
    const m=new THREE.Mesh(geo,k==='teri'?B.skinMat:new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,emissive:c.clone().multiplyScalar(.12),roughness:k==='skelet'?.7:.45,metalness:0,transparent:true,opacity:op,depthWrite:op>.9,side:/^(opka|mushak)/.test(k)?THREE.DoubleSide:THREE.FrontSide}));
    m.userData={k:k==='mushakT'?'mushak':k,op,rng,r:Math.hypot(big.bounds[1][0]-big.bounds[0][0],big.bounds[1][1]-big.bounds[0][1],big.bounds[1][2]-big.bounds[0][2])/2,c:new THREE.Vector3((big.bounds[0][0]+big.bounds[1][0])/2,(big.bounds[0][1]+big.bounds[1][1])/2,(big.bounds[0][2]+big.bounds[1][2])/2),real:1};if(k==='skelet'||k==='mushak'||k==='mushakT')m.userData.c=new THREE.Vector3(...ORG[m.userData.k].p);m.renderOrder=k==='teri'?10:/^mushak/.test(k)?5:0;g.add(m);mk[k]=m}
  B.sc.add(g);B.realG=g;B.real3=mk;
  // eski protsedurali tanani yashirish
  B.skins.forEach(m=>m.visible=false);B.organs.forEach(m=>m.visible=false);
  B.skins=[mk.teri].filter(Boolean);B.organs=[...synth(g),...Object.keys(ORG).filter(k=>mk[k]).map(k=>mk[k]),mk.mushakT].filter(Boolean);
  B.L.skelet=[mk.skelet];B.L.mushak=[mk.mushak,mk.mushakT].filter(Boolean);B.L.nerv=[mk.nerv];B.L.tomir=[mk.arter,mk.vena];if(mk.boshqa)mk.boshqa.visible=false;
  ['skelet','mushak','nerv','tomir'].forEach(k=>layer(k,false));setSkin(B.real!==false);
  $('bScan').textContent='REAL · '+(A.triangles/1e6).toFixed(1)+'M';}catch(e){console.warn('real model',e);$('bScan').textContent='FAOL'}}
// BodyParts3D'da o'pka to'qimasi va qalqonsimon bez yo'q: bronx daraxti va hiqildoq o'lchamlari bo'yicha qo'shiladi
function synth(g){const out=[];const mat=(c,op)=>new THREE.MeshStandardMaterial({color:c,emissive:new THREE.Color(c).multiplyScalar(.12),roughness:.6,transparent:true,opacity:op,depthWrite:false,side:THREE.DoubleSide});
  const add=(k,geo,pos,scl,op,col)=>{const m=new THREE.Mesh(geo,mat(col,op));m.position.set(...pos);m.scale.set(...scl);m.userData={k,op,c:new THREE.Vector3(...pos),real:1};m.renderOrder=4;g.add(m);out.push(m);return m};
  for(const s of[-1,1]){const geo=new THREE.SphereGeometry(1,56,40),a=geo.attributes.position,v=new THREE.Vector3();
    for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i);if(v.x*s<0)v.x*=.32;if(v.y<-.5)v.y=-.5+(v.y+.5)*.3;if(v.y>0){const q=v.y;v.x*=1-.55*q*q;v.z*=1-.45*q*q}if(s>0&&v.x<0&&v.y<.15&&v.z>-.1)v.x*=.4;a.setXYZ(i,v.x,v.y,v.z)}geo.computeVertexNormals();
    add('opka',geo,[s*.066,1.318,-.004],[.06,.14,.088],.42,0xf29a9a)}
  for(const s of[-1,1])add('qalqon',new THREE.SphereGeometry(1,24,16),[s*.0165,1.452,.012],[.011,.022,.009],.95,0xb07ad8);
  add('qalqon',new THREE.CylinderGeometry(1,1,1,12),[0,1.447,.016],[.006,.008,.004],.95,0xb07ad8).rotation.z=Math.PI/2;
  return out}
// ---- ATLAS 2: anatomiya rejimi, a'zo ko'rsatkichlari, qon hujayralari, emotsiya xaritasi, bo'y o'lchagich ----
function pc(k,n){n=n.toLowerCase();
  if(k==='ichak')return/colon|rectum|cecum|caecum|taenia|sigmoid|append|anal/.test(n)?0xa9503c:0xeea0a0;
  if(k==='jigar')return/gall|cystic|bile|biliar/.test(n)?0x6f9a3c:/vein|arter/.test(n)?null:0x7a2a1c;
  if(k==='miya')return/cerebell/.test(n)?0xd98aa5:/white matter|corpus callosum/.test(n)?0xf3d2d8:/ventricle|aqueduct/.test(n)?0x7fc8ff:null;
  if(k==='skelet')return/tooth|incisor|molar|canine|premolar/.test(n)?0xfffcf2:/cartilage|menisc|disc|disk/.test(n)?0x9fc7dc:/gingiva/.test(n)?0xd47a80:null;
  if(k==='mushak'||k==='mushakT')return/tendon|aponeuro|fascia|retinac|ligament/.test(n)?0xe8e0d0:null;
  if(k==='yurak')return/valve|cusp|chorda/.test(n)?0xf0d8c8:null;
  if(k==='opka')return/trachea|cartilage/.test(n)?0xe8d8c8:null;
  return null}
function lastVit(){const H=LS.g('nafis_vitals',[]);const l={};H.forEach(r=>Object.assign(l,r.v));return l}
const OV={yurak:['puls','sys','dia'],opka:['spo2','puls'],miya:['uyqu'],buyrak:['suv'],oshqozon:['glyu'],ichak:['suv'],jigar:['glyu'],mushak:['qadam'],qalqon:['temp'],skelet:['vazn']};
function orgVit(k){const ks=OV[k];if(!ks)return'';const last=lastVit();
  return `<div class="aH">KO'RSATKICHLARIM</div><div class="bOV">${ks.map(x=>{const d=VIT.find(v=>v[0]===x);if(!d)return'';const v=last[x];const [st,cl]=stat(x,v);
    return `<div class="${cl}"><small>${d[5]} ${E(d[1])}</small><b>${v??'—'}</b><i>${E(d[2])}</i><u>${st==='—'?'kiritilmagan':E(st)}</u></div>`}).join('')}</div>`}
function orgFocus(k){if(!B.realG||k==='skelet'||k==='mushak')return;const m=B.organs.find(o=>o.userData.k===k);if(!m)return;
  B.ctl.autoRotate=false;document.querySelector('[data-b="spin"]')?.classList.remove('on');focusOn(m.userData.c.toArray(),Math.max(.42,(m.userData.r||.08)*5))}
function anat(on){const R=B.real3;if(!R)return;B.anat=on;
  if(on){setMode(null);B.sel=null;B.multi=null;document.querySelectorAll('#bList button').forEach(b=>b.classList.remove('on'));R.teri.visible=false;layer('mushak',true);if(R.mushakT)R.mushakT.visible=false;R.mushak.material.opacity=R.mushak.userData.op=1;R.mushak.material.transparent=false;R.mushak.material.depthWrite=true;
    layer('tomir',true);B.L.tomir.forEach(m=>{if(m){m.material.opacity=1;m.material.depthWrite=true}});B.cam.position.set(0,1.05,2.35);focusOn([0,.98,0]);$('bInfo').innerHTML='<div class="aPanel bCard" style="--c:#e0503c"><div class="aH">ANATOMIYA KO\'RINISHI</div><p>Teri olib tashlangan: skelet mushaklari, arteriyalar (qizil), venalar (ko\'k) va ichki a\'zolar. Ko\'krak-qorin old mushaklari ichki a\'zolar ko\'rinishi uchun yashirilgan.</p><ul><li>Mushak — 600 dan ortiq</li><li>Qon tomirlar — ≈100 000 km</li><li>Bo\'g\'imlar — 360 dan ortiq</li></ul><p class="bNt">A\'zoni bosing — unga yaqinlashadi.</p></div>'}
  else{R.teri.visible=true;R.mushak.material.opacity=R.mushak.userData.op=.6;R.mushak.material.transparent=true;R.mushak.material.depthWrite=false;layer('mushak',false);layer('tomir',false)}
  document.querySelector('[data-b="m:anat"]')?.classList.toggle('on',on)}
function viewReset(){setMode(null);B.sel=null;B.multi=null;B.cam.position.set(0,1.0,2.55);B.focus=new THREE.Vector3(0,.93,0);
  document.querySelectorAll('#bList button').forEach(b=>b.classList.remove('on'));$('bInfo').innerHTML=`<div class="aPanel bCard"><div class="aH">BUTUN TANA</div><p>A'zoni bosing yoki chapdagi ro'yxatdan tanlang — kamera unga yaqinlashadi va ko'rsatkichlaringiz chiqadi.</p></div>`}
// --- qon hujayralari ---
function cellsBuild(){if(B.cells)return;const g=new THREE.Group();g.visible=false;B.sc.add(g);B.cells=g;
  const prof=[[0,-.0007],[.003,-.0012],[.0052,-.0018],[.0064,-.001],[.0066,0],[.0064,.001],[.0052,.0018],[.003,.0012],[0,.0007]].map(([x,y])=>new THREE.Vector2(x,y));
  const N=170,rbc=new THREE.InstancedMesh(new THREE.LatheGeometry(prof,28),new THREE.MeshStandardMaterial({color:0xd22a30,roughness:.35,emissive:0x400608}),N);g.add(rbc);
  const P=60,plt=new THREE.InstancedMesh(new THREE.SphereGeometry(.0022,8,6),new THREE.MeshStandardMaterial({color:0xffc070,emissive:0x402000}),P);g.add(plt);
  const wbc=[];for(let i=0;i<9;i++){const geo=new THREE.IcosahedronGeometry(.011,3),a=geo.attributes.position,v=new THREE.Vector3();
    for(let j=0;j<a.count;j++){v.fromBufferAttribute(a,j);v.multiplyScalar(1+.12*Math.sin(v.x*900+i)*Math.sin(v.y*800)*Math.sin(v.z*700));a.setXYZ(j,v.x,v.y,v.z)}geo.computeVertexNormals();
    const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0xece6ff,transparent:true,opacity:.6,roughness:.3,depthWrite:false}));
    m.add(new THREE.Mesh(new THREE.IcosahedronGeometry(.0062,2),new THREE.MeshStandardMaterial({color:0x6a4cff,emissive:0x1a0a60})));g.add(m);wbc.push(m)}
  const rnd=()=>Math.random();B.cellP={rbc:[...Array(N)].map(()=>({a:rnd()*6.28,r:.05+rnd()*.11,y:(rnd()-.5)*.22,sp:.25+rnd()*.5,rx:rnd()*6,ry:rnd()*6})),
    plt:[...Array(P)].map(()=>({a:rnd()*6.28,r:.05+rnd()*.12,y:(rnd()-.5)*.24,sp:.3+rnd()*.5})),wbc:wbc.map(()=>({a:rnd()*6.28,r:.07+rnd()*.08,y:(rnd()-.5)*.18,sp:.08+rnd()*.12}))};
  Object.assign(B,{rbc,plt,wbc})}
const _d=new THREE.Object3D();
function cellsLoop(s){const c=(B.real3&&B.real3.yurak)?B.real3.yurak.userData.c:new THREE.Vector3(.02,1.27,.03);const P=B.cellP;
  P.rbc.forEach((q,i)=>{const a=q.a+s*q.sp;_d.position.set(c.x+Math.cos(a)*q.r,c.y+q.y+.02*Math.sin(s+i),c.z+.06+Math.sin(a)*q.r*.6);_d.rotation.set(q.rx+s*.7,q.ry+s*.5,0);_d.scale.setScalar(1);_d.updateMatrix();B.rbc.setMatrixAt(i,_d.matrix)});B.rbc.instanceMatrix.needsUpdate=true;
  P.plt.forEach((q,i)=>{const a=q.a-s*q.sp;_d.position.set(c.x+Math.cos(a)*q.r,c.y+q.y,c.z+.06+Math.sin(a)*q.r*.6);_d.rotation.set(0,0,0);_d.updateMatrix();B.plt.setMatrixAt(i,_d.matrix)});B.plt.instanceMatrix.needsUpdate=true;
  P.wbc.forEach((q,i)=>{const a=q.a+s*q.sp;B.wbc[i].position.set(c.x+Math.cos(a)*q.r,c.y+q.y,c.z+.06+Math.sin(a)*q.r*.6);B.wbc[i].rotation.y=s*.3+i})}
const CELLS=[['#e0303a','Eritrotsit (qizil qon tanachasi)',"Gemoglobin yordamida o'pkadan to'qimalarga kislorod tashiydi. Ikki tomoni botiq disk shaklida, ≈120 kun yashaydi.",'≈ 4,1–5,9 mln/µL'],
  ['#9d8cff','Leykotsit (oq qon tanachasi)',"Immunitet: mikroblarni yutadi (fagotsitoz), antitana hosil qiladi. Turlari: neytrofil, limfotsit, monotsit, eozinofil, bazofil.",'≈ 4–11 ming/µL'],
  ['#ffc070','Trombotsit',"Qon tomir shikastlanganda tiqin hosil qilib, qon ketishini to'xtatadi.",'≈ 150–450 ming/µL'],
  ['#ff6b6b','Gemoglobin',"Eritrotsit ichidagi temirli oqsil — kislorodni bog'laydi.",'≈ 120–175 g/L'],
  ['#6fd3ff','Plazma',"Qonning ≈55% i, uning ≈90% i suv: ozuqa, gormon va chiqindilarni tashiydi.",'≈ 55% hajm'],
  ['#e8e0d0','Suyak iligi',"Qon hujayralari asosan yassi suyaklar va umurtqalar iligida hosil bo'ladi.",'kuniga milliardlab hujayra']];
function cellsPanel(){cellsBuild();B.cells.visible=true;B.multi=new Set(['yurak']);const c=B.real3&&B.real3.yurak?B.real3.yurak.userData.c:new THREE.Vector3(.02,1.27,.03);
  B.ctl.autoRotate=false;focusOn([c.x,c.y,c.z+.05],.5);
  $('bInfo').innerHTML=`<div class="aPanel bCard bCells" style="--c:#e0303a"><div class="aH">QON HUJAYRALARI</div><p>Yurak atrofida oqayotgan qon tarkibi (sxematik, kattalashtirilgan).</p>
    ${CELLS.map(([c,n,t,m])=>`<div class="bCl" style="--c:${c}"><i></i><div><b>${E(n)}</b><p>${E(t)}</p><small>Umumiy oraliq: ${E(m)}</small></div></div>`).join('')}
    <p class="bNt">Qon tahlili natijalarini faqat shifokor talqin qiladi.</p><button class="bAsk" data-b="askcell">✦ Jarvisdan batafsil so'rash</button></div>`}
// --- emotsiya xaritasi ---
const EMO=[['tash','Tashvish','#ff5a5a',['miya','yurak','opka','oshqozon'],'jit',"Yurak tez uradi, nafas yuzaki, ko'krak va qorinda siqilish.","Vaziyat xavf deb talqin qilinsa — «meni tanqid qilishyapti».","4-7-8 nafas; faktlarni qog'ozga yozing; keyin javob bering."],
  ['gazab',"G'azab",'#ffb020',['miya','yurak','mushak'],'saw',"Mushaklar taranglashadi, bosim ko'tariladi, yuz qiziydi.","Chegaram buzildi deb talqin qilinsa.","10 soniya to'xtang, mushtni bo'shating, «men» tilida gapiring."],
  ['qiz','Qiziqish','#4fd2ff',['miya','opka'],'branch',"Diqqat kuchayadi, nafas bir tekis, tana oldinga intiladi.","Vaziyat imkoniyat deb talqin qilinsa — «tajriba almashmoqchi».","Savol bering, yozib boring, o'rganilganni qo'llang."],
  ['ish','Ishonch','#a98bff',['miya','yurak','mushak'],'arc',"Tana tik, nafas chuqur va barqaror.","«Men buni uddalay olaman» — tajribaga tayangan talqin.","Ishonchni dalil bilan mustahkamlang: kichik qadamni bajaring."],
  ['xot','Xotirjamlik','#5ee0a0',['miya','opka','ichak'],'calm',"Puls sekinlashadi, hazm faollashadi, mushaklar bo'shashadi.","«Hammasi nazoratda» — barqaror talqin.","Shu holatni eslab qoling: sayr, uyqu tartibi, minnatdorlik."]];
function emoPanel(i){B.emoI=i;const [k,n,c,keys,w,sig,int,tip]=EMO[i];B.multi=new Set(keys);B.sel=null;B.ctl.autoRotate=false;focusOn([0,1.35,0]);B.cam.position.set(0,1.4,1.9);
  $('bInfo').innerHTML=`<div class="aPanel bCard bEmo" style="--c:${c}"><div class="aH">EMOTSIYA XARITASI</div>
    <div class="bEt">${EMO.map((e,j)=>`<button data-b="p:emo:${j}" class="${j===i?'on':''}" style="--c:${e[2]}">${E(e[1])}</button>`).join('')}</div>
    <canvas id="bEw" width="300" height="56"></canvas>
    <ol class="bEf"><li><b>Stimul</b><span>Noaniq xabar yoki hodisa</span></li><li><b>Talqin</b><span>${E(int)}</span></li><li><b>Tana signali</b><span>${E(sig)}</span></li><li><b>Ongli tanlov</b><span>${E(tip)}</span></li></ol>
    <div class="aH">TALQINNI TEKSHIRING</div><ul><li>Yana qanday ma'no bo'lishi mumkin?</li><li>Qanday faktlarim bor?</li><li>Hozirgi holatim (charchoq, ochlik) ta'sir qilmayaptimi?</li></ul>
    <p class="bNt">Emotsiya — tekshirish uchun signal, sabab haqida tayyor xulosa emas. Uzoq davom etsa, mutaxassisga murojaat qiling.</p></div>`;
  emoWave($('bEw'),w,c)}
function emoWave(cv,w,c){const x=cv.getContext('2d');const draw=t=>{if(!cv.isConnected)return;x.clearRect(0,0,300,56);x.strokeStyle=c;x.lineWidth=1.8;x.shadowColor=c;x.shadowBlur=8;x.beginPath();
  for(let i=0;i<=300;i++){const u=i/300*Math.PI*2,s=t/600;let y=28;
    if(w==='jit')y+=13*Math.sin(u*14+s*3)*Math.sin(u*3+s)+4*Math.sin(u*41+s*7);
    else if(w==='saw')y+=16*(((i+t/8)%40)/20-1)*Math.sign(Math.sin(u*3));
    else if(w==='branch')y+=10*Math.sin(u*5+s)+6*Math.sin(u*11-s*2)*Math.cos(u*2);
    else if(w==='arc')y+=12*Math.sin(u*2.5+s*.8);
    else y+=7*Math.sin(u*1.5+s*.5);
    i?x.lineTo(i,y):x.moveTo(i,y)}x.stroke();requestAnimationFrame(draw)};requestAnimationFrame(draw)}
// --- bo'y o'lchagich ---
function rulerUpd(W,H){const v=new THREE.Vector3();let h='';const user=+lastVit().boy||0;
  for(let cm=0;cm<=200;cm+=10){v.set(-.42,cm/100,0).project(B.cam);const x=Math.max(44,(v.x+1)/2*W),y=(1-v.y)/2*H;if(y<0||y>H)continue;h+=`<div class="bRt${cm%50?'':' M'}" style="top:${y}px;left:${x}px">${cm%50?'':`<span>${cm}</span>`}</div>`}
  const mk=(cm,lab,cl)=>{v.set(-.42,cm/100,0).project(B.cam);const x0=Math.max(44,(v.x+1)/2*W),y=(1-v.y)/2*H;v.set(.42,cm/100,0).project(B.cam);const x1=(v.x+1)/2*W;return `<div class="bRh ${cl}" style="top:${y}px;left:${x0}px;width:${Math.max(0,x1-x0)}px"><b>${lab}</b></div>`};
  h+=mk(173,'Model · 173 sm','m');if(user)h+=mk(user,'Siz · '+user+' sm','u');$('bRuler').innerHTML=h}

// ---- ATLAS 3: gormonlar, ko'z qatlamlari, umurtqa–a'zo aloqasi, tana raqamlari ----
const HORM=[['O\'sish gormoni (GH)','Gipofiz old bo\'lagi','Suyak, mushak, a\'zolar',['miya','skelet','mushak'],"Bo'y o'sishi, mushak va suyak tiklanishi; asosan chuqur uyquda ajraladi."],
  ['TTG (TSH)','Gipofiz old bo\'lagi','Qalqonsimon bez → T3/T4',['miya','qalqon'],"Moddalar almashinuvi tezligi, tana harorati va energiya darajasi."],
  ['AKTG (ACTH)','Gipofiz old bo\'lagi','Buyrak usti bezi → kortizol',['miya','qalqon','buyrak'],"Stressga javob, qand va qon bosimini boshqarish."],
  ['LG va FSG (LH, FSH)','Gipofiz old bo\'lagi','Tuxumdon / moyak',['miya'],"Estrogen, progesteron va testosteron ishlab chiqarilishini boshqaradi."],
  ['Prolaktin','Gipofiz old bo\'lagi','Ko\'krak bezlari',['miya'],"Sut hosil bo'lishini rag'batlantiradi."],
  ['Oksitotsin','Gipofiz orqa bo\'lagi','Bachadon, ko\'krak bezlari',['miya'],"Tug'ruq qisqarishlari, sut chiqishi, ijtimoiy bog'lanish."],
  ['Vazopressin (ADG)','Gipofiz orqa bo\'lagi','Buyraklar',['miya','buyrak'],"Suvni tejaydi: siydik miqdori va qon bosimini boshqaradi."],
  ['Insulin va glyukagon','Oshqozon osti bezi','Jigar, mushak, yog\' to\'qimasi',['jigar','mushak','oshqozon'],"Qondagi qand miqdorini muvozanatda ushlaydi."]];
function hormPanel(i){B.hI=i;const [n,src,tgt,keys,fx]=HORM[i];B.multi=new Set(keys);B.sel=null;B.ctl.autoRotate=false;B.cam.position.set(0,1.25,2.2);focusOn([0,1.2,0]);
  $('bInfo').innerHTML=`<div class="aPanel bCard bEmo" style="--c:#b07ad8"><div class="aH">GORMONLAR XARITASI</div>
    <p>Gipotalamus gipofizni boshqaradi, gipofiz esa boshqa bezlarga «buyruq» gormonlarini yuboradi.</p>
    <div class="bEt">${HORM.map((h,j)=>`<button data-b="p:horm:${j}" class="${j===i?'on':''}" style="--c:#b07ad8">${E(h[0])}</button>`).join('')}</div>
    <ol class="bEf"><li><b>Boshqaruv</b><span>Gipotalamus (bosh miya)</span></li><li><b>Manba</b><span>${E(src)}</span></li><li><b>Nishon</b><span>${E(tgt)}</span></li><li><b>Ta'siri</b><span>${E(fx)}</span></li></ol>
    <p class="bNt">Gormon darajasi faqat laboratoriya tahlili bilan aniqlanadi va shifokor tomonidan talqin qilinadi.</p></div>`}
const EYE=[['Shox parda','Cornea','#bfe8ff',"Shaffof old qavat: nurni sindiradi va fokuslashning ≈2/3 qismini bajaradi."],
  ['Rangdor parda va qorachiq','Iris / pupil','#4c86e0',"Mushakli diafragma: yorug'da qorachiqni toraytiradi, qorong'ida kengaytiradi. Ko'z rangini beradi."],
  ['Gavhar','Lens','#d8ecff',"Shaklini o'zgartirib yaqin va uzoqqa fokus sozlaydi (akkomodatsiya); yosh o'tgan sari qattiqlashadi."],
  ['Kiprikli tana','Ciliary body','#d0705a',"Gavharni tortib turuvchi mushak; ko'z ichi suyuqligini ishlab chiqaradi."],
  ['Shishasimon tana','Vitreous humor','#9fd0ff',"Ko'z hajmining ≈80% ini to'ldiruvchi tiniq jele: shaklni saqlaydi."],
  ["To'r parda",'Retina','#ff9a3c',"≈120 mln tayoqcha (qorong'ida ko'rish) va ≈6 mln kolbacha (rang) yorug'likni nerv signaliga aylantiradi."],
  ['Tomirli parda','Choroid','#b03a44',"To'r pardani qon bilan ta'minlaydigan tomirlar qavati."],
  ['Oqsil parda','Sclera','#f2f0ea',"Ko'zning oq, mustahkam tashqi qobig'i: himoya qiladi, ko'z mushaklari shu yerga birikadi."],
  ["Ko'ruv nervi",'Optic nerve','#e9b070',"≈1 mln nerv tolasi signalni miyaning ensa qismiga uzatadi."]];
function eyeSvg(i){const S=(j,s)=>`<g data-b="p:eye:${j}" class="bEy${j===i?' on':''}">${s}</g>`;
  return `<svg class="bEye" viewBox="0 0 300 130"><defs><radialGradient id="eIr"><stop offset=".25" stop-color="#111"/><stop offset=".3" stop-color="#2d5fae"/><stop offset="1" stop-color="#7fb3ff"/></radialGradient></defs>
  <path class="bRay" d="M0 48 L78 56 L196 65 M0 82 L78 74 L196 65"/>
  ${S(0,'<path d="M30 30 Q10 65 30 100" stroke="#bfe8ff" stroke-width="5" fill="none" opacity=".85"/>')}
  ${S(1,'<ellipse cx="52" cy="65" rx="7" ry="32" fill="url(#eIr)"/>')}
  ${S(2,'<ellipse cx="80" cy="65" rx="9" ry="22" fill="rgba(216,236,255,.55)" stroke="#d8ecff"/>')}
  ${S(3,'<ellipse cx="106" cy="65" rx="7" ry="31" fill="none" stroke="#d0705a" stroke-width="7" stroke-dasharray="2 1.4"/>')}
  ${S(4,'<ellipse cx="150" cy="65" rx="27" ry="38" fill="rgba(159,208,255,.16)" stroke="#9fd0ff" stroke-opacity=".6"/>')}
  ${S(5,'<path d="M192 27 Q214 65 192 103" stroke="#ff9a3c" stroke-width="5" fill="none"/>')}
  ${S(6,'<path d="M212 25 Q236 65 212 105" stroke="#b03a44" stroke-width="7" fill="none"/>')}
  ${S(7,'<path d="M234 22 Q262 65 234 108" stroke="#f2f0ea" stroke-width="10" fill="none"/>')}
  ${S(8,'<path d="M256 65 H298" stroke="#e9b070" stroke-width="9" stroke-linecap="round"/>')}
  ${EYE.map((e,j)=>`<text x="${[30,52,80,106,150,196,218,240,280][j]}" y="${j%2?124:12}" text-anchor="middle" class="${j===i?'on':''}">${E(e[0].split(' ')[0])}</text>`).join('')}</svg>`}
function eyePanel(i){B.eyeI=i;B.multi=new Set(['_eye']);B.keepS=true;B.sel=null;B.ctl.autoRotate=false;B.ctl.minDistance=.18;if(!B.eyeCam){B.eyeCam=1;B.cam.position.set(.16,1.63,.36)}focusOn([.03,1.596,.05]);const [n,en,c,t]=EYE[i];
  $('bInfo').innerHTML=`<div class="aPanel bCard" style="--c:${c}"><div class="aH">KO'Z TUZILISHI · QATLAMLAR</div>${eyeSvg(i)}
    <div class="bCh"><i></i><div><b>${E(n)}</b><small>${E(en)}</small></div></div><p>${E(t)}</p>
    <div class="vBtns"><button data-b="p:eye:${(i+8)%9}">‹</button><button data-b="p:eye:${(i+1)%9}" class="pri">Keyingi qatlam ›</button></div>
    <div class="aH">KO'ZNI ASRASH</div><ul><li>20-20-20: har 20 daqiqada 20 soniya ≈6 m uzoqqa qarang</li><li>Ekran yorqinligini xona yorug'ligiga moslang</li><li>Quyoshda UV himoyali ko'zoynak</li></ul>
    <p class="bNt">Ko'rish keskin pasaysa yoki og'riq bo'lsa — oftalmologga murojaat qiling.</p></div>`}
const SPN=[['Ko\'zlar','miya','T1 (qorachiq kengayishi)',"II juft — ko'ruv nervi (to'g'ridan-to'g'ri miyaga)",'#6fd3ff',[7,7]],
  ['Tomoq va ovoz boylamlari','qalqon','C — bo\'yin tuguni','X juft — adashgan nerv (hiqildoq nervlari)','#8be9ff',[2,4]],
  ['Yurak','yurak','T1–T4: tezlashtiradi','Adashgan nerv: sekinlashtiradi','#ff5a6a',[7,10]],
  ["O'pka",'opka','T2–T5: bronxlarni kengaytiradi','Adashgan nerv: bronxlarni toraytiradi','#ff9aa8',[8,11]],
  ['Oshqozon','oshqozon','T5–T9: hazmni sekinlatadi','Adashgan nerv: shira va harakatni oshiradi','#ffb547',[11,15]],
  ['Jigar va o\'t','jigar','T5–T10','Adashgan nerv','#c0703a',[11,16]],
  ['Buyraklar','buyrak','T10–L1','—','#e0784a',[16,19]],
  ['Ichaklar','ichak','T9–L2','Adashgan nerv + tos nervlari (S2–S4)','#46f0a6',[15,20]],
  ['Siydik pufagi','buyrak','T11–L2: to\'playdi','S2–S4: bo\'shatadi','#ffd84a',[17,25]],
  ["Jinsiy a'zolar",'ichak','T10–L2','S2–S4','#ff7ad9',[16,25]]];
const ROOTS=[['C5','Yelka, ikki boshli mushak','Yelkada kuchsizlik'],['C6','Bilak, bosh barmoq','Bosh barmoqda uvishish'],['C7','Uch boshli mushak, o\'rta barmoq','Itarish kuchi pasayishi'],['C8','Ushlash, 4–5-barmoqlar','Qo\'l siqish zaiflashuvi'],['T1','Kaftning mayda mushaklari','Nozik harakat buzilishi']];
function spineSvg(i){const segs=[];const lab=s=>s<7?'C'+(s+1):s<19?'T'+(s-6):s<24?'L'+(s-18):'S';const Y=s=>8+s*8.6;
  for(let s=0;s<27;s++)segs.push(`<rect x="38" y="${Y(s)-3.4}" width="${s<7?14:s<19?17:s<24?20:16}" height="6.6" rx="2.4" class="${s<7?'c':s<19?'t':s<24?'l':'s'}"/>${s%3===0||s===7||s===19?`<text x="30" y="${Y(s)+2.5}" text-anchor="end">${lab(s)}</text>`:''}`);
  const lines=SPN.map((o,j)=>{const ys=Y((o[5][0]+o[5][1])/2),yl=14+j*23.5;return `<g data-b="p:spn:${j}" class="bSl${j===i?' on':''}" style="--c:${o[4]}"><path d="M58 ${ys} C 110 ${ys}, 120 ${yl}, 168 ${yl}"/><circle cx="168" cy="${yl}" r="3.4"/><text x="176" y="${yl+4}">${E(o[0])}</text></g>`}).join('');
  return `<svg class="bSpn" viewBox="0 0 300 250">${segs.join('')}${lines}</svg>`}
function spinePanel(i){B.spI=i;const [n,k,sim,par]=SPN[i];B.multi=new Set(['skelet',k]);layer('nerv',true);B.sel=null;B.ctl.autoRotate=false;B.cam.position.set(1.4,1.2,-1.6);focusOn([0,1.1,0]);
  $('bInfo').innerHTML=`<div class="aPanel bCard bEmo" style="--c:${SPN[i][4]}"><div class="aH">UMURTQA POG'ONASI VA A'ZOLAR</div>${spineSvg(i)}
    <ol class="bEf"><li><b>${E(n)} · simpatik</b><span>${E(sim)} — «harakat va stress» rejimi</span></li><li><b>Parasimpatik</b><span>${E(par)} — «dam olish va hazm» rejimi</span></li></ol>
    <div class="aH">BO'YIN NERV ILDIZLARI (C5–T1)</div><div class="bRoots">${ROOTS.map(r=>`<div><b>${r[0]}</b><span>${E(r[1])}</span><small>${E(r[2])}</small></div>`).join('')}</div>
    <p class="bNt">Bosh oldinga egilgan holat bo'yinga yukni oshiradi. Uvishish yoki kuchsizlik davom etsa — nevrologga murojaat qiling.</p></div>`}
const NUM=[['206','suyak','skelet'],['600+','mushak','mushak'],['≈4000','pay (tendon)','mushak'],['900+','boylam','skelet'],['≈86 mlrd','neyron','miya'],['≈100 000 km','qon tomir','yurak'],['360+','bo\'g\'im','skelet'],['43 juft','nerv (12 + 31)','miya']];
const CAN=[['≈20–23 ming','nafas / kun','opka'],['≈7 500 L','yurak haydaydigan qon / kun','yurak'],['≈20 Vt','miya quvvati','miya'],['≈1,5 L','oshqozon kislotasi / kun','oshqozon'],['≈180 L','buyrak filtrlaydigan qon / kun','buyrak'],['30–40 ming','teri hujayrasi to\'kiladi / daqiqa','skelet'],['≈2 mln','yangi eritrotsit / soniya','skelet'],['≈1,5 L','siydik / kun','buyrak']];
function numPanel(k){B.multi=k?new Set([k]):null;B.sel=null;B.cam.position.set(0,1.0,2.55);focusOn([0,.95,0]);const v=lastVit();
  const you=[v.puls?`Yuragingiz bir kunda ≈ <b>${Math.round(v.puls*1440/1000)} ming</b> marta uradi`:'',v.qadam?`${v.qadam} qadam ≈ <b>${(v.qadam*.75/1000).toFixed(1)} km</b>`:'',v.suv?`Ichilgan suv: <b>${v.suv} L</b> (${Math.round(v.suv/2*100)}% · umumiy 2 L mo'ljal)`:''].filter(Boolean);
  const card=([a,b,o])=>`<button data-b="p:num:${o}" class="${k===o?'on':''}"><b>${E(a)}</b><span>${E(b)}</span></button>`;
  $('bInfo').innerHTML=`<div class="aPanel bCard" style="--c:#4fd2ff"><div class="aH">INSON TANASIDA BOR</div><div class="bNum">${NUM.map(card).join('')}</div>
    <div class="aH">TANA HAR KUNI QILADI</div><div class="bNum">${CAN.map(card).join('')}</div>
    ${you.length?`<div class="aH">SIZ UCHUN</div><ul>${you.map(x=>`<li>${x}</li>`).join('')}</ul>`:'<p class="bNt">Puls, qadam va suv kiritsangiz — shaxsiy hisob chiqadi.</p>'}
    <p class="bNt">Raqamlar taxminiy va odamdan-odamga farq qiladi.</p></div>`}

function partAt(h){const r=h.object.userData.rng;if(!r||h.faceIndex==null)return'';let lo=0,hi=r.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(r[m][0]<=h.faceIndex)lo=m;else hi=m-1}return r[lo][1]}
function setSkin(real){B.real=real;LS.s('nafis_skinmode',real?'teri':'holo');B.skins.forEach(m=>{m.material=real?B.skinMat:B.holo;m.children.forEach(c=>{if(c.isLineSegments)c.visible=!real})});
  B.rings.forEach(r=>r.material.opacity=real?.12:r.userData.o0??(r.userData.o0=r.material.opacity));B.scan.visible=!real;document.querySelector('[data-b="m:teri"]')?.classList.toggle('on',real)}
function layer(k,on){(B.L[k]||[]).forEach(o=>{if(o)o.visible=on});document.querySelector(`[data-b="m:${k}"]`)?.classList.toggle('on',on)}
function setMode(m){B.mode=m;clearInterval(B.play);B.multi=null;B.keepS=false;B.eyeCam=0;B.ctl.minDistance=.6;if(B.cells)B.cells.visible=false;B.mark.visible=false;B.flowPts.visible=false;B.holo.uniforms.fill.value=-1;
  document.querySelectorAll('.bModes button:not(.ly)').forEach(b=>b.classList.toggle('on',b.dataset.b==='m:'+m))}
function modeAct(k,btn){
  if(k==='teri'){setSkin(!B.real);return}
  if(k==='nerv'||k==='tomir'||k==='skelet'||k==='mushak'){const L=B.L[k]||[];layer(k,!(L[0]&&L[0].visible));return}
  if(k==='bogim'){const on=!B.L.bogim[0].visible;layer('bogim',on);if(on)jointInfo(null);return}
  if(k==='hud'){B.hudOn=!B.hudOn;btn.classList.toggle('on',B.hudOn);$('bHudC').style.display=$('bHudS').style.display=B.hudOn?'':'none';if(B.hudOn)hudBuild();return}
  if(k==='anat'){anat(!B.anat);return}
  if(k==='boy'){B.ruler=!B.ruler;btn.classList.toggle('on',B.ruler);$('bRuler').style.display=B.ruler?'':'none';if(B.ruler)rulerUpd(B.r.domElement.clientWidth,B.r.domElement.clientHeight);return}
  if(k==='umumiy')return viewReset();
  if(B.mode===k){setMode(null);return viewReset()}
  setMode(k);B.sel=null;document.querySelectorAll('#bList button').forEach(b=>b.classList.remove('on'));
  if(k==='nafas'||k==='hazm')return pathPanel(k,0);
  if(k==='suv')return waterPanel();if(k==='kiyim')return stylePanel();if(k==='oqim')return flowPanel();if(k==='qon')return cellsPanel();if(k==='emo')return emoPanel(0);if(k==='gormon')return hormPanel(0);if(k==='koz')return eyePanel(0);if(k==='umurtqa')return spinePanel(0);if(k==='raqam')return numPanel(null)}
function focusOn(p,d){B.focus=new THREE.Vector3(...p);if(d){const dir=B.cam.position.clone().sub(B.ctl.target).normalize();B.cam.position.copy(B.focus.clone().addScaledVector(dir,d))}}
function pathPanel(k,i){const P=PATH[k];B.step=i;const [n,t,pos]=P.s[i];B.mark.position.set(...pos);B.mark.visible=true;B.mark.material.color.set(P.c);B.flowC=k==='nafas'?B.air:B.food;B.flowPts.visible=true;B.flowPts.material.color.set(P.c);
  focusOn(pos,1.0);B.ctl.autoRotate=false;document.querySelector('[data-b="spin"]')?.classList.remove('on');
  $('bInfo').innerHTML=`<div class="aPanel bCard bPath" style="--c:${P.c}"><div class="aH">${P.t} · ${i+1}/${P.s.length}</div>
   <ol>${P.s.map(([sn,st],j)=>`<li class="${j===i?'on':''}${j<i?' done':''}" data-b="p:${k}:${j}"><b>${E(sn)}</b>${j===i?`<p>${E(st)}</p>`:''}</li>`).join('')}</ol>
   <div class="vBtns"><button data-b="p:${k}:${Math.max(0,i-1)}">‹</button><button data-b="p:play:${k}" class="pri">${B.play?'■ To\'xtatish':'▶ Avtomatik'}</button><button data-b="p:${k}:${Math.min(P.s.length-1,i+1)}">›</button><button data-b="p:ask:${k}">✦ Batafsil</button></div></div>`}
function panelAct(a,btn){const [x,y,z]=a.split(':');
  if(x==='emo')return emoPanel(+y);if(x==='horm')return hormPanel(+y);if(x==='eye')return eyePanel(+y);if(x==='spn')return spinePanel(+y);if(x==='num')return numPanel(y);
  if(PATH[x])return pathPanel(x,+y);
  if(x==='play'){if(B.play){clearInterval(B.play);B.play=null;return pathPanel(y,B.step)}B.play=setInterval(()=>{const n=PATH[y].s.length;pathPanel(y,(B.step+1)%n)},3800);return pathPanel(y,B.step)}
  if(x==='ask'){const P=PATH[y];bodyClose();askJ(`${P.t.toLowerCase()} bosqichlarini (${P.s.map(s=>s[0]).join(' → ')}) sodda tushuntir: har bosqichda nima bo'ladi, qanday muammolar uchraydi va qanday himoya qilish mumkin. Jadval qil. Tibbiy maslahat emasligini eslat.`);return}
  if(x==='w'){const S=LS.g('nafis_suv',{});const d=new Date(),k=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;const t=S[k]||{ml:0,log:[]};t.ml+=+y;t.log.push([Date.now(),+y]);S[k]=t;LS.s('nafis_suv',S);return waterPanel()}
  if(x==='sty')return styleSet(+y);
  if(x==='hue'||x==='int')return;
  if(x==='wx')return styleWeather();
  if(x==='styai'){bodyClose();askJ(`Menga bugungi ob-havo va kunim uchun kiyim tavsiya qil (kundalik, ish, sport variantlari). Rang uyg'unligi bo'yicha ham maslahat ber.`);return}
  if(x==='exp'){const D={};['nafis_vitals','nafis_suv','nafis_zikr','nafis_level','nafis_age','nafis_suv_goal'].forEach(k=>D[k]=LS.g(k,null));const b=new Blob([JSON.stringify(D,null,1)],{type:'application/json'});const l=document.createElement('a');l.href=URL.createObjectURL(b);l.download='jarvis-salomatlik-'+Date.now()+'.json';l.click();return}
  if(x==='del'){if(confirm("Sog'liq ma'lumotlari (ko'rsatkichlar, suv, darajalar) shu kompyuterdan butunlay o'chirilsinmi? Bu amalni qaytarib bo'lmaydi.")){['nafis_vitals','nafis_suv','nafis_level'].forEach(k=>localStorage.removeItem(k));vit();lvl();flowPanel()}return}
  if(x==='jt'){bodyClose();askJ(`"${y}" bo'g'imi: tuzilishi, harakat diapazoni, ko'p uchraydigan og'riq sabablari va uni mustahkamlovchi 5 ta xavfsiz mashq. Tibbiy maslahat emasligini eslat.`)}}
function jointInfo(n){setMode('bogim');const L=Object.entries(JOINTS);
  $('bInfo').innerHTML=`<div class="aPanel bCard" style="--c:#8be9ff"><div class="aH">BO'G'IMLAR · HOLAT</div>${n?`<div class="bCh"><i></i><div><b>${E(n)}</b><small>bo'g'im</small></div></div><p>${E(JOINTS[n])}</p><button class="bAsk" data-b="p:jt:${E(n)}">✦ Mashqlar va himoya</button>`:'<p>Tanadagi yorqin nuqtalarni bosing.</p>'}
   <div class="aH">HAMMASI</div><div class="aTags">${L.map(([k])=>`<span${k===n?' class="on"':''}>${E(k)}</span>`).join('')}</div>
   <div class="aH">TO'G'RI HOLAT</div><ul><li>Quloq — yelka — son bir chiziqda</li><li>Ekran ko'z darajasida</li><li>Har 30–45 daqiqada turib cho'zilish</li><li>Bir oyoqda 30 s turish — muvozanat testi</li></ul></div>`}
function suvToday(){const S=LS.g('nafis_suv',{});const d=new Date(),k=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;return{ml:(S[k]||{}).ml||0,goal:LS.g('nafis_suv_goal',2000)}}
function waterPanel(){setSkin(false);const {ml,goal}=suvToday();const pc=Math.min(1,ml/goal);B.holo.uniforms.fill.value=.03+pc*1.78;focusOn([0,.95,0]);
  $('bInfo').innerHTML=`<div class="aPanel bCard bWater" style="--c:#4da3ff"><div class="aH">SUV BALANSI · BUGUN</div>
   <div class="bWtop"><b>${ml}<small> / ${goal} ml</small></b><em>${Math.round(pc*100)}%</em></div><u class="bWbar"><s style="width:${pc*100}%"></s></u>
   <div class="vBtns">${[150,250,500].map(m=>`<button data-b="p:w:${m}">+${m} ml</button>`).join('')}</div>
   <div class="aH">SUV NIMA BERADI</div><div class="bWl">${WATER.map(([i,n,t])=>`<div><i>${i}</i><b>${n}</b><small>${t}</small></div>`).join('')}</div>
   <small class="eNote">Tanadagi ko'k sath — bugungi maqsadga nisbatan ichilgan suv. Ma'lumot dFit bo'limi bilan umumiy.</small></div>`}
function styleSet(i){setSkin(false);const [k,n,c,p]=STY[i];B.holo.uniforms.c.value.set(c);B.holo.uniforms.pat.value=p;B.wire.color.set(c);LS.s('nafis_style',i);stylePanel()}
function stylePanel(){const cur=LS.g('nafis_style',0);
  $('bInfo').innerHTML=`<div class="aPanel bCard bSty"><div class="aH">YORUG'LIK KIYIMI · USLUB</div><div class="bStyG">${STY.map(([k,n,c],i)=>`<button data-b="p:sty:${i}" class="${i===cur?'on':''}" style="--c:${c}"><i></i>${E(n)}</button>`).join('')}</div>
   <div class="aH">SOZLASH</div><label class="bSl">Rang<input type="range" id="bHue" min="0" max="360" value="190"></label><label class="bSl">Yorqinlik<input type="range" id="bInt" min="20" max="160" value="${Math.round(B.holo.uniforms.k.value*100)}"></label>
   <div class="vBtns"><button data-b="p:wx" class="pri">☁ Ob-havoga ko'ra tavsiya</button><button data-b="p:styai">✦ AI stilist</button></div><div id="bWx" class="bWx"></div>
   <small class="eNote">Kelajak konsepti: kiyim yorug'lik qatlami sifatida. Hozircha vizual uslub + real ob-havo bo'yicha tavsiya.</small></div>`;
  $('bHue').oninput=e=>{const c=new THREE.Color().setHSL(e.target.value/360,.85,.62);B.holo.uniforms.c.value.copy(c);B.wire.color.copy(c)};$('bInt').oninput=e=>{B.holo.uniforms.k.value=e.target.value/100}}
async function styleWeather(){const o=$('bWx');o.innerHTML='<span class="aLoad">ob-havo <i>●</i><i>●</i><i>●</i></span>';
  try{const city=(typeof myCity==='function'?myCity():localStorage.getItem('jarvis_city'))||'Guliston';const g=(await (await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&name='+encodeURIComponent(city))).json()).results[0];
    const w=(await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${g.latitude}&longitude=${g.longitude}&current=temperature_2m,apparent_temperature,wind_speed_10m,precipitation,weather_code&timezone=auto`)).json()).current;
    const t=w.apparent_temperature;const R=t<-5?["Qishki kurtka, issiq sviter, sharf, qo'lqop, bosh kiyim, issiq poyabzal",6]:t<5?["Palto yoki issiq kurtka, sviter, sharf",3]:t<12?["Yengil kurtka yoki trenchkot, sviter",3]:t<20?["Uzun yengli ko'ylak yoki yengil sviter",1]:t<27?["Futbolka, yengil shim, krossovka",4]:["Och rangli yengil kiyim, bosh kiyim, quyoshdan himoya",1];
    const ex=[];if(w.wind_speed_10m>20)ex.push("shamol kuchli — shamol o'tkazmaydigan ustki kiyim");if(w.precipitation>0||[51,53,55,61,63,65,71,73,75,80,81,82].includes(w.weather_code))ex.push("yog'ingarchilik — soyabon / suv o'tkazmaydigan poyabzal");
    o.innerHTML=`<b>${E(g.name)}: ${Math.round(w.temperature_2m)}°, his qilinadi ${Math.round(t)}°</b><p>${E(R[0])}${ex.length?'. '+E(ex.join('; ')):''}.</p>`;styleSet(R[1]);$('bWx').innerHTML=o.innerHTML}
  catch(e){o.textContent="Ob-havo olinmadi: "+e.message}}
function flowPanel(){const H=LS.g('nafis_vitals',[]);const src={};H.forEach(r=>{const k=r.src||'qo\'lda';src[k]=(src[k]||0)+1});const S=LS.g('nafis_suv',{});const Z=LS.g('nafis_zikr',{});
  const N={gband:'G Band',huawei:'Huawei',dfit:'dFit',"qo'lda":"Qo'lda kiritilgan"};
  $('bInfo').innerHTML=`<div class="aPanel bCard bFlow" style="--c:#46f0a6"><div class="aH">TANA → MA'LUMOT → TALQIN</div>
   <div class="bFl">${[['🧬','Biologiya',"A'zolar faoliyati"],['〰','Signal','Puls, SpO₂, harakat'],['▤',"Ma'lumot",H.length+' yozuv'],['✦','Talqin','AI xulosa (so\'rasangiz)']].map(([i,n,t],j)=>`<div><i>${i}</i><b>${n}</b><small>${t}</small></div>${j<3?'<em>›</em>':''}`).join('')}</div>
   <div class="aH">MANBALAR</div><dl>${Object.entries(src).map(([k,n])=>`<dt>${E(N[k]||k)}</dt><dd>${n} yozuv</dd>`).join('')||'<dt>—</dt><dd>hali yo\'q</dd>'}<dt>Suv hisobi</dt><dd>${Object.keys(S).length} kun</dd><dt>Zikr</dt><dd>${Object.keys(Z).length} kun</dd></dl>
   <div class="aH">KIMDA SAQLANADI?</div><ul><li>🔒 Faqat shu kompyuterda (brauzer xotirasi), bulutga yuborilmaydi</li><li>✦ AI ga faqat siz «AI xulosa» bosganingizda raqamlar yuboriladi</li><li>📷 Skrinshotlar faqat o'qish uchun AI ga yuboriladi, saqlanmaydi</li></ul>
   <div class="vBtns"><button data-b="p:exp">⇩ JSON eksport</button><button data-b="p:del" class="dng">🗑 Sog'liq ma'lumotlarini o'chirish</button></div></div>`}
/* HUD kartalar */
const HUDC=[['miya','MIYA',[0,1.71,0],'l',0],['yurak','YURAK',[.022,1.265,.04],'r',0],['opka',"O'PKA",[-.075,1.3,0],'l',1],['qon','QON OQIMI',null,'r',1]];
function hudBuild(){const H=LS.g('nafis_vitals',[]);const v={};H.forEach(r=>Object.assign(v,r.v));const {ml}=suvToday();const f=(x,u)=>x!=null?`${x}<small> ${u}</small>`:'—';
  const rows={miya:[['Uyqu',f(v.uyqu,'soat')],['Stress',f(v.stress,'')],['HRV',f(v.hrv,'ms')]],yurak:[['Puls',f(v.puls,'bpm')],['Bosim',v.sys?`${v.sys}/${v.dia||'?'}`:'—'],['HRV',f(v.hrv,'ms')]],
    opka:[['SpO₂',f(v.spo2,'%')],['Harorat',f(v.temp,'°C')],['Nafas',v.nafas?f(v.nafas,'/daq'):'—']],qon:[['Glyukoza',f(v.glyu,'mmol/L')],['Bosim',v.sys?`${v.sys}/${v.dia||'?'}`:'—'],['Suv bugun',ml+'<small> ml</small>']]};
  $('bHudC').innerHTML=HUDC.map(([k,n,,side,row])=>`<div class="bHc ${side}" style="top:${16+row*42}%" data-o="${k==='qon'?'yurak':k}"><div class="aH">${n}</div><canvas width="150" height="30" data-w="${k}"></canvas>${rows[k].map(([a,b])=>`<p><span>${a}</span><b>${b}</b></p>`).join('')}</div>`).join('')+(H.length?'':'<div class="bHnote">Ko\'rsatkichlar hali yo\'q — «＋ Ko\'rsatkich kiritish» yoki Qurilmalar bo\'limidan skrinshot.</div>');
  B.hv=v}
function hudUpd(){if(!B.hudOn)return;const svg=$('bHudS'),host=$('bCv');const W=host.clientWidth,H=host.clientHeight;let h='';const v=new THREE.Vector3();
  $('bHudC').querySelectorAll('.bHc').forEach((c,i)=>{const [k,,pos]=HUDC[i];if(pos)v.set(...pos);else{v.set(.03,-.45,.01);B.arm1.localToWorld(v)}v.project(B.cam);const x=(v.x+1)/2*W,y=(1-v.y)/2*H;
    const r=c.getBoundingClientRect(),hb=host.getBoundingClientRect();const cx=(c.classList.contains('l')?r.right:r.left)-hb.left,cy=r.top-hb.top+18;
    h+=`<polyline points="${cx},${cy} ${(cx+x)/2},${cy} ${x},${y}" fill="none" stroke="rgba(139,233,255,.55)" stroke-width="1"/><circle cx="${x}" cy="${y}" r="3.5" fill="#8be9ff"/>`});svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.innerHTML=h}
function hudWave(s){const v=B.hv||{};document.querySelectorAll('#bHudC canvas').forEach(cv=>{const g=cv.getContext('2d'),k=cv.dataset.w,W=cv.width,H=cv.height;g.clearRect(0,0,W,H);g.beginPath();
  g.strokeStyle=k==='yurak'?'#ff5d73':k==='opka'?'#6fd3ff':k==='miya'?'#ff7ad9':'#46f0a6';g.lineWidth=1.4;
  for(let x=0;x<W;x++){const t=s*1.2+x/W*2.5;let y;if(k==='yurak'){const per=60/((v.puls)||70),ph=((t)%per)/per;y=ph<.06?-.25:ph<.09?.9:ph<.12?-.5:ph<.3?.15*Math.sin((ph-.12)/.18*Math.PI):0}
    else if(k==='opka'){y=.6*Math.sin(t*1.7)}else if(k==='miya'){y=.35*Math.sin(t*9)+.25*Math.sin(t*23+1)+.15*Math.sin(t*41)}else y=.45*Math.sin(t*5)*Math.exp(-((t*1.3)%1.5))
    x?g.lineTo(x,H/2-y*H*.42):g.moveTo(x,H/2-y*H*.42)}g.stroke()})}

/* =================== 2. ELEMENTLAR =================== */
const NAMES="Vodorod Geliy Litiy Berilliy Bor Uglerod Azot Kislorod Ftor Neon Natriy Magniy Alyuminiy Kremniy Fosfor Oltingugurt Xlor Argon Kaliy Kalsiy Skandiy Titan Vanadiy Xrom Marganes Temir Kobalt Nikel Mis Rux Galliy Germaniy Mishyak Selen Brom Kripton Rubidiy Stronsiy Ittriy Sirkoniy Niobiy Molibden Texnetsiy Ruteniy Rodiy Palladiy Kumush Kadmiy Indiy Qalay Surma Tellur Yod Ksenon Seziy Bariy Lantan Seriy Prazeodim Neodim Prometiy Samariy Yevropiy Gadoliniy Terbiy Disproziy Golmiy Erbiy Tuliy Itterbiy Lyutetsiy Gafniy Tantal Volfram Reniy Osmiy Iridiy Platina Oltin Simob Talliy Qo'rg'oshin Vismut Poloniy Astat Radon Fransiy Radiy Aktiniy Toriy Protaktiniy Uran Neptuniy Plutoniy Ametsiy Kyuriy Berkliy Kaliforniy Eynshteyniy Fermiy Mendeleviy Nobeliy Lourensiy Rezerfordiy Dubniy Siborgiy Boriy Xassiy Meytneriy Darmshtadtiy Rentgeniy Kopernitsiy Nixoniy Fleroviy Moskoviy Livermoriy Tennessin Oganesson".split(' ');
const SYM="H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og".split(' ');
const MASS="1.008 4.0026 6.94 9.0122 10.81 12.011 14.007 15.999 18.998 20.180 22.990 24.305 26.982 28.085 30.974 32.06 35.45 39.948 39.098 40.078 44.956 47.867 50.942 51.996 54.938 55.845 58.933 58.693 63.546 65.38 69.723 72.630 74.922 78.971 79.904 83.798 85.468 87.62 88.906 91.224 92.906 95.95 [98] 101.07 102.91 106.42 107.87 112.41 114.82 118.71 121.76 127.60 126.90 131.29 132.91 137.33 138.91 140.12 140.91 144.24 [145] 150.36 151.96 157.25 158.93 162.50 164.93 167.26 168.93 173.05 174.97 178.49 180.95 183.84 186.21 190.23 192.22 195.08 196.97 200.59 204.38 207.2 208.98 [209] [210] [222] [223] [226] [227] 232.04 231.04 238.03 [237] [244] [243] [247] [247] [251] [252] [257] [258] [259] [266] [267] [268] [269] [270] [269] [278] [281] [282] [285] [286] [289] [290] [293] [294] [294]".split(' ');
const CAT={ishq:["Ishqoriy metall",'#ff7a59',[3,11,19,37,55,87]],iyer:["Ishqoriy-yer metall",'#ffb547',[4,12,20,38,56,88]],nom:["Nometall",'#46f0a6',[1,6,7,8,15,16,34]],
  gal:["Galogen",'#b6f36a',[9,17,35,53,85,117]],inert:["Inert gaz",'#5ee1ff',[2,10,18,36,54,86,118]],mtd:["Metalloid",'#2fd3b4',[5,14,32,33,51,52]],
  pmt:["O'tishdan keyingi metall",'#9db4ff',[13,31,49,50,81,82,83,84,113,114,115,116]],lan:["Lantanoid",'#ff7ad9',[]],akt:["Aktinoid",'#c18cff',[]],otm:["O'tish metali",'#ffd84a',[]]};
const catOf=z=>{if(z>=57&&z<=71)return'lan';if(z>=89&&z<=103)return'akt';for(const k in CAT)if(CAT[k][2].includes(z))return k;return'otm'};
const PSTART=[1,3,11,19,37,55,87];
function pos(z){let p=0;while(p<6&&z>=PSTART[p+1])p++;const i=z-PSTART[p];const per=p+1;
  if(per===1)return{per,g:z===1?1:18,r:1,c:z===1?1:18};
  if(per<=3){const g=i<2?i+1:i+10;return{per,g,r:per,c:g}}
  if(per<=5)return{per,g:i+1,r:per,c:i+1};
  if(i<2)return{per,g:i+1,r:per,c:i+1};if(i<=16)return{per,g:3,f:true,r:per+3,c:3+(i-2)};return{per,g:i-13,r:per,c:i-13}}
const GAS=[1,2,7,8,9,10,17,18,36,54,86],LIQ=[35,80];
const USES={1:"Yoqilg'i elementlari, ammiak ishlab chiqarish",2:"Sharlar, MRT sovutish",6:"Po'lat, olmos, grafit, hayot asosi",7:"O'g'itlar, sovutish",8:"Nafas, yonish, tibbiyot",11:"Osh tuzi (NaCl)",12:"Yengil qotishmalar",13:"Aviatsiya, idishlar, profillar",14:"Mikrosxemalar, quyosh panellari, shisha",15:"O'g'itlar, gugurt",16:"Sulfat kislota, vulkanizatsiya",17:"Suvni zararsizlantirish, PVX",19:"O'g'itlar, asab tizimi",20:"Suyaklar, sement, ohak",22:"Implantlar, aviatsiya",24:"Zanglamas po'lat, xromlash",26:"Po'lat, armatura, qurilish",29:"Elektr simlari, quvurlar",30:"Galvanizatsiya (ruxlash)",47:"Zargarlik, elektronika",50:"Kavsharlash, qalaylash",53:"Antiseptik, qalqonsimon bez",74:"Kesuvchi asboblar, cho'g'lanma tola",78:"Katalizatorlar, zargarlik",79:"Zargarlik, elektronika, zaxira",80:"Termometrlar (eski), lampalar",82:"Akkumulyatorlar, radiatsiyadan himoya",92:"Atom energetikasi"};
function shells(z){const o=[[1,2],[2,2],[2,6],[3,2],[3,6],[4,2],[3,10],[4,6],[5,2],[4,10],[5,6],[6,2],[4,14],[5,10],[6,6],[7,2],[5,14],[6,10],[7,6]];const s=[];let left=z;
  for(const [n,c]of o){if(left<=0)break;const t=Math.min(c,left);s[n-1]=(s[n-1]||0)+t;left-=t}return s.map(x=>x||0)}
const EL=SYM.map((s,i)=>{const z=i+1;return{z,s,n:NAMES[i],m:MASS[i],cat:catOf(z),...pos(z)}});
function elBuild(){if($('nfE'))return;const el=document.createElement('div');el.id='nfE';el.className='nfFull lab';
  el.innerHTML=`<div class="vTop"><div class="vT"><span class="eye"></span><div><b>ELEMENTLAR · MENDELEYEV</b><small>118 ta element · bosing — atom modeli va ma'lumot</small></div></div>
    <div class="vBtns"><input id="eQ" placeholder="Qidirish: Fe, temir, 26…"><button data-e="x" class="x">✕</button></div></div>
   <div class="eMain"><div class="eWrap"><div class="eGrid" id="eGrid"></div><div class="eLeg" id="eLeg"></div></div><div class="eSide" id="eSide"></div></div>`;
  document.body.appendChild(el);
  $('eGrid').innerHTML=EL.map(e=>`<button class="eC" data-z="${e.z}" style="grid-row:${e.r};grid-column:${e.c};--c:${CAT[e.cat][1]}"><i>${e.z}</i><b>${e.s}</b><span>${E(e.n)}</span></button>`).join('')+
    `<div class="eGap" style="grid-row:6;grid-column:3">57–71</div><div class="eGap" style="grid-row:7;grid-column:3">89–103</div>`;
  $('eLeg').innerHTML=Object.entries(CAT).map(([k,c])=>`<button data-cat="${k}" style="--c:${c[1]}"><i></i>${E(c[0])}</button>`).join('');
  el.addEventListener('click',e=>{const c=e.target.closest('[data-z]');if(c)return eSel(+c.dataset.z);const g=e.target.closest('[data-cat]');if(g){const on=g.classList.toggle('on');el.querySelectorAll('[data-cat]').forEach(x=>{if(x!==g)x.classList.remove('on')});
      el.querySelectorAll('.eC').forEach(x=>x.classList.toggle('dim',on&&EL[x.dataset.z-1].cat!==g.dataset.cat));return}
    const b=e.target.closest('[data-e]');if(b){const a=b.dataset.e;if(a==='x')return elClose();const z=+b.dataset.zz;const x=EL[z-1];
      if(a==='ai'){elClose();askJ(`${x.n} (${x.s}, ${x.z}) kimyoviy elementi haqida o'zbekcha batafsil: xossalari, tabiatda uchrashi, olinishi, qo'llanilishi (ayniqsa qurilish va sanoatda), xavfsizlik.`)}
      if(a==='bin'){elClose();askJ(`${x.n} (${x.s}) qanday birikmalar hosil qiladi? Eng muhim 5 ta birikmani formulasi va ishlatilishi bilan jadvalda ber.`)}}});
  $('eQ').oninput=()=>{const q=$('eQ').value.trim().toLowerCase();el.querySelectorAll('.eC').forEach(x=>{const e=EL[x.dataset.z-1];x.classList.toggle('dim',!!q&&!(e.s.toLowerCase()===q||e.n.toLowerCase().includes(q)||String(e.z)===q))})};
  $('eQ').onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'){const q=$('eQ').value.trim().toLowerCase();const f=EL.find(e=>e.s.toLowerCase()===q||String(e.z)===q)||EL.find(e=>e.n.toLowerCase().startsWith(q));if(f)eSel(f.z)}}}
function bohr(z,col){const sh=shells(z);const R=[34,52,70,88,106,124,142];const k=Math.min(1,150/R[sh.length-1]);let h=`<svg viewBox="-165 -165 330 330" class="eAtom"><defs><radialGradient id="eNuc"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="${col}"/></radialGradient></defs>`;
  sh.forEach((n,i)=>{const r=R[i]*k;h+=`<circle r="${r}" fill="none" stroke="${col}" stroke-opacity=".35" stroke-dasharray="2 4"/><g class="eOrb" style="animation-duration:${6+i*3}s;${i%2?'animation-direction:reverse':''}">`;
    for(let j=0;j<n;j++){const a=j/n*Math.PI*2;h+=`<circle cx="${(Math.cos(a)*r).toFixed(1)}" cy="${(Math.sin(a)*r).toFixed(1)}" r="${n>18?2.2:3.2}" fill="${col}" style="filter:drop-shadow(0 0 4px ${col})"/>`}h+='</g>'});
  return h+`<circle r="${14*k+6}" fill="url(#eNuc)" style="filter:drop-shadow(0 0 10px ${col})"/><text y="5" text-anchor="middle" class="eNucT">${z}+</text></svg>`}
function eSel(z){const e=EL[z-1];const c=CAT[e.cat];document.querySelectorAll('#eGrid .eC').forEach(x=>x.classList.toggle('on',+x.dataset.z===z));
  const sh=shells(z);const st=z>100?"noma'lum (sintetik)":GAS.includes(z)?'gaz':LIQ.includes(z)?'suyuq':'qattiq';
  $('eSide').innerHTML=`<div class="eCard" style="--c:${c[1]}"><div class="eTop"><div><i>${z}</i><b>${e.s}</b><span>${E(e.n)}</span></div>${bohr(z,c[1])}</div>
   <dl><dt>Atom massasi</dt><dd>${e.m}</dd><dt>Turkum</dt><dd>${E(c[0])}</dd><dt>Davr / guruh</dt><dd>${e.per} / ${e.f?(e.cat==='lan'?'lantanoidlar':'aktinoidlar'):e.g}</dd>
   <dt>Elektron qavatlar</dt><dd>${sh.join(' · ')}</dd><dt>Holati (20°C)</dt><dd>${st}</dd>${USES[z]?`<dt>Qo'llanilishi</dt><dd>${E(USES[z])}</dd>`:''}</dl>
   <div class="vBtns"><button data-e="ai" data-zz="${z}" class="pri">✦ Batafsil (AI)</button><button data-e="bin" data-zz="${z}">⚗ Birikmalari</button></div>
   <small class="eNote">Qavatlar soddalashtirilgan (Bor modeli); ayrim elementlarda haqiqiy taqsimot biroz farq qiladi.</small></div>`}
function elOpen(o){o=o||{};elBuild();$('nfE').classList.add('on');const q=String(o.symbol||'').trim().toLowerCase();const f=q&&(EL.find(e=>e.s.toLowerCase()===q||String(e.z)===q)||EL.find(e=>e.n.toLowerCase().startsWith(q)));eSel(f?f.z:26)}
function elClose(){const el=$('nfE');if(el)el.classList.remove('on')}

document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if($('nfB')&&$('nfB').classList.contains('on')){if(!$('bModal').hidden)$('bModal').hidden=true;else bodyClose()}else if($('nfE')&&$('nfE').classList.contains('on'))elClose()});
window.nafisLab={_B:B,body:bodyOpen,bodyClose,elements:elOpen,elClose,_EL:EL,_shells:shells};
window.dispatchEvent(new Event('nafis-lab-ready'));