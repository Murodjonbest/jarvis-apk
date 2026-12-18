/* ============ JARVIS · 3D LABORATORIYA ============
   Har qanday jismni 3D ko'rish: aylantirish, kattalashtirish, sochib tashlash va qayta yig'ish,
   kesim (½, ⅓, ¼, ⅕, ⅛ yoki qatlam bo'yicha), qismni olib tashlash / yakkalash / boshqasiga almashtirish,
   ichki jarayonlar (yurak urishi va qon oqimi, transformator moyi va magnit oqimi, mantiya oqimi ...).
   Modellar: haqiqiy yurak (BodyParts3D, CC BY 4.0), transformator, Yer qatlamlari, hayvon hujayrasi,
   yo'l to'shamasi qatlamlari, hamda foydalanuvchi fayli (GLB / GLTF / STL / OBJ). */
import * as THREE from './vendor/three/three.module.min.js';
import { OrbitControls } from './vendor/three/OrbitControls.js';

const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DEG=Math.PI/180;
const V3=(x,y,z)=>new THREE.Vector3(x,y,z);
const MOB=()=>document.body.classList.contains('mob')||innerWidth<760;
const hex=c=>'#'+new THREE.Color(c).getHexString();

const X={on:false,built:false,r:null,sc:null,cam:null,ctl:null,M:null,style:'real',labels:true,proc:true,
  ex:0,exT:null,cut:{m:'yoq',th:90,rot:0,ax:'x',off:0,oct:false},planes:[],clipInt:false,sel:null,t:0,raf:0,anim:null,ped:null,cache:{},loading:0};

/* ---------------- materiallar ---------------- */
const HVS=`#include <clipping_planes_pars_vertex>
varying vec3 vN;varying vec3 vV;varying vec3 vW;
void main(){vec4 mvPosition=modelViewMatrix*vec4(position,1.0);vN=normalize(normalMatrix*normal);vV=normalize(-mvPosition.xyz);vW=(modelMatrix*vec4(position,1.0)).xyz;gl_Position=projectionMatrix*mvPosition;
#include <clipping_planes_vertex>
}`;
const HFS=`#include <clipping_planes_pars_fragment>
uniform vec3 c;uniform float t;uniform float s;varying vec3 vN;varying vec3 vV;varying vec3 vW;
void main(){
#include <clipping_planes_fragment>
float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),2.2);
float sc=smoothstep(0.82,1.0,sin(vW.y*90.0-t*4.0)*0.5+0.5);
float a=(f*0.95+0.05+sc*0.06)*(1.0+s*1.4);
gl_FragColor=vec4(mix(c,vec3(1.0),f*0.35+s*0.25),a);}`;
function holoMat(col){return new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Color(col).lerp(new THREE.Color(0x5fe8ff),.35)},t:{value:0},s:{value:0}},vertexShader:HVS,fragmentShader:HFS,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,clipping:true})}
function xrayMat(col){return new THREE.MeshStandardMaterial({color:col,transparent:true,opacity:.2,depthWrite:false,roughness:.3,metalness:0,side:THREE.DoubleSide,emissive:new THREE.Color(col).multiplyScalar(.15)})}
const std=(col,o={})=>{const org=o.org!=null?o.org:!!(o.map&&o.map.userData&&o.map.userData.org);delete o.org;
  if(org){if(!o.bumpMap&&o.map){o.bumpMap=o.map;if(o.bumpScale==null)o.bumpScale=2.2}
    return new THREE.MeshPhysicalMaterial(Object.assign({color:col,roughness:.5,metalness:0,clearcoat:.45,clearcoatRoughness:.32,sheen:.45,sheenRoughness:.55,sheenColor:new THREE.Color(0xffd6c8),specularIntensity:.7},o))}
  return new THREE.MeshStandardMaterial(Object.assign({color:col,roughness:.55,metalness:.1},o))};
function canvasTex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;if(rep)t.repeat.set(rep[0],rep[1]);t.anisotropy=4;return t}
function rnd(seed){let s=seed||1;return()=>{s=(s*16807)%2147483647;return(s-1)/2147483646}}

/* ---------------- qismlar (umumiy) ---------------- */
function newModel(key,title){const g=new THREE.Group();return{key,title,group:g,parts:[],byK:{},flows:[],exK:1,size:1.8,tick:null,note:'',defaults:{}}}
// sp: {k,n,col,info,obj,dir,cutCol,variants,hidden}
function addPart(M,sp){const obj=sp.obj;obj.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(obj),c=box.getCenter(new THREE.Vector3());
  const piv=new THREE.Group();piv.position.copy(c);obj.position.sub(c);piv.add(obj);M.group.add(piv);
  const P=Object.assign({vi:0,hidden:false},sp,{piv,obj,orig:obj,base:c.clone(),r:Math.max(.02,box.getSize(new THREE.Vector3()).length()/2),idx:M.parts.length});
  prep(P,obj);M.parts.push(P);M.byK[P.k]=P;if(sp.hidden){P.hidden=true;P.defHidden=true;piv.visible=false}return P}
function prep(P,obj){obj.traverse(m=>{if(!(m.isMesh||m.isInstancedMesh)||m.userData.cap||m.userData.prepped)return;m.userData.prepped=true;m.userData.part=P;
  const mr=Array.isArray(m.material)?m.material:[m.material];const col=(mr[0]&&mr[0].color)?mr[0].color.getHex():(P.col||0x8be9ff);
  m.userData.mReal=m.material;m.userData.mHolo=holoMat(P.col||col);m.userData.mX=xrayMat(P.col||col);
  if(m.isMesh&&!m.isInstancedMesh&&!P.noCap&&!m.userData.noCap){const cc=new THREE.Color(P.cutCol!=null?P.cutCol:col);if(P.cutCol==null)cc.lerp(new THREE.Color(0xffffff),.18);
    const cap=new THREE.Mesh(m.geometry,new THREE.MeshBasicMaterial({color:cc,side:THREE.BackSide}));cap.userData.cap=true;cap.raycast=()=>{};m.add(cap);m.userData.capM=cap}})}
// xavfsiz nusxa: userData (aylana bog'lanishlar) va kesim qopqoqlarisiz
function sclone(o){const saved=[];o.traverse(m=>saved.push([m,m.userData,m.material]));const caps=[];
  saved.forEach(([m,u])=>{if(u&&u.capM&&u.capM.parent===m){caps.push([m,u.capM]);m.remove(u.capM)}});
  saved.forEach(([m,u])=>{if(u&&u.mReal)m.material=u.mReal;m.userData={}});
  const c=o.clone(true);saved.forEach(([m,u,mt])=>{m.userData=u;m.material=mt});caps.forEach(([m,cp])=>m.add(cp));return c}
function meshesOf(P){const a=[];P.obj.traverse(m=>{if((m.isMesh||m.isInstancedMesh)&&!m.userData.cap)a.push(m)});return a}
function disposeModel(M){if(!M)return;M.group.traverse(o=>{if(o.geometry&&!o.userData.cap)o.geometry.dispose();const ms=[o.material,o.userData&&o.userData.mHolo,o.userData&&o.userData.mX];ms.forEach(m=>{if(!m)return;(Array.isArray(m)?m:[m]).forEach(x=>{try{x.dispose()}catch(e){}})})});X.sc.remove(M.group)}

/* ---------------- uslub, kesim, tanlash ---------------- */
function applyStyle(){const M=X.M;if(!M)return;
  M.group.traverse(m=>{if(!m.userData.part||m.userData.cap)return;const u=m.userData;m.material=X.style==='holo'?u.mHolo:X.style==='xray'?u.mX:u.mReal;if(u.capM)u.capM.visible=X.style==='real'});
  M.flows.forEach(f=>{f.pts.material.depthTest=X.style==='real'?true:false});
  if(X.ped)X.ped.visible=X.style!=='real'||true;
  const b=$('xSty');if(b)b.textContent={real:'◈ Haqiqiy',holo:'✧ Gologramma',xray:'◐ Rentgen'}[X.style];
  highlight();applyClip()}
function cutPlanes(){const c=X.cut;if(c.m==='yoq')return{p:[],i:false};
  if(c.m==='qatlam'){const n=c.ax==='x'?V3(-1,0,0):c.ax==='y'?V3(0,-1,0):V3(0,0,-1);return{p:[new THREE.Plane(n,c.off)],i:false}}
  const th=Math.min(180,c.th),a0=c.rot*DEG,a1=a0+th*DEG,u=a=>V3(-Math.sin(a),0,Math.cos(a));
  const p=[new THREE.Plane(u(a0).negate(),0),new THREE.Plane(u(a1),0)];if(c.oct)p.push(new THREE.Plane(V3(0,-1,0),0));
  if(th>=179.9&&!c.oct)return{p:[p[0]],i:false};return{p,i:true}}
function applyClip(){const M=X.M;if(!M)return;const {p,i}=cutPlanes();X.planes=p;X.clipInt=i;
  const set=m=>{if(!m)return;(Array.isArray(m)?m:[m]).forEach(x=>{x.clippingPlanes=p.length?p:null;x.clipIntersection=i;x.needsUpdate=true})};
  M.group.traverse(o=>{set(o.material);if(o.userData){set(o.userData.mReal);set(o.userData.mHolo);set(o.userData.mX)}})}
function clipped(pt){const p=X.planes;if(!p.length)return false;if(X.clipInt)return p.every(q=>q.distanceToPoint(pt)<0);return p.some(q=>q.distanceToPoint(pt)<0)}
function highlight(){const M=X.M;if(!M)return;M.parts.forEach(P=>meshesOf(P).forEach(m=>{const on=X.sel===P;const u=m.userData;
  if(u.mHolo)u.mHolo.uniforms.s.value=on?1:0;
  (Array.isArray(u.mReal)?u.mReal:[u.mReal]).forEach(r=>{if(r&&r.emissive){if(r.userData.e0==null)r.userData.e0=r.emissive.getHex();r.emissive.setHex(on?0x1f5f88:r.userData.e0)}})}))}

/* ---------------- oqimlar (zarrachalar) ---------------- */
function addFlow(M,pts,col,o={}){if(pts.length<2)return;const curve=new THREE.CatmullRomCurve3(pts,!!o.closed,'centripetal');const L=curve.getSpacedPoints(o.res||300);
  const n=o.n||90,g=new THREE.BufferGeometry(),pos=new Float32Array(n*3);g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const mat=new THREE.PointsMaterial({color:col,size:o.size||.035,sizeAttenuation:true,transparent:true,opacity:.95,depthWrite:false,blending:THREE.AdditiveBlending,map:dotTex()});
  const ptsO=new THREE.Points(g,mat);ptsO.frustumCulled=false;ptsO.renderOrder=5;M.group.add(ptsO);
  const off=new Float32Array(n),jit=new Float32Array(n*3);const R=rnd(pts.length*97+n);for(let i=0;i<n;i++){off[i]=i/n+R()*.5/n;for(let j=0;j<3;j++)jit[i*3+j]=(R()-.5)*(o.jit||0)}
  M.flows.push({L,n,pts:ptsO,off,jit,speed:o.speed||.12,mod:o.mod||null,closed:!!o.closed,name:o.name||''})}
let _dot=null;function dotTex(){if(_dot)return _dot;_dot=canvasTex(64,64,(g,w,h)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,255,255,.8)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,w,h)});_dot.colorSpace=THREE.NoColorSpace;return _dot}
function tickFlows(dt){const M=X.M;const hid=M.parts.filter(P=>P.hidden&&!P.defHidden).length;const show=X.proc&&X.ex<.03&&hid<=M.parts.length/3;M.flows.forEach(f=>{f.pts.visible=show;if(!show)return;const sp=f.speed*(f.mod?f.mod(X.t):1);const a=f.pts.geometry.attributes.position,N=f.L.length-1;
  const d=Number.isFinite(sp*dt)?sp*dt:0;for(let i=0;i<f.n;i++){let o=((f.off[i]+d)%1+1)%1;if(!Number.isFinite(o))o=0;f.off[i]=o;const u=o*N,k=Math.min(N,Math.max(0,Math.floor(u))),fr=u-k,p0=f.L[k],p1=f.L[Math.min(N,k+1)];if(!p0||!p1)continue;
    a.array[i*3]=p0.x+(p1.x-p0.x)*fr+f.jit[i*3];a.array[i*3+1]=p0.y+(p1.y-p0.y)*fr+f.jit[i*3+1];a.array[i*3+2]=p0.z+(p1.z-p0.z)*fr+f.jit[i*3+2]}a.needsUpdate=true})}

/* ============ MODEL 1: HAQIQIY YURAK ============ */
const HG={
 qorincha:["Qorinchalar devori (miokard)",0xb83a34,"Yurakning eng qalin mushak qismi. Chap qorincha devori taxminan 10–12 mm bo'lib qonni butun tanaga, o'ng qorincha devori 3–5 mm bo'lib qonni o'pkaga haydaydi. Tinch holatda daqiqasiga 60–100 marta qisqaradi.",0x7a1f1c],
 chapB:["Chap bo'lmacha",0xc4544c,"O'pkadan kelgan kislorodga boy qonni 4 ta o'pka venasidan qabul qiladi va mitral klapan orqali chap qorinchaga o'tkazadi."],
 ongB:["O'ng bo'lmacha",0x9c4a62,"Tanadan qaytgan kislorodsiz qonni yuqori va pastki kovak venalardan qabul qiladi. Devorida yurak ritmini boshlab beruvchi sinus tuguni joylashgan."],
 mitral:["Mitral (ikki tavaqali) klapan",0xf2c9a8,"Chap bo'lmacha bilan chap qorincha orasida. Qorincha qisqarganda yopilib, qonning bo'lmachaga qaytishiga yo'l qo'ymaydi. Ikki tavaqadan iborat."],
 trikusp:["Trikuspidal (uch tavaqali) klapan",0xf0d2b4,"O'ng bo'lmacha bilan o'ng qorincha orasidagi uch tavaqali klapan."],
 aortK:["Aorta klapani",0xffe0b8,"Chap qorinchadan aortaga chiqish joyidagi 3 ta yarimoysimon tavaqa. Qorincha bo'shashganda yopiladi va aortadagi qon orqaga qaytmaydi."],
 opkaK:["O'pka arteriyasi klapani",0xffd7c2,"O'ng qorinchadan o'pka arteriyasiga chiqish joyidagi uch tavaqali klapan."],
 papillyar:["Papillyar mushaklar",0xa8322e,"Qorincha ichidagi so'rg'ichsimon mushaklar. Pay iplari orqali klapan tavaqalarini tutib turadi, shunda tavaqalar bo'lmacha tomonga qayrilib ketmaydi."],
 qChapQ:["Chap qorincha bo'shlig'i (qon)",0xe0182c,"Kislorodga boy qon. Har qisqarishda taxminan 70 ml qon aortaga chiqariladi — bu zarb hajmi deyiladi."],
 qOngQ:["O'ng qorincha bo'shlig'i (qon)",0x3d63e0,"Kislorodsiz qon (sxemada ko'k rangda). O'pka arteriyasiga haydaladi."],
 qChapB:["Chap bo'lmacha bo'shlig'i (qon)",0xff3348,"O'pkadan kelgan, kislorodga boyigan qon."],
 qOngB:["O'ng bo'lmacha bo'shlig'i (qon)",0x4d74f0,"Tanadan qaytgan kislorodsiz qon."],
 chapKor:["Chap koronar arteriya",0xff5a3c,"Yurak mushagining o'zini qon bilan ta'minlaydi. Ikki asosiy tarmog'i bor: oldingi qorinchalararo (LAD) va aylanma (sirkumfleks). Torayishi infarkt xavfini oshiradi."],
 ongKor:["O'ng koronar arteriya",0xff7a4c,"O'ng qorinchani, yurakning pastki devorini va sinus tugunini qon bilan ta'minlaydi."],
 venalar:["Yurak venalari",0x5a6cf0,"Yurak mushagidagi ishlatilgan qonni yig'ib, koronar sinus orqali o'ng bo'lmachaga quyadi."],
 aorta:["Aorta",0xe8443a,"Tanadagi eng yirik arteriya, diametri taxminan 2,5–3 sm. Ko'tariluvchi qismi, ravog'i va tushuvchi qismi ko'rinib turibdi."],
 opkaA:["O'pka arteriyasi",0x4a6ae8,"Kislorodsiz qonni o'pkaga olib boradi va chap hamda o'ng tarmoqqa bo'linadi. Arteriya bo'lsa ham, ichida kislorodsiz qon oqadi."],
 kovak:["Kovak venalar",0x3c50c8,"Yuqori va pastki kovak venalar tanadan qaytgan qonni o'ng bo'lmachaga olib keladi."],
 opkaV:["O'pka venalari",0xe2484a,"O'pkadan kislorodga boyigan qonni chap bo'lmachaga olib keladi."]};
