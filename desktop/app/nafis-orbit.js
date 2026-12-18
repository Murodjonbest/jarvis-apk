/* ============ JARVIS · ORBITAL 3D ============
   Yer shari (haqiqiy sun'iy yo'ldosh teksturasi, bulutlar, atmosfera, yulduzlar, yo'ldoshlar),
   joy qidirish va unga uchib borish, globusni bosib koordinata olish,
   MATERIAL rejimi: istalgan rasmni (yoki kamera kadrini) shar/kub/tekislik/silindr/halqa ustida
   aylantirish va kattalashtirish. Sichqoncha/barmoq: aylantirish, g'ildirak/qisish: kattalashtirish. */
import * as THREE from './vendor/three/three.module.min.js';
import { OrbitControls } from './vendor/three/OrbitControls.js';

const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const P2=n=>String(n).padStart(2,'0');
const toast=(t,h)=>{try{showToast(t,h)}catch(e){}};
const DEG=Math.PI/180;
function ll2v(lat,lon,r){const phi=(90-lat)*DEG,th=(lon+180)*DEG;return new THREE.Vector3(-r*Math.sin(phi)*Math.cos(th),r*Math.cos(phi),r*Math.sin(phi)*Math.sin(th))}
function dms(v,pos,neg){const a=Math.abs(v),d=Math.floor(a),m=Math.floor((a-d)*60),s=Math.round(((a-d)*60-m)*60);return `${v>=0?pos:neg} ${d}°${P2(m)}′${P2(s)}″`}

const O={on:false,mode:'earth',r:null,scene:null,cam:null,ctl:null,earth:null,clouds:null,atm:null,mat:null,sats:[],pins:[],raf:0,loc:null,tex:{},shape:'sphere',matTex:null,wire:false};

function build(){
  if($('nfO'))return;
  const el=document.createElement('div');el.id='nfO';el.className='nfFull';
  el.innerHTML=`
  <div class="oCv" id="oCv"></div>
  <svg class="oRing" id="oRing" viewBox="-500 -500 1000 1000" preserveAspectRatio="xMidYMid meet"></svg>
  <div class="oLbl" id="oLbl"></div>
  <div class="oL">
    <button class="oMode on" data-a="earth"><b>01</b>ORBITAL · YER</button>
    <button class="oMode" data-a="material"><b>02</b>MATERIAL · 3D</button>
    <div class="oK"><span>Tizim vaqti</span><b id="oTime">--:--:--</b></div>
    <div class="oK"><span>Kenglik</span><b id="oLat">—</b></div>
    <div class="oK"><span>Uzunlik</span><b id="oLon">—</b></div>
    <div class="oK"><span>Masofa (kamera)</span><b id="oAlt">—</b></div>
    <div class="oK"><span>Joylashuv manbai</span><b id="oSrc">shahar</b></div>
  </div>
  <div class="oR">
    <div class="oBig"><b id="oTemp">--°</b><span id="oCity">—</span></div>
    <div class="oK"><span>Batareya</span><b id="oBat">—</b></div>
    <div class="oSeg" id="oSeg"></div>
    <div class="oK"><span>Tarmoq</span><b id="oNet">—</b></div>
    <div class="oK"><span>Yo'ldoshlar</span><b id="oSat">0</b></div>
  </div>
  <div class="oTop">
    <div class="vT"><span class="eye"></span><div><b>ORBITAL 3D</b><small id="oHint">Aylantiring: sichqoncha/barmoq · Kattalashtiring: g'ildirak/qisish</small></div></div>
    <div class="oSearch" data-only="earth"><input id="oQ" placeholder="Joy qidirish: Toshkent, Parij…"><button data-a="find">➤</button><button data-a="home" title="Mening joyim">⌖</button></div>
    <div class="oMat" data-only="material" hidden>
      <button data-a="file">🖼 Rasm yuklash</button><button data-a="cam">📷 Ko'z</button>
      <select id="oShape"><option value="sphere">Shar</option><option value="box">Kub</option><option value="plane">Tekislik</option><option value="cyl">Silindr</option><option value="torus">Halqa</option></select>
      <button data-a="wire">▦ Karkas</button><button data-a="an">✦ Tahlil</button>
    </div>
    <div class="vBtns"><button data-a="story" id="oStory">📜 Hikoyalar</button><button data-a="wind" id="oWind">🌬 Shamol</button><button data-a="sats" id="oSats" class="on">🛰 Jismlar</button><button data-a="spin" id="oSpin">⟳ Avto</button><button data-a="zin">＋</button><button data-a="zout">－</button><button data-a="reset">⌂</button><button data-a="close" class="x">✕</button></div>
  </div>
  <div class="oInfo" id="oInfo" hidden></div>
  <input type="file" id="oFile" accept="image/*" hidden>`;
  document.body.appendChild(el);
  el.addEventListener('click',e=>{const sl=e.target.closest('[data-sat]');if(sl){satInfo(sl.dataset.sat);return}const b=e.target.closest('[data-a]');if(b)act(b.dataset.a)});
  $('oQ').onkeydown=e=>{if(e.key==='Enter')act('find');e.stopPropagation()};
  $('oFile').onchange=e=>{const f=e.target.files[0];if(f)setMaterial(f);e.target.value=''};
  $('oShape').onchange=()=>{O.shape=$('oShape').value;buildMat()};
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&O.on&&!$('nfA'))close()});
  ringSvg();init3d()}

function ringSvg(){const s=$('oRing');let h='';
  // tashqi shkala
  for(let i=0;i<120;i++){const a=i*3*DEG,r1=440,r2=i%5?452:466;h+=`<line x1="${Math.cos(a)*r1}" y1="${Math.sin(a)*r1}" x2="${Math.cos(a)*r2}" y2="${Math.sin(a)*r2}" class="tk${i%5?'':' b'}"/>`}
  h+=`<g class="spin1"><circle r="410" class="dash"/></g><g class="spin2"><circle r="380" class="dash2"/></g><circle r="470" class="thin"/>`;
  // chap yoy (signal) va o'ng yoy (batareya)
  const arc=(r,a0,a1)=>{const p0=[Math.cos(a0*DEG)*r,Math.sin(a0*DEG)*r],p1=[Math.cos(a1*DEG)*r,Math.sin(a1*DEG)*r];return `M${p0[0]} ${p0[1]} A${r} ${r} 0 0 1 ${p1[0]} ${p1[1]}`};
  h+=`<path d="${arc(485,140,220)}" class="arcBg"/><path id="oArcL" d="${arc(485,140,220)}" class="arcL"/>`;
  h+=`<path d="${arc(485,-40,40)}" class="arcBg"/><path id="oArcR" d="${arc(485,-40,40)}" class="arcR"/>`;
  for(let i=0;i<=10;i++){const a=(140+i*8)*DEG;h+=`<text x="${Math.cos(a)*505}" y="${Math.sin(a)*505}" class="tx">${(10-i)*100}</text>`}
  h+=`<text x="-560" y="-250" class="tx b" transform="rotate(-62 -560 -250)">SIGNAL · ANIQLIK</text><text x="520" y="-260" class="tx b" transform="rotate(62 520 -260)">BATAREYA</text>`;
  s.innerHTML=h}

