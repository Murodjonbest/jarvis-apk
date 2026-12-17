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
    <div class="vBtns"><button data-a="spin" id="oSpin">⟳ Avto</button><button data-a="zin">＋</button><button data-a="zout">－</button><button data-a="reset">⌂</button><button data-a="close" class="x">✕</button></div>
  </div>
  <div class="oInfo" id="oInfo" hidden></div>
  <input type="file" id="oFile" accept="image/*" hidden>`;
  document.body.appendChild(el);
  el.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)act(b.dataset.a)});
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
  const host=$('oCv');const r=new THREE.WebGLRenderer({antialias:true,alpha:true});r.setPixelRatio(Math.min(2,window.devicePixelRatio||1));host.appendChild(r.domElement);O.r=r;
  const sc=new THREE.Scene();O.scene=sc;const cam=new THREE.PerspectiveCamera(42,1,0.01,500);cam.position.set(0,0.6,3.4);O.cam=cam;
  const ctl=new OrbitControls(cam,r.domElement);ctl.enableDamping=true;ctl.dampingFactor=.07;ctl.minDistance=1.25;ctl.maxDistance=12;ctl.autoRotate=true;ctl.autoRotateSpeed=.45;ctl.rotateSpeed=.6;ctl.zoomSpeed=.9;O.ctl=ctl;
  sc.add(new THREE.AmbientLight(0x6688aa,.55));const sun=new THREE.DirectionalLight(0xffffff,2.1);sun.position.set(5,2,4);sc.add(sun);
  // yulduzlar
  const g=new THREE.BufferGeometry();const N=2600,pos=new Float32Array(N*3);for(let i=0;i<N;i++){const v=new THREE.Vector3().randomDirection().multiplyScalar(60+Math.random()*80);pos.set([v.x,v.y,v.z],i*3)}
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));sc.add(new THREE.Points(g,new THREE.PointsMaterial({color:0x9fdcff,size:.18,sizeAttenuation:true,transparent:true,opacity:.8})));
  // Yer
  const earth=new THREE.Group();O.earth=earth;sc.add(earth);
  const day=tex('vendor/earth/earth-blue-marble.jpg');
  const em=new THREE.MeshPhongMaterial({map:day,bumpMap:tex('vendor/earth/earth-topology.png'),bumpScale:.035,specular:new THREE.Color(0x335577),shininess:14,emissiveMap:tex('vendor/earth/earth-night.jpg'),emissive:new THREE.Color(0xffcc88),emissiveIntensity:.35});
  const globe=new THREE.Mesh(new THREE.SphereGeometry(1,128,128),em);globe.name='globe';earth.add(globe);O.globe=globe;
  const cl=new THREE.Mesh(new THREE.SphereGeometry(1.012,96,96),new THREE.MeshPhongMaterial({map:tex('vendor/earth/earth-clouds.png'),transparent:true,opacity:.45,depthWrite:false}));earth.add(cl);O.clouds=cl;
  const atm=new THREE.Mesh(new THREE.SphereGeometry(1.16,96,96),new THREE.ShaderMaterial({transparent:true,side:THREE.BackSide,blending:THREE.AdditiveBlending,depthWrite:false,
    uniforms:{c:{value:new THREE.Color(0x3fd2ff)}},vertexShader:'varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'uniform vec3 c;varying vec3 n;void main(){float i=pow(0.72-dot(n,vec3(0,0,1.0)),3.2);gl_FragColor=vec4(c,1.0)*i;}'}));earth.add(atm);
  // panjara
  const grid=new THREE.Mesh(new THREE.SphereGeometry(1.03,36,18),new THREE.MeshBasicMaterial({color:0x3fd2ff,wireframe:true,transparent:true,opacity:.05}));earth.add(grid);
  // orbitalar + yo'ldoshlar
  for(let i=0;i<14;i++){const rr=1.35+Math.random()*.7,tilt=(Math.random()-.5)*Math.PI*.9,rot=Math.random()*Math.PI;
    const pts=[];for(let k=0;k<=128;k++){const a=k/128*Math.PI*2;pts.push(new THREE.Vector3(Math.cos(a)*rr,0,Math.sin(a)*rr))}
    const orb=new THREE.Group();orb.rotation.set(tilt,rot,0);
    if(i<6)orb.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x3fd2ff,transparent:true,opacity:.14})));
    const sat=new THREE.Mesh(new THREE.SphereGeometry(.014,8,8),new THREE.MeshBasicMaterial({color:i%3?0x8be9ff:0xffb547}));orb.add(sat);sc.add(orb);
    O.sats.push({orb,sat,rr,a:Math.random()*6.28,sp:(.08+Math.random()*.25)*(Math.random()<.5?-1:1),id:200+Math.floor(Math.random()*700)})}
  $('oSat').textContent=O.sats.length;
  // material obyekti uchun guruh
  O.mat=new THREE.Group();O.mat.visible=false;sc.add(O.mat);
  // bosish → koordinata
  const ray=new THREE.Raycaster(),mv=new THREE.Vector2();let down=null;
  r.domElement.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY];ctl.autoRotate=false;$('oSpin').classList.remove('on')});
  r.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5||O.mode!=='earth')return;
    const b=r.domElement.getBoundingClientRect();mv.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);ray.setFromCamera(mv,cam);
    const hit=ray.intersectObject(globe)[0];if(!hit||!hit.uv)return;const lon=hit.uv.x*360-180,lat=hit.uv.y*180-90;pin(lat,lon,'Tanlangan nuqta',0xffb547,true);info(lat,lon,'Tanlangan nuqta')});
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
// joy nomi (davlat, viloyat, tuman, shahar) — OpenStreetMap Nominatim
async function placeName(lat,lon,zoom){try{const r=await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=${zoom||10}&accept-language=uz,ru,en`,{headers:{'Accept':'application/json'}});const j=await r.json();
  if(!j||j.error)return{name:'Ochiq dengiz / okean',full:''};const a=j.address||{};
  const loc=a.village||a.town||a.city||a.hamlet||a.suburb||a.municipality||'',dist=a.county||a.district||a.city_district||'',reg=a.state||a.region||a.province||'',cty=a.country||'';
  const parts=[loc,dist,reg,cty].filter((x,i,arr)=>x&&arr.indexOf(x)===i);return{name:parts.slice(0,2).join(', ')||cty||j.name||'Noma\'lum joy',full:parts.join(', '),country:cty,region:reg}}
 catch(e){return{name:'Joy nomi olinmadi (internet?)',full:''}}}