async function mHeart(){const M=newModel('yurak',"Yurak · haqiqiy anatomik model");
  const meta=await(await fetch('models/holo/heart.json')).json(),buf=await(await fetch('models/holo/heart.bin')).arrayBuffer();const S=10;
  for(const g of meta.groups){const d=HG[g.k];if(!d)continue;
    const pos=new Float32Array(buf,g.pos,g.nv*3).slice();for(let i=0;i<pos.length;i++)pos[i]*=S;
    const q=new Int16Array(buf,g.nor,g.nv*3),nor=new Float32Array(q.length);for(let i=0;i<q.length;i++)nor[i]=q[i]/32767;
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));geo.setIndex(new THREE.BufferAttribute(new Uint32Array(buf,g.idx,g.ni).slice(),1));geo.computeBoundingSphere();
    const blood=g.k[0]==='q',valve=/K$|mitral|trikusp/.test(g.k);
    const m=new THREE.Mesh(geo,std(d[1],{roughness:blood?.25:.5,metalness:blood?.0:.05,side:valve||blood?THREE.DoubleSide:THREE.FrontSide,emissive:new THREE.Color(d[1]).multiplyScalar(.08)}));
    const o=new THREE.Group();o.add(m);
    addPart(M,{k:g.k,n:d[0],col:d[1],info:d[2],cutCol:d[3]!=null?d[3]:null,obj:o,blood,noCap:valve})}
  // yurak urishi
  const beat=t=>{const ph=(t*1.2)%1;const a=Math.exp(-Math.pow((ph-.05)/.06,2)),v=Math.exp(-Math.pow((ph-.3)/.09,2));return{a,v}};
  M.tick=(t)=>{const b=X.proc?beat(t):{a:0,v:0};M.parts.forEach(P=>{let s=1;if(/^(qorincha|qChapQ|qOngQ|papillyar)$/.test(P.k))s=1-.045*b.v;else if(/^(chapB|ongB|qChapB|qOngB)$/.test(P.k))s=1-.06*b.a;else if(/Kor$|venalar/.test(P.k))s=1-.03*b.v;P.piv.scale.setScalar(s)});
    const h=$('xBpm');if(h)h.textContent=X.proc?'72 zarba/daq':''};
  // qon oqimi: tomirlarning haqiqiy markaziy chiziqlari bo'ylab
  const L={};for(const k in meta.lines)L[k]=meta.lines[k].map(p=>V3(p[0]*S,p[1]*S,p[2]*S));
  const C=k=>M.byK[k]?M.byK[k].base.clone():null;
  const chain=(...segs)=>{segs=segs.filter(Boolean).map(s=>Array.isArray(s)?s.slice():[s]);const out=[];
    for(let i=0;i<segs.length;i++){let s=segs[i];if(s.length>1){if(i===0){const nx=segs[1][0];if(s[0].distanceTo(nx)<s[s.length-1].distanceTo(nx))s.reverse()}else{const pv=out[out.length-1];if(s[s.length-1].distanceTo(pv)<s[0].distanceTo(pv))s.reverse()}}out.push(...s)}return out};
  const fm=t=>.35+1.6*beat(t).v+.6*beat(t).a;
  const blue=0x5f86ff,red=0xff4057;
  addFlow(M,chain(L.SVC,C('qOngB'),C('trikusp'),C('qOngQ'),C('opkaK'),L.PT,L.LPA),blue,{n:110,speed:.16,mod:fm,jit:.05,name:'Vena qoni'});
  addFlow(M,chain(L.IVC,C('qOngB'),C('trikusp'),C('qOngQ'),C('opkaK'),L.PT,L.RPA),blue,{n:110,speed:.16,mod:fm,jit:.05});
  addFlow(M,chain(L.LSPV,C('qChapB'),C('mitral'),C('qChapQ'),C('aortK'),L.AA,L.ARCH,L.DA),red,{n:140,speed:.15,mod:fm,jit:.05,name:'Arteriya qoni'});
  addFlow(M,chain(L.RIPV,C('qChapB'),C('mitral'),C('qChapQ'),C('aortK'),L.AA,L.ARCH,L.DA),red,{n:120,speed:.15,mod:fm,jit:.05});
  // almashtiriladigan variantlar
  const nrm=(a,b)=>{const A=C(a),B=C(b);return A&&B?B.sub(A).normalize():V3(0,1,0)};
  const orient=(o,n)=>{o.quaternion.setFromUnitVectors(V3(0,0,1),n);return o};
  const ringM=(r,col,mt)=>new THREE.Mesh(new THREE.TorusGeometry(r,r*.13,16,48),std(col,{metalness:mt||.6,roughness:.3}));
  const P=M.byK;
  if(P.mitral)P.mitral.variants=[{n:'Tabiiy klapan'},
    {n:'Mexanik protez',info:"Sun'iy mexanik klapan: titan halqa va pirolitik ugleroddan ikki tavaqa. Juda uzoq xizmat qiladi, lekin bemor umrbod qon suyultiruvchi dori ichadi.",make:Pp=>{const g=new THREE.Group(),r=Pp.r*.55;g.add(ringM(r,0xb8c4cc,.9));
      for(const s of[-1,1]){const lf=new THREE.Mesh(new THREE.CircleGeometry(r*.92,24,s<0?Math.PI/2:-Math.PI/2,Math.PI),std(0x22262b,{metalness:.5,roughness:.25,side:THREE.DoubleSide}));lf.rotation.y=s*.55;g.add(lf)}return orient(g,nrm('qChapB','qChapQ'))}},
    {n:'Biologik protez',info:"Hayvon (cho'chqa yoki buzoq) to'qimasidan tayyorlangan klapan. Qon suyultiruvchi dori kam kerak bo'ladi, lekin 10–20 yilda eskirishi mumkin.",make:Pp=>{const g=new THREE.Group(),r=Pp.r*.55;g.add(ringM(r,0xf1efe8,.05));
      for(let i=0;i<3;i++){const c=new THREE.Mesh(new THREE.SphereGeometry(r*.62,20,12,0,Math.PI*.66,0,Math.PI/2),std(0xf0c9b0,{side:THREE.DoubleSide,roughness:.6}));c.rotation.set(Math.PI/2,0,i*2.094);c.position.z=-r*.1;g.add(c)}return orient(g,nrm('qChapB','qChapQ'))}}];
  if(P.aortK)P.aortK.variants=[{n:'Tabiiy klapan'},
    {n:'TAVI (kateter orqali) protez',info:"Ko'krak qafasini ochmasdan, kateter orqali joylashtiriladigan klapan. Metall to'r (stent) ichiga biologik tavaqalar tikilgan.",make:Pp=>{const g=new THREE.Group(),r=Pp.r*.6,h=Pp.r*1.8;
      const cyl=new THREE.CylinderGeometry(r,r*1.15,h,18,6,true);const w=new THREE.LineSegments(new THREE.WireframeGeometry(cyl),new THREE.LineBasicMaterial({color:0xd9e2ea}));w.rotation.x=Math.PI/2;g.add(w);
      const sk=new THREE.Mesh(new THREE.CylinderGeometry(r*.97,r*1.1,h*.35,24,1,true),std(0xf0c9b0,{side:THREE.DoubleSide,transparent:true,opacity:.8}));sk.rotation.x=Math.PI/2;sk.position.z=-h*.25;g.add(sk);return orient(g,nrm('qChapQ','aortK'))}}];
  if(P.chapKor)P.chapKor.variants=[{n:"Sog'lom"},
    {n:'Ateroskleroz (blyashka)',info:"Tomir devorida xolesterin blyashkalari (sariq) to'planib, ichki yo'l torayadi. Yurak mushagiga qon kam boradi — ko'krak og'rig'i (stenokardiya), og'ir holatda infarkt. Davolash: dori, stent yoki shuntlash. Bu tashxis emas, ta'limiy ko'rinish.",make:Pp=>{const o=sclone(Pp.orig);o.traverse(m=>{if(m.isMesh){m.userData={};m.material=std(0xd9b44a,{roughness:.6})}});
      const src=Pp.orig.children[0].geometry.attributes.position,R=rnd(7),g=new THREE.SphereGeometry(Pp.r*.035,10,8),mat=std(0xffe27a,{roughness:.7,emissive:0x332200});
      for(let i=0;i<40;i++){const j=Math.floor(R()*src.count);const s=new THREE.Mesh(g,mat);s.position.set(src.getX(j),src.getY(j),src.getZ(j));s.scale.setScalar(.6+R()*1.2);o.add(s)}return o}},
    {n:'Stent qo\'yilgan',info:"Toraygan joyga metall to'r — stent qo'yiladi va tomir kengaytiriladi. Odatda kateter orqali, qo'ldagi yoki sondagi arteriyadan kiritiladi.",make:Pp=>{const o=sclone(Pp.orig);o.traverse(m=>{if(m.isMesh){m.userData={};m.material=std(0xff5a3c)}});
      const src=Pp.orig.children[0].geometry.attributes.position;const a=V3(src.getX(Math.floor(src.count*.3)),src.getY(Math.floor(src.count*.3)),src.getZ(Math.floor(src.count*.3)));const st=new THREE.Mesh(new THREE.CylinderGeometry(Pp.r*.05,Pp.r*.05,Pp.r*.35,12,6,true),new THREE.MeshBasicMaterial({color:0xe6eef5,wireframe:true}));st.position.copy(a);o.add(st);return o}}];
  if(P.qorincha)P.qorincha.variants=[{n:"Sog'lom devor"},
    {n:'Gipertrofiya (qalinlashgan)',info:"Uzoq davom etgan yuqori qon bosimi yoki klapan torayishida qorincha devori qalinlashadi. Bo'shliq kichrayadi, yurak qattiqlashadi. Bu tashxis emas, ta'limiy ko'rinish.",make:Pp=>{const o=sclone(Pp.orig);o.traverse(m=>{if(m.isMesh){m.userData={};m.material=std(0x8e2a25,{roughness:.6})}});o.scale.setScalar(1.07);return o}}];
  M.note="3D model: BodyParts3D 4.0 © DBCLS, CC BY 4.0 · Ta'limiy ko'rinish, tibbiy maslahat emas";
  M.defaults={style:'real',cut:'yoq',proc:true};return M}

/* ============ MODEL 2: TRANSFORMATOR ============ */
function lathe(pts,seg){return new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),seg||48)}
function hollowCyl(ri,ro,h,seg){return lathe([[ri,-h/2],[ro,-h/2],[ro,h/2],[ri,h/2],[ri,-h/2]],seg)}
function bushing(h,r0,r1,n){const p=[[0,0],[r0*1.3,0],[r0*1.3,.03]];for(let i=0;i<n;i++){const y=.05+i*(h-.12)/n;p.push([r0,y],[r1,y+.012],[r1,y+.03],[r0,y+(h-.12)/n*.85])}p.push([r0*.7,h-.05],[r0*.55,h],[0,h]);return lathe(p,28)}
function mTrafo(){const M=newModel('trafo',"Kuch transformatori · moy bilan sovitiladigan");M.exK=1;
  const paint=0x8fb0c4,box=(w,h,d,mat,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);return m};
  const tankM=std(paint,{metalness:.35,roughness:.45}),T=.03;
  const tank=new THREE.Group();tank.add(box(1.3,T,.76,tankM,0,.16,0),box(1.3,1.0,T,tankM,0,.65,.365),box(1.3,1.0,T,tankM,0,.65,-.365),box(T,1.0,.76,tankM,.635,.65,0),box(T,1.0,.76,tankM,-.635,.65,0));
  for(const x of[-.4,0,.4])tank.add(box(.04,.9,.03,tankM,x,.65,.39));
  addPart(M,{k:'bak',n:'Bak (korpus)',col:paint,cutCol:0x4f6575,obj:tank,dir:V3(0,0,-1.25),info:"Po'lat bak. Ichida magnit o'zak, chulg'amlar va transformator moyi bor. Germetik bo'lib, namlik kirishidan saqlaydi."});
  addPart(M,{k:'qopqoq',n:'Qopqoq',col:paint,obj:new THREE.Group().add(box(1.38,.05,.84,tankM,0,1.18,0)),dir:V3(0,.4,0),info:"Bak qopqog'i. Unga izolyatorlar, kengaytirgich quvuri va o'lchov asboblari o'rnatiladi."});
  const coreTex=canvasTex(64,256,(g,w,h)=>{g.fillStyle='#5d6873';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=4){g.fillStyle=y%8?'#6f7c88':'#4b555e';g.fillRect(0,y,w,2)}},[1,1]);
  const coreM=std(0xffffff,{map:coreTex,metalness:.6,roughness:.35});const core=new THREE.Group();
  for(const x of[-.42,0,.42])core.add(box(.15,.78,.15,coreM,x,.63,0));core.add(box(1.0,.13,.15,coreM,0,.2,0),box(1.0,.13,.15,coreM,0,1.06,0));
  addPart(M,{k:'ozak',n:"Magnit o'zak",col:0x6f7c88,obj:core,dir:V3(0,0,0),info:"Yupqa (0,23–0,35 mm) elektrotexnik po'lat listlardan yig'ilgan. Listlar bir-biridan izolyatsiyalangan — bu girdob toklar isrofini kamaytiradi. Magnit oqimi shu o'zak orqali yopiladi."});
  const cu=0xd8873a,cuD=0xa8602a;
  const coil=(x,ph)=>{const g=new THREE.Group();const lv=new THREE.Mesh(hollowCyl(.1,.14,.6),std(cuD,{metalness:.7,roughness:.35}));const hv=new THREE.Mesh(hollowCyl(.155,.215,.64),std(cu,{metalness:.75,roughness:.3}));
    for(let i=0;i<7;i++){const r=new THREE.Mesh(new THREE.TorusGeometry(.216,.006,6,40),std(0xb86a2a,{metalness:.6}));r.rotation.x=Math.PI/2;r.position.y=-.27+i*.09;hv.add(r)}
    g.add(lv,hv);g.position.set(x,.63,0);return g};
  [['A',-.42],['B',0],['C',.42]].forEach(([ph,x],i)=>addPart(M,{k:'ch'+ph,n:`Chulg'am · ${ph} faza`,col:cu,cutCol:0xf0a560,obj:coil(x,ph),dir:V3((i-1)*.25,.15,.85),
    info:`${ph} fazaning chulg'amlari. Ichkaridagisi past kuchlanish (PK), tashqaridagisi yuqori kuchlanish (YuK) chulg'ami. Ular o'zakdagi o'zgaruvchan magnit oqimi orqali bog'langan: kuchlanish o'ramlar soni nisbatida o'zgaradi (U₁/U₂ = N₁/N₂).`,
    variants:[{n:"Mis chulg'am"},{n:"Alyuminiy chulg'am",info:"Alyuminiy arzonroq va yengil, lekin elektr o'tkazuvchanligi misnikidan ~1,6 marta past — shuning uchun simlar yo'g'onroq, chulg'am kattaroq bo'ladi.",make:Pp=>{const o=sclone(Pp.orig);o.traverse(m=>{if(m.isMesh){m.userData={};m.material=std(0xc9ced3,{metalness:.8,roughness:.3})}});o.scale.set(1.08,1,1.08);return o}}]}));
  const hvB=new THREE.Group();for(const x of[-.42,0,.42]){const b=new THREE.Mesh(bushing(.55,.045,.085,7),std(0x8b4a3a,{roughness:.25,metalness:.05}));b.position.set(x,1.2,-.12);const t=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,.08,10),std(0xc8ccd0,{metalness:.9}));t.position.set(x,1.79,-.12);hvB.add(b,t)}
  addPart(M,{k:'yukIz',n:'YuK izolyatorlari',col:0x8b4a3a,obj:hvB,dir:V3(0,.75,-.1),info:"Yuqori kuchlanish chulg'amining uchlarini bakdan tashqariga olib chiqadigan chinni izolyatorlar. Qovurg'alari (yubkalari) sirt bo'ylab tok o'tish yo'lini uzaytiradi."});
  const lvB=new THREE.Group();for(const x of[-.45,-.15,.15,.45]){const b=new THREE.Mesh(bushing(.24,.03,.05,3),std(0xe9e6dc,{roughness:.2}));b.position.set(x,1.2,.2);lvB.add(b)}
  addPart(M,{k:'pkIz',n:'PK izolyatorlari',col:0xe9e6dc,obj:lvB,dir:V3(0,.55,.3),info:"Past kuchlanish chiqishlari (3 faza va neytral)."});
  const cons=new THREE.Group();const cy=new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,.9,32),tankM);cy.rotation.z=Math.PI/2;cy.position.set(.1,1.62,-.25);cons.add(cy);
  for(const x of[-.25,.45]){cons.add(box(.04,.36,.04,tankM,x,1.38,-.25))}const gl=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.02,20),std(0x1c2a33,{metalness:.2,roughness:.1}));gl.rotation.z=Math.PI/2;gl.position.set(.56,1.62,-.25);cons.add(gl);
  const pipe=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.42,12),std(0x7a8f9c,{metalness:.5}));pipe.position.set(-.05,1.4,-.25);cons.add(pipe);
  addPart(M,{k:'konserv',n:'Kengaytirgich (konservator)',col:paint,obj:cons,dir:V3(0,.95,-.15),info:"Moy qizib kengayganda ortiqcha moy shu bakka chiqadi, sovuganda qaytadi. Shunda asosiy bak doim moyga to'la turadi. Yon tomonidagi oyna — moy sathi ko'rsatkichi."});
  addPart(M,{k:'buxgolts',n:'Gaz relesi (Buxgols)',col:0x3a4b56,obj:new THREE.Group().add(box(.09,.08,.09,std(0x3a4b56,{metalness:.5}),-.05,1.3,-.25)),dir:V3(0,.8,.35),info:"Bak bilan kengaytirgich orasidagi quvurda turadi. Ichki nosozlikda moydan gaz ajralsa, signal beradi yoki transformatorni o'chiradi."});
  const rad=(s,tube)=>{const g=new THREE.Group();const rm=std(paint,{metalness:.35,roughness:.5});
    for(let i=0;i<9;i++){const z=-.3+i*.075;if(tube){for(let k=0;k<3;k++){const c=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.78,10),rm);c.position.set(s*(.74+k*.05),.62,z);g.add(c)}}else g.add(box(.17,.78,.018,rm,s*.79,.62,z))}
    g.add(box(.2,.05,.66,rm,s*.79,1.03,0),box(.2,.05,.66,rm,s*.79,.21,0));for(const y of[1.03,.21])g.add(box(.1,.04,.04,rm,s*.68,y,0));return g};
  for(const [k,s,n] of[['radL',-1,'Radiator (chap)'],['radR',1,"Radiator (o'ng)"]])addPart(M,{k,n,col:paint,obj:rad(s,false),dir:V3(s*.75,0,0),info:"Issiq moy yuqoridan kirib, yupqa panellar ichida havoga issiqlik berib soviydi va pastdan bakka qaytadi (tabiiy aylanish).",
    variants:[{n:'Panelli radiator'},{n:'Quvurli radiator',info:"Eski turdagi quvurli radiator: issiqlik uzatish yuzasi panellinikidan kichikroq.",make:Pp=>{const o=rad(s,true);o.position.copy(Pp.orig.position);return o}}]});
  const oil=new THREE.Mesh(new THREE.BoxGeometry(1.24,.95,.7),std(0xd9a23a,{transparent:true,opacity:.28,depthWrite:false,roughness:.1}));oil.position.set(0,.65,0);oil.userData.noCap=true;
  addPart(M,{k:'moy',n:'Transformator moyi',col:0xd9a23a,obj:new THREE.Group().add(oil),dir:V3(0,0,-1.25),hidden:true,noCap:true,info:"Mineral moy ikki vazifani bajaradi: chulg'amlarni elektr jihatdan izolyatsiyalaydi va issiqlikni radiatorlarga olib chiqadi. Yiliga sinovdan o'tkaziladi (teshilish kuchlanishi, namlik, gazlar)."});
  const base=new THREE.Group(),bm=std(0x2f3a42,{metalness:.5});base.add(box(1.2,.06,.08,bm,0,.1,.25),box(1.2,.06,.08,bm,0,.1,-.25));
  for(const x of[-.45,.45])for(const z of[-.25,.25]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,.05,20),std(0x1a1f24));w.rotation.x=Math.PI/2;w.position.set(x,.06,z);base.add(w)}
  addPart(M,{k:'asos',n:"Asos va g'ildiraklar",col:0x2f3a42,obj:base,dir:V3(0,-.35,-1.25),info:"Transformatorni o'rnatish va siljitish uchun shveller asos va g'ildiraklar."});
  // jarayonlar: moy aylanishi va magnit oqimi
  for(const s of[-1,1])addFlow(M,[V3(s*.42,.3,.05),V3(s*.42,.95,.05),V3(s*.5,1.08,.05),V3(s*.72,1.03,0),V3(s*.79,.9,0),V3(s*.79,.35,0),V3(s*.72,.21,0),V3(s*.5,.2,.05)],0xffb347,{closed:true,n:70,speed:.07,size:.03,jit:.03,name:'Moy oqimi'});
  for(const s of[-1,1]){const x0=s*.42,x1=0;addFlow(M,[V3(x0,.2,0),V3(x0,1.06,0),V3(x1,1.06,0),V3(x1,.2,0)].map(v=>v.add(V3(0,0,.085))),0x6fe7ff,{closed:true,n:50,speed:.22,size:.03,name:'Magnit oqimi',mod:t=>Math.abs(Math.sin(t*2*Math.PI*.5))*1.4+.2})}
  M.defaults={style:'real',cut:'yoq',proc:true};return M}