function tex(url){return O.tex[url]||(O.tex[url]=new THREE.TextureLoader().load(url,t=>{t.colorSpace=THREE.SRGBColorSpace}))}
function init3d(){
  const host=$('oCv');const MOB=matchMedia('(pointer:coarse)').matches||innerWidth<760;const r=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});r.setPixelRatio(Math.min(MOB?1.4:2,window.devicePixelRatio||1));host.appendChild(r.domElement);O.r=r;
  const sc=new THREE.Scene();O.scene=sc;const cam=new THREE.PerspectiveCamera(42,1,0.01,500);cam.position.set(0,0.6,3.4);O.cam=cam;
  const ctl=new OrbitControls(cam,r.domElement);ctl.enableDamping=true;ctl.dampingFactor=.07;ctl.minDistance=1.25;ctl.maxDistance=12;ctl.autoRotate=true;ctl.autoRotateSpeed=.45;ctl.rotateSpeed=.6;ctl.zoomSpeed=.9;O.ctl=ctl;
  const amb=new THREE.AmbientLight(0x6688aa,.55);sc.add(amb);const sun=new THREE.DirectionalLight(0xffffff,2.1);sun.position.set(5,2,4);sc.add(sun);O.sun=sun;O.amb=amb;
  // yulduzlar
  const g=new THREE.BufferGeometry();const N=2600,pos=new Float32Array(N*3);for(let i=0;i<N;i++){const v=new THREE.Vector3().randomDirection().multiplyScalar(60+Math.random()*80);pos.set([v.x,v.y,v.z],i*3)}
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));sc.add(new THREE.Points(g,new THREE.PointsMaterial({color:0x9fdcff,size:.18,sizeAttenuation:true,transparent:true,opacity:.8})));
  // Yer
  const earth=new THREE.Group();O.earth=earth;sc.add(earth);
  const day=tex('vendor/earth/earth-blue-marble.jpg');
  const em=new THREE.MeshPhongMaterial({map:day,bumpMap:tex('vendor/earth/earth-topology.png'),bumpScale:.035,specular:new THREE.Color(0x335577),shininess:14,emissiveMap:tex('vendor/earth/earth-night.jpg'),emissive:new THREE.Color(0xffcc88),emissiveIntensity:.35});
  O.em=em;const globe=new THREE.Mesh(new THREE.SphereGeometry(1,128,128),em);globe.name='globe';earth.add(globe);O.globe=globe;
  const cl=new THREE.Mesh(new THREE.SphereGeometry(1.012,96,96),new THREE.MeshPhongMaterial({map:tex('vendor/earth/earth-clouds.png'),transparent:true,opacity:.45,depthWrite:false}));earth.add(cl);O.clouds=cl;
  const atm=new THREE.Mesh(new THREE.SphereGeometry(1.16,96,96),new THREE.ShaderMaterial({transparent:true,side:THREE.BackSide,blending:THREE.AdditiveBlending,depthWrite:false,
    uniforms:{c:{value:new THREE.Color(0x3fd2ff)}},vertexShader:'varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'uniform vec3 c;varying vec3 n;void main(){float i=pow(0.72-dot(n,vec3(0,0,1.0)),3.2);gl_FragColor=vec4(c,1.0)*i;}'}));earth.add(atm);
  // panjara
  const grid=new THREE.Mesh(new THREE.SphereGeometry(1.03,36,18),new THREE.MeshBasicMaterial({color:0x3fd2ff,wireframe:true,transparent:true,opacity:.05}));earth.add(grid);
  // 🌌 Somon yo'li galaktikasi (protsedural: yulduzlar tasmasi va tumanliklar)
  galaxy(sc);
  // 🛰 Yer atrofidagi haqiqiy jismlar
  buildSats();
  $('oSat').textContent=SATS.length;
  // material obyekti uchun guruh
  O.mat=new THREE.Group();O.mat.visible=false;sc.add(O.mat);
  // bosish → koordinata
  const ray=new THREE.Raycaster(),mv=new THREE.Vector2();let down=null;
  r.domElement.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY];ctl.autoRotate=false;$('oSpin').classList.remove('on')});
  r.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5||O.mode!=='earth')return;
    const b=r.domElement.getBoundingClientRect();mv.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);ray.setFromCamera(mv,cam);
    const hit=ray.intersectObject(globe)[0];if(!hit||!hit.uv)return;const lon=hit.uv.x*360-180,lat=hit.uv.y*180-90;pin(lat,lon,'📍 …',0xffb547,true);info(lat,lon,'Tanlangan nuqta')});
  new ResizeObserver(size).observe(host);size()}

function size(){if(!O.r)return;const h=$('oCv');const w=h.clientWidth,hh=h.clientHeight;if(!w||!hh)return;O.r.setSize(w,hh,false);O.r.domElement.style.width=w+'px';O.r.domElement.style.height=hh+'px';O.cam.aspect=w/hh;O.cam.updateProjectionMatrix()}

function pin(lat,lon,label,color,temp){if(temp){O.pins.filter(p=>p.temp).forEach(p=>O.earth.remove(p.g));O.pins=O.pins.filter(p=>!p.temp)}
  const g=new THREE.Group();const p=ll2v(lat,lon,1.005);g.position.copy(p);g.lookAt(p.clone().multiplyScalar(2));
  g.add(new THREE.Mesh(new THREE.SphereGeometry(.012,12,12),new THREE.MeshBasicMaterial({color})));
  const ring=new THREE.Mesh(new THREE.RingGeometry(.02,.026,40),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.9,side:THREE.DoubleSide}));g.add(ring);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.002,.002,.18,6),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.7}));beam.rotation.x=Math.PI/2;beam.position.z=.09;g.add(beam);
  O.earth.add(g);O.pins.push({g,ring,label,lat,lon,temp});return g}
function flyTo(lat,lon,dist){const tgt=ll2v(lat,lon,1).normalize().multiplyScalar(dist||2.2);const from=O.cam.position.clone();const t0=performance.now();O.ctl.autoRotate=false;$('oSpin').classList.remove('on');
  const step=t=>{const k=Math.min(1,(t-t0)/1400),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;O.cam.position.copy(from.clone().lerp(tgt,e).normalize().multiplyScalar(from.length()+(tgt.length()-from.length())*e));if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step)}

/* --- GPS: siz turgan haqiqiy joy --- */
const GPS_K='jarvis_gps';
function gpsCached(){try{const g=JSON.parse(localStorage.getItem(GPS_K)||'null');return g&&isFinite(g.lat)?g:null}catch(e){return null}}
function gpsSave(p){const g={lat:p.coords.latitude,lon:p.coords.longitude,acc:Math.round(p.coords.accuracy||0),t:Date.now()};try{localStorage.setItem(GPS_K,JSON.stringify(g))}catch(e){}return g}
function gpsGet(fresh){return new Promise((res,rej)=>{if(!navigator.geolocation)return rej({code:9});
  const lo=()=>navigator.geolocation.getCurrentPosition(p=>res(gpsSave(p)),e=>rej(e),{enableHighAccuracy:false,timeout:15000,maximumAge:600000});
  navigator.geolocation.getCurrentPosition(p=>res(gpsSave(p)),e=>{if(e&&e.code===1)rej(e);else lo()},{enableHighAccuracy:true,timeout:fresh?20000:12000,maximumAge:fresh?0:60000})})}
window.jvGps=gpsGet;window.jvGpsCached=gpsCached;
function gpsMsg(txt,btn,fn){let el=$('oGpsM');if(!el){el=document.createElement('div');el.id='oGpsM';el.style.cssText='position:absolute;left:50%;top:150px;transform:translateX(-50%);z-index:30;max-width:92%;background:rgba(6,20,34,.94);border:1px solid rgba(255,200,90,.55);border-radius:14px;padding:10px 12px;color:#ffe9b8;font:600 14px/1.35 Rajdhani,sans-serif;display:flex;gap:10px;align-items:center;box-shadow:0 8px 26px rgba(0,0,0,.5)';$('nfO').appendChild(el)}
  el.innerHTML=`<span style="flex:1">📍 ${txt}</span>${btn?`<button style="flex:none;background:linear-gradient(90deg,rgba(63,210,255,.35),rgba(169,139,255,.35));border:1px solid #3fd2ff;color:#fff;border-radius:10px;padding:6px 10px;font:700 13px Rajdhani,sans-serif">${btn}</button>`:''}<button data-x style="flex:none;background:none;border:0;color:#9cc;font-size:18px">✕</button>`;
  el.hidden=false;el.onclick=e=>{if(e.target.closest('[data-x]')){el.hidden=true;return}if(e.target.tagName==='BUTTON'&&fn){el.hidden=true;fn()}};clearTimeout(el._t);el._t=setTimeout(()=>{el.hidden=true},14000)}
