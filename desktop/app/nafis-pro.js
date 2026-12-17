/* NAFIS PRO — yagona dizayn qatlami: emoji o'rniga chizilgan (SVG) ikonkalar, bir xil tipografika.
   Faqat ko'rinishni o'zgartiradi; funksiyalar va tugmalar o'z joyida qoladi. */
(()=>{
const P={
 chat:'<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>',
 book:'<path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5V19c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5z"/><path d="M12 6v13.5"/>',
 build:'<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
 home:'<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/>',
 note:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M8.5 10h7M8.5 13.5h7M8.5 17h4"/>',
 apps:'<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
 chart:'<path d="M4 20h16"/><rect x="6" y="11" width="3" height="7" rx="1"/><rect x="11" y="7" width="3" height="11" rx="1"/><rect x="16" y="13" width="3" height="5" rx="1"/>',
 wrench:'<path d="M15.5 4.5a4.5 4.5 0 0 0-5.6 5.6L4 16v4h4l5.9-5.9a4.5 4.5 0 0 0 5.6-5.6l-2.8 2.8-2.8-.7-.7-2.8z"/>',
 gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.2 5.2l1.8 1.8M17 17l1.8 1.8M5.2 18.8 7 17M17 7l1.8-1.8"/>',
 eye:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
 globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>',
 alarm:'<circle cx="12" cy="13" r="7"/><path d="M12 9.5V13l2.5 2M4 5l3-2.5M20 5l-3-2.5"/>',
 news:'<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M7 9h6M7 12.5h10M7 16h10"/><rect x="14.5" y="8" width="2.5" height="2" rx=".5"/>',
 pulse:'<path d="M3 12h4l2-5 4 10 2-5h6"/>',
 grid:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 12h16M12 4v16"/>',
 spark:'<path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4z"/><path d="M19 16l.7 2 2 .7-2 .7L19 21.5l-.7-2-2-.7 2-.7z"/>',
 clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'
};
const svg=(k,s)=>`<svg class="nfp-ic" viewBox="0 0 24 24" width="${s||20}" height="${s||20}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[k]||P.spark}</svg>`;
const NAV={center:'chat',read:'book',build:'build',loyiha:'home',right:'note',apps:'apps',left:'chart',mods:'wrench',set:'gear'};
const QA={brief:'sun',eye:'eye',globe:'globe',rem:'alarm',news:'news',doc:'pulse',launch:'grid',all:'spark'};
function apply(){
  document.body.classList.add('nfp');
  document.querySelectorAll('#mNav button[data-v],#mNav button[data-view]').forEach(b=>{const i=b.querySelector('.i');const k=NAV[b.dataset.v||b.dataset.view];if(i&&k&&!i.dataset.nfp){i.innerHTML=svg(k,20);i.dataset.nfp=1}});
  document.querySelectorAll('.nfQ[data-a]').forEach(b=>{const s=b.querySelector('span');const k=QA[b.dataset.a];if(s&&k&&!s.dataset.nfp){s.innerHTML=svg(k,19);s.dataset.nfp=1}});
  const ICO={all:'apps',mem:'spark',set:'gear',fold:'home'};
  document.querySelectorAll('#nfHome .nfIco[data-a]').forEach(b=>{const k=ICO[b.dataset.a];if(k&&!b.dataset.nfp){b.innerHTML=svg(k,16);b.dataset.nfp=1}});
  const hud=document.querySelector('#nfHome .nfHud');if(hud&&!hud.dataset.nfp){hud.querySelectorAll('span').forEach(sp=>{const t=sp.firstChild;if(t&&t.nodeType===3&&/🕒/.test(t.textContent)){t.textContent='';sp.insertAdjacentHTML('afterbegin',svg('clock',13))}});hud.dataset.nfp=1}
}
window.nafisPro={svg,icons:P,apply};
let q=0;const kick=()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;apply()})};
const start=()=>{apply();new MutationObserver(kick).observe(document.body,{childList:true,subtree:true})};
document.readyState==='loading'?document.addEventListener('DOMContentLoaded',start):start();
})();