/* ============ MODEL 3: YER QATLAMLARI ============ */
function mEarth(){const M=newModel('yer',"Yer shari · ichki tuzilishi");
  const L=[['ichki',"Ichki yadro",.192,0xfff0a0,"Qattiq temir-nikel shar, radiusi ~1220 km. Harorati ~5200 °C (Quyosh sirtidek), lekin ulkan bosim tufayli qattiq holda.",0xfff7c8],
   ['tashqi',"Tashqi yadro",.546,0xffa22e,"Suyuq temir-nikel, qalinligi ~2260 km. Undagi oqimlar Yerning magnit maydonini hosil qiladi (geodinamo).",0xffc060],
   ['quyiM',"Quyi mantiya",.895,0xd2551f,"Qalinligi ~2200 km. Qattiq, lekin juda sekin oquvchi (plastik) tog' jinslari. Harorat 1000–3700 °C.",0xe06a30],
   ['yuqoriM',"Yuqori mantiya va astenosfera",.968,0xb8401c,"Litosfera plitalari shu yumshoq qatlam ustida yiliga bir necha santimetr siljiydi.",0xc75a2a],
   ['postloq',"Yer po'stlog'i",1,0xffffff,"Qalinligi okean ostida 5–10 km, materiklarda 30–70 km (rasmda qalinlashtirib ko'rsatilgan). Biz yashaydigan qattiq qobiq.",0x8a6a4a]];
  const tl=new THREE.TextureLoader();
  for(const [k,n,r,col,info,cc] of L){let mat;if(k==='postloq'){const t=tl.load('vendor/earth/earth-blue-marble.jpg');t.colorSpace=THREE.SRGBColorSpace;mat=std(0xffffff,{map:t,roughness:.8,metalness:0})}else mat=std(col,{roughness:.7,emissive:new THREE.Color(col).multiplyScalar(k==='ichki'?.6:k==='tashqi'?.35:.12)});
    const m=new THREE.Mesh(new THREE.SphereGeometry(r*.9,72,48),mat);addPart(M,{k,n,col:k==='postloq'?0x3f86c8:col,cutCol:cc,obj:new THREE.Group().add(m),info,dir:V3(0,0,0)})}
  const at=new THREE.Mesh(new THREE.SphereGeometry(.95,64,40),std(0x6fb6ff,{transparent:true,opacity:.12,depthWrite:false}));at.userData.noCap=true;
  addPart(M,{k:'atmo',n:'Atmosfera',col:0x6fb6ff,obj:new THREE.Group().add(at),noCap:true,info:"Havo qobig'i. Asosiy qismi 0–50 km balandlikda, ya'ni Yer radiusiga nisbatan juda yupqa qatlam."});
  // qatlamlarni sochish: har biri yuqoriga zinapoya bo'lib chiqadi
  {let r0=0;M.parts.forEach((P,i)=>{const L0=L.find(l=>l[0]===P.k);if(L0){P.lblR=(r0+L0[2])/2*.9;P.lblY=-.35+i*.28;r0=L0[2]}else{P.lblR=.96;P.lblY=1.2}})}
  const up={postloq:1.9,yuqoriM:1.35,quyiM:.85,tashqi:.4,ichki:0,atmo:2.4};M.parts.forEach(P=>P.dir=V3(0,up[P.k]||0,0));
  const R=rnd(3);for(let i=0;i<9;i++){const a=i/9*Math.PI*2,rc=.64,rr=.1+R()*.04;const pts=[];for(let j=0;j<24;j++){const b=j/24*Math.PI*2;const rad=rc+Math.cos(b)*rr,y=Math.sin(b)*rr*1.6+(R()-.5)*.02;pts.push(V3(Math.cos(a)*rad,y+(i%3-1)*.35,Math.sin(a)*rad))}
    addFlow(M,pts,0xffd27a,{closed:true,n:26,speed:.05,size:.022,name:'Mantiya konveksiyasi'})}
  for(let i=0;i<4;i++){const pts=[];for(let j=0;j<40;j++){const b=j/40*Math.PI*2;pts.push(V3(Math.cos(b)*(.3+i*.04),Math.sin(b*3)*.12+(i-1.5)*.12,Math.sin(b)*(.3+i*.04)))}addFlow(M,pts,0xffffff,{closed:true,n:30,speed:.12,size:.02,name:'Yadro oqimi'})}
  M.tick=(t,dt)=>{if(X.proc){const p=M.byK.postloq;if(p)p.obj.rotation.y+=dt*.06}};
  M.defaults={style:'real',cut:'chorak',proc:true};return M}

/* ============ MODEL 4: HAYVON HUJAYRASI ============ */
function mCell(){const M=newModel('hujayra',"Hayvon hujayrasi · ichki tuzilishi");const R=rnd(11);
  const mem=new THREE.Mesh(new THREE.SphereGeometry(1,64,48),std(0xe98fb0,{roughness:.45,transparent:true,opacity:.95}));mem.scale.set(1,.82,.95);
  addPart(M,{k:'membrana',n:'Hujayra membranasi',col:0xe98fb0,cutCol:0xf7d9e6,obj:new THREE.Group().add(mem),dir:V3(0,0,0),info:"Ikki qavat lipiddan iborat yupqa (7–10 nm) parda. Hujayraga nima kirishi va chiqishini nazorat qiladi; ichida oqsil kanallar va retseptorlar bor. Ichidagi suyuqlik — sitoplazma."});
  const nuc=new THREE.Group();nuc.add(new THREE.Mesh(new THREE.SphereGeometry(.3,48,32),std(0x7a5ce0,{roughness:.5})));
  const pr=new THREE.InstancedMesh(new THREE.SphereGeometry(.012,6,4),std(0xd9ccff),60);const d=new THREE.Object3D();for(let i=0;i<60;i++){const v=V3(R()-.5,R()-.5,R()-.5).normalize().multiplyScalar(.302);d.position.copy(v);d.updateMatrix();pr.setMatrixAt(i,d.matrix)}nuc.add(pr);nuc.position.set(.12,0,0);
  addPart(M,{k:'yadro',n:'Yadro',col:0x7a5ce0,cutCol:0xb7a4f4,obj:nuc,info:"Hujayraning boshqaruv markazi: DNK (irsiy ma'lumot) shu yerda saqlanadi. Ikki qavatli qobig'idagi teshikchalar (poralar) orqali RNK sitoplazmaga chiqadi."});
  const ncl=new THREE.Mesh(new THREE.SphereGeometry(.1,32,24),std(0x3b1f96,{roughness:.6}));ncl.position.set(.17,.05,.04);
  addPart(M,{k:'yadrocha',n:'Yadrocha',col:0x3b1f96,cutCol:0x6a4fd0,obj:new THREE.Group().add(ncl),dir:V3(.2,.9,0),info:"Yadro ichidagi zich qism — ribosomalar shu yerda yig'iladi."});
  const mit=new THREE.Group();const mPos=[[-.55,.25,.2],[-.45,-.3,.35],[.55,.38,-.25],[.6,-.35,.2],[-.2,.45,-.4],[-.6,0,-.35],[.25,-.48,-.3]];
  mPos.forEach(p=>{const g=new THREE.Group();const o=new THREE.Mesh(new THREE.CapsuleGeometry(.065,.17,8,20),std(0xf08a3c,{roughness:.45}));g.add(o);
    for(let i=0;i<5;i++){const c=new THREE.Mesh(new THREE.BoxGeometry(.1,.006,.05),std(0xffc48a));c.position.y=-.08+i*.04;c.rotation.z=(i%2?.3:-.3);g.add(c)}
    g.position.set(...p);g.rotation.set(R()*3,R()*3,R()*3);mit.add(g)});
  addPart(M,{k:'mitox',n:'Mitoxondriyalar',col:0xf08a3c,cutCol:0xffc48a,obj:mit,info:"Hujayraning «elektr stansiyasi»: oziq moddalarni kislorod bilan parchalab, energiya molekulasi ATF hosil qiladi. Ichki burmalari (kristalar) yuzani oshiradi. O'z DNKsi bor."});
  const er=new THREE.Group();const erM=std(0x4fb3d9,{roughness:.4});for(let i=0;i<6;i++){const pts=[];const r0=.38+i*.035;for(let j=0;j<30;j++){const b=-1.2+j/29*2.4+i*.4;pts.push(V3(.12+Math.cos(b)*r0,Math.sin(j*.9)*.05+(i-2.5)*.06,Math.sin(b)*r0))}
    er.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),60,.018,8,false),erM))}
  const rb=new THREE.InstancedMesh(new THREE.SphereGeometry(.011,6,4),std(0x24307a),220);for(let i=0;i<220;i++){const a=R()*Math.PI*2,r=.3+R()*.55;d.position.set(Math.cos(a)*r,(R()-.5)*1.1,Math.sin(a)*r);d.updateMatrix();rb.setMatrixAt(i,d.matrix)}
  addPart(M,{k:'epr',n:"Endoplazmatik to'r (EPT)",col:0x4fb3d9,obj:er,info:"Yadro atrofidagi kanallar tarmog'i. Donador EPT yuzasidagi ribosomalarda oqsil sintezlanadi, silliq EPT yog'lar hosil qiladi."});
  addPart(M,{k:'ribosoma',n:'Ribosomalar',col:0x24307a,obj:new THREE.Group().add(rb),info:"Juda mayda zarralar — RNKdagi ko'rsatma bo'yicha aminokislotalardan oqsil yig'adi.",noCap:true});
  const gol=new THREE.Group();for(let i=0;i<5;i++){const t=new THREE.Mesh(new THREE.TorusGeometry(.17-i*.012,.016,8,32,Math.PI*.9),std(0xf3d24a,{roughness:.4}));t.position.set(0,i*.045,0);t.rotation.x=Math.PI/2;gol.add(t)}gol.position.set(-.45,-.1,-.05);gol.rotation.set(.4,.6,.2);
  addPart(M,{k:'golji',n:'Golji apparati',col:0xf3d24a,obj:gol,info:"Bir-biri ustiga taxlangan yassi xaltachalar. Oqsillarni «qadoqlab», kerakli joyga — membranaga yoki hujayradan tashqariga jo'natadi."});
  const lys=new THREE.Group();for(let i=0;i<7;i++){const s=new THREE.Mesh(new THREE.SphereGeometry(.04+R()*.02,16,12),std(0xb050d0));const a=R()*6.28,r=.5+R()*.3;s.position.set(Math.cos(a)*r,(R()-.5)*.8,Math.sin(a)*r);lys.add(s)}
  addPart(M,{k:'lizosoma',n:'Lizosomalar',col:0xb050d0,obj:lys,info:"Fermentlarga to'la pufakchalar — keraksiz yoki eskirgan qismlarni va bakteriyalarni hazm qiladi."});
  const cen=new THREE.Group();for(let b=0;b<2;b++){const g=new THREE.Group();for(let i=0;i<9;i++){const c=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.09,6),std(0x6fd36f));c.position.set(Math.cos(i/9*6.28)*.025,0,Math.sin(i/9*6.28)*.025);g.add(c)}if(b)g.rotation.z=Math.PI/2;g.position.x=b*.07;cen.add(g)}cen.position.set(-.25,.25,.45);
  addPart(M,{k:'sentriola',n:'Sentriolalar',col:0x6fd36f,obj:cen,info:"Bir-biriga perpendikulyar ikki silindr (har biri 9 ta mikronaychadan). Hujayra bo'linishida xromosomalarni ajratishga yordam beradi."});
  addFlow(M,[V3(.12,.1,.4),V3(-.2,.05,.2),V3(-.45,-.05,-.05),V3(-.7,-.1,-.3),V3(-.86,-.12,-.4)],0xfff07a,{n:24,speed:.09,size:.035,name:"Pufakchalar tashilishi"});
  addFlow(M,[V3(.4,-.1,.3),V3(-.1,-.2,.1),V3(-.45,-.08,-.05),V3(-.4,.3,.5),V3(-.3,.5,.7)],0xfff07a,{n:20,speed:.08,size:.035});
  M.tick=(t)=>{const m=M.byK.mitox;if(m&&X.proc)m.obj.children.forEach((g,i)=>g.scale.setScalar(1+.06*Math.sin(t*3+i)))};
  M.defaults={style:'real',cut:'chorak',proc:true};return M}