function mePin(g){if(O.me){O.earth.remove(O.me.g);O.pins=O.pins.filter(p=>p!==O.me)}const grp=pin(g.lat,g.lon,'📍 Siz shu yerdasiz',0x46f0a6,false);O.me=O.pins[O.pins.length-1];
  const r=Math.max(.0035,(g.acc||30)/6371000);const acc=new THREE.Mesh(new THREE.CircleGeometry(r,48),new THREE.MeshBasicMaterial({color:0x46f0a6,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false}));grp.add(acc);grp.scale.setScalar(.55);return grp}
async function gpsShow(g,fly,panel){O.loc={lat:g.lat,lon:g.lon,name:'Siz shu yerdasiz',gps:true,acc:g.acc};mePin(g);$('oLat').textContent=dms(g.lat,'N','S');$('oLon').textContent=dms(g.lon,'E','W');
  $('oSrc').textContent='GPS · ±'+(g.acc>=1000?(g.acc/1000).toFixed(1)+' km':(g.acc||'?')+' m');
  if(fly)flyTo(g.lat,g.lon,innerWidth<innerHeight?1.7:1.45);
  if(panel)info(g.lat,g.lon,'📍 Siz shu yerdasiz');
  try{const pn=await Promise.race([placeName(g.lat,g.lon,14),new Promise(r=>setTimeout(()=>r(null),7000))]);let nm=pn&&(pn.city||pn.district||pn.region);if(nm&&(pn.cc==='UZ'||/uzbek|o.zbek|ўзбек|узбек/i.test(String(pn.country||''))))nm=nm.replace(/Kh/g,'X').replace(/kh/g,'x').replace(/^Khavast|^Xavast/,'Xovos');if(nm){O.loc.name=nm;$('oCity').textContent=nm;try{localStorage.setItem('jarvis_gps_place',JSON.stringify({name:nm,district:pn.district||'',region:pn.region||'',country:pn.country||'',t:Date.now()}))}catch(e){}}if(nm&&panel&&$('oPN')&&!$('oInfo').hidden)$('oPN').textContent='📍 '+nm+' — siz shu yerdasiz'}catch(e){}}
async function myGps(fresh,panel){const c=gpsCached();if(c&&(panel||!O.me))gpsShow(c,true,panel);
  try{const g=await gpsGet(fresh);const moved=!c||!O.loc||!O.loc.gps||Math.hypot(g.lat-O.loc.lat,g.lon-O.loc.lon)>.0003;if(moved)await gpsShow(g,true,panel);gpsWatch();return g}
  catch(e){const P=window.__phoneP;
    if(e&&e.code===1)gpsMsg("Joylashuvga ruxsat berilmagan. Sozlamalar → Ruxsatlar → Joylashuv → «Ilova ishlatilayotganda ruxsat».",P?'Sozlamani ochish':'',()=>P&&P.settings({page:'appinfo'}));
    else if(e&&e.code===2)gpsMsg("GPS o'chiq yoki signal yo'q. Telefonda «Joylashuv»ni yoqing.",P?'Yoqish':'',()=>P&&P.settings({page:'location'}));
    else if(!c)gpsMsg("GPS joylashuvni aniqlay olmadi — shahar bo'yicha ko'rsatyapman. Ochiq joyda qayta ⌖ bosing.");
    return null}}