function info(lat,lon,name){const el=$('oInfo');el.hidden=false;$('oLat').textContent=dms(lat,'N','S');$('oLon').textContent=dms(lon,'E','W');
  let place={name:name,full:''};
  el.innerHTML=`<b id="oPN">${E(name)}</b><small id="oPF" style="display:block;color:#9fd6ea;margin:2px 0 4px;font-size:12.5px">${name==='Tanlangan nuqta'?'joy aniqlanmoqda…':''}</small><span>${lat.toFixed(4)}, ${lon.toFixed(4)}</span><div><button data-i="sat" class="pri">🛰 Yaqinlashtirish</button><button data-i="about">Bu joy haqida</button><button data-i="wx">Ob-havo</button><button data-i="map">Google Maps</button><button data-i="x">✕</button></div>`;
  if(name==='Tanlangan nuqta')placeName(lat,lon,10).then(p=>{place=p;if($('oPN'))$('oPN').textContent=p.name;if($('oPF'))$('oPF').textContent=p.full&&p.full!==p.name?p.full:''});
  el.onclick=async e=>{const b=e.target.closest('[data-i]');if(!b)return;const a=b.dataset.i;
    if(a==='x'){el.hidden=true;return}
    if(a==='sat'){satMap(lat,lon,place.name);return}
    if(a==='map'){const u=`https://www.google.com/maps/@${lat},${lon},12z/data=!3m1!1e3`;try{jarvisNative.open(u)}catch(x){window.open(u,'_blank')}return}
    if(a==='about'){close();try{ask(`${lat.toFixed(4)}, ${lon.toFixed(4)} koordinatadagi joy${place.full?' ('+place.full+')':name!=='Tanlangan nuqta'?' ('+name+')':''} haqida qisqa ma'lumot ber: qaysi davlat va hudud, iqlimi, aholisi, iqtisodi, qiziqarli faktlar.`)}catch(x){}return}
    if(a==='wx'){b.textContent='…';try{const r=await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m&timezone=auto`)).json();
      b.textContent=`${Math.round(r.current.temperature_2m)}° · ${(window.WCODE||{})[r.current.weather_code]||''} · 💨${Math.round(r.current.wind_speed_10m)}`}catch(x){b.textContent='olinmadi'}}}}
/* --- 🛰 Sun'iy yo'ldosh xaritasi (Google Earth kabi): ko'cha darajasigacha yaqinlashtirish, chegaralar va nomlar --- */
function needLeaflet(){if(window.L&&L.map)return Promise.resolve();return new Promise((ok,no)=>{if(!document.querySelector('link[data-lf]')){const l=document.createElement('link');l.rel='stylesheet';l.href='vendor/leaflet/leaflet.css';l.dataset.lf=1;document.head.appendChild(l)}
  const sc=document.createElement('script');sc.src='vendor/leaflet/leaflet.js';sc.onload=()=>ok();sc.onerror=()=>no(new Error('xarita yuklanmadi'));document.head.appendChild(sc)})}
async function satMap(lat,lon,label){let w=$('oSat');
  if(!w){w=document.createElement('div');w.id='oSat';w.innerHTML=`<div class="sTop"><button data-s="x" class="sBack">← Yer shari</button><b id="sTitle">Xarita</b><div class="sSw"><button data-s="sat" class="on">🛰 Sun'iy yo'ldosh</button><button data-s="map">🗺 Xarita</button></div></div><div id="sMap"></div><div id="sInfo"></div>`;$('nfO').appendChild(w);
    w.addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(!b)return;const a=b.dataset.s;if(a==='x'){w.classList.remove('on');return}
      if((a==='sat'||a==='map')&&O.lf){w.querySelectorAll('.sSw button').forEach(x=>x.classList.toggle('on',x===b));O.lf.removeLayer(a==='sat'?O.lfMap:O.lfSat);O.lf.removeLayer(O.lfLbl);(a==='sat'?O.lfSat:O.lfMap).addTo(O.lf);if(a==='sat')O.lfLbl.addTo(O.lf)}
      if(a==='about'&&O.lfP){const p=O.lfP;w.classList.remove('on');close();try{ask(`${p.lat.toFixed(5)}, ${p.lon.toFixed(5)} koordinatadagi joy (${p.full||p.name}) haqida qisqa ma'lumot ber: qaysi hudud, nima joylashgan, qiziqarli faktlar.`)}catch(x){}}})}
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
function mode(m){O.mode=m;O.earth.visible=m==='earth';O.sats.forEach(s=>s.orb.visible=m==='earth');O.mat.visible=m==='material';
  document.querySelectorAll('#nfO .oMode').forEach(b=>b.classList.toggle('on',b.dataset.a===m));
  document.querySelectorAll('#nfO [data-only]').forEach(x=>x.hidden=x.dataset.only!==m);$('oInfo').hidden=true;$('oLbl').innerHTML='';
  if(m==='material'){if(!O.mat.children.length)buildMat();O.ctl.minDistance=.8}else O.ctl.minDistance=1.25;act('reset')}

async function act(a){const c=O.ctl;
  if(a==='close')return close();
  if(a==='earth'||a==='material')return mode(a);
  if(a==='spin'){c.autoRotate=!c.autoRotate;$('oSpin').classList.toggle('on',c.autoRotate);return}
  if(a==='zin'||a==='zout'){const d=O.cam.position.length()*(a==='zin'?.8:1.25);O.cam.position.setLength(Math.max(c.minDistance,Math.min(c.maxDistance,d)));return}
  if(a==='reset'){O.cam.position.set(0,.6,O.mode==='earth'?3.4:3);c.target.set(0,0,0);return}
  if(a==='home'){if(O.loc){flyTo(O.loc.lat,O.loc.lon);info(O.loc.lat,O.loc.lon,O.loc.name)}return}
  if(a==='find'){const q=$('oQ').value.trim();if(!q)return;try{const g=await geocode(q);pin(g.latitude,g.longitude,g.name,0xff5d73,true);flyTo(g.latitude,g.longitude);info(g.latitude,g.longitude,[g.name,g.country].filter(Boolean).join(', '))}catch(e){toast('Joy topilmadi: '+q,'ORBITAL')}return}
  if(a==='file')return $('oFile').click();
  if(a==='cam'){if(window.nafisKo){close();window.nafisKo.open()}return}
  if(a==='wire'){O.wire=!O.wire;buildMat();return}
  if(a==='an'){if(O.matBlob&&window.nafisKo)window.nafisKo.analyze(O.matBlob,'material');else toast('Avval rasm yuklang','ORBITAL');return}}

/* --- HUD ma'lumotlari --- */
async function hudData(){
  try{const city=(typeof myCity==='function'?myCity():localStorage.getItem('jarvis_city'))||'Guliston';$('oCity').textContent=city;$('oSrc').textContent='shahar · '+city;
    if(!O.loc){const g=await geocode(city);O.loc={lat:g.latitude,lon:g.longitude,name:g.name};pin(g.latitude,g.longitude,g.name,0x46f0a6,false);$('oLat').textContent=dms(g.latitude,'N','S');$('oLon').textContent=dms(g.longitude,'E','W')}
    if(window.weatherNow){const w=await window.weatherNow();$('oTemp').textContent=w.temp+'°C'}}catch(e){}
  try{if(navigator.getBattery){const b=await navigator.getBattery();const p=Math.round(b.level*100);$('oBat').textContent=p+'%'+(b.charging?' ⚡':'');
    $('oSeg').innerHTML=Array.from({length:20},(_,i)=>`<i class="${i<p/5?'on':''}"></i>`).join('');setArc('oArcR',p)}}catch(e){}
  const cn=navigator.connection;$('oNet').textContent=navigator.onLine?((cn&&cn.effectiveType||'onlayn').toUpperCase()+(cn&&cn.downlink?' · '+cn.downlink+' Mb/s':'')):'oflayn';
  setArc('oArcL',navigator.onLine?(cn&&cn.downlink?Math.min(100,cn.downlink*10):80):5)}
function setArc(id,p){const el=$(id);if(!el)return;const L=el.getTotalLength();el.style.strokeDasharray=`${L*p/100} ${L}`}

function loop(t){if(!O.on)return;O.raf=requestAnimationFrame(loop);
  O.ctl.update();if(O.clouds)O.clouds.rotation.y+=.00025;
  const dt=.016;O.sats.forEach(s=>{s.a+=s.sp*dt;s.sat.position.set(Math.cos(s.a)*s.rr,0,Math.sin(s.a)*s.rr)});
  O.pins.forEach(p=>{const k=1+((t/900)%1)*1.6;p.ring.scale.set(k,k,k);p.ring.material.opacity=1-((t/900)%1)});
  if(O.mode==='material'&&O.mat.children[0]&&!O.ctl.autoRotate)O.mat.rotation.y+=0;
  O.r.render(O.scene,O.cam);
  // yorliqlar (2D)
  if(((t|0)%3)===0){const W=O.r.domElement.clientWidth,H=O.r.domElement.clientHeight;let h='';const v=new THREE.Vector3();
    if(O.mode==='earth'){O.sats.slice(0,10).forEach(s=>{s.sat.getWorldPosition(v);const behind=v.clone().normalize().dot(O.cam.position.clone().normalize())<-.2&&v.length()<1.6;v.project(O.cam);if(v.z>1||behind)return;
        h+=`<div class="sl" style="left:${(v.x+1)/2*W}px;top:${(1-v.y)/2*H}px">◇ ${s.id}</div>`});
      O.pins.forEach(p=>{p.g.getWorldPosition(v);const n=v.clone().normalize();if(n.dot(O.cam.position.clone().normalize())<.15)return;v.project(O.cam);h+=`<div class="pl" style="left:${(v.x+1)/2*W}px;top:${(1-v.y)/2*H}px">${E(p.label)}</div>`})}
    $('oLbl').innerHTML=h}
  if(((t|0)%30)===0){const d=O.cam.position.length();$('oAlt').textContent=O.mode==='earth'?Math.round((d-1)*6371).toLocaleString('ru-RU')+' km':d.toFixed(2)+' m'}}
let clk=0;
function open(o){o=o||{};build();$('nfO').classList.add('on');O.on=true;size();cancelAnimationFrame(O.raf);O.raf=requestAnimationFrame(loop);
  clearInterval(clk);clk=setInterval(()=>{const n=new Date();$('oTime').textContent=`${P2(n.getHours())}:${P2(n.getMinutes())}:${P2(n.getSeconds())}`},1000);
  hudData();
  if(o.material)setMaterial(o.material);else mode(o.mode||'earth');
  if(o.place){$('oQ').value=o.place;setTimeout(()=>act('find'),400)}}
function close(){O.on=false;cancelAnimationFrame(O.raf);clearInterval(clk);const el=$('nfO');if(el)el.classList.remove('on')}

/* --- bosh ekran uchun kichik globus --- */
function mini(host){const r=new THREE.WebGLRenderer({antialias:true,alpha:true});r.setPixelRatio(Math.min(2,window.devicePixelRatio||1));host.appendChild(r.domElement);
  const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(35,1,.1,20);cam.position.set(0,.35,3.3);cam.lookAt(0,0,0);
  sc.add(new THREE.AmbientLight(0x6688aa,.6));const l=new THREE.DirectionalLight(0xffffff,2);l.position.set(4,1,3);sc.add(l);
  const g=new THREE.Mesh(new THREE.SphereGeometry(1,64,64),new THREE.MeshPhongMaterial({map:tex('vendor/earth/earth-blue-marble.jpg'),bumpMap:tex('vendor/earth/earth-topology.png'),bumpScale:.03,shininess:10}));sc.add(g);
  const a=new THREE.Mesh(new THREE.SphereGeometry(1.15,64,64),new THREE.ShaderMaterial({transparent:true,side:THREE.BackSide,blending:THREE.AdditiveBlending,depthWrite:false,uniforms:{c:{value:new THREE.Color(0x3fd2ff)}},
    vertexShader:'varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'uniform vec3 c;varying vec3 n;void main(){float i=pow(0.72-dot(n,vec3(0,0,1.0)),3.2);gl_FragColor=vec4(c,1.0)*i;}'}));sc.add(a);
  const ringM=new THREE.Mesh(new THREE.TorusGeometry(1.32,.004,8,160),new THREE.MeshBasicMaterial({color:0x3fd2ff,transparent:true,opacity:.5}));ringM.rotation.x=1.2;sc.add(ringM);
  let alive=true;const fit=()=>{const w=host.clientWidth||200;r.setSize(w,w,false);r.domElement.style.width=w+'px';r.domElement.style.height=w+'px'};fit();new ResizeObserver(fit).observe(host);
  const loop=()=>{if(!alive)return;requestAnimationFrame(loop);if(document.hidden||!host.offsetParent)return;const m=(typeof S!=='undefined'&&S.mode)||'idle';
    g.rotation.y+=m==='thinking'?.012:.0025;ringM.rotation.z+=.004;const c={idle:0x3fd2ff,listening:0xff5a6a,thinking:0xffb547,speaking:0x46f0a6}[m]||0x3fd2ff;a.material.uniforms.c.value.setHex(c);ringM.material.color.setHex(c);
    const s=m==='speaking'?1+.03*Math.sin(performance.now()/90):1;g.scale.setScalar(s);r.render(sc,cam)};loop();
  return{stop(){alive=false;r.dispose();r.domElement.remove()}}}

window.nafisOrbit={open,close,mini,flyTo:(lat,lon)=>{open();flyTo(lat,lon)},_O:O};
window.dispatchEvent(new Event('nafis-orbit-ready'));