/* ============ MODEL 5: YO'L TO'SHAMASI ============ */
function mRoad(){const M=newModel('yol',"Avtomobil yo'li to'shamasi · qatlamlar");M.exK=1;
  const W=2.4,D=1.3;const R=rnd(5);
  const tex=(bg,dots,sz,n,rep)=>canvasTex(256,128,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);for(let i=0;i<n;i++){g.fillStyle=dots[Math.floor(R()*dots.length)];const s=sz[0]+R()*(sz[1]-sz[0]);g.beginPath();const x=R()*w,y=R()*h;g.moveTo(x,y);for(let k=1;k<6;k++){const a=k/6*6.28;g.lineTo(x+Math.cos(a)*s*(.6+R()*.5),y+Math.sin(a)*s*(.6+R()*.5))}g.fill()}},rep);
  const T={a1:tex('#2a2c2f',['#55585c','#3c3f43','#77797b'],[1,2.5],1400,[4,1]),a2:tex('#303236',['#6a6d70','#4a4d51','#85878a'],[2,5],700,[4,1]),
    sma:tex('#232426',['#8a8c8e','#5c5f62'],[2,4],900,[4,1]),sh:tex('#7c7e80',['#a4a6a8','#5e6163','#8f9295','#b9bbbd'],[5,11],380,[3,1]),
    cem:tex('#9a958a',['#b1ab9f','#857f74'],[1,3],900,[3,1]),qum:tex('#c6a46e',['#d9bc8a','#a88752','#e3cfa5'],[1,3],1600,[3,1]),gr:tex('#7a5a3c',['#6a4c31','#8d6b4a','#5a4029'],[1,4],1300,[3,1])};
  const lay=[['a1',"Yuqori qatlam: zich mayda donali asfaltbeton",.1,'5 sm',T.a1,0x2a2c2f,1.15,"Qoplamaning eng ustki, eskirishga va suvga chidamli qatlami. Odatda zich mayda donali issiq asfaltbeton. Bu yerda g'ildirak bilan bevosita aloqa bo'ladi."],
    ['a2',"Pastki qatlam: g'ovak yirik donali asfaltbeton",.13,'7 sm',T.a2,0x303236,.8,"Yuqori qatlam bilan asos orasidagi bog'lovchi qatlam. Yirik toshli, yukni pastga taqsimlaydi."],
    ['asos',"Asos: fraksiyalangan chaqiq tosh",.34,'20 sm',T.sh,0x7c7e80,.45,"Asosiy yuk ko'taruvchi qatlam. Chaqiq tosh qatlam-qatlam yotqizilib, katok bilan zichlanadi."],
    ['qum',"Qo'shimcha asos: qum-shag'al aralashmasi",.4,'30 sm',T.qum,0xc6a46e,0,"Suvni o'tkazadi (drenaj) va muzlash ta'sirini kamaytiradi. Yukni gruntga keng yuzaga taqsimlaydi."],
    ['grunt',"Ishchi qatlam: zichlangan grunt",.42,'—',T.gr,0x7a5a3c,-.5,"Yo'l poyi — zichlangan tabiiy yoki keltirilgan grunt. Zichlanish koeffitsienti loyihadagi talabga mos bo'lishi kerak."]];
  let y=.7;for(const [k,n,h,th,map,col,up,info] of lay){y-=h;const m=new THREE.Mesh(new THREE.BoxGeometry(W,h,D),std(0xffffff,{map,roughness:.9,metalness:0}));m.position.y=y+h/2;const g=new THREE.Group().add(m);
    if(k==='a1'){for(let i=0;i<4;i++){const s=new THREE.Mesh(new THREE.PlaneGeometry(.04,.22),new THREE.MeshBasicMaterial({color:0xf2f2f2}));s.rotation.x=-Math.PI/2;s.position.set(0,y+h+.002,-.48+i*.32);g.add(s)}}
    const P=addPart(M,{k,n:n+` (${th})`,tagN:n.split(':')[0]+(th!=='—'?' · '+th:''),col,cutCol:col,obj:g,dir:V3(0,up,0),info:info+(th!=='—'?` Ushbu namunada qalinligi ${th} (qalinliklar loyihaga qarab farq qiladi).`:'')});
    if(k==='a1')P.variants=[{n:'Mayda donali asfaltbeton'},{n:"Shag'al-mastikali asfaltbeton (ShMA)",info:"Ko'p yirik shag'al va mastika (bitum + tola) aralashmasi. Iz (koleya) hosil bo'lishiga chidamli, og'ir harakatli yo'llarda ishlatiladi.",make:Pp=>{const o=sclone(Pp.orig);o.traverse(mm=>{if(mm.isMesh&&mm.geometry.type==='BoxGeometry'){mm.userData={};mm.material=std(0xffffff,{map:T.sma,roughness:.85})}});return o}}];
    if(k==='asos')P.variants=[{n:'Chaqiq tosh'},{n:"Sement bilan mustahkamlangan grunt",info:"Grunt yoki chaqiq tosh sement bilan aralashtirib zichlanadi — qattiqroq va bir xil asos hosil bo'ladi, lekin yoriqlarga moyil.",make:Pp=>{const o=sclone(Pp.orig);o.traverse(mm=>{if(mm.isMesh){mm.userData={};mm.material=std(0xffffff,{map:T.cem,roughness:.9})}});return o}}]}
  const cm=std(0xb9b6ae,{roughness:.8});for(const s of[-1,1]){const g=new THREE.Group();const c=new THREE.Mesh(new THREE.BoxGeometry(.15,.3,D),cm);c.position.set(s*(W/2+.075),.7-.23+.15-.05,0);g.add(c);
    const bt=new THREE.Mesh(new THREE.BoxGeometry(.3,.1,D),std(0x9a958a));bt.position.set(s*(W/2+.075),.7-.23-.1,0);g.add(bt);
    addPart(M,{k:s<0?'bordL':'bordR',n:s<0?'Bordyur (chap)':"Bordyur (o'ng)",col:0xb9b6ae,obj:g,dir:V3(s*.5,.9,0),info:"Beton bordyur toshi beton poydevorga o'rnatiladi. Qatnov qismini chegaralaydi va suvni lotokka yo'naltiradi."})}
  // yukning qatlamlar bo'ylab taqsimlanishi (taxminan 45° konus)
  const Rr=rnd(9);for(let i=0;i<26;i++){const a=Rr()*6.28,spread=.1+Rr()*.55;addFlow(M,[V3(0,.72,0),V3(Math.cos(a)*spread*.2,.5,Math.sin(a)*spread*.2*.5),V3(Math.cos(a)*spread*.6,.1,Math.sin(a)*spread*.6*.5),V3(Math.cos(a)*spread,-.45,Math.sin(a)*spread*.5)],0xffd34d,{n:5,speed:.25,size:.028,name:"G'ildirak yukining taqsimlanishi"})}
  M.defaults={style:'real',cut:'yoq',proc:true};return M}

/* ============ MODEL 6: FOYDALANUVCHI FAYLI ============ */
async function mFile(file){const ext=(file.name.split('.').pop()||'').toLowerCase();const M=newModel('fayl',file.name);let root;
  if(ext==='glb'||ext==='gltf'){const {GLTFLoader}=await import('./vendor/three/GLTFLoader.js');const data=ext==='glb'?await file.arrayBuffer():await file.text();root=await new Promise((res,rej)=>new GLTFLoader().parse(data,'',g=>res(g.scene),rej))}
  else if(ext==='stl'){const {STLLoader}=await import('./vendor/three/STLLoader.js');const geo=new STLLoader().parse(await file.arrayBuffer());geo.computeVertexNormals();root=new THREE.Mesh(geo,std(geo.hasAttribute('color')?0xffffff:0x9fc6da,{vertexColors:geo.hasAttribute('color'),metalness:.3}))}
  else if(ext==='obj'){const {OBJLoader}=await import('./vendor/three/OBJLoader.js');root=new OBJLoader().parse(await file.text())}
  else throw new Error('Faqat GLB, GLTF, STL yoki OBJ fayl');
  root.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(root);const c=box.getCenter(new THREE.Vector3()),sz=box.getSize(new THREE.Vector3());const k=1.8/Math.max(sz.x,sz.y,sz.z,1e-6);
  const tr=new THREE.Matrix4().makeScale(k,k,k).multiply(new THREE.Matrix4().makeTranslation(-c.x,-c.y,-c.z));
  const meshes=[];root.traverse(m=>{if(m.isMesh)meshes.push(m)});if(!meshes.length)throw new Error("Faylda 3D jism topilmadi");
  let groups;if(meshes.length<=40)groups=meshes.map(m=>[m.name||(m.parent&&m.parent.name)||'',[m]]);else{const top=root.children.length>1?root.children:root.children[0]?root.children[0].children:[];groups=top.slice(0,40).map(ch=>{const a=[];ch.traverse(m=>{if(m.isMesh)a.push(m)});return[ch.name,a]}).filter(g=>g[1].length)}
  const pal=[0x6fd3ff,0xff8a5c,0x9be36f,0xf3d24a,0xc58bff,0xff6f9a,0x5cf0c8,0xffb347];
  groups.forEach(([nm,ms],i)=>{const g=new THREE.Group();ms.forEach(m=>{const geo=m.geometry.clone();geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(tr,m.matrixWorld));if(!geo.attributes.normal)geo.computeVertexNormals();
      let mat=Array.isArray(m.material)?m.material.map(x=>x.clone()):m.material.clone();if(ext==='obj'&&!Array.isArray(mat)&&mat.color&&mat.color.getHex()===0xffffff)mat=std(pal[i%pal.length]);
      const nm2=new THREE.Mesh(geo,mat);g.add(nm2)});
    const col=(()=>{const m0=g.children[0]&&g.children[0].material;const mm=Array.isArray(m0)?m0[0]:m0;return mm&&mm.color?mm.color.getHex():pal[i%pal.length]})();
    addPart(M,{k:'f'+i,n:nm||`Qism ${i+1}`,col,obj:g,info:`Fayldan yuklangan qism (${file.name}).`})});
  M.defaults={style:'real',cut:'yoq',proc:false};M.note=`Fayl: ${file.name} · ${meshes.length} ta to'r (mesh)`;return M}


/* ============ TANA QATLAMLARI (foydalanuvchi infografikalari asosida) ============ */
const TX={};
function txc(key,w,h,draw,rep){if(TX[key])return TX[key];const t=canvasTex(w*2,h*2,(g)=>{g.scale(2,2);draw(g,w,h)},rep);t.anisotropy=8;t.userData.org=true;return TX[key]=t}
function speck(g,w,h,cols,n,r0,r1,R){for(let i=0;i<n;i++){g.fillStyle=cols[Math.floor(R()*cols.length)];g.beginPath();g.arc(R()*w,R()*h,r0+R()*(r1-r0),0,Math.PI*2);g.fill()}}
const BT={
 skin:()=>txc('skin',256,256,(g,w,h)=>{const R=rnd(2);g.fillStyle='#d9a184';g.fillRect(0,0,w,h);speck(g,w,h,['rgba(160,95,70,.25)','rgba(240,190,160,.3)','rgba(190,120,95,.2)'],2600,.5,1.6,R)},[3,3]),
 fat:()=>txc('fat',256,256,(g,w,h)=>{const R=rnd(3);g.fillStyle='#e0a43a';g.fillRect(0,0,w,h);for(let i=0;i<190;i++){const x=R()*w,y=R()*h,r=5+R()*9;const gr=g.createRadialGradient(x-r*.3,y-r*.3,1,x,y,r);gr.addColorStop(0,'#ffe08a');gr.addColorStop(.7,'#f0b84a');gr.addColorStop(1,'#b97a1c');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}},[3,3]),
 muscle:()=>txc('muscle',256,256,(g,w,h)=>{const R=rnd(4);g.fillStyle='#a3242a';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=2){g.fillStyle=`rgba(${200+R()*55|0},${60+R()*40|0},${60+R()*30|0},${.25+R()*.35})`;g.fillRect(x,0,1+R()*1.5,h)}for(let i=0;i<40;i++){g.fillStyle='rgba(255,230,230,.22)';g.fillRect(R()*w,0,1,h)}},[2,1]),
 tendon:()=>txc('tendon',256,256,(g,w,h)=>{const R=rnd(5);g.fillStyle='#e9e1cf';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=2){g.fillStyle=`rgba(${190+R()*50|0},${180+R()*50|0},${160+R()*40|0},.5)`;g.fillRect(x,0,1,h)}},[2,1]),
 bone:()=>txc('bone',256,256,(g,w,h)=>{const R=rnd(6);g.fillStyle='#e8dcc0';g.fillRect(0,0,w,h);speck(g,w,h,['rgba(170,150,110,.35)','rgba(250,245,230,.5)'],900,.6,2,R)},[2,2]),
 spongy:()=>txc('spongy',256,256,(g,w,h)=>{const R=rnd(7);g.fillStyle='#e6d6b4';g.fillRect(0,0,w,h);for(let i=0;i<420;i++){g.fillStyle=`rgba(${90+R()*50|0},${60+R()*30|0},${40+R()*20|0},.75)`;g.beginPath();g.ellipse(R()*w,R()*h,1.5+R()*5,1.2+R()*4,R()*3,0,Math.PI*2);g.fill()}},[2,2]),
 dura:()=>txc('dura',256,256,(g,w,h)=>{const R=rnd(8);g.fillStyle='#e7e3ee';g.fillRect(0,0,w,h);g.strokeStyle='rgba(90,110,200,.45)';g.lineWidth=1.2;for(let i=0;i<14;i++){g.beginPath();let x=R()*w,y=R()*h;g.moveTo(x,y);for(let k=0;k<8;k++){x+=(R()-.5)*50;y+=(R()-.5)*50;g.lineTo(x,y)}g.stroke()}},[1,1]),
 vess:()=>txc('vess',256,256,(g,w,h)=>{const R=rnd(9);g.fillStyle='#e8a0a8';g.fillRect(0,0,w,h);for(let i=0;i<26;i++){g.strokeStyle=R()<.5?'rgba(200,30,40,.75)':'rgba(60,70,200,.6)';g.lineWidth=.6+R()*1.8;g.beginPath();let x=R()*w,y=R()*h;g.moveTo(x,y);for(let k=0;k<7;k++){x+=(R()-.5)*60;y+=(R()-.5)*60;g.lineTo(x,y)}g.stroke()}},[1,1]),
 cells:(key,base,line)=>txc('cells'+key,256,256,(g,w,h)=>{const R=rnd(key.length*7);g.fillStyle=base;g.fillRect(0,0,w,h);g.strokeStyle=line;g.lineWidth=1;for(let y=0;y<h;y+=10)for(let x=0;x<w;x+=12){g.beginPath();g.ellipse(x+(y/10%2)*6+R()*2,y+R()*2,5.5,4.5,0,0,Math.PI*2);g.stroke()}},[3,3]),
 brain:()=>txc('brain',512,256,(g,w,h)=>{const R=rnd(12);g.fillStyle='#e8a9a0';g.fillRect(0,0,w,h);g.lineCap='round';for(let i=0;i<260;i++){g.strokeStyle=`rgba(${150+R()*30|0},${70+R()*20|0},${70+R()*20|0},.55)`;g.lineWidth=1.5+R()*2.2;g.beginPath();let x=R()*w,y=R()*h,a=R()*6.28;g.moveTo(x,y);for(let k=0;k<6;k++){a+=(R()-.5)*1.8;x+=Math.cos(a)*9;y+=Math.sin(a)*9;g.lineTo(x,y)}g.stroke()}},[1,1]),
 iris:()=>txc('iris',512,512,(g,w,h)=>{const R=rnd(13);const c=w/2;const gr=g.createRadialGradient(c,c,40,c,c,250);gr.addColorStop(0,'#3a2a12');gr.addColorStop(.3,'#7a5420');gr.addColorStop(.55,'#3f7f8f');gr.addColorStop(.85,'#2a5f7a');gr.addColorStop(1,'#122a3a');g.fillStyle=gr;g.fillRect(0,0,w,h);for(let i=0;i<900;i++){const a=R()*6.28,r0=50+R()*40,r1=150+R()*100;g.strokeStyle=`rgba(${R()<.5?'230,200,120':'20,40,50'},${.15+R()*.3})`;g.lineWidth=.8+R()*1.4;g.beginPath();g.moveTo(c+Math.cos(a)*r0,c+Math.sin(a)*r0);g.lineTo(c+Math.cos(a+(R()-.5)*.08)*r1,c+Math.sin(a+(R()-.5)*.08)*r1);g.stroke()}g.fillStyle='#050505';g.beginPath();g.arc(c,c,58,0,Math.PI*2);g.fill()}),
 sclera:()=>txc('sclera',512,256,(g,w,h)=>{const R=rnd(14);g.fillStyle='#f3eee6';g.fillRect(0,0,w,h);g.strokeStyle='rgba(200,40,40,.5)';for(let i=0;i<30;i++){g.lineWidth=.4+R();g.beginPath();let x=R()*w,y=R()*h;g.moveTo(x,y);for(let k=0;k<6;k++){x+=(R()-.5)*40;y+=(R()-.5)*40;g.lineTo(x,y)}g.stroke()}}),
 retina:()=>txc('retina',512,256,(g,w,h)=>{const R=rnd(15);g.fillStyle='#e0702e';g.fillRect(0,0,w,h);g.strokeStyle='rgba(150,20,20,.8)';for(let i=0;i<10;i++){g.lineWidth=2.5;let x=w*.5,y=h*.5,a=i/10*6.28;g.beginPath();g.moveTo(x,y);for(let k=0;k<12;k++){a+=(R()-.5)*.5;x+=Math.cos(a)*14;y+=Math.sin(a)*14;g.lineTo(x,y)}g.stroke()}}),
 choroid:()=>txc('choroid',256,256,(g,w,h)=>{const R=rnd(16);g.fillStyle='#5a0f14';g.fillRect(0,0,w,h);g.strokeStyle='rgba(200,40,50,.6)';for(let i=0;i<120;i++){g.lineWidth=.5+R()*1.2;g.beginPath();let x=R()*w,y=R()*h;g.moveTo(x,y);for(let k=0;k<5;k++){x+=(R()-.5)*20;y+=(R()-.5)*20;g.lineTo(x,y)}g.stroke()}},[2,2])};