function gpsWatch(){if(O.gw!=null||!navigator.geolocation)return;try{O.gw=navigator.geolocation.watchPosition(p=>{const g=gpsSave(p);if(O.on&&O.loc&&O.loc.gps&&Math.hypot(g.lat-O.loc.lat,g.lon-O.loc.lon)>.0003)gpsShow(g,false,false)},()=>{},{enableHighAccuracy:true,maximumAge:30000,timeout:60000})}catch(e){}}
function gpsStop(){if(O.gw!=null){try{navigator.geolocation.clearWatch(O.gw)}catch(e){}O.gw=null}}
// joy nomi (davlat, viloyat, tuman, shahar) — OpenStreetMap Nominatim
// kirill yozuvidagi joy nomlarini lotinchaga (ruscha, qozoqcha, o'zbekcha kirill)
const CYRL={а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'yo',ж:'j',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'x',ц:'ts',ч:'ch',ш:'sh',щ:'sh',ъ:"'",ы:'i',ь:'',э:'e',ю:'yu',я:'ya',ў:"o'",қ:'q',ғ:"g'",ҳ:'h',і:'i',ә:'a',ө:'o',ү:'u',ң:'ng',ұ:'u',һ:'h',ї:'yi',є:'ye'};
function lat2(s){return String(s||'').replace(/[А-яЁёЎўҚқҒғҲҳІіӘәӨөҮүҢңҰұҺһЇїЄє]+/g,w=>{let o='';for(let i=0;i<w.length;i++){const ch=w[i],lo=ch.toLowerCase();let t=CYRL[lo];if(t==null)t=ch;if(lo==='е'&&(i===0||/[аеёиоуыэюяўaeiou]/i.test(w[i-1])))t='ye';o+=ch!==lo&&t?t[0].toUpperCase()+t.slice(1):t}return o})}
async function placeName(lat,lon,zoom){try{const r=await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=${zoom||10}&extratags=1&namedetails=1&accept-language=uz,en,ru`,{headers:{'Accept':'application/json'}});const j=await r.json();
  if(!j||j.error)return{name:'Ochiq dengiz / okean',full:'',sea:true};const a=j.address||{},x=j.extratags||{};
  const city=lat2(a.city||a.town||a.village||a.hamlet||a.municipality||''),sub=lat2(a.suburb||a.city_district||''),dist=lat2(a.county||a.district||''),reg=lat2(a.state||a.region||a.province||''),cty=lat2(a.country||'');
  const parts=[city,dist,reg,cty].filter((v,i,arr)=>v&&arr.indexOf(v)===i);
  const name=city||dist||reg||cty||lat2(j.name)||"Noma'lum joy";
  return{name,full:parts.join(', '),country:cty,region:reg,district:dist,city,sub,pop:x.population||'',wikidata:x.wikidata||'',wikipedia:x.wikipedia||'',cc:(a.country_code||'').toUpperCase()}}
 catch(e){return{name:"Joy nomi olinmadi (internet?)",full:''}}}
// Vikipediyadan qisqa ma'lumot: avval o'zbekcha, bo'lmasa inglizcha, ruscha
async function wikiInfo(p){try{let title=null,lang=null;
  if(p.wikidata){const j=await(await fetch(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${p.wikidata}&props=sitelinks&sitefilter=uzwiki|enwiki|ruwiki&format=json&origin=*`)).json();const sl=((j.entities||{})[p.wikidata]||{}).sitelinks||{};for(const l of['uz','en','ru'])if(sl[l+'wiki']){title=sl[l+'wiki'].title;lang=l;break}}
  if(!title&&p.wikipedia){const m=p.wikipedia.split(':');lang=m[0];title=m.slice(1).join(':')}
  if(!title)return null;const r=await(await fetch(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g,'_'))}`)).json();
  const t=String(r.extract||'').split(/(?<=[.!?])\s+/).slice(0,3).join(' ');return t?{t,lang,url:r.content_urls&&r.content_urls.mobile&&r.content_urls.mobile.page}:null}catch(e){return null}}
function info(lat,lon,name){const el=$('oInfo');el.hidden=false;$('oLat').textContent=dms(lat,'N','S');$('oLon').textContent=dms(lon,'E','W');
  let place={name:name,full:''};
  el.innerHTML=`<b id="oPN">${E(name)}</b><small id="oPF" style="display:block;color:#9fd6ea;margin:2px 0 4px;font-size:12.5px">${name==='Tanlangan nuqta'?'joy aniqlanmoqda…':''}</small><div id="oPX" class="oPX"></div><span>${lat.toFixed(4)}, ${lon.toFixed(4)}</span><div><button data-i="sat" class="pri">🛰 Yaqinlashtirish</button><button data-i="about">Bu joy haqida</button><button data-i="wx">Ob-havo</button><button data-i="map">Google Maps</button><button data-i="x">✕</button></div>`;
  el.classList.remove('mini','wikiAll');if(!el.dataset.tg){el.dataset.tg=1;el.addEventListener('click',ev=>{if(ev.target.closest('#oPN'))el.classList.toggle('mini');else if(ev.target.closest('.oWiki'))el.classList.toggle('wikiAll')})}
  if(name==='Tanlangan nuqta'){if($('oPN'))$('oPN').textContent='📍 Joy aniqlanmoqda…';
    placeName(lat,lon,10).then(async p=>{place=p;const tp=O.pins.find(q=>q.temp);if(tp)tp.label=p.name;if(!$('oPN'))return;
      $('oPN').textContent=p.name;$('oPF').textContent=p.full&&p.full!==p.name?p.full:'';
      const rows=[['🏳','Davlat',p.country],['🗺','Viloyat / hudud',p.region],['🏘','Tuman',p.district],['🏙','Shahar / qishloq',p.city],['👥','Aholisi',p.pop?Number(String(p.pop).replace(/\D/g,'')).toLocaleString('ru-RU')+' kishi':'']].filter(r=>r[2]&&!(r[1]==='Shahar / qishloq'&&r[2]===p.name&&!p.district));
      const box=$('oPX');if(box)box.innerHTML=rows.map(r=>`<div class="oRow"><i>${r[0]}</i><span>${r[1]}</span><b>${E(r[2])}</b></div>`).join('')+'<div class="oWiki" id="oWk"></div>';
      fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m&timezone=auto`).then(r=>r.json()).then(r=>{const b2=$('oPX');if(!b2||!r.current)return;const d=document.createElement('div');d.className='oRow';d.innerHTML=`<i>🌡</i><span>Hozir</span><b>${Math.round(r.current.temperature_2m)}° · ${(window.WCODE||{})[r.current.weather_code]||''} · 💨 ${Math.round(r.current.wind_speed_10m)} km/s</b>`;b2.insertBefore(d,$('oWk'))}).catch(()=>{});
      const w=await wikiInfo(p);const wk=$('oWk');if(wk&&w)wk.innerHTML=`<p>${E(w.t)}</p><small>Manba: Vikipediya (${w.lang})</small>`})}
  el.onclick=async e=>{const b=e.target.closest('[data-i]');if(!b)return;const a=b.dataset.i;
    if(a==='x'){el.hidden=true;return}
    if(a==='sat'){satMap(lat,lon,place.name);return}
    if(a==='map'){const u=`https://www.google.com/maps/@${lat},${lon},12z/data=!3m1!1e3`;try{jarvisNative.open(u)}catch(x){window.open(u,'_blank')}return}
    if(a==='about'){close();try{ask(`${lat.toFixed(4)}, ${lon.toFixed(4)} koordinatadagi joy${place.full?' ('+place.full+')':name!=='Tanlangan nuqta'?' ('+name+')':''} haqida qisqa ma'lumot ber: qaysi davlat va hudud, iqlimi, aholisi, iqtisodi, qiziqarli faktlar.`,{fast:true})}catch(x){}return}
    if(a==='wx'){b.textContent='…';try{const r=await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m&timezone=auto`)).json();
      b.textContent=`${Math.round(r.current.temperature_2m)}° · ${(window.WCODE||{})[r.current.weather_code]||''} · 💨${Math.round(r.current.wind_speed_10m)}`}catch(x){b.textContent='olinmadi'}}}}
/* --- 🛰 Sun'iy yo'ldosh xaritasi (Google Earth kabi): ko'cha darajasigacha yaqinlashtirish, chegaralar va nomlar --- */
function needLeaflet(){if(window.L&&L.map)return Promise.resolve();return new Promise((ok,no)=>{if(!document.querySelector('link[data-lf]')){const l=document.createElement('link');l.rel='stylesheet';l.href='vendor/leaflet/leaflet.css';l.dataset.lf=1;document.head.appendChild(l)}
  const sc=document.createElement('script');sc.src='vendor/leaflet/leaflet.js';sc.onload=()=>ok();sc.onerror=()=>no(new Error('xarita yuklanmadi'));document.head.appendChild(sc)})}
async function satMap(lat,lon,label){let w=$('oSatMap');
  if(!w){w=document.createElement('div');w.id='oSatMap';w.innerHTML=`<div class="sTop"><button data-s="x" class="sBack">← Yer shari</button><b id="sTitle">Xarita</b><div class="sSw"><button data-s="sat" class="on">🛰 Sun'iy yo'ldosh</button><button data-s="map">🗺 Xarita</button></div></div><div id="sMap"></div><div id="sInfo"></div>`;$('nfO').appendChild(w);
    w.addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(!b)return;const a=b.dataset.s;if(a==='x'){w.classList.remove('on');return}
      if((a==='sat'||a==='map')&&O.lf){w.querySelectorAll('.sSw button').forEach(x=>x.classList.toggle('on',x===b));O.lf.removeLayer(a==='sat'?O.lfMap:O.lfSat);O.lf.removeLayer(O.lfLbl);(a==='sat'?O.lfSat:O.lfMap).addTo(O.lf);if(a==='sat')O.lfLbl.addTo(O.lf)}
      if(a==='about'&&O.lfP){const p=O.lfP;w.classList.remove('on');close();try{ask(`${p.lat.toFixed(5)}, ${p.lon.toFixed(5)} koordinatadagi joy (${p.full||p.name}) haqida qisqa ma'lumot ber: qaysi hudud, nima joylashgan, qiziqarli faktlar.`,{fast:true})}catch(x){}}})}
  w.classList.add('on');$('sTitle').textContent=label||'Xarita';
  try{await needLeaflet()}catch(e){$('sInfo').textContent='Xarita yuklanmadi: '+e.message;return}
  if(!O.lf){O.lf=L.map('sMap',{zoomControl:true,attributionControl:true,worldCopyJump:true});
    O.lfSat=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'Tasvir © Esri, Maxar, Earthstar Geographics'});
    O.lfLbl=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'Chegaralar © Esri'});
    O.lfMap=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'});
    O.lfSat.addTo(O.lf);O.lfLbl.addTo(O.lf);O.lfMk=L.circleMarker([lat,lon],{radius:9,color:'#ffb547',weight:3,fillColor:'#ffb547',fillOpacity:.35}).addTo(O.lf);
    O.lf.on('click',async ev=>{const p=ev.latlng;O.lfMk.setLatLng(p);$('sInfo').innerHTML='📍 aniqlanmoqda…';const z=O.lf.getZoom();const r=await placeName(p.lat,p.lng,Math.min(18,Math.max(8,z)));
      O.lfP={lat:p.lat,lon:p.lng,name:r.name,full:r.full};$('sInfo').innerHTML=`<b>📍 ${E(r.full||r.name)}</b><span>${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}</span><button data-s="about">Bu joy haqida</button>`})}
  O.lfMk.setLatLng([lat,lon]);O.lf.setView([lat,lon],label&&/dengiz|okean/i.test(label)?5:11);setTimeout(()=>O.lf.invalidateSize(),60);
  O.lfP={lat,lon,name:label,full:label};$('sInfo').innerHTML=`<b>📍 ${E(label||'')}</b><span>Barmoq bilan yaqinlashtiring · istalgan joyni bosing — nomi chiqadi</span>`}