const glass=(col,op=.35)=>new THREE.MeshPhysicalMaterial({color:col,roughness:.05,metalness:0,transmission:.6,thickness:.3,transparent:true,opacity:op,clearcoat:1,clearcoatRoughness:.05,ior:1.38,side:THREE.DoubleSide});
// egilgan plastinka (gumbazsimon qatlam)
function slab(w,d,h,curv,mat,seg=40){const g=new THREE.BoxGeometry(w,h,d,seg,1,Math.round(seg*d/w));const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,p.getY(i)-curv*(x*x+z*z*.7))}g.computeVertexNormals();return new THREE.Mesh(g,mat)}
function tubes(n,len,rad,cols,seed,spread=.25,o={}){const R=rnd(seed),g=new THREE.Group();for(let i=0;i<n;i++){const pts=[];const ox=(R()-.5)*spread,oz=(R()-.5)*spread*(o.flat||1);for(let k=0;k<=8;k++){const t=k/8;pts.push(V3(ox+Math.sin(t*6+i)*.03*(o.wig||1),-len/2+t*len,oz+Math.cos(t*5+i)*.03*(o.wig||1)))}g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),24,rad*(.6+R()*.8),6),std(cols[i%cols.length],{roughness:.4})))}return g}
// qatlamlar to'plami: har biri ustma-ust gumbaz plastinka, sochilganda vertikal ajraladi
function stackModel(key,title,L,o={}){const M=newModel(key,title);M.exK=1;const n=L.length,gap=o.gap||.2,W=o.w||2,D=o.d||1.4,curv=o.curv==null?.12:o.curv;
  const tot=L.reduce((s,l)=>s+l[3],0);let cum=0;
  L.forEach((l,i)=>{const [k,n0,mat,th,info,extra]=l;const y=tot/2-cum-th/2;cum+=th;const g=new THREE.Group();
    if(typeof extra==='function'){extra(g,y,W,D,curv)}else{const m=slab(W*(1-i*.012),D*(1-i*.012),th,curv,mat);m.position.y=y;g.add(m)}
    addPart(M,{k,n:n0,col:(mat&&mat.color)?mat.color.getHex():0xcccccc,obj:g,dir:V3(0,(n/2-i)*gap*(o.sp||1.2),0),info})});
  M.exFit=.85;M.defaults={style:'real',cut:'yoq',proc:true,ex:o.ex==null?1:o.ex};M.note=o.note||'';return M}
function mHead(){const sk=std(0xffffff,{map:BT.skin(),roughness:.7}),fat=std(0xffffff,{map:BT.fat(),roughness:.6}),mus=std(0xffffff,{map:BT.muscle(),roughness:.55}),apo=std(0xe8c7c2,{map:BT.tendon(),roughness:.5}),bone=std(0xffffff,{map:BT.spongy(),roughness:.8}),dura=std(0xffffff,{map:BT.dura(),roughness:.4}),ara=std(0xc9b6e6,{transparent:true,opacity:.75,roughness:.3}),pia=std(0xffffff,{map:BT.vess(),roughness:.4});
  const hair=(g,y,W,D,c)=>{const base=slab(W*.98,D*.98,.04,c,std(0x3a2414,{roughness:.9}));base.position.y=y;g.add(base);const R=rnd(31);const geo=new THREE.CylinderGeometry(.006,.003,.22,4);const inst=new THREE.InstancedMesh(geo,std(0x4a2c17,{roughness:.8}),900);const d=new THREE.Object3D();for(let i=0;i<900;i++){const x=(R()-.5)*W*.95,z=(R()-.5)*D*.95;d.position.set(x,y+.1-c*(x*x+z*z*.7),z);d.rotation.set((R()-.5)*.6,0,(R()-.5)*.6);d.updateMatrix();inst.setMatrixAt(i,d.matrix)}g.add(inst)};
  const brain=(g,y)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.85,96,64),std(0xffffff,{map:BT.brain(),bumpMap:BT.brain(),bumpScale:.04,roughness:.55}));m.scale.set(1.15,.62,.8);m.position.y=y-.25;g.add(m);const f=new THREE.Mesh(new THREE.BoxGeometry(.015,.5,1.2),std(0xb06a66));f.position.y=y-.05;g.add(f)};
  return stackModel('bosh',"Bosh qatlamlari · sochdan miyagacha",[
   ['soch',"Soch",null,.06,"Bosh terisidagi soch follikulalaridan o'sadi; boshni issiq-sovuqdan va quyosh nuridan himoya qiladi.",hair],
   ['teri',"Bosh terisi (teri)",sk,.07,"Eng ustki himoya qatlami: epidermis va derma, soch follikulalari, ter va yog' bezlari."],
   ['yog',"Teri osti to'qimasi (yog' va yog' to'qimalari)",fat,.09,"Yog' to'qimasi, qon tomirlari va nervlar shu qatlamda; zarbani yumshatadi va issiqlikni saqlaydi."],
   ['apo',"Mushak pardasi (qalin tolali qatlam — aponevroz)",apo,.05,"Peshona va ensa mushaklarini bog'lovchi pishiq tolali parda."],
   ['mushak',"Bosh terisi mushaklari (terini harakatlantiradi)",mus,.06,"Peshona va ensa mushaklari — qoshni ko'tarish, peshonani tirishtirish uchun."],
   ['suyak',"Bosh suyagi (kalla qopqog'i)",bone,.16,"Miya qutisi: ikki qattiq plastinka orasida g'ovak (diploe) suyak. Miyani zarbadan himoya qiladi."],
   ['dura',"Qattiq parda (dura mater — himoya qatlami)",dura,.04,"Miya pardalarining eng tashqi, qalin va pishiq qatlami."],
   ['ara',"O'rgimchaksimon parda (o'rta qatlam)",ara,.04,"Nozik to'rsimon parda; ostida miya-orqa miya suyuqligi aylanadi."],
   ['pia',"Yumshoq parda (miyaga yopishgan yupqa qatlam)",pia,.03,"Miya yuzasiga yopishib turadigan, qon tomirlarga boy eng ichki parda."],
   ['miya',"Miya (boshqaruv markazi)",std(0xe8a9a0),.5,"Fikrlash, his-tuyg'u, harakat va barcha a'zolarni boshqaradi. Taxminan 86 mlrd neyron.",brain]],{gap:.22,curv:.14,note:"Manba: foydalanuvchi infografikasi (arabcha matnli)."})}
function mNail(){const nail=std(0xf3dcd2,{roughness:.15,metalness:0,transparent:true,opacity:.92}),bed=std(0xe07f86,{map:BT.cells('bed','#e98f95','rgba(150,40,50,.4)'),roughness:.6});
  const vs=(g,y)=>{const t=tubes(18,1.8,.02,[0xc8202c,0x2d45c8],41,1.2);t.rotation.z=Math.PI/2;t.position.y=y;g.add(t)},nv=(g,y)=>{const t=tubes(12,1.8,.013,[0xf2c230,0xe0a020],42,1.1);t.rotation.z=Math.PI/2;t.position.y=y;g.add(t)};
  const phal=(g,y)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.28,.34,1.6,48),std(0xffffff,{map:BT.spongy(),roughness:.8}));m.rotation.z=Math.PI/2;m.position.y=y;g.add(m)};
  const pulp=(g,y)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.7,64,32),std(0xffffff,{map:BT.fat(),roughness:.6}));m.scale.set(1.3,.4,.8);m.position.y=y-.05;g.add(m)};
  return stackModel('tirnoq',"Barmoq tirnog'i qatlamlari",[
   ['plast',"Tirnoq plastinkasi",nail,.05,"Ko'rinib turgan qattiq qism — keratindan iborat."],
   ['tosh',"Tirnoq to'shagi",bed,.05,"Plastinka ostidagi teri; qon tomirlariga boy, shuning uchun tirnoq pushti ko'rinadi."],
   ['matriks',"Tirnoq matriksi",std(0xe58c8c,{map:BT.cells('mx','#ec9a98','rgba(160,60,60,.4)')}),.05,"Tirnoq o'sadigan joy — yangi hujayralar shu yerda hosil bo'ladi."],
   ['lunula',"Lunula (oyproq)",std(0xf4e6df,{roughness:.3}),.04,"Tirnoq tubidagi oq yarim oy — matriksning ko'rinadigan qismi."],
   ['epon',"Eponixiy (kutikula)",std(0xd9b08a,{roughness:.5}),.04,"Tirnoq tubini qoplab, ichkariga mikrob kirishidan himoya qiladi."],
   ['perion',"Perionixiy",std(0xe7a77d,{map:BT.cells('pe','#eca981','rgba(160,90,50,.35)')}),.05,"Tirnoq yon chetlarini o'rab turgan teri."],
   ['epid',"Epidermis",std(0xe9a38f,{map:BT.cells('ep','#efae98','rgba(170,90,70,.35)')}),.05,"Terining ustki qatlami."],
   ['derma',"Derma",std(0xc9576a,{map:BT.cells('de','#cf6175','rgba(120,20,40,.4)')}),.07,"Terining asosiy qatlami: tolalar, tomirlar, nerv uchlari."],
   ['tomir',"Qon tomirlari",std(0xc8202c),.06,"Arteriya (qizil) va vena (ko'k) tarmog'i — barmoqni oziqlantiradi.",vs],
   ['nerv',"Sezuvchi nervlar",std(0xf2c230),.05,"Barmoq uchi tanadagi eng sezgir joylardan biri — teginishni, harorat va og'riqni sezadi.",nv],
   ['falanga',"Distal falanga (uchki suyak)",std(0xe6d6b4),.5,"Barmoqning eng uchki suyagi; tirnoqqa tayanch beradi.",phal],
   ['pulpa',"Barmoq yumshoq to'qimasi (pulpa)",std(0xe0a43a),.3,"Yog' va biriktiruvchi to'qima — bosimni yumshatadi.",pulp]],{gap:.18,curv:.18,w:1.8,d:1.1})}
function mLung(){const pl=(c,o={})=>std(c,Object.assign({roughness:.5},o));const tex=(k,b,l)=>BT.cells(k,b,l);
  const ribs=(g,y,W,D,c)=>{for(let i=-3;i<=3;i++){const m=new THREE.Mesh(new THREE.BoxGeometry(.14,.1,D*.95),std(0xffffff,{map:BT.bone()}));m.position.set(i*.28,y-c*(i*.28)**2,0);g.add(m)}const b=slab(W*.9,D*.9,.03,c,pl(0xd8a070));b.position.y=y-.05;g.add(b)};
  const bron=(g,y)=>{const mat=std(0xe8d6b0,{map:BT.tendon(),roughness:.5});const br=(p,dir,len,r,dep)=>{const e=p.clone().addScaledVector(dir,len);g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(p,e),4,r,8),mat));if(dep<4)for(const s of[-1,1]){const d2=dir.clone().applyAxisAngle(V3(0,0,1),s*.55).applyAxisAngle(V3(0,1,0),s*.6);br(e,d2,len*.72,r*.7,dep+1)}};br(V3(0,y+.45,0),V3(0,-1,0),.35,.07,0)};
  const alv=(g,y)=>{const R=rnd(51);const geo=new THREE.SphereGeometry(.07,12,8);const inst=new THREE.InstancedMesh(geo,std(0xc8566a,{roughness:.45}),520);const d=new THREE.Object3D();for(let i=0;i<520;i++){const x=(R()-.5)*1.8,z=(R()-.5)*1.2;d.position.set(x,y+(R()-.5)*.18-.12*(x*x),z);d.scale.setScalar(.7+R()*.6);d.updateMatrix();inst.setMatrixAt(i,d.matrix)}g.add(inst)};
  const pv=(g,y)=>{const a=tubes(14,1.8,.03,[0xc8202c,0x2d45c8,0xd63040,0x3050d0],52,1.4,{wig:3});a.rotation.z=Math.PI/2;a.position.y=y;g.add(a)};
  return stackModel('opka',"O'pka · qatlamma-qatlam",[
   ['plevra',"Plevra",pl(0xb47a62,{map:tex('pl','#b98068','rgba(90,40,30,.35)')}),.05,"O'pkani o'rab turgan silliq parda."],
   ['subpl',"Plevra osti to'qimasi",pl(0xd0a060,{map:tex('sp','#d4a468','rgba(120,80,30,.3)')}),.05,"Plevra ostidagi yumshoq biriktiruvchi to'qima."],
   ['fassiya',"Fassiya",pl(0xa58c78,{map:BT.tendon()}),.04,"Tolali biriktiruvchi to'qima qatlami."],
   ['qovurga',"Qovurg'a qafasi bilan chegara",pl(0xd8a070),.12,"Qovurg'alar — o'pkani himoya qiluvchi suyak karkas.",ribs],
   ['tqm',"Tashqi qovurg'alararo mushak",std(0xffffff,{map:BT.muscle()}),.06,"Nafas olishda qovurg'alarni ko'taradi."],
   ['iqm',"Ichki qovurg'alararo mushak",std(0xc9a0a0,{map:BT.muscle()}),.06,"Majburiy nafas chiqarishda qovurg'alarni pastga tortadi."],
   ['ekf',"Ko'krak ichi fassiyasi",pl(0x9d8090),.04,"Ko'krak qafasi ichki devorini qoplovchi parda."],
   ['ppl',"Pariyetal plevra",pl(0x9a7aa0),.04,"Plevraning ko'krak devoriga yopishgan varag'i."],
   ['bosh',"Plevra bo'shlig'i",new THREE.MeshPhysicalMaterial({color:0xb08ac0,transparent:true,opacity:.35,roughness:.1}),.05,"Ikki plevra varag'i orasidagi tor bo'shliq — ozgina suyuqlik ishqalanishni kamaytiradi."],
   ['vpl',"Visseral plevra",pl(0xb06070,{map:tex('vp','#b46878','rgba(80,20,30,.35)')}),.04,"O'pkaning o'ziga yopishgan plevra varag'i."],
   ['bronx',"Bronxial daraxt",pl(0xe8d6b0),.45,"Traxeyadan boshlanib, tobora mayda shoxlarga bo'linadigan havo yo'llari.",bron],
   ['bolak',"O'pka bo'laklari",pl(0xb55a5a,{map:tex('lb','#b9605e','rgba(90,20,20,.45)')}),.1,"O'ng o'pka 3 ta, chap o'pka 2 ta bo'lakdan iborat."],
   ['alveola',"Alveolyar to'qima",pl(0xc8566a),.2,"Millionlab havo pufakchalari (alveolalar) — kislorod qonga shu yerda o'tadi.",alv],
   ['tomir',"O'pka tomirlari",std(0xc8202c),.15,"O'pka arteriyalari (ko'k — kislorodsiz qon) va venalari (qizil — kislorodli qon).",pv]],{gap:.16,curv:.16,sp:1.5})}