async function geocode(q){const r=await (await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&name='+encodeURIComponent(q))).json();const g=r&&r.results&&r.results[0];if(!g)throw new Error('topilmadi');return g}

/* --- material --- */
function setMaterial(blob){const u=URL.createObjectURL(blob);O.matBlob=blob;new THREE.TextureLoader().load(u,t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(O.matTex)O.matTex.dispose();O.matTex=t;O.matAspect=t.image.width/t.image.height;mode('material');buildMat()})}
function buildMat(){O.mat.clear();if(!O.matTex){O.mat.add(new THREE.Mesh(new THREE.TorusKnotGeometry(.55,.18,220,32),new THREE.MeshStandardMaterial({color:0x3fd2ff,metalness:.6,roughness:.25,wireframe:O.wire})));return}
  const a=O.matAspect||1;let geo;
  switch(O.shape){case 'box':geo=new THREE.BoxGeometry(1.3,1.3,1.3);break;case 'plane':geo=new THREE.PlaneGeometry(1.8*Math.min(1.6,a),1.8*Math.min(1.6,a)/a,1,1);break;
    case 'cyl':geo=new THREE.CylinderGeometry(.7,.7,1.5,96,1,false);break;case 'torus':geo=new THREE.TorusGeometry(.7,.28,64,160);break;default:geo=new THREE.SphereGeometry(.95,128,128)}
  const m=new THREE.MeshStandardMaterial({map:O.matTex,roughness:.55,metalness:.08,side:THREE.DoubleSide,wireframe:O.wire});O.mat.add(new THREE.Mesh(geo,m));
  if(O.wire)O.mat.add(new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0x3fd2ff,wireframe:true,transparent:true,opacity:.25})))}
function mode(m){O.mode=m;O.earth.visible=m==='earth';if(O.satG)O.satG.visible=m==='earth';if(O.galaxy)O.galaxy.visible=true;O.mat.visible=m==='material';
  document.querySelectorAll('#nfO .oMode').forEach(b=>b.classList.toggle('on',b.dataset.a===m));
  document.querySelectorAll('#nfO [data-only]').forEach(x=>x.hidden=x.dataset.only!==m);$('oInfo').hidden=true;$('oLbl').innerHTML='';
  if(m==='material'){if(!O.mat.children.length)buildMat();O.ctl.minDistance=.8}else O.ctl.minDistance=1.25;act('reset')}

async function act(a){const c=O.ctl;
  if(a==='wind'){const on=!O.wind||!O.wind.on;$('oWind').classList.toggle('on',on);if(on)windOn();else windOff();return}
  if(a==='sats'){const on=!$('oSats').classList.contains('on');$('oSats').classList.toggle('on',on);if(O.satG)O.satG.visible=on;O.satsOff=!on;return}
  if(a==='close')return close();
  if(a==='story'){if(window.nafisStory)window.nafisStory.menu();return}
  if(a==='earth'||a==='material')return mode(a);
  if(a==='spin'){c.autoRotate=!c.autoRotate;$('oSpin').classList.toggle('on',c.autoRotate);return}
  if(a==='zin'||a==='zout'){const d=O.cam.position.length()*(a==='zin'?.8:1.25);O.cam.position.setLength(Math.max(c.minDistance,Math.min(c.maxDistance,d)));return}
  if(a==='reset'){O.cam.position.set(0,.6,O.mode==='earth'?3.4:3);c.target.set(0,0,0);return}
  if(a==='home'){toast('Joylashuv aniqlanmoqda…','GPS');myGps(true,true).then(g=>{if(!g&&O.loc){flyTo(O.loc.lat,O.loc.lon);info(O.loc.lat,O.loc.lon,O.loc.name)}});return}
  if(a==='find'){const q=$('oQ').value.trim();if(!q)return;try{const g=await geocode(q);pin(g.latitude,g.longitude,g.name,0xff5d73,true);flyTo(g.latitude,g.longitude);info(g.latitude,g.longitude,[g.name,g.country].filter(Boolean).join(', '))}catch(e){toast('Joy topilmadi: '+q,'ORBITAL')}return}
  if(a==='file')return $('oFile').click();
  if(a==='cam'){if(window.nafisKo){close();window.nafisKo.open()}return}
  if(a==='wire'){O.wire=!O.wire;buildMat();return}
  if(a==='an'){if(O.matBlob&&window.nafisKo)window.nafisKo.analyze(O.matBlob,'material');else toast('Avval rasm yuklang','ORBITAL');return}}

/* --- HUD ma'lumotlari --- */
async function hudData(){
  try{const city=(typeof myCity==='function'?myCity():localStorage.getItem('jarvis_city'))||'Guliston';$('oCity').textContent=city;$('oSrc').textContent='shahar · '+city;
    const gc=gpsCached();if(!O.loc&&gc&&Date.now()-gc.t<6*3600e3){gpsShow(gc,false,false)}if(!O.loc){const g=await geocode(city);O.loc={lat:g.latitude,lon:g.longitude,name:g.name};pin(g.latitude,g.longitude,g.name,0x46f0a6,false);$('oLat').textContent=dms(g.latitude,'N','S');$('oLon').textContent=dms(g.longitude,'E','W')}
    if(window.weatherNow){const w=await window.weatherNow();$('oTemp').textContent=w.temp+'°C'}}catch(e){}
  try{if(navigator.getBattery){const b=await navigator.getBattery();const p=Math.round(b.level*100);$('oBat').textContent=p+'%'+(b.charging?' ⚡':'');
    $('oSeg').innerHTML=Array.from({length:20},(_,i)=>`<i class="${i<p/5?'on':''}"></i>`).join('');setArc('oArcR',p)}}catch(e){}
  const cn=navigator.connection;$('oNet').textContent=navigator.onLine?((cn&&cn.effectiveType||'onlayn').toUpperCase()+(cn&&cn.downlink?' · '+cn.downlink+' Mb/s':'')):'oflayn';
  setArc('oArcL',navigator.onLine?(cn&&cn.downlink?Math.min(100,cn.downlink*10):80):5)}
function setArc(id,p){const el=$(id);if(!el)return;const L=el.getTotalLength();el.style.strokeDasharray=`${L*p/100} ${L}`}

function loop(t){if(!O.on)return;O.raf=requestAnimationFrame(loop);
  O.ctl.update();if(O.clouds)O.clouds.rotation.y+=.00025;
  satTick();windTick();autoMap(t);
  {const ps=Math.max(.1,Math.min(1,(O.cam.position.length()-1)/1.3));O.pins.forEach(p=>{const k=1+((t/900)%1)*1.6;p.ring.scale.set(k,k,k);p.ring.material.opacity=1-((t/900)%1);const b=p===O.me?.55:1;p.g.scale.setScalar(ps*b)})}
  if(O.mode==='material'&&O.mat.children[0]&&!O.ctl.autoRotate)O.mat.rotation.y+=0;
  O.r.render(O.scene,O.cam);
  // yorliqlar (2D)
  if(((t|0)%3)===0){const W=O.r.domElement.clientWidth,H=O.r.domElement.clientHeight;let h='';const v=new THREE.Vector3();
    if(O.mode==='earth'){O.sats.filter(s=>s.lbl&&!O.satsOff).forEach(s=>{s.sat.getWorldPosition(v);const cn=O.cam.position.clone().normalize();const behind=v.clone().normalize().dot(cn)<0&&v.clone().sub(O.cam.position).length()>O.cam.position.length();v.project(O.cam);if(v.z>1||behind||Math.abs(v.x)>1.05||Math.abs(v.y)>1.05)return;
        h+=`<div class="sl" data-sat="${s.k}" style="left:${(v.x+1)/2*W}px;top:${(1-v.y)/2*H}px">${s.ic} ${E(s.lbl)}</div>`});
      O.pins.forEach(p=>{p.g.getWorldPosition(v);const n=v.clone().normalize();if(n.dot(O.cam.position.clone().normalize())<.15)return;v.project(O.cam);h+=`<div class="pl" style="left:${(v.x+1)/2*W}px;top:${(1-v.y)/2*H}px">${E(p.label)}</div>`})}
    $('oLbl').innerHTML=h}
  if(((t|0)%30)===0){const d=O.cam.position.length();$('oAlt').textContent=O.mode==='earth'?Math.round((d-1)*6371).toLocaleString('ru-RU')+' km':d.toFixed(2)+' m'}}