// qo'l va oyoq — 7 qatlam: yig'ilganda ichma-ich, sochilganda yonma-yon
function limbGeo(kind,s){if(kind==='qol'){const pr=[[0,-1.6],[.13,-1.6],[.16,-1.35],[.15,-1.05],[.12,-.75],[.2,-.4],[.22,0],[.2,.4],[.25,.8],[.27,1.2],[.22,1.5],[0,1.62]].map(([r,y])=>new THREE.Vector2(r*s,y));const g=new THREE.LatheGeometry(pr,48);return g}
  const pr=[[0,-.2],[.2,-.2],[.24,-.05],[.22,.25],[.19,.7],[.24,1.1],[.27,1.5],[0,1.55]].map(([r,y])=>new THREE.Vector2(r*s,y));return new THREE.LatheGeometry(pr,48)}
function handPart(kind,s,mat){const g=new THREE.Group();if(kind==='qol'){const palm=new THREE.Mesh(new THREE.BoxGeometry(.32*s,.42,.12*s,4,4,2),mat);palm.position.y=-1.85;g.add(palm);for(let i=0;i<5;i++){const f=new THREE.Mesh(new THREE.CapsuleGeometry(.035*s,i===0?.2:.3,4,8),mat);if(i===0){f.position.set(.2*s,-1.85,0);f.rotation.z=.6}else{f.position.set((-.12+(i-1)*.08)*s,-2.25,0)}g.add(f)}}
  else{const foot=new THREE.Mesh(new THREE.CapsuleGeometry(.2*s,.62,8,16),mat);foot.rotation.x=Math.PI/2;foot.scale.set(1,1,.6);foot.position.set(0,-.25,.32);g.add(foot);for(let i=0;i<5;i++){const t=new THREE.Mesh(new THREE.SphereGeometry((i===0?.06:.042)*s,12,8),mat);t.position.set((-.13+i*.065)*s,-.3,.82-Math.abs(i-1)*.03);g.add(t)}}return g}
function limbModel(kind){const M=newModel(kind,kind==='qol'?"Qo'l ichida nima bor? · 7 qatlam":"Inson oyog'i · 7 qatlam (oyoq panjasi)");M.exK=1;
  const L=[['teri','Teri',std(0xffffff,{map:BT.skin(),roughness:.6}),1,"Tashqi himoya qatlami: sezgi retseptorlari, ter bezlari."],['yog',"Teri osti to'qimasi (yog')",std(0xffffff,{map:BT.fat(),roughness:.55}),.95,"Energiya zaxirasi, issiqlik izolyatsiyasi va zarbani yumshatish."],['mushak','Mushaklar',std(0xffffff,{map:BT.muscle(),roughness:.5}),.9,"Harakatni ta'minlaydi — suyaklarni paylar orqali tortadi."],['pay','Paylar (tendonlar)',std(0xffffff,{map:BT.tendon(),roughness:.4}),.84,"Mushakni suyakka biriktiruvchi pishiq tolali tizimchalar."],['tomir','Qon tomirlari va nervlar',std(0xe8c0b0,{transparent:true,opacity:.25}),.82,"Arteriya (qizil), vena (ko'k) va nervlar (sariq) — oziqlantirish va boshqaruv."],['boylam',kind==='qol'?'Boylamlar':'Boylamlar va tovon fassiyasi',std(0xffffff,{map:BT.tendon(),roughness:.35,transparent:true,opacity:.9}),.8,"Suyaklarni bir-biriga bog'lab, bo'g'imlarni mustahkamlaydi."],['suyak','Suyaklar',std(0xffffff,{map:BT.bone(),roughness:.6}),.5,kind==='qol'?"Yelka suyagi, bilak suyaklari (bilak va tirsak), kaft va barmoq suyaklari.":"Oyoq panjasida 26 ta suyak: tovon, oshiq, kaft oldi, panja va barmoq suyaklari."]];
  L.forEach(([k,n,mat,s,info],i)=>{const g=new THREE.Group();
    if(k==='suyak'){const bm=mat;if(kind==='qol'){const hum=new THREE.Mesh(new THREE.CylinderGeometry(.06,.07,1.4,16),bm);hum.position.y=.85;g.add(hum);for(const x of[-.05,.05]){const fa=new THREE.Mesh(new THREE.CylinderGeometry(.035,.04,1.3,12),bm);fa.position.set(x,-.75,0);g.add(fa)}const head=new THREE.Mesh(new THREE.SphereGeometry(.11,16,12),bm);head.position.y=1.55;g.add(head)}else{for(const x of[-.06,.08]){const t=new THREE.Mesh(new THREE.CylinderGeometry(x<0?.07:.04,x<0?.06:.035,1.5,14),bm);t.position.set(x,.75,0);g.add(t)}}g.add(handPart(kind,.75,bm))}
    else if(k==='tomir'){g.add(new THREE.Mesh(limbGeo(kind,s),mat));const t=tubes(16,kind==='qol'?3:1.6,.014,[0xc8202c,0x2d45c8,0xf2c230],60+i,.26,{wig:1.5});t.position.y=kind==='qol'?0:.7;g.add(t)}
    else{g.add(new THREE.Mesh(limbGeo(kind,s),mat));g.add(handPart(kind,s,mat))}
    addPart(M,{k,n,col:mat.color.getHex(),obj:g,dir:V3((i-3)*.62,0,0),info})});
  M.exFit=.6;M.defaults={style:"real",cut:"yoq",proc:false,ex:1};return M}
function mEye(){const M=newModel('koz',"Inson ko'zi · tuzilishi");M.exK=1;M.exFit=.9;const P=[];
  const add=(k,n,col,obj,dx,info)=>addPart(M,{k,n,col,obj:new THREE.Group().add(obj),dir:V3(dx,0,0),info});
  const scl=new THREE.Mesh(new THREE.SphereGeometry(1,96,64,0,Math.PI*2,.35,Math.PI-.35),std(0xffffff,{map:BT.sclera(),roughness:.35}));scl.rotation.z=Math.PI/2;
  const cho=new THREE.Mesh(new THREE.SphereGeometry(.97,96,64,0,Math.PI*2,.45,Math.PI-.45),std(0xffffff,{map:BT.choroid(),roughness:.5,side:THREE.DoubleSide}));cho.rotation.z=Math.PI/2;
  const ret=new THREE.Mesh(new THREE.SphereGeometry(.94,96,64,0,Math.PI*2,.9,Math.PI-.9),std(0xffffff,{map:BT.retina(),roughness:.55,side:THREE.DoubleSide}));ret.rotation.z=Math.PI/2;
  const vit=new THREE.Mesh(new THREE.SphereGeometry(.9,64,48),glass(0xdff4ff,.28));vit.scale.set(.85,1,1);vit.position.x=.08;
  const len=new THREE.Mesh(new THREE.SphereGeometry(.36,64,48),glass(0xfff7e0,.5));len.scale.set(.42,1,1);len.position.x=-.58;
  const cil=new THREE.Mesh(new THREE.TorusGeometry(.48,.09,24,96),std(0xffffff,{map:BT.muscle(),roughness:.5}));cil.rotation.y=Math.PI/2;cil.position.x=-.62;
  const iri=new THREE.Mesh(new THREE.RingGeometry(.13,.52,96),std(0xffffff,{map:BT.iris(),roughness:.5,side:THREE.DoubleSide}));const uv=iri.geometry.attributes.uv,pp=iri.geometry.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,.5+pp.getX(i)/1.08,.5+pp.getY(i)/1.08);iri.rotation.y=-Math.PI/2;iri.position.x=-.74;
  const pup=new THREE.Mesh(new THREE.CircleGeometry(.13,48),std(0x050505,{roughness:.2,side:THREE.DoubleSide}));pup.rotation.y=-Math.PI/2;pup.position.x=-.745;
  const cor=new THREE.Mesh(new THREE.SphereGeometry(.62,64,32,0,Math.PI*2,0,.9),glass(0xeefaff,.3));cor.rotation.z=Math.PI/2;cor.position.x=-.38;
  const opt=new THREE.Mesh(new THREE.CylinderGeometry(.14,.16,1,24),std(0xe8b060,{roughness:.6}));opt.rotation.z=Math.PI/2;opt.position.set(1.4,-.08,0);
  add('cornea',"Shox parda (korneya)",0xeefaff,cor,-2.6,"Ko'zning shaffof oldingi qatlami — ko'zni himoya qiladi va yorug'likni fokuslashga yordam beradi. Unda qon tomirlari yo'q. Ustida yupqa himoya pardasi — kon'yunktiva.");
  add('iris',"Rangdor parda (iris)",0x3f7f8f,iri,-2.0,"Ko'zning rangli qismi — qorachiq o'lchamini boshqaradi.");
  add('pupil',"Qorachiq",0x111111,pup,-1.5,"Yorug'lik ko'zga kiradigan qora teshik; kam yorug'likda kengayadi.");
  add('lens',"Gavhar (linza)",0xfff7e0,len,-1.0,"Shaffof, shaklini o'zgartiradigan linza — yorug'likni to'r pardaga fokuslaydi (yaqin va uzoqni ko'rish).");
  add('ciliary',"Kiprik tanasi",0xa3242a,cil,-.45,"Gavhar shaklini o'zgartiruvchi mushaklar va oziqlantiruvchi suyuqlik (suvli namlik) ishlab chiqaradi.");
  add('vitreous',"Shishasimon tana",0xdff4ff,vit,.25,"Ko'zni to'ldirib turuvchi tiniq jelsimon modda — shaklini saqlaydi va to'r pardani tutib turadi.");
  add('retina',"To'r parda (retina)",0xe0702e,ret,.95,"Yorug'likni nerv signallariga aylantiradi: ~126 mln fotoretseptor — tayoqchalar (tungi, chekka ko'rish) va kolbachalar (rang, aniqlik). Makula va markaziy chuqurcha (foveya) — eng aniq ko'rish nuqtasi.");
  add('choroid',"Tomirli parda (xoroid)",0x5a0f14,cho,1.6,"Qon tomirlariga boy qatlam — to'r pardani kislorod va ozuqa bilan ta'minlaydi.");
  add('sclera',"Oqlik parda (sklera)",0xf3eee6,scl,2.25,"Ko'zni himoya qiluvchi va shaklini saqlovchi pishiq oq qavat.");
  add('nerve',"Ko'rish nervi",0xe8b060,opt,3.0,"Ko'rish ma'lumotini to'r pardadan miyaga uzatadi; miya tasvirni yaratadi.");
  M.defaults={style:'real',cut:'yoq',proc:false,ex:.6};M.note="Ko'z faktlari: ko'rish maydoni ≈200°, ~10 mln rangni ajratadi, daqiqasiga 15–20 marta pirpiraydi, 6 ta ko'z mushagi, toza tunda ≈48 km uzoqdagi sham alangasini ko'ra oladi.";return M}
function mEar(){const M=newModel('quloq',"Inson qulog'i · anatomiyasi");M.exK=.7;M.exFit=.7;const add=(k,n,col,obj,dx,info)=>addPart(M,{k,n,col,obj,dir:V3(dx,0,0),info});
  const skin=std(0xffffff,{map:BT.skin(),roughness:.55}),bone=std(0xffffff,{map:BT.bone(),roughness:.5});
  const sh=new THREE.Shape();sh.moveTo(0,-.6);sh.bezierCurveTo(.5,-.65,.55,.1,.35,.55);sh.bezierCurveTo(.15,.85,-.35,.8,-.4,.35);sh.bezierCurveTo(-.45,0,-.2,-.1,-.15,-.3);sh.bezierCurveTo(-.1,-.5,-.25,-.55,0,-.6);
  const hole=new THREE.Path();hole.absarc(.05,.1,.12,0,Math.PI*2,true);sh.holes.push(hole);
  const pin=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.12,bevelEnabled:true,bevelThickness:.08,bevelSize:.07,bevelSegments:6,curveSegments:32}),skin);pin.rotation.y=Math.PI/2;pin.position.set(-1.5,0,0);
  add('pinna',"Tashqi quloq (suprana)",0xd9a184,new THREE.Group().add(pin),-1.6,"Tovush to'lqinlarini yig'ib, quloq yo'liga yo'naltiradi.");
  const can=new THREE.Mesh(new THREE.CylinderGeometry(.1,.12,1,32,1,true),std(0xffffff,{map:BT.skin(),side:THREE.DoubleSide}));can.rotation.z=Math.PI/2;can.position.x=-.85;add('canal',"Quloq yo'li",0xd9a184,new THREE.Group().add(can),-1.0,"Tovush to'lqinlari shu yo'l orqali nog'ora pardaga yetadi.");
  const dr=new THREE.Mesh(new THREE.CircleGeometry(.16,48),new THREE.MeshPhysicalMaterial({color:0xd8c8b8,roughness:.2,transparent:true,opacity:.85,side:THREE.DoubleSide,clearcoat:1}));dr.rotation.y=Math.PI/2;dr.position.x=-.33;add('drum',"Nog'ora parda",0xd8c8b8,new THREE.Group().add(dr),-.5,"Tovush urilganda tebranadigan yupqa parda.");
  const os=new THREE.Group();const mal=new THREE.Mesh(new THREE.CapsuleGeometry(.025,.18,4,8),bone);mal.position.set(-.25,.05,0);mal.rotation.z=.4;const inc=new THREE.Mesh(new THREE.SphereGeometry(.05,16,12),bone);inc.position.set(-.16,.1,0);const st=new THREE.Mesh(new THREE.TorusGeometry(.04,.01,8,24,Math.PI),bone);st.position.set(-.07,.08,0);st.rotation.z=-Math.PI/2;const fp=new THREE.Mesh(new THREE.BoxGeometry(.01,.05,.07),bone);fp.position.set(-.03,.08,0);os.add(mal,inc,st,fp);
  add('ossicle',"O'rta quloq suyakchalari (bolg'acha, sandon, uzangi)",0xe8dcc0,os,-.05,"Uchta mitti suyakcha tebranishni kuchaytirib ichki quloqqa uzatadi. Uzangi — tanadagi eng kichik suyak.");
  const coch=new THREE.Group();const cpts=[];for(let i=0;i<=120;i++){const t=i/120,a=t*Math.PI*2*2.6,r=.2*(1-t*.75);cpts.push(V3(.25+t*.12,Math.cos(a)*r,Math.sin(a)*r))}coch.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cpts),240,.045,12),std(0xd9b58a,{roughness:.35,metalness:.2})));
  for(let i=0;i<3;i++){const t=new THREE.Mesh(new THREE.TorusGeometry(.13,.02,8,48,Math.PI*1.6),std(0xd9b58a,{roughness:.35}));t.position.set(.1,.28,0);t.rotation.set(i*Math.PI/2,i*.7,0);coch.add(t)}
  add('cochlea',"Ichki quloq (chig'anoq va muvozanat kanallari)",0xd9b58a,coch,.6,"Chig'anoq tebranishni elektr signallariga aylantiradi (15 000 dan ortiq tukli hujayra). Yarim doira kanallar muvozanatni boshqaradi.");
  const nv=tubes(14,.6,.012,[0xf2c230,0xe0a020],71,.12);nv.rotation.z=Math.PI/2;nv.position.x=.65;add('nerve',"Eshitish nervi",0xf2c230,new THREE.Group().add(nv),1.2,"Elektr signallarini ichki quloqdan miyaga uzatadi — tovushni aslida miya «eshitadi».");
  const ms=new THREE.Mesh(new THREE.SphereGeometry(.38,48,32),std(0xffffff,{map:BT.spongy(),roughness:.85}));ms.scale.set(1,.8,.7);ms.position.set(.4,-.45,0);add('mastoid',"So'rg'ichsimon (mastoid) suyak",0xe6d6b4,new THREE.Group().add(ms),1.8,"Chakka suyagidagi havoli g'ovaklar — tovush rezonansi va quloqni himoya qilishga yordam beradi.");
  M.defaults={style:'real',cut:'yoq',proc:false,ex:.6};M.note="Tovush yo'li: tashqi quloq → quloq yo'li → nog'ora parda → suyakchalar → chig'anoq → nerv → miya. Quloq uxlaganda ham ishlaydi.";return M}
function mTooth(){const M=newModel('tish',"Tish · tuzilishi");M.exK=1;
  const prof=(s,y0,y1)=>{const P=[[0,1.05],[.32,1.02],[.46,.9],[.5,.65],[.47,.35],[.42,.1],[.36,-.3],[.28,-.8],[.16,-1.25],[.04,-1.45],[0,-1.47]].filter(([,y])=>y<=y1+.001&&y>=y0-.001);return P.map(([r,y])=>new THREE.Vector2(r*s,y*(s>.9?1:s*1.05)))};
  const lathe=(pts,mat)=>new THREE.Mesh(new THREE.LatheGeometry(pts,72),mat);
  const en=lathe(prof(1,.1,1.05),new THREE.MeshPhysicalMaterial({color:0xf7f3ea,roughness:.15,clearcoat:1,clearcoatRoughness:.08,sheen:.3}));
  const de=lathe(prof(.88,-1.47,1.05),std(0xe9d6a8,{roughness:.45}));
  const pu=new THREE.Mesh(new THREE.CapsuleGeometry(.12,1.1,8,16),std(0xd2484e,{map:BT.vess(),roughness:.5}));pu.position.y=-.15;
  const ce=lathe(prof(1.01,-1.47,.12),std(0xd8c08a,{roughness:.7}));
  const pdl=lathe(prof(1.08,-1.5,.0),new THREE.MeshPhysicalMaterial({color:0xf0b6b6,transparent:true,opacity:.45,roughness:.6}));
  const bone=new THREE.Group();const bb=new THREE.Mesh(new THREE.BoxGeometry(1.7,1.4,1.1),std(0xffffff,{map:BT.spongy(),roughness:.85}));bb.position.y=-.85;const gum=new THREE.Mesh(new THREE.BoxGeometry(1.74,.16,1.14),std(0xe07a86,{roughness:.5}));gum.position.y=-.1;bone.add(bb,gum);
  const add=(k,n,col,o,dy,info)=>addPart(M,{k,n,col,obj:new THREE.Group().add(o),dir:V3(0,dy,0),info});
  add('emal',"Emal",0xf7f3ea,en,2.0,"Tishning qattiq, tashqi himoya qatlami — minerallarga boy, tanadagi eng qattiq to'qima.");
  add('dentin',"Dentin",0xe9d6a8,de,1.2,"Tishning asosiy massasini tashkil qiladigan, emaldan yumshoqroq, kamroq mineralli qatlam.");
  add('pulpa',"Pulpa",0xd2484e,pu,.55,"Tish ichidagi yumshoq to'qima: qon tomirlari, nervlar va biriktiruvchi to'qima.");
  add('sement',"Sement",0xd8c08a,ce,0,"Tish ildizlarini qoplagan yupqa ohakli qatlam — jag' suyagiga birikishga yordam beradi.");
  add('pdl',"Periodontal boylam",0xf0b6b6,pdl,-.6,"Tishni suyakka mahkamlab turuvchi tolali biriktiruvchi to'qima; chaynash zarbasini yumshatadi.");
  add('suyak',"Alveolyar suyak va milk",0xe6d6b4,bone,-1.3,"Tishni ushlab turuvchi jag' suyagi (g'ovak tuzilishli) va uni qoplagan milk.");
  M.defaults={style:'real',cut:'chorak',proc:false,ex:0};M.note="Kattalarda 32 ta doimiy tish, bolalarda 20 ta sut tishi.";return M}
function mArtery(){const M=newModel('arteriya',"Arteriya · sog'lom va aterosklerozli");M.exK=1;
  const wall=(inner,narrow)=>{const pts=[];const N=40;for(let i=0;i<=N;i++){const y=-1.6+i/N*3.2;pts.push(new THREE.Vector2(.5,y))}for(let i=N;i>=0;i--){const y=-1.6+i/N*3.2;pts.push(new THREE.Vector2(inner,y))}return new THREE.LatheGeometry(pts,64,0,Math.PI)};
  const wm=std(0xc85a5a,{org:true,map:BT.muscle(),bumpScale:1.2,roughness:.45,side:THREE.DoubleSide}),inm=std(0xe8a0a0,{roughness:.35});
  const mk=(x,ath)=>{const g=new THREE.Group();const w=new THREE.Mesh(wall(.38),wm);g.add(w);if(ath){const pts=[];for(let i=0;i<=40;i++){const y=-1.6+i/40*3.2;const k=Math.exp(-y*y*2.2);pts.push(new THREE.Vector2(.38-.27*k-.02,y))}pts.push(new THREE.Vector2(.38,1.6));pts.push(new THREE.Vector2(.38,-1.6));const pl=new THREE.Mesh(new THREE.LatheGeometry(pts,96,0,Math.PI),std(0xffe9a8,{map:BT.fat(),roughness:.45,clearcoat:.8,clearcoatRoughness:.25,side:THREE.DoubleSide}));g.add(pl)}else{const ln=[];for(let i=0;i<=40;i++)ln.push(new THREE.Vector2(.375,-1.6+i/40*3.2));g.add(new THREE.Mesh(new THREE.LatheGeometry(ln,96,0,Math.PI),std(0xd96a70,{org:true,roughness:.22,clearcoat:1,clearcoatRoughness:.12,side:THREE.DoubleSide})))}g.rotation.y=Math.PI/2;g.position.x=x;return g};
  const h=mk(-.7,false),a=mk(.7,true);
  addPart(M,{k:'sog',n:"Sog'lom arteriya",col:0xc85a5a,obj:h,dir:V3(-.5,0,0),info:"Ichki yuzasi silliq, keng — qon (eritrotsitlar) erkin oqadi."});
  addPart(M,{k:'ater',n:"Ateroskleroz (blyashka bilan toraygan)",col:0xe0a43a,obj:a,dir:V3(.5,0,0),info:"Devorga yog' (xolesterin) blyashkasi yig'ilib, tomir torayadi — qon oqimi qiyinlashadi. Yurak va qon tomir kasalliklari xavfini oshiradi; tashxis va davolash uchun shifokorga murojaat qiling."});
  const R=rnd(81);const geo=new THREE.TorusGeometry(.052,.032,12,24);const cells=[];for(const [x,n] of[[-.7,26],[.7,26]]){const inst=new THREE.InstancedMesh(geo,std(0xc41d24,{org:true,roughness:.3,clearcoat:.9,clearcoatRoughness:.2,sheen:.6,sheenColor:new THREE.Color(0xff6a6a)}),n);M.group.add(inst);for(let i=0;i<n;i++)cells.push({inst,i,x,y:-1.6+R()*3.2,a:R()*6,b:R()*6,r:R()*.22,ath:x>0})}
  const d=new THREE.Object3D();M.tick=(t,dt)=>{if(!X.proc)return;for(const c of cells){const k=c.ath?Math.exp(-c.y*c.y*2.2):0;const sp=c.ath?(.25+.5*k):.45;c.y+=dt*sp;if(c.y>1.6)c.y=-1.6;const rr=c.r*(1-k*.8);d.position.set(c.x+Math.cos(c.a)*rr*.5,c.y,-.05-Math.abs(Math.sin(c.a))*rr);d.rotation.set(c.a+t*.6,c.b,0);d.updateMatrix();c.inst.setMatrixAt(c.i,d.matrix)}cells.forEach(c=>c.inst.instanceMatrix.needsUpdate=true)};
  M.defaults={style:'real',cut:'yoq',proc:true};return M}

const CATS=[['tana','🧍','Inson tanasi'],['bio','🧬','Biologiya'],['tabiat','🌍','Yer va tabiat'],['muh','⚡','Muhandislik va qurilish'],['fayl','📂',"O'z faylim"]];
const MCAT={yurak:'tana',koz:'tana',quloq:'tana',tish:'tana',bosh:'tana',opka:'tana',qol:'tana',oyoq:'tana',tirnoq:'tana',arteriya:'tana',hujayra:'bio',yer:'tabiat',trafo:'muh',yol:'muh',fayl:'fayl'};
const MODELS=[['yurak','🫀','Yurak',mHeart],['koz','👁','Ko\'z',mEye],['quloq','👂','Quloq',mEar],['tish','🦷','Tish',mTooth],['bosh','🧠','Bosh qatlamlari',mHead],['opka','🫁','O\'pka qatlamlari',mLung],['qol','💪','Qo\'l qatlamlari',()=>limbModel('qol')],['oyoq','🦶','Oyoq qatlamlari',()=>limbModel('oyoq')],['tirnoq','💅','Tirnoq qatlamlari',mNail],['arteriya','🩸','Arteriya',mArtery],['trafo','⚡','Transformator',mTrafo],['yer','🌍',"Yer qatlamlari",mEarth],['hujayra','🦠','Hujayra',mCell],['yol','🛣',"Yo'l to'shamasi",mRoad],['fayl','📂',"O'z faylim",null]];

function showCat(c){document.querySelectorAll('#xCats [data-xcat]').forEach(b=>b.classList.toggle('on',b.dataset.xcat===c));document.querySelectorAll('#xModels [data-mdl]').forEach(b=>{b.hidden=b.dataset.c!==c})}
/* ---------------- sahna ---------------- */
function build(){if($('nfX'))return;
  const el=document.createElement('div');el.id='nfX';el.className='nfFull xLab';
  el.innerHTML=`<div class="vTop"><div class="vT"><span class="eye"></span><div><b>3D LABORATORIYA</b><small>Aylantiring · qisib kattalashtiring · qismni bosing</small></div></div>
    <div class="vBtns"><button data-x2="style" id="xSty">◈ Haqiqiy</button><button data-x2="lbl" id="xLblB">🏷 Yorliq</button><button data-x2="proc" id="xProcB" class="on">▶ Jarayon</button><button data-x2="spin" id="xSpinB">⟳ Avto</button><button data-x2="home">⌂ Boshiga</button><button data-x2="x" class="x">✕</button></div></div>
  <div class="xCats" id="xCats">${CATS.map(([k,i,n])=>`<button data-xcat="${k}"><i>${i}</i>${E(n)}</button>`).join('')}</div>
  <div class="xModels" id="xModels">${MODELS.map(([k,i,n])=>`<button data-mdl="${k}" data-c="${MCAT[k]}"><i>${i}</i>${E(n)}</button>`).join('')}</div>
  <div class="xMain">
    <div class="xStage" id="xStage"><div id="xCv"></div><div id="xLbl"></div><div class="xTitle"><b id="xTit">—</b><small id="xBpm"></small></div><div class="xLoad" id="xLoad" hidden><span></span>Yuklanmoqda…</div>
      <div class="xDock">
        <div class="xRow"><span class="xL">Sochish</span><button data-x2="exOut">◇ Sochish</button><input type="range" id="xEx" min="0" max="100" value="0"><button data-x2="exIn">◆ Yig'ish</button></div>
        <div class="xRow"><span class="xL">Kesim</span><div class="xSeg" id="xCut">${[['yoq',"Yo'q"],['yarim','½'],['uchdan','⅓'],['chorak','¼'],['beshdan','⅕'],['sakkiz','⅛'],['qatlam','▤ Qatlam']].map(([k,n])=>`<button data-cut="${k}">${n}</button>`).join('')}</div></div>
        <div class="xRow" id="xCutRow" hidden><span class="xL" id="xCutL">Burchak</span><input type="range" id="xCutA" min="20" max="180" value="90"><span class="xL" id="xCutL2">Burish</span><input type="range" id="xCutR" min="0" max="360" value="0"><button data-x2="axis" id="xAx" hidden>X</button></div>
      </div></div>
    <div class="xSide" id="xSide"><div class="xInfo" id="xInfo" hidden></div><div class="vSec xPh">QISMLAR <span id="xCnt"></span><button data-x2="all">Hammasini ko'rsat</button></div><div class="xParts" id="xParts"></div><div class="xNote" id="xNote"></div></div>
  </div><input type="file" id="xFile" accept=".glb,.gltf,.stl,.obj" hidden>`;
  document.body.appendChild(el);
  el.addEventListener('click',onClick);
  $('xEx').oninput=e=>{X.exT=null;X.ex=e.target.value/100;placeParts()};
  $('xCutA').oninput=e=>{if(X.cut.m==='qatlam'){X.cut.off=(e.target.value/100)*(X.M?X.M.size*.55:1)}else{X.cut.th=+e.target.value}applyClip();syncCut()};
  $('xCutR').oninput=e=>{X.cut.rot=+e.target.value;applyClip()};
  $('xFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;await load(()=>mFile(f))};
  const host=$('xCv');const r=new THREE.WebGLRenderer({antialias:true,alpha:true});r.setPixelRatio(Math.min(MOB()?1.6:2,devicePixelRatio||1));r.localClippingEnabled=true;r.outputColorSpace=THREE.SRGBColorSpace;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.05;host.appendChild(r.domElement);
  const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(38,1,.01,100);cam.position.set(1.6,1.0,3.2);
  const ctl=new OrbitControls(cam,r.domElement);ctl.enableDamping=true;ctl.dampingFactor=.08;ctl.minDistance=.15;ctl.maxDistance=12;ctl.autoRotateSpeed=1.2;ctl.screenSpacePanning=true;
  try{const pm=new THREE.PMREMGenerator(r);const es=new THREE.Scene();es.add(new THREE.Mesh(new THREE.SphereGeometry(10,32,16),new THREE.MeshBasicMaterial({side:THREE.BackSide,color:0x1c2a36})));
    const panel=(c,i,p,w,h)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:THREE.DoubleSide}));m.position.copy(p);m.lookAt(0,0,0);es.add(m)};
    panel(0xffffff,5,V3(0,7,2),7,3);panel(0xfff0de,3.2,V3(6,2.5,4),3,5);panel(0xbfe4ff,2.4,V3(-6,1.5,-3),3,5);panel(0xffffff,1.4,V3(0,-5,4),7,2);panel(0xffe2c8,1.6,V3(-3,2,6),2,3);
    sc.environment=pm.fromScene(es,.035).texture;sc.environmentIntensity=.75;pm.dispose()}catch(e){}
  sc.add(new THREE.HemisphereLight(0xdff3ff,0x1b2230,.7),new THREE.AmbientLight(0xffffff,.18));const d1=new THREE.DirectionalLight(0xffffff,2.1);d1.position.set(2,3,3);const d2=new THREE.DirectionalLight(0x8fdcff,.8);d2.position.set(-3,1,-2);const d3=new THREE.DirectionalLight(0xfff0e0,.7);d3.position.set(-1,-2,2);sc.add(d1,d2,d3);
  // gologramma tagligi (pedestal)
  const ped=new THREE.Group();const pm=(o)=>new THREE.MeshBasicMaterial({color:0x37e6ff,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  [[.95,1.0,.5],[1.08,1.1,.25],[.55,.58,.35],[1.2,1.21,.15]].forEach(([a,b,o])=>{const m=new THREE.Mesh(new THREE.RingGeometry(a,b,96),pm(o));m.rotation.x=-Math.PI/2;ped.add(m)});
  const disc=new THREE.Mesh(new THREE.CircleGeometry(.95,64),new THREE.MeshBasicMaterial({map:canvasTex(256,256,(g,w,h)=>{const rg=g.createRadialGradient(128,128,0,128,128,128);rg.addColorStop(0,'rgba(80,220,255,.35)');rg.addColorStop(.7,'rgba(40,150,255,.08)');rg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=rg;g.fillRect(0,0,w,h);g.strokeStyle='rgba(120,230,255,.25)';for(let i=0;i<24;i++){g.beginPath();g.moveTo(128,128);g.lineTo(128+Math.cos(i/24*6.28)*128,128+Math.sin(i/24*6.28)*128);g.stroke()}}),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));disc.rotation.x=-Math.PI/2;ped.add(disc);
  sc.add(ped);X.ped=ped;
  Object.assign(X,{r,sc,cam,ctl,built:true});
  const ro=new ResizeObserver(size);ro.observe($('xStage'));size();
  // bosib tanlash (sudrash emas)
  let down=null;r.domElement.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY,Date.now()]});
  r.domElement.addEventListener('pointerup',e=>{if(!down)return;const [x,y,t]=down;down=null;if(Math.hypot(e.clientX-x,e.clientY-y)>7||Date.now()-t>600)return;pick(e)});
  r.domElement.addEventListener('dblclick',()=>{if(X.sel)focus(X.sel)})}