/* ===================== 🌌 GALAKTIKA ===================== */
function softTex(){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,255,255,.35)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);const t=new THREE.CanvasTexture(c);return t}
function galaxy(sc){const G=new THREE.Group();O.galaxy=G;const tilt=new THREE.Euler(1.05,0.3,0.4);const R=150;const st=softTex();
  const band=(n,spread,size,cols,op)=>{const pos=new Float32Array(n*3),col=new Float32Array(n*3);const c=new THREE.Color();
    for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2;const core=Math.exp(-Math.pow((a-Math.PI)/0.9,2));const w=(Math.random()+Math.random()+Math.random()-1.5)*spread*(1+core*1.6);
      const v=new THREE.Vector3(Math.cos(a),w,Math.sin(a)).normalize().multiplyScalar(R*(0.92+Math.random()*.16)).applyEuler(tilt);pos.set([v.x,v.y,v.z],i*3);
      c.set(cols[(Math.random()*cols.length)|0]);const k=.55+Math.random()*.45+core*.4;col.set([c.r*k,c.g*k,c.b*k],i*3)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));
    G.add(new THREE.Points(g,new THREE.PointsMaterial({size,map:st,vertexColors:true,transparent:true,opacity:op,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true})))};
  band(18000,.10,1.5,[0xfff4e0,0xdfe8ff,0xffe2b8,0xcfdcff],.95);
  band(3000,.06,7,[0x8a6cff,0x4f7dff,0xff9a6a,0xb08cff],.22);
  band(900,.035,18,[0x6d5cff,0x3a8bff,0xff8a50],.12);
  sc.add(G)}

/* ===================== 🛰 YER ATROFIDAGI JISMLAR ===================== */
// alt km, inc°, per (daqiqa), v km/s. rr — ko'rinish radiusi (LEO kattalashtirilgan, GEO/GPS siqilgan, Oy — uzoqda)
const SATS=[
 {k:'iss',ic:'🧑‍🚀',lbl:'XKS',n:'XKS — Xalqaro kosmik stansiya',alt:420,inc:51.64,per:92.7,v:7.66,c:0xffb547,live:1,t:"Odamlar doimiy yashaydigan kosmik stansiya (2000-yildan). Bortida 3–7 nafar kosmonavt; AQSh, Rossiya, Yevropa, Yaponiya, Kanada birgalikda boshqaradi. Kechasi oddiy ko'z bilan yorqin yulduzdek ko'rinadi."},
 {k:'tiangong',ic:'🏯',lbl:'Tiangong',n:"Tiangong — Xitoy kosmik stansiyasi",alt:390,inc:41.5,per:91.5,v:7.68,c:0xff6b6b,raan:120,t:"Xitoyning doimiy kosmik stansiyasi (2021-yildan), bortida 3 nafar taykonavt."},
 {k:'hubble',ic:'🔭',lbl:'Hubble',n:'Hubble kosmik teleskopi',alt:535,inc:28.5,per:95.4,v:7.59,c:0x9fe8ff,raan:200,t:"1990-yildan beri koinotni suratga olayotgan teleskop: uzoq galaktikalar, tumanliklar, sayyoralar."},
 {k:'starlink',ic:'📡',lbl:'Starlink',n:"Starlink — sun'iy yo'ldosh interneti",alt:550,inc:53,per:95.6,v:7.59,c:0xd9e2ff,raan:60,group:36,t:"SpaceX kompaniyasining minglab kichik sun'iy yo'ldoshlari — butun dunyoga internet tarqatadi (O'zbekistonda ham ishlaydi)."},
 {k:'noaa',ic:'🌦',lbl:'NOAA-20',n:"NOAA-20 — ob-havo sun'iy yo'ldoshi",alt:825,inc:98.7,per:101.4,v:7.45,c:0x7dffb0,raan:300,t:"Qutbdan qutbga uchib, butun Yer ob-havosini kuniga 2 marta suratga oladi; prognozlar shu ma'lumotga tayanadi."},
 {k:'sentinel',ic:'🛰',lbl:'Sentinel-2',n:"Sentinel-2 — Yerni kuzatish",alt:786,inc:98.6,per:100.6,v:7.45,c:0x67e0a0,raan:20,t:"Yevropa (Kopernik dasturi) sun'iy yo'ldoshi: ekinlar, o'rmon, suv, qurilish o'zgarishlarini 10 m aniqlikda kuzatadi."},
 {k:'gps',ic:'📍',lbl:'GPS',n:"GPS — navigatsiya sun'iy yo'ldoshlari",alt:20200,inc:55,per:718,v:3.87,c:0x5fd0ff,raan:0,group:6,t:"AQShning 31 ta navigatsiya sun'iy yo'ldoshi: telefoningizdagi xarita va joylashuv shu signallardan hisoblanadi."},
 {k:'glonass',ic:'🧭',lbl:'GLONASS',n:'GLONASS — Rossiya navigatsiyasi',alt:19100,inc:64.8,per:676,v:3.95,c:0xffd36b,raan:90,group:4,t:"Rossiyaning navigatsiya tizimi; telefonlar GPS bilan birga ishlatib, aniqlikni oshiradi."},
 {k:'geo',ic:'📺',lbl:'Geostatsionar',n:"Geostatsionar sun'iy yo'ldoshlar (TV, aloqa, ob-havo)",alt:35786,inc:0,per:1436,v:3.07,c:0xc58bff,geo:[55,13,90,-75,140,36],t:"Ekvator ustida Yer bilan bir xil tezlikda aylanadi — osmonda bir joyda 'turib qoladi'. Sun'iy yo'ldosh TV antennalari shularga qaratiladi (masalan Yamal, Hot Bird, Himawari, GOES)."},
 {k:'moon',ic:'🌙',lbl:'Oy',n:'Oy — Yerning tabiiy yo\'ldoshi',alt:384400,inc:5.1,per:39343,v:1.02,c:0xdddddd,raan:0,t:"Yerdan o'rtacha 384 400 km uzoqlikda; 27,3 kunda Yerni bir aylanadi. Diametri 3474 km — Yernikidan ≈ 4 marta kichik."}];
function satR(alt){return alt>300000?7.4:alt>15000?1+alt/6371*.48:1+alt/6371*3.2}
function satLL(s,u,raan){const i=s.inc*DEG,O_=raan*DEG;const lat=Math.asin(Math.sin(i)*Math.sin(u))/DEG;const lon=(O_+Math.atan2(Math.cos(i)*Math.sin(u),Math.cos(u)))/DEG;return[lat,((lon+540)%360)-180]}
function buildSats(){const G=new THREE.Group();O.satG=G;O.earth.add(G);O.sats=[];
  for(const s of SATS){const rr=satR(s.alt);const n=s.geo?s.geo.length:(s.group||1);
    for(let j=0;j<n;j++){const raan=(s.raan||0)+(s.group?j*(s.k==='starlink'?(j%3)*120:360/n):0);const u0=s.group?j*(s.k==='starlink'?(Math.floor(j/3)*30)*DEG:2*Math.PI/n*1.7):Math.random()*6.28;
      const isMoon=s.k==='moon';const mesh=new THREE.Mesh(new THREE.SphereGeometry(isMoon?.27:(j===0?.022:.012),isMoon?48:10,isMoon?48:10),isMoon?new THREE.MeshPhongMaterial({color:0xbdbdbd,shininess:2}):new THREE.MeshBasicMaterial({color:s.c}));G.add(mesh);
      // orbita chizig'i (har turdan bittasi; Starlink — 3 tekislik)
      if(!s.live&&!s.geo&&(j===0||(s.k==='starlink'&&j<3))){const pts=[];for(let k=0;k<=160;k++){const [la,lo]=satLL(s,k/160*Math.PI*2,raan);pts.push(ll2v(la,lo,rr))}
        G.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:s.c,transparent:true,opacity:isMoon?.18:.22})))}
      O.sats.push({...s,sat:mesh,rr,raan,u0,j,lbl:j===0?s.lbl:null})}}
  // XKS izi (oxirgi joylari)
  O.issTrail=[];O.issLine=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xffb547,transparent:true,opacity:.6}));G.add(O.issLine);
  issFetch();clearInterval(O.issT);O.issT=setInterval(()=>{if(O.on)issFetch()},5000)}
async function issFetch(){try{const r=await (await fetch('https://api.wheretheiss.at/v1/satellites/25544')).json();O.iss={lat:r.latitude,lon:r.longitude,alt:r.altitude,v:r.velocity/3600,at:Date.now()};
  O.issTrail.push(ll2v(r.latitude,r.longitude,satR(420)));if(O.issTrail.length>120)O.issTrail.shift();if(O.issTrail.length>1)O.issLine.geometry.setFromPoints(O.issTrail)}catch(e){}}
function satTick(){if(!O.sats||!O.sats.length)return;const t=Date.now()/1000;
  for(const s of O.sats){if(s.geo){s.sat.position.copy(ll2v(0,s.geo[s.j],s.rr));continue}
    if(s.live&&O.iss&&Date.now()-O.iss.at<20000){s.sat.position.copy(ll2v(O.iss.lat,O.iss.lon,s.rr));continue}
    const u=s.u0+2*Math.PI*t/(s.per*60);const [la,lo]=satLL(s,u,s.raan);s.sat.position.copy(ll2v(la,lo,s.rr))}}
function satInfo(k){const s=SATS.find(x=>x.k===k);if(!s)return;const el=$('oInfo');el.hidden=false;const live=s.live&&O.iss;
  const row=(a,b)=>`<div style="display:flex;justify-content:space-between;gap:14px;width:100%;font-size:13.5px"><span style="color:#8fb9cc">${a}</span><b style="font-size:13.5px">${b}</b></div>`;
  el.innerHTML=`<b>${s.ic} ${E(s.n)}</b><small style="display:block;color:#cfeefc;margin:4px 0 6px;max-width:330px;line-height:1.35;font-size:13px;text-align:left">${E(s.t)}</small>
   ${row('Balandlik',(live?Math.round(O.iss.alt):s.alt).toLocaleString('ru-RU')+' km')}${row('Tezlik',(live?O.iss.v.toFixed(2):s.v)+' km/s')}${row('Yerni aylanish',s.per>3000?(s.per/1440).toFixed(1)+' kun':s.per>200?(s.per/60).toFixed(1)+' soat':s.per+' daqiqa')}${row("Orbita og'ishi",s.inc+'°')}
   ${live?row('Hozir ustida',`${O.iss.lat.toFixed(1)}°, ${O.iss.lon.toFixed(1)}° (jonli)`):''}<div><button data-i="ask">Batafsil</button><button data-i="x">✕</button></div>`;
  el.onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;if(b.dataset.i==='x'){el.hidden=true;return}close();try{ask(`${s.n} haqida qiziqarli va sodda tushuntir: nima uchun kerak, qanday ishlaydi, qachon uchirilgan, qiziq faktlar.`,{fast:true})}catch(x){}}}