function size(){if(!X.r)return;const s=$('xStage');const w=s.clientWidth||300,h=s.clientHeight||300;X.r.setSize(w,h,false);X.r.domElement.style.width=w+'px';X.r.domElement.style.height=h+'px';X.cam.aspect=w/h;X.cam.updateProjectionMatrix()}
const ray=new THREE.Raycaster(),mv=new THREE.Vector2();
function pick(e){const M=X.M;if(!M)return;const b=X.r.domElement.getBoundingClientRect();mv.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);ray.setFromCamera(mv,X.cam);
  const objs=[];M.parts.forEach(P=>{if(!P.hidden&&P.piv.visible)meshesOf(P).forEach(m=>objs.push(m))});
  const hs=ray.intersectObjects(objs,false).filter(h=>!clipped(h.point)&&h.object.userData.part);const hit=hs.find(h=>h.object.userData.part.k!=='atmo'&&h.object.userData.part.k!=='moy')||hs[0];
  select(hit?hit.object.userData.part:null)}

/* ---------------- model yuklash ---------------- */
async function load(fn){const L=$('xLoad');L.hidden=false;X.loading++;
  try{const M=await fn();if(X.M)disposeModel(X.M);X.M=M;X.sel=null;
    const box=new THREE.Box3().setFromObject(M.group),sz=box.getSize(new THREE.Vector3()),c=box.getCenter(new THREE.Vector3());M.size=Math.max(sz.x,sz.y,sz.z);
    const k=1.8/M.size;M.group.scale.setScalar(k);M.group.position.copy(c).multiplyScalar(-k);M.scale=k;M.rad=sz.length()*k/2*.92;$('xBpm').textContent='';
    M.parts.forEach(P=>{if(!P.dir){const d=P.base.clone().sub(c);P.dir=d.length()<1e-3?V3(0,1,0):d.normalize().multiplyScalar(M.size*.3)}});
    X.sc.add(M.group);X.ped.position.y=-.9*sz.y/M.size-.05;if(!X.shadow){const t=canvasTex(256,256,(g,w,h)=>{const r=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);r.addColorStop(0,'rgba(0,0,0,.65)');r.addColorStop(.55,'rgba(0,0,0,.28)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,w,h)});t.colorSpace=THREE.NoColorSpace;X.shadow=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));X.shadow.rotation.x=-Math.PI/2;X.shadow.renderOrder=-1;X.sc.add(X.shadow)}X.shadow.position.y=X.ped.position.y+.012;X.shadow.scale.setScalar(Math.max(1.6,2.2*Math.max(sz.x,sz.z)/M.size));
    home(true);X.ex=0;X.exT=null;$('xEx').value=0;const df=M.defaults||{};X.style=df.style||'real';X.proc=df.proc!==false;$('xProcB').classList.toggle('on',X.proc);if(df.ex)X.exT=df.ex;
    applyStyle();setCut(df.cut||'yoq');placeParts();renderParts();info();if(df.ex){const pos=V3(1.55,.85,3.0).normalize().multiplyScalar(fitDist()*(1+(M.exFit||.55)*df.ex));flyCam(V3(0,0,0),pos,0)}$('xTit').textContent=M.title;$('xNote').textContent=M.note||'';
    document.querySelectorAll('#xModels [data-mdl]').forEach(b=>b.classList.toggle('on',b.dataset.mdl===M.key));showCat(MCAT[M.key]||'tana');
    buildLabels()}
  catch(er){console.warn(er);try{showToast('3D: '+(er.message||er))}catch(e){}}
  finally{X.loading--;if(!X.loading)L.hidden=true}}
function placeParts(){const M=X.M;if(!M)return;M.parts.forEach(P=>P.piv.position.copy(P.base).addScaledVector(P.dir,X.ex*M.exK))}

/* ---------------- kesim ---------------- */
const CUTS={yoq:0,yarim:180,uchdan:120,chorak:90,beshdan:72,sakkiz:90};
function setCut(k){const c=X.cut;c.m=k==='yoq'?'yoq':k==='qatlam'?'qatlam':'wedge';c.oct=k==='sakkiz';
  if(c.m==='wedge'){c.th=CUTS[k];const az=Math.atan2(X.cam.position.z-(X.ctl?X.ctl.target.z:0),X.cam.position.x-(X.ctl?X.ctl.target.x:0))/DEG;c.rot=((az-c.th/2)%360+360)%360}
  if(c.m==='qatlam'){c.off=0}
  document.querySelectorAll('#xCut [data-cut]').forEach(b=>b.classList.toggle('on',b.dataset.cut===k));X.cutK=k;applyClip();syncCut()}
function syncCut(){const c=X.cut,row=$('xCutRow');row.hidden=c.m==='yoq';const A=$('xCutA'),Rr=$('xCutR');
  if(c.m==='qatlam'){$('xCutL').textContent='Joyi';A.min=-100;A.max=100;A.value=Math.round(c.off/((X.M?X.M.size*.55:1))*100);$('xCutL2').hidden=true;Rr.hidden=true;$('xAx').hidden=false;$('xAx').textContent='O\'q: '+c.ax.toUpperCase()}
  else{$('xCutL').textContent='Burchak '+Math.round(c.th)+'°';A.min=20;A.max=180;A.value=c.th;$('xCutL2').hidden=false;Rr.hidden=false;Rr.value=Math.round(c.rot);$('xAx').hidden=true}}

/* ---------------- qismlar ro'yxati va ma'lumot ---------------- */
function renderParts(){const M=X.M;if(!M)return;$('xCnt').textContent=`(${M.parts.length})`;
  $('xParts').innerHTML=M.parts.map((P,i)=>`<div class="xP${X.sel===P?' on':''}${P.hidden?' off':''}" data-p="${i}"><i style="background:${hex(P.col||0x8be9ff)}"></i><b>${E(P.n)}</b>${P.variants&&P.vi?'<em>⇄</em>':''}<button data-eye="${i}" title="Ko'rsatish / yashirish">${P.hidden?'◌':'👁'}</button></div>`).join('')}
function info(){const el=$('xInfo'),P=X.sel;if(!P){el.hidden=true;return}el.hidden=false;const v=P.variants&&P.variants[P.vi];
  el.innerHTML=`<div class="xIh"><i style="background:${hex(P.col||0x8be9ff)}"></i><b>${E(P.n)}</b><button data-x2="desel" class="xIx">✕</button></div>
    <p>${E(v&&v.info?v.info:P.info||'')}</p>
    ${P.variants?`<div class="xVar"><span>Almashtirish:</span>${P.variants.map((x,i)=>`<button data-v="${i}" class="${i===P.vi?'on':''}">${E(x.n)}</button>`).join('')}</div>`:''}
    <div class="xAct"><button data-pa="focus">🔍 Yaqinlashtir</button><button data-pa="iso">◎ Yolg'iz qoldir</button><button data-pa="hide">👁 Olib tashla</button><button data-pa="ask" class="pri">✦ Jarvisdan so'ra</button></div>`}
function select(P){X.sel=P;highlight();renderParts();info();updLabelsSel();if(P&&MOB()){const s=$('xSide');if(s)s.scrollTop=0}}
function setHidden(P,h){P.hidden=h;P.piv.visible=!h;if(h&&X.sel===P)select(null);else renderParts()}
function setVariant(P,i){if(!P.variants||i===P.vi)return;P.piv.remove(P.obj);let o;
  if(i===0)o=P.orig;else{P.vcache=P.vcache||{};if(!P.vcache[i]){const n=P.variants[i].make(P);prep(P,n);P.vcache[i]=n}o=P.vcache[i]}
  P.obj=o;P.vi=i;P.piv.add(o);applyStyle();highlight();renderParts();info();try{showToast('⇄ '+P.variants[i].n)}catch(e){}}

/* ---------------- yorliqlar ---------------- */
function buildLabels(){const host=$('xLbl');host.innerHTML='';const M=X.M;if(!M)return;M.parts.forEach((P,i)=>{const d=document.createElement('div');d.className='xTag';d.dataset.p=i;d.innerHTML=`<i style="background:${hex(P.col||0x8be9ff)}"></i><span>${E(P.tagN||P.n.replace(/\s*\(.*$/,''))}</span>`;host.appendChild(d);P.tag=d})}
function updLabelsSel(){const M=X.M;if(!M)return;M.parts.forEach(P=>P.tag&&P.tag.classList.toggle('on',X.sel===P))}
const _v=new THREE.Vector3();
function tickLabels(){const M=X.M;if(!M)return;const s=$('xStage'),w=s.clientWidth,h=s.clientHeight;const mob=MOB();
  M.parts.forEach(P=>{const t=P.tag;if(!t)return;const show=!P.hidden&&(X.sel===P||(X.labels&&(!mob||M.parts.length<=10)));if(!show){t.style.display='none';return}
    P.piv.getWorldPosition(_v);if(P.lblR!=null){const c=X.cut;let d;if(c.m==='wedge'){const a=(c.rot+c.th/2)*DEG;d=V3(Math.cos(a),0,Math.sin(a))}else d=X.cam.position.clone().sub(X.ctl.target).setY(0).normalize();d.y=P.lblY||0;d.normalize();_v.addScaledVector(d,P.lblR*(M.scale||1))}
    _v.project(X.cam);if(_v.z>1){t.style.display='none';return}t.style.display='';const x=(_v.x*.5+.5)*w;t.classList.toggle('l',x>w*.62);t.style.transform=`translate(${x}px,${(-_v.y*.5+.5)*h}px)`})}

/* ---------------- kamera ---------------- */
function fitDist(){const M=X.M;const r=M&&M.rad?M.rad:1.3;const vf=X.cam.fov*DEG/2,hf=Math.atan(Math.tan(vf)*X.cam.aspect);return r/Math.sin(Math.min(vf,hf))*.9}
function home(inst){const tgt=V3(0,0,0),pos=V3(1.55,.85,3.0).normalize().multiplyScalar(fitDist());flyCam(tgt,pos,inst?0:.8)}
function focus(P){const w=P.piv.getWorldPosition(new THREE.Vector3());const r=P.r*(X.M.scale||1);const dir=X.cam.position.clone().sub(X.ctl.target).normalize();flyCam(w,w.clone().addScaledVector(dir,Math.max(.25,r*3.2)),.8)}
function flyCam(tgt,pos,dur){if(!dur){X.ctl.target.copy(tgt);X.cam.position.copy(pos);X.anim=null;return}X.anim={t0:X.t,dur,a:X.ctl.target.clone(),b:tgt,p0:X.cam.position.clone(),p1:pos}}

/* ---------------- tugmalar ---------------- */
function onClick(e){const t=e.target;const M=X.M;
  const xc=t.closest('[data-xcat]');if(xc){const c=xc.dataset.xcat;if(c==='fayl'){$('xFile').click();return}showCat(c);const first=MODELS.find(m=>MCAT[m[0]]===c);if(first&&(!X.M||MCAT[X.M.key]!==c))load(first[3]);return}
  const md=t.closest('[data-mdl]');if(md){const k=md.dataset.mdl;if(k==='fayl'){$('xFile').click();return}const m=MODELS.find(x=>x[0]===k);if(m)load(m[3]);return}
  const ct=t.closest('[data-cut]');if(ct){setCut(ct.dataset.cut);return}
  const ey=t.closest('[data-eye]');if(ey&&M){e.stopPropagation();const P=M.parts[+ey.dataset.eye];setHidden(P,!P.hidden);return}
  const pp=t.closest('[data-p]');if(pp&&M&&!t.closest('#xLbl')){const P=M.parts[+pp.dataset.p];if(P.hidden)setHidden(P,false);select(X.sel===P?null:P);return}
  const tg=t.closest('.xTag');if(tg&&M){select(M.parts[+tg.dataset.p]);return}
  const vv=t.closest('[data-v]');if(vv&&X.sel){setVariant(X.sel,+vv.dataset.v);return}
  const pa=t.closest('[data-pa]');if(pa&&X.sel&&M){const P=X.sel,a=pa.dataset.pa;
    if(a==='focus')focus(P);
    if(a==='iso'){M.parts.forEach(Q=>{Q.hidden=Q!==P;Q.piv.visible=Q===P});renderParts();focus(P)}
    if(a==='hide')setHidden(P,true);
    if(a==='ask'){const v=P.variants&&P.variants[P.vi];const q=`${M.title}: «${P.n}»${v&&P.vi?` (${v.n})`:''} haqida sodda va aniq tushuntir — tuzilishi, vazifasi, ichida qanday jarayonlar bo'ladi, qiziqarli faktlar${M.key==='yurak'?". Oxirida tibbiy maslahat emasligini eslat":''}.`;close();try{ask(q,{fast:true})}catch(er){}}
    return}
  const b=t.closest('[data-x2]');if(!b)return;const a=b.dataset.x2;
  if(a==='x'){close();return}
  if(a==='style'){X.style={real:'holo',holo:'xray',xray:'real'}[X.style];applyStyle();return}
  if(a==='lbl'){X.labels=!X.labels;b.classList.toggle('on',X.labels);return}
  if(a==='proc'){X.proc=!X.proc;b.classList.toggle('on',X.proc);return}
  if(a==='spin'){X.ctl.autoRotate=!X.ctl.autoRotate;b.classList.toggle('on',X.ctl.autoRotate);return}
  if(a==='home'){home();return}
  if(a==='exOut'){X.exT=1;const d=X.cam.position.distanceTo(X.ctl.target),f=fitDist()*1.45;if(d<f)flyCam(X.ctl.target.clone(),X.ctl.target.clone().add(X.cam.position.clone().sub(X.ctl.target).normalize().multiplyScalar(f)),.9);return}if(a==='exIn'){X.exT=0;return}
  if(a==='axis'){X.cut.ax={x:'y',y:'z',z:'x'}[X.cut.ax];applyClip();syncCut();return}
  if(a==='all'&&M){M.parts.forEach(P=>{P.hidden=false;P.piv.visible=true});renderParts();return}
  if(a==='desel'){select(null);return}}

/* ---------------- sikl ---------------- */
let last=0;
function loop(ts){if(!X.on)return;X.raf=requestAnimationFrame(loop);const dt=Math.min(.05,(ts-last)/1000||.016);last=ts;X.t+=dt;const M=X.M;
  if(X.anim){const a=X.anim,k=Math.min(1,(X.t-a.t0)/a.dur),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;X.ctl.target.lerpVectors(a.a,a.b,e);X.cam.position.lerpVectors(a.p0,a.p1,e);if(k>=1)X.anim=null}
  X.ctl.update();
  if(M){if(X.exT!=null){X.ex+=(X.exT-X.ex)*Math.min(1,dt*3.2);if(Math.abs(X.exT-X.ex)<.002){X.ex=X.exT;X.exT=null}$('xEx').value=Math.round(X.ex*100);placeParts()}
    if(M.tick)M.tick(X.t,dt);tickFlows(dt);
    M.group.traverse(m=>{const h=m.userData&&m.userData.mHolo;if(h)h.uniforms.t.value=X.t});tickLabels()}
  X.ped.rotation.y+=dt*.25;X.ped.children.forEach((m,i)=>{if(m.material&&m.material.opacity!=null&&i<4)m.material.opacity=(.15+.1*Math.sin(X.t*2+i))*(X.style==='real'?.6:1.4)});
  X.r.render(X.sc,X.cam)}

/* ---------------- ochish / yopish ---------------- */
async function open(o){o=o||{};build();$('nfX').classList.add('on');X.on=true;size();cancelAnimationFrame(X.raf);last=performance.now();X.raf=requestAnimationFrame(loop);
  if(o.cat&&!o.model){const f=MODELS.find(m=>MCAT[m[0]]===o.cat&&m[3]);if(f)o.model=f[0]}
  const key=o.model&&(MODELS.find(m=>m[0]===o.model||m[2].toLowerCase().startsWith(String(o.model).toLowerCase().slice(0,4)))||[])[0];
  if(key&&key!=='fayl'&&(!X.M||X.M.key!==key))await load(MODELS.find(m=>m[0]===key)[3]);else if(!X.M)await load(mHeart);
  if(o.cut)setCut(o.cut);if(o.explode)X.exT=1;if(o.style&&['real','holo','xray'].includes(o.style)){X.style=o.style;applyStyle()}
  if(o.part&&X.M){const q=String(o.part).toLowerCase();const P=X.M.parts.find(p=>p.n.toLowerCase().includes(q)||p.k.toLowerCase()===q);if(P){select(P);focus(P)}}}
function close(){X.on=false;cancelAnimationFrame(X.raf);const el=$('nfX');if(el)el.classList.remove('on')}
window.nafisHolo={open,close,_X:X};
window.dispatchEvent(new Event('nafis-holo-ready'));