/* ===================== 🌬 SHAMOL OQIMI (Open-Meteo, jonli) ===================== */
async function windOn(){if(!O.wind){O.wind={on:false,grid:null}}O.wind.on=true;const leg=$('oWindLeg')||(()=>{const d=document.createElement('div');d.id='oWindLeg';d.className='oWindLeg';$('nfO').appendChild(d);return d})();leg.hidden=false;leg.innerHTML='🌬 Shamol ma\'lumoti yuklanmoqda…';
  if(!O.wind.grid||Date.now()-O.wind.at>30*60000){try{const LA=[],LO=[];for(let la=-60;la<=70;la+=10)for(let lo=-180;lo<180;lo+=15){LA.push(la);LO.push(lo)}
      const r=await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${LA.join(',')}&longitude=${LO.join(',')}&current=wind_speed_10m,wind_direction_10m,temperature_2m&wind_speed_unit=ms`)).json();
      const arr=Array.isArray(r)?r:[r];if(arr.length!==LA.length||arr.some(x=>!x||!x.current))throw new Error('to\'liq emas');O.wind.grid=arr.map((x,i)=>{const sp=+x.current.wind_speed_10m||0,d=(+x.current.wind_direction_10m||0)*DEG;return{la:LA[i],lo:LO[i],u:-sp*Math.sin(d),v:-sp*Math.cos(d),sp,t:x.current.temperature_2m}});O.wind.at=Date.now()}
    catch(e){leg.innerHTML='🌬 Shamol ma\'lumoti olinmadi (internet?)';return}}
  if(!O.wind.on)return;buildWind();const mx=Math.max(...O.wind.grid.map(g=>g.sp));
  leg.innerHTML=`<b>🌬 Shamol oqimi · hozir</b><span class="sc"><i style="background:#3fa9ff"></i>0–5 <i style="background:#3fffd2"></i>5–10 <i style="background:#ffe14d"></i>10–15 <i style="background:#ff5a4d"></i>15+ m/s</span><small>Eng kuchli: ${mx.toFixed(0)} m/s · Har qanday nuqtani bosing → harorat va shamol</small>`}
function windOff(){if(O.wind){O.wind.on=false;if(O.wind.mesh){O.earth.remove(O.wind.mesh);O.wind.mesh.geometry.dispose();O.wind.mesh=null}}const l=$('oWindLeg');if(l)l.hidden=true}
function windAt(la,lo){const g=O.wind.grid;if(!g||!g.length)return{u:0,v:0,sp:0};const fla=Math.max(-60,Math.min(70,la)),flo=((lo+180)%360+360)%360-180;
  const i0=Math.min(13,Math.max(0,Math.floor((fla+60)/10))),j0=Math.floor((flo+180)/15)%24;const i1=Math.min(13,i0+1),j1=(j0+1)%24;const ty=Math.min(1,Math.max(0,(fla+60)/10-i0)),tx=((flo+180)/15)-Math.floor((flo+180)/15);
  const G=(i,j)=>g[i*24+j];const a=G(i0,j0),b=G(i0,j1),c=G(i1,j0),d=G(i1,j1);const m=(p,q,k)=>p+(q-p)*k;
  return{u:m(m(a.u,b.u,tx),m(c.u,d.u,tx),ty),v:m(m(a.v,b.v,tx),m(c.v,d.v,tx),ty)}}
function buildWind(){if(O.wind.mesh)return;const N=2400;O.wind.p=[];for(let i=0;i<N;i++)O.wind.p.push(spawn());
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*6),3));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(N*6),3));
  O.wind.mesh=new THREE.LineSegments(g,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));O.earth.add(O.wind.mesh)}
function spawn(){return{la:Math.asin(Math.random()*1.7-.85)/DEG,lo:Math.random()*360-180,age:Math.random()*80|0}}
const WCOL=[[0,0x3fa9ff],[5,0x3fffd2],[10,0xffe14d],[15,0xff5a4d]];
function windTick(){const w=O.wind;if(!w||!w.on||!w.mesh)return;const pos=w.mesh.geometry.attributes.position.array,col=w.mesh.geometry.attributes.color.array;const c=new THREE.Color();
  w.p.forEach((p,i)=>{p.age++;if(p.age>90||Math.abs(p.la)>75){Object.assign(p,spawn(),{age:0})}
    const {u,v}=windAt(p.la,p.lo);const sp=Math.hypot(u,v);const k=.018;const la2=p.la+v*k,lo2=p.lo+u*k/Math.max(.2,Math.cos(p.la*DEG));
    const a=ll2v(p.la,p.lo,1.018),b=ll2v(la2+(la2-p.la)*6,lo2+(lo2-p.lo)*6,1.018);pos.set([a.x,a.y,a.z,b.x,b.y,b.z],i*6);
    c.set(sp<5?WCOL[0][1]:sp<10?WCOL[1][1]:sp<15?WCOL[2][1]:WCOL[3][1]);const f=Math.min(1,p.age/10)*Math.min(1,(90-p.age)/15);col.set([c.r*f*.25,c.g*f*.25,c.b*f*.25,c.r*f,c.g*f,c.b*f],i*6);
    p.la=la2;p.lo=((lo2+540)%360)-180});
  w.mesh.geometry.attributes.position.needsUpdate=true;w.mesh.geometry.attributes.color.needsUpdate=true}

/* ===================== 🔎 Yaqinlashtirganda xarita o'zi ochiladi ===================== */
function autoMap(t){if((t|0)%12)return;const d=O.cam.position.length();let c=$('oNear');
  const show=O.mode==='earth'&&!O.noAuto&&!O.mapLock&&d<1.42;if(!show){if(c)c.hidden=true;return}
  if(!c){c=document.createElement('button');c.id='oNear';c.textContent="🛰 Yaqin xarita";c.style.cssText='position:absolute;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 22px);z-index:22;background:linear-gradient(90deg,rgba(63,210,255,.35),rgba(169,139,255,.35));border:1px solid #3fd2ff;color:#fff;border-radius:999px;padding:9px 18px;white-space:nowrap;font:700 15px Rajdhani,sans-serif;box-shadow:0 6px 22px rgba(0,0,0,.5)';c.onclick=()=>{c.hidden=true;openNear()};$('nfO').appendChild(c)}
  const inf=$('oInfo');c.style.bottom=inf&&!inf.hidden?(inf.offsetHeight+30)+'px':'calc(env(safe-area-inset-bottom) + 22px)';c.hidden=false}
function openNear(){if(O.mapLock)return;
  O.mapLock=true;const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(0,0),O.cam);const hit=ray.intersectObject(O.globe)[0];
  if(!hit||!hit.uv){O.mapLock=false;return}const lon=hit.uv.x*360-180,lat=hit.uv.y*180-90;
  satMap(lat,lon,'aniqlanmoqda…');placeName(lat,lon,10).then(p=>{const tt=$('sTitle');if(tt)tt.textContent=p.full||p.name;if(O.lfP){O.lfP.name=p.name;O.lfP.full=p.full}});
  const w=$('oSatMap');const back=()=>{if(w&&!w.classList.contains('on')){O.cam.position.setLength(2.3);setTimeout(()=>{O.mapLock=false},800);clearInterval(O.mapW)}};clearInterval(O.mapW);O.mapW=setInterval(back,400)}

let clk=0;
function open(o){o=o||{};build();$('nfO').classList.add('on');O.on=true;size();cancelAnimationFrame(O.raf);O.raf=requestAnimationFrame(loop);
  clearInterval(clk);clk=setInterval(()=>{const n=new Date();$('oTime').textContent=`${P2(n.getHours())}:${P2(n.getMinutes())}:${P2(n.getSeconds())}`},1000);
  hudData();
  if(o.material)setMaterial(o.material);else mode(o.mode||'earth');
  if(o.place){$('oQ').value=o.place;setTimeout(()=>act('find'),400)}else if(!o.material&&!o.story&&(o.mode||'earth')==='earth')setTimeout(()=>myGps(false,!!o.me),300)}
function close(){O.on=false;gpsStop();try{window.nafisStory&&window.nafisStory.off()}catch(e){}cancelAnimationFrame(O.raf);clearInterval(clk);const el=$('nfO');if(el)el.classList.remove('on')}

/* --- bosh ekran uchun kichik globus --- */
function mini(host){const r=new THREE.WebGLRenderer({antialias:true,alpha:true});r.setPixelRatio(Math.min(2,window.devicePixelRatio||1));host.appendChild(r.domElement);
  const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(35,1,.1,20);cam.position.set(0,.35,3.3);cam.lookAt(0,0,0);
  sc.add(new THREE.AmbientLight(0x6688aa,.6));const l=new THREE.DirectionalLight(0xffffff,2);l.position.set(4,1,3);sc.add(l);
  const g=new THREE.Mesh(new THREE.SphereGeometry(1,64,64),new THREE.MeshPhongMaterial({map:tex('vendor/earth/earth-blue-marble.jpg'),bumpMap:tex('vendor/earth/earth-topology.png'),bumpScale:.03,shininess:10}));sc.add(g);
  const a=new THREE.Mesh(new THREE.SphereGeometry(1.15,64,64),new THREE.ShaderMaterial({transparent:true,side:THREE.BackSide,blending:THREE.AdditiveBlending,depthWrite:false,uniforms:{c:{value:new THREE.Color(0x3fd2ff)}},
    vertexShader:'varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'uniform vec3 c;varying vec3 n;void main(){float i=pow(0.72-dot(n,vec3(0,0,1.0)),3.2);gl_FragColor=vec4(c,1.0)*i;}'}));sc.add(a);
  const ringM=new THREE.Mesh(new THREE.TorusGeometry(1.32,.004,8,160),new THREE.MeshBasicMaterial({color:0x3fd2ff,transparent:true,opacity:.5}));ringM.rotation.x=1.2;sc.add(ringM);
  let alive=true;const fit=()=>{const w=host.clientWidth||200;r.setSize(w,w,false);r.domElement.style.width=w+'px';r.domElement.style.height=w+'px'};fit();new ResizeObserver(fit).observe(host);
  const loop=()=>{if(!alive)return;requestAnimationFrame(loop);if(document.hidden||!host.offsetParent||(window.__fullOn&&window.__fullOn()))return;const m=(typeof S!=='undefined'&&S.mode)||'idle';
    g.rotation.y+=m==='thinking'?.012:.0025;ringM.rotation.z+=.004;const c={idle:0x3fd2ff,listening:0xff5a6a,thinking:0xffb547,speaking:0x46f0a6}[m]||0x3fd2ff;a.material.uniforms.c.value.setHex(c);ringM.material.color.setHex(c);
    const s=m==='speaking'?1+.03*Math.sin(performance.now()/90):1;g.scale.setScalar(s);r.render(sc,cam)};loop();
  return{stop(){alive=false;r.dispose();r.domElement.remove()}}}

window.nafisOrbit={open,close,mini,flyTo:(lat,lon)=>{open();flyTo(lat,lon)},_O:O,_api:{THREE,ll2v,flyTo,info}};
window.dispatchEvent(new Event('nafis-orbit-ready'));
