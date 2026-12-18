/* ============ JARVIS · ORBITAL HIKOYALAR ============
   Tungi Yer ustida xaritaga bog'langan hikoyalar: Payg'ambarimiz ﷺ hayot yo'li, payg'ambarlar yurtlari,
   muqaddas joylar, Afrika davlatlari. Payg'ambarlar tasvirlanmaydi — faqat joy, sana va voqea. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const say = t => { try { speak(String(t), { force: true }) } catch (e) { } };
  const MAK = [21.4225, 39.8262], MAD = [24.4672, 39.6111];

  const ST = {
    sira: { ic: '🕋', t: "Payg'ambarimiz ﷺ hayot yo'li", s: "22 voqea · 570–632 yillar", dist: 1.3, route: true, col: 0xffc861,
      note: "Yillar milodiy, sira manbalarida bir-ikki yil farq bo'lishi mumkin. Rasmda 12-raqam ikki marta, 18–19 yo'q edi — bu yerda Xandaq va Hudaybiya qo'shildi; Quba masjidi Masjidi Nabaviydan oldin qurilgani uchun tartib to'g'rilandi.",
      pts: [
        { y: '570', t: 'Fil yili', p: 'Makka', ll: MAK, d: "Habash hokimi Abraha fillar bilan Ka'bani buzish uchun keldi. Alloh qushlar (Abobil) yuborib, qo'shinni halok qildi — bu voqea Fil surasida zikr qilingan." },
        { y: '571', t: "Payg'ambarimiz ﷺ tavalludi", p: 'Makka', ll: [21.4194, 39.8283], d: "Rabiul avval oyida Makkada Abdulloh va Ominaning o'g'li Muhammad ﷺ dunyoga keldi. Otasi u tug'ilmasdan oldin vafot etgan edi." },
        { y: '577–578', t: "Abu Tolib tarbiyasida", p: 'Makka', ll: [21.4245, 39.8235], d: "Onasi Omina 6 yoshida Abvo qishlog'ida vafot etdi, so'ng bobosi Abdulmuttalib, 8 yoshidan amakisi Abu Tolib uni o'z tarbiyasiga oldi." },
        { y: '583 · 595', t: 'Shomga savdo safari', p: 'Busro, Shom', ll: [32.5178, 36.4814], d: "12 yoshida amakisi bilan Shomga karvonda bordi (Busroda Bahiro rohib bilan uchrashuv). 25 yoshida Xadicha r.a.ning savdo karvonini olib bordi va «Al-Amin» — ishonchli nomi bilan tanildi." },
        { y: '595', t: "Xadicha r.a.ga uylanish", p: 'Makka', ll: [21.4230, 39.8270], d: "Halolligi va omonatdorligini ko'rgan Xadicha r.a. unga turmushga chiqdi. 25 yil davomida eng katta tayanchi bo'ldi." },
        { y: '605', t: 'Qora tosh nizosi', p: "Ka'ba, Makka", ll: [21.4224, 39.8263], d: "Ka'ba qayta qurilganda Hajarul Asvadni kim joyiga qo'yishi ustida qabilalar janjallashdi. U toshni ridoga qo'yib, har qabila boshlig'i bir chetidan ko'tarishini taklif qildi — nizo tinch hal bo'ldi." },
        { y: '610', t: 'Birinchi vahiy', p: "Hiro g'ori, Nur tog'i", ll: [21.4576, 39.8613], d: "40 yoshida Hiro g'orida Jabroil a.s. «Iqro'» — «O'qi!» deb Alaq surasining ilk oyatlarini keltirdi. Payg'ambarlik shu kundan boshlandi." },
        { y: '613', t: 'Islomga ochiq da\'vat', p: "Safo tepaligi, Makka", ll: [21.4216, 39.8276], d: "Uch yillik yashirin da'vatdan so'ng Safo tepaligiga chiqib, Quraysh qabilalarini ochiq tavhidga chaqirdi. Ta'qiblar kuchaydi." },
        { y: '616–619', t: 'Makkadagi qamal (boykot)', p: "Shi'bi Abu Tolib", ll: [21.4262, 39.8320], d: "Quraysh Banu Hoshim bilan savdo, nikoh va aloqani to'xtatdi. Musulmonlar uch yil vodiyda ochlik va mashaqqatga sabr qildi." },
        { y: '619', t: "Huzn yili: Abu Tolib va Xadicha r.a. vafoti", p: 'Makka · Toif', ll: [21.2703, 40.4158], d: "Bir yilda eng katta himoyachisi Abu Tolib va suyukli ayoli Xadicha r.a. vafot etdi. So'ng Toifga da'vatga borib, toshbo'ron qilindi, lekin qarg'ish o'rniga hidoyat so'rab duo qildi." },
        { y: '620–621', t: "Isro va Me'roj kechasi", p: "Makka → Al-Aqso", ll: [31.7761, 35.2358], d: "Bir kechada Masjidul Haromdan Masjidul Aqsoga (Isro), u yerdan osmonlarga (Me'roj) olib chiqildi. Besh vaqt namoz shu kecha farz bo'ldi (Isro surasi, 1-oyat)." },
        { y: '622', t: "Savr g'origa yashirinish", p: "Savr tog'i", ll: [21.3770, 39.8500], d: "Hijrat kechasi Abu Bakr r.a. bilan uch kun Savr g'orida yashirindi. Ta'qibchilar g'or og'zigacha keldi, ammo Alloh ularni ko'r qildi (Tavba, 40)." },
        { y: '622', t: 'Quba masjidi qurilishi', p: 'Quba, Madina', ll: [24.4393, 39.6173], d: "Madinaga yetib kelishdan oldin Qubada Islomdagi birinchi masjid qurildi. Hijriy taqvim shu hijrat yilidan boshlanadi." },
        { y: '622', t: 'Madinaga hijrat', p: 'Madina', ll: MAD, d: "Yasrib aholisi uni quvonch bilan kutib oldi, shahar «Madinatun Nabiy» — Payg'ambar shahri deb ataldi. Muhojir va ansorlar birodar qilindi." },
        { y: '622', t: 'Masjidi Nabaviy qurilishi', p: 'Madina', ll: [24.4676, 39.6114], d: "Payg'ambarimiz ﷺ sahobalar bilan birga o'z qo'li bilan masjid qurdi. U ibodat, ta'lim va jamiyat markaziga aylandi." },
        { y: '624', t: "Badr g'azoti", p: 'Badr', ll: [23.7333, 38.7667], d: "17-Ramazon kuni 313 ga yaqin musulmon 1000 kishilik Quraysh qo'shini ustidan g'alaba qozondi. Qur'onda «Furqon kuni» deb atalgan." },
        { y: '625', t: "Uhud g'azoti", p: "Uhud tog'i", ll: [24.5014, 39.6119], d: "Kamonchilar o'z o'rnini tashlab ketgani sabab musulmonlar og'ir yo'qotish ko'rdi, Hamza r.a. shahid bo'ldi. Itoat va sabr saboqi bo'ldi." },
        { y: '627', t: "Xandaq g'azoti", p: 'Madina', ll: [24.4760, 39.5980], d: "Salmon Forsiy r.a. maslahati bilan Madina atrofiga xandaq qazildi. 10 000 kishilik ittifoq qo'shini bir oylik qamaldan so'ng chekindi." },
        { y: '628', t: 'Hudaybiya sulhi', p: 'Hudaybiya', ll: [21.4440, 39.6170], d: "Umraga kelgan musulmonlar Quraysh bilan 10 yillik sulh tuzdi. Qur'on uni «aniq fath» deb atadi (Fath surasi)." },
        { y: '630', t: 'Makka fathi', p: 'Makka', ll: MAK, d: "10 000 kishilik qo'shin bilan deyarli qon to'kmasdan Makkaga kirdi. Ka'ba butlardan tozalandi, eski dushmanlarga umumiy afv e'lon qilindi." },
        { y: '632', t: 'Vido haji', p: "Arafot", ll: [21.3549, 39.9842], d: "Yagona hajida Arafotda mashhur Vido xutbasini o'qidi: inson huquqlari, ayollarga yaxshilik, qon va mol daxlsizligi. «Bugun diningizni mukammal qildim» oyati nozil bo'ldi." },
        { y: '632', t: "Payg'ambarimiz ﷺ vafoti", p: 'Madina', ll: [24.4673, 39.6122], d: "Rabiul avval oyida 63 yoshida Madinada vafot etdi va Oisha r.a. hujrasiga — hozirgi Ravzai Sharifga dafn qilindi." }
      ] },
    yurt: { ic: '📖', t: "Qur'onda zikr qilingan payg'ambarlar yurtlari", s: '25 payg\'ambar · 13 joy', dist: 1.55, route: false, col: 0x9ff0c8,
      note: "Joylar Qur'on oyatlari va an'anaviy tafsir rivoyatlariga ko'ra taxminiy. Odam, Idris, Zulkifl va Alyasa' a.s. yurtlari aniq emasligi uchun xaritaga qo'yilmadi.",
      pts: [
        { y: '', t: 'Nuh a.s.', p: "Judiy tog'i", ll: [37.37, 42.35], d: "To'fondan so'ng kema Judiy tog'iga to'xtadi (Hud, 44). Nuh a.s. 950 yil qavmini tavhidga chaqirdi." },
        { y: '', t: 'Hud a.s.', p: 'Ahqof (Janubiy Arabiston)', ll: [16.9, 48.6], d: "Od qavmiga yuborildi; ular qumtepalar — Ahqof diyorida yashagan (Ahqof, 21)." },
        { y: '', t: 'Solih a.s.', p: 'Hijr (Madoin Solih)', ll: [26.79, 37.95], d: "Samud qavmiga yuborildi; ular tog'larni o'yib uy qurgan (Hijr, 80–82). Mo''jizasi — tuya." },
        { y: '', t: "Ibrohim, Ishoq, Ya'qub a.s.", p: 'Al-Xalil (Falastin)', ll: [31.5326, 35.0998], d: "Ibrohim a.s. Urdan Kan'on yurtiga hijrat qildi. An'anaga ko'ra uch payg'ambar Al-Xalildagi Ibrohimiy masjid hududida dafn etilgan." },
        { y: '', t: 'Ibrohim va Ismoil a.s.', p: "Makka", ll: MAK, d: "Ota-bola Ka'baning poydevorini ko'tardilar (Baqara, 127). Ismoil a.s. Makkada o'sdi, Zamzam uning uchun chiqdi." },
        { y: '', t: 'Lut a.s.', p: "O'lik dengiz bo'yi", ll: [31.2, 35.45], d: "Sado'm aholisiga yuborildi; buzuq qavm halok qilindi, Lut a.s. va ahli najot topdi." },
        { y: '', t: "Shu'ayb a.s.", p: 'Madyan', ll: [28.49, 35.02], d: "Madyan aholisini o'lchov va tarozida adolatga chaqirdi (A'rof, 85)." },
        { y: '', t: 'Yusuf a.s.', p: 'Misr', ll: [29.85, 31.25], d: "Quduqqa tashlangan go'dak Misr xazinasiga mas'ul bo'ldi. Qur'onda «eng go'zal qissa» deb atalgan (Yusuf surasi)." },
        { y: '', t: 'Muso va Horun a.s.', p: "Tur tog'i (Sinay)", ll: [28.5394, 33.975], d: "Muso a.s. Tur tog'ida Alloh bilan so'zlashdi, Tavrot berildi. Akasi Horun a.s. unga vazir qilindi." },
        { y: '', t: 'Dovud, Sulaymon, Zakariyo, Yahyo a.s.', p: 'Quddus', ll: [31.7781, 35.2354], d: "Dovud a.s.ga Zabur berildi, Sulaymon a.s.ga jin, shamol va qushlar bo'ysundirildi. Zakariyo a.s. Maryamni tarbiyaladi, keksalikda Yahyo a.s. bilan suyuntirildi." },
        { y: '', t: 'Iso a.s.', p: 'Baytlahm', ll: [31.7054, 35.2024], d: "Maryamdan otasiz tug'ildi (Maryam surasi). Injil berildi; Qur'onga ko'ra osmonga ko'tarilgan." },
        { y: '', t: 'Yunus a.s.', p: 'Naynavo', ll: [36.36, 43.15], d: "Qavmidan arazlab ketib, baliq qornida tasbeh aytib najot topdi. Naynavo aholisi tavba qildi." },
        { y: '', t: 'Ayyub a.s.', p: 'Havron (Shom)', ll: [32.83, 36.03], d: "Og'ir kasallik va mol-mulk yo'qotishiga sabr qilib, sabr timsoliga aylandi." },
        { y: '', t: 'Ilyos a.s.', p: "Ba'labak", ll: [34.0067, 36.2181], d: "Qavmini Ba'l butiga sig'inishdan qaytardi (Soffot, 123–125)." },
        { y: '', t: "Muhammad ﷺ — payg'ambarlar xotami", p: 'Makka · Madina', ll: MAD, d: "Oxirgi payg'ambar; Qur'on unga nozil bo'ldi (Ahzob, 40)." }
      ] },
    muqaddas: { ic: '🌙', t: 'Muqaddas joylar yo\'li', s: 'Makka → Madina → Najaf → Karbalo → Al-Aqso', dist: 1.45, route: true, col: 0xffd27a,
      note: "Najaf va Karbalo ayniqsa shia musulmonlari ko'p ziyorat qiladigan maqbaralar; Ahli bayt barcha musulmonlar uchun hurmatli.",
      pts: [
        { y: '', t: 'Masjidul Harom va Ka\'ba', p: 'Makka', ll: MAK, d: "Islomning eng muqaddas joyi, butun dunyo musulmonlarining qiblasi. Har yili millionlab kishi haj va umra qiladi." },
        { y: '', t: 'Masjidi Nabaviy', p: 'Madina', ll: [24.4676, 39.6114], d: "Payg'ambarimiz ﷺ qurgan masjid; ichida Ravzai Sharif — u zotning qabrlari joylashgan." },
        { y: '', t: 'Imom Ali r.a. maqbarasi', p: 'Najaf (Iroq)', ll: [32.0003, 44.3365], d: "To'rtinchi xalifa Ali ibn Abu Tolib r.a. dafn etilgan, oltin gumbazli ziyoratgoh." },
        { y: '', t: 'Imom Husayn r.a. maqbarasi', p: 'Karbalo (Iroq)', ll: [32.6164, 44.0324], d: "Payg'ambarimiz ﷺ nabirasi Husayn r.a. 680-yilda shu yerda shahid bo'lgan (Ashuro kuni)." },
        { y: '', t: 'Masjidul Aqso', p: 'Quddus', ll: [31.7761, 35.2358], d: "Musulmonlarning birinchi qiblasi va Isro kechasi manzili (Isro, 1). Islomdagi uchinchi muqaddas masjid." }
      ] },
    afrika: { ic: '🌍', t: 'Afrika: 54 davlat', s: 'bayroq va poytaxtlar', dist: 2.25, route: false, col: 0x8be9ff, flags: true,
      note: "G'arbiy Sahroi — maqomi bahsli hudud, 54 ta davlat soniga kirmaydi.",
      pts: [['🇩🇿', 'Jazoir', 'Jazoir', 28.0, 2.6], ['🇦🇴', 'Angola', 'Luanda', -12.3, 17.5], ['🇧🇯', 'Benin', 'Porto-Novo', 9.3, 2.3], ['🇧🇼', 'Botsvana', 'Gaborone', -22.3, 24.7], ['🇧🇫', 'Burkina-Faso', 'Uagadugu', 12.2, -1.6], ['🇧🇮', 'Burundi', 'Gitega', -3.4, 29.9], ['🇨🇻', 'Kabo-Verde', 'Praya', 16.0, -24.0], ['🇨🇲', 'Kamerun', 'Yaunde', 5.7, 12.4], ['🇨🇫', 'Markaziy Afrika Resp.', 'Bangi', 6.6, 20.9], ['🇹🇩', 'Chad', 'Njamena', 15.4, 18.7], ['🇰🇲', 'Komor orollari', 'Moroni', -11.9, 43.9], ['🇨🇬', 'Kongo Respublikasi', 'Brazzavil', -0.7, 15.2], ['🇨🇩', 'Kongo DR', 'Kinshasa', -2.9, 23.6], ["🇨🇮", "Kot-d'Ivuar", 'Yamusukro', 7.6, -5.5], ['🇩🇯', 'Jibuti', 'Jibuti', 11.8, 42.6], ['🇪🇬', 'Misr', 'Qohira', 26.8, 30.8], ['🇬🇶', 'Ekvatorial Gvineya', 'Malabo', 1.6, 10.3], ['🇪🇷', 'Eritreya', 'Asmera', 15.2, 39.8], ['🇸🇿', 'Esvatini', 'Mbabane', -26.5, 31.5], ['🇪🇹', 'Efiopiya', 'Addis-Abeba', 9.1, 40.5], ['🇬🇦', 'Gabon', 'Librevil', -0.8, 11.6], ['🇬🇲', 'Gambiya', 'Banjul', 13.4, -15.3], ['🇬🇭', 'Gana', 'Akkra', 7.9, -1.0], ['🇬🇳', 'Gvineya', 'Konakri', 9.9, -9.7], ['🇬🇼', 'Gvineya-Bisau', 'Bisau', 11.8, -15.2], ['🇰🇪', 'Keniya', 'Nayrobi', 0.0, 37.9], ['🇱🇸', 'Lesoto', 'Maseru', -29.6, 28.2], ['🇱🇷', 'Liberiya', 'Monroviya', 6.4, -9.4], ['🇱🇾', 'Liviya', 'Tripoli', 26.3, 17.2], ['🇲🇬', 'Madagaskar', 'Antananarivu', -18.8, 46.9], ['🇲🇼', 'Malavi', 'Lilongve', -13.3, 34.3], ['🇲🇱', 'Mali', 'Bamako', 17.6, -4.0], ['🇲🇷', 'Mavritaniya', 'Nuakshot', 21.0, -10.9], ['🇲🇺', 'Mavrikiy', 'Port-Lui', -20.3, 57.6], ['🇲🇦', 'Marokash', 'Rabot', 31.8, -7.1], ['🇲🇿', 'Mozambik', 'Maputu', -18.7, 35.5], ['🇳🇦', 'Namibiya', 'Vindxuk', -22.9, 18.5], ['🇳🇪', 'Niger', 'Niamey', 17.6, 8.1], ['🇳🇬', 'Nigeriya', 'Abuja', 9.1, 8.7], ['🇷🇼', 'Ruanda', 'Kigali', -1.9, 29.9], ['🇸🇹', 'San-Tome va Prinsipi', 'San-Tome', 0.2, 6.6], ['🇸🇳', 'Senegal', 'Dakar', 14.5, -14.5], ['🇸🇨', 'Seyshel orollari', 'Viktoriya', -4.7, 55.5], ['🇸🇱', 'Syerra-Leone', 'Freetaun', 8.5, -11.8], ['🇸🇴', 'Somali', 'Mogadishu', 5.2, 46.2], ['🇿🇦', 'Janubiy Afrika', 'Pretoriya', -30.6, 22.9], ['🇸🇸', 'Janubiy Sudan', 'Juba', 6.9, 31.3], ['🇸🇩', 'Sudan', 'Xartum', 12.9, 30.2], ['🇹🇿', 'Tanzaniya', 'Dodoma', -6.4, 34.9], ['🇹🇬', 'Togo', 'Lome', 8.6, 0.8], ['🇹🇳', 'Tunis', 'Tunis', 33.9, 9.5], ['🇺🇬', 'Uganda', 'Kampala', 1.4, 32.3], ['🇿🇲', 'Zambiya', 'Lusaka', -13.1, 27.8], ['🇿🇼', 'Zimbabve', 'Xarare', -19.0, 29.2]]
        .sort((a, b) => a[1].localeCompare(b[1], 'uz')).map(([f, n, c, la, lo]) => ({ f, y: '', t: n, p: 'Poytaxti: ' + c, ll: [la, lo], d: `${n} — poytaxti ${c}.` }))
        .concat([{ f: '🏳', y: '', t: "G'arbiy Sahroi", p: 'bahsli hudud', ll: [24.2, -12.9], d: "Maqomi xalqaro miqyosda bahsli hudud." }]) }
  };

  /* ---------- holat ---------- */
  const S = { k: null, i: -1, grp: null, flow: null, play: null, raf: 0, saved: null, lbl: [] };
  const api = () => window.nafisOrbit && window.nafisOrbit._api;
  const OO = () => window.nafisOrbit && window.nafisOrbit._O;

  function css() { if ($('stCss')) return; const s = document.createElement('style'); s.id = 'stCss'; s.textContent = `
#stMenu{position:absolute;inset:0;z-index:40;background:rgba(2,8,16,.72);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px}
#stMenu .in{width:min(520px,100%);background:linear-gradient(165deg,rgba(14,40,64,.96),rgba(4,12,22,.98));border:1px solid rgba(255,210,122,.35);border-radius:20px;padding:16px;box-shadow:0 20px 60px rgba(0,0,0,.6)}
#stMenu h3{margin:0 0 4px;font:700 19px Rajdhani,sans-serif;color:#ffe2a6;letter-spacing:1px}#stMenu p{margin:0 0 12px;color:#9fc3d4;font:500 13px Rajdhani,sans-serif}
#stMenu .c{display:flex;gap:12px;align-items:center;width:100%;text-align:left;margin:0 0 9px;padding:12px;border-radius:14px;border:1px solid rgba(139,233,255,.2);background:rgba(255,255,255,.04);color:#fff;cursor:pointer}
#stMenu .c:hover{border-color:#ffd27a}#stMenu .c i{font-style:normal;font-size:30px}#stMenu .c b{display:block;font:700 16px Rajdhani,sans-serif}#stMenu .c small{color:#9fc3d4;font:500 12.5px Rajdhani,sans-serif}
#stP{position:absolute;left:10px;right:10px;bottom:10px;z-index:25;max-width:560px;margin:0 auto;background:linear-gradient(170deg,rgba(18,30,44,.94),rgba(5,12,20,.96));border:1px solid rgba(255,210,122,.4);border-radius:18px;padding:10px 12px 12px;box-shadow:0 14px 40px rgba(0,0,0,.6);color:#eaf6ff}
#stP .h{display:flex;align-items:center;gap:8px}#stP .h b{flex:1;font:700 15px Rajdhani,sans-serif;color:#ffe2a6;letter-spacing:.5px}
#stP button{background:rgba(255,255,255,.06);border:1px solid rgba(255,210,122,.35);color:#fff;border-radius:10px;padding:5px 10px;font:700 13px Rajdhani,sans-serif;cursor:pointer}
#stP .chips{display:flex;flex-wrap:nowrap!important;gap:6px;overflow-x:auto;padding:8px 0 6px;scrollbar-width:none}#stP .chips::-webkit-scrollbar{display:none}
#stP .chips button{flex:0 0 auto!important;white-space:nowrap;font-weight:600;border-color:rgba(139,233,255,.2);padding:4px 9px}#stP .chips button.on{background:linear-gradient(90deg,rgba(255,200,97,.4),rgba(255,140,60,.25));border-color:#ffc861}
#stP .card{display:flex;gap:10px;align-items:flex-start}#stP .num{flex:none;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 35% 30%,#ffe7a8,#c98a1e);color:#2a1700;font:800 17px Rajdhani,sans-serif;box-shadow:0 0 16px rgba(255,190,80,.6)}
#stP .tx{flex:1;min-width:0}#stP .tx b{display:block;font:700 16.5px/1.2 Rajdhani,sans-serif}#stP .tx em{font-style:normal;color:#ffcf6a;font:600 12.5px Rajdhani,sans-serif}
#stP .tx p{margin:5px 0 0;font:500 14px/1.42 Rajdhani,sans-serif;color:#d6e8f2;max-height:17vh;overflow:auto}#stP .nav{display:flex;gap:6px;margin-top:9px}#stP .nav .pri{background:linear-gradient(90deg,rgba(255,200,97,.45),rgba(255,140,60,.35));border-color:#ffc861}
#stP .note{display:none;margin-top:7px;font:500 11.5px/1.35 Rajdhani,sans-serif;color:#9fb9c8}#stP.inf .note{display:block}#stP.mini .chips,#stP.mini .tx p,#stP.mini .note{display:none}
#stL{position:absolute;inset:0;pointer-events:none;z-index:6}
#stL .m{position:absolute;transform:translate(-50%,-115%);pointer-events:auto;cursor:pointer;display:flex;align-items:center;gap:5px;white-space:nowrap;background:rgba(10,8,2,.72);border:1px solid rgba(255,210,122,.55);border-radius:12px;padding:2px 8px 2px 3px;color:#fff3d6;font:700 12px Rajdhani,sans-serif;box-shadow:0 0 12px rgba(255,180,60,.35)}
#stL .m i{font-style:normal;min-width:19px;height:19px;border-radius:50%;display:grid;place-items:center;background:#ffc861;color:#2a1700;font:800 11px Rajdhani,sans-serif}
#stL .m.on{background:rgba(70,45,5,.92);border-color:#ffe2a6;z-index:2;transform:translate(-50%,-115%) scale(1.15)}#stL .m.f{padding:1px 6px;border-color:rgba(139,233,255,.45);background:rgba(3,14,24,.78);box-shadow:none;color:#dff6ff}
#stL .m.f i{background:none;font-size:15px;min-width:0}#stL .m.f.dim span{display:none}`; document.head.appendChild(s) }

  function glowTex(T) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.18, 'rgba(255,230,170,.9)'); r.addColorStop(.45, 'rgba(255,170,60,.35)'); r.addColorStop(1, 'rgba(255,140,40,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    const t = new T.CanvasTexture(c); return t }

  function night(on) { const O = OO(); if (!O || !O.sun) return;
    if (on) { if (!S.saved) S.saved = { sun: O.sun.intensity, amb: O.amb.intensity, em: O.em.emissiveIntensity, cl: O.clouds ? O.clouds.material.opacity : .45 };
      O.sun.intensity = .16; O.amb.intensity = .14; O.em.emissiveIntensity = 1.7; if (O.clouds) O.clouds.material.opacity = .12 }
    else if (S.saved) { O.sun.intensity = S.saved.sun; O.amb.intensity = S.saved.amb; O.em.emissiveIntensity = S.saved.em; if (O.clouds) O.clouds.material.opacity = S.saved.cl; S.saved = null } }

  function build(k) { const A = api(), O = OO(), T = A.THREE, st = ST[k]; const grp = new T.Group(); grp.name = 'story'; const gt = glowTex(T);
    const col = new T.Color(st.col);
    st.pts.forEach((p, i) => { const base = A.ll2v(p.ll[0], p.ll[1], 1.002); const up = base.clone().normalize();
      if (!st.flags) { const sp = new T.Sprite(new T.SpriteMaterial({ map: gt, color: col, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); sp.position.copy(up.clone().multiplyScalar(1.004)); sp.scale.setScalar(.03); sp.userData.i = i; grp.add(sp); p._sp = sp;
        const h = .022; const beam = new T.Mesh(new T.CylinderGeometry(.0009, .0022, h, 8, 1, true), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: .75, blending: T.AdditiveBlending, depthWrite: false }));
        beam.position.copy(up.clone().multiplyScalar(1 + h / 2)); beam.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), up); grp.add(beam); p._beam = beam }
      else { const sp = new T.Sprite(new T.SpriteMaterial({ map: gt, color: 0x8be9ff, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: .8 })); sp.position.copy(up.clone().multiplyScalar(1.003)); sp.scale.setScalar(.018); grp.add(sp); p._sp = sp }
      p._v = up });
    if (st.route) { const pts = []; for (let i = 0; i < st.pts.length - 1; i++) { const a = st.pts[i]._v, b = st.pts[i + 1]._v; const ang = a.angleTo(b); const n = Math.max(4, Math.ceil(ang * 120));
        for (let j = 0; j <= n; j++) { if (i > 0 && j === 0) continue; const u = j / n; const v = a.clone().lerp(b, u).normalize(); const lift = 1.004 + Math.sin(Math.PI * u) * Math.min(.06, ang * .35); pts.push(v.multiplyScalar(lift)) } }
      if (pts.length > 1) { const curve = new T.CatmullRomCurve3(pts, false, 'centripetal'); const tube = new T.Mesh(new T.TubeGeometry(curve, Math.min(900, pts.length * 3), .00055, 6, false), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false })); grp.add(tube);
        const N = 140, L = curve.getSpacedPoints(1200), g = new T.BufferGeometry(), pos = new Float32Array(N * 3); g.setAttribute('position', new T.BufferAttribute(pos, 3));
        const pm = new T.Points(g, new T.PointsMaterial({ map: gt, color: 0xfff0c0, size: .0055, transparent: true, blending: T.AdditiveBlending, depthWrite: false, sizeAttenuation: true })); pm.frustumCulled = false; grp.add(pm);
        S.flow = { L, N, pos, g, off: Array.from({ length: N }, (_, i) => i / N) } } }
    O.earth.add(grp); S.grp = grp }

  function clear() { const O = OO(); if (S.grp && O) { O.earth.remove(S.grp); S.grp.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose() } }) } S.grp = null; S.flow = null; if ($('stL')) $('stL').innerHTML = '' }

  function tick(t) { if (!S.k) return; S.raf = requestAnimationFrame(tick); const O = OO(); if (!O || !O.on) return; const st = ST[S.k];
    if (S.flow) { const f = S.flow, M = f.L.length - 1; for (let i = 0; i < f.N; i++) { f.off[i] = (f.off[i] + .00045) % 1; const p = f.L[Math.floor(f.off[i] * M)]; f.pos[i * 3] = p.x; f.pos[i * 3 + 1] = p.y; f.pos[i * 3 + 2] = p.z } f.g.attributes.position.needsUpdate = true }
    st.pts.forEach((p, i) => { if (p._sp && !st.flags) { const k = i === S.i ? 1.9 + .35 * Math.sin(t / 220) : 1 + .12 * Math.sin(t / 400 + i); p._sp.scale.setScalar(.02 * k) } });
    if (((t | 0) % 2) === 0) labels() }

  function labels() { const O = OO(), A = api(), T = A.THREE, el = $('stL'); if (!el) return; const st = ST[S.k]; const W = O.r.domElement.clientWidth, H = O.r.domElement.clientHeight; const cn = O.cam.position.clone().normalize(); const v = new T.Vector3(); const far = O.cam.position.length() > 2.6; let h = ''; const pe = $('stP'), base = $('nfO').getBoundingClientRect(); const pTop = pe && !pe.hidden ? pe.getBoundingClientRect().top - base.top - 8 : H; const tops = [...document.querySelectorAll('#nfO .oSearch,#nfO .vBtns')].filter(x => x.offsetParent).map(x => x.getBoundingClientRect().bottom - base.top); const tLim = Math.max(70, ...tops) + 14;
    st.pts.forEach((p, i) => { p._sp.getWorldPosition(v); if (v.clone().normalize().dot(cn) < .25) return; v.project(O.cam); if (Math.abs(v.x) > 1.02 || Math.abs(v.y) > 1.02) return;
      const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H; if (y < tLim || y > pTop) return;
      if (st.flags) h += `<div class="m f${far && i !== S.i ? ' dim' : ''}${i === S.i ? ' on' : ''}" data-si="${i}" style="left:${x}px;top:${y}px"><i>${p.f}</i><span>${E(p.t)}</span></div>`;
      else { const show = i === S.i || !st.route || st.pts.length <= 8 || O.cam.position.length() < 1.22; h += `<div class="m${i === S.i ? ' on' : ''}" data-si="${i}" style="left:${x}px;top:${y}px"><i>${S.k === 'sira' ? i + 1 : '★'}</i>${show ? `<span>${E(S.k === 'sira' ? p.t : p.p + ' — ' + p.t)}</span>` : ''}</div>` } });
    el.innerHTML = h }

  function panel() { const st = ST[S.k]; let el = $('stP'); if (!el) { el = document.createElement('div'); el.id = 'stP'; $('nfO').appendChild(el);
      el.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) { if (e.target.closest('.h b')) el.classList.toggle('mini'); return } const a = b.dataset.s;
        if (a === 'x') return off(); if (a === 'prev') return go(S.i - 1, true); if (a === 'next') return go(S.i + 1, true); if (a === 'play') return togglePlay(); if (a === 'say') { const p = ST[S.k].pts[S.i]; return p && say(`${p.t}. ${p.y ? p.y + '-yil. ' : ''}${p.p}. ${p.d}`) } if (a === 'menu') return menu(); if (a === 'inf') return el.classList.toggle('inf');
        if (a.startsWith('i')) go(+a.slice(1), true) }) }
    el.hidden = false; el.classList.remove('mini');
    el.innerHTML = `<div class="h"><span style="font-size:20px">${st.ic}</span><b>${E(st.t)}</b><button data-s="menu" title="Boshqa hikoya">☰</button><button data-s="play" id="stPlay">▶ Ijro</button><button data-s="x">✕</button></div>
      <div class="chips">${st.pts.map((p, i) => `<button data-s="i${i}">${st.flags ? p.f + ' ' : (S.k === 'sira' ? (i + 1) + '. ' : '')}${E(st.flags ? p.t : S.k === 'sira' ? p.t : p.p)}</button>`).join('')}</div>
      <div class="card"><div class="num" id="stN">${st.ic}</div><div class="tx"><b id="stT">${E(st.t)}</b><em id="stY">${E(st.s)}</em><p id="stD">Nuqtani bosing yoki ▶ Ijro tugmasini bosing — Jarvis har bir joyga uchib, voqeani hikoya qiladi.</p></div></div>
      <div class="nav"><button data-s="prev">◀</button><button data-s="next" class="pri">Keyingi ▶</button><button data-s="say">🔊 O'qib berish</button>${st.note ? '<button data-s="inf" title="Izoh">ⓘ</button>' : ''}</div>${st.note ? `<div class="note">ⓘ ${E(st.note)}</div>` : ''}` }

  function go(i, user) { const st = ST[S.k]; if (!st) return; const n = st.pts.length; i = (i + n) % n; S.i = i; const p = st.pts[i]; const A = api();
    A.flyTo(p.ll[0], p.ll[1], st.flags ? 1.75 : Math.max(1.36, st.dist * .98)); const O = OO(); if (O && O.ctl) { O.ctl.autoRotate = false; const sb = $('oSpin'); if (sb) sb.classList.remove('on') }
    $('stN').textContent = st.flags ? p.f : S.k === 'sira' ? i + 1 : '★'; $('stT').textContent = p.t; $('stY').textContent = [p.y ? p.y + '-yil' : '', p.p].filter(Boolean).join(' · '); $('stD').textContent = p.d;
    document.querySelectorAll('#stP .chips button').forEach((b, k) => { b.classList.toggle('on', k === i); if (k === i) b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }) });
    if (user && S.play) togglePlay(false) }

  function togglePlay(force) { const on = force == null ? !S.play : force; clearInterval(S.play); S.play = null; const b = $('stPlay');
    if (on) { const step = () => { go(S.i + 1); const p = ST[S.k].pts[S.i]; if (S.k !== 'afrika') say(`${p.t}. ${p.y ? p.y + '-yil. ' : ''}${p.d}`) }; step(); S.play = setInterval(step, S.k === 'afrika' ? 3500 : 11000) }
    if (b) b.textContent = on ? '⏸ To\'xtat' : '▶ Ijro' }

  function on(k, o = {}) { if (!ST[k]) return; if (!window.nafisOrbit) return; const O = OO(); if (!O || !O.on) window.nafisOrbit.open({ story: k }); css();
    setTimeout(() => { if (!api()) return; off(true); S.k = k; S.i = -1; night(true); build(k); OO().noAuto = true; const st = ST[k];
      if (!$('stL')) { const l = document.createElement('div'); l.id = 'stL'; $('nfO').appendChild(l); l.addEventListener('click', e => { const m = e.target.closest('[data-si]'); if (m) go(+m.dataset.si, true) }) }
      const inf = $('oInfo'); if (inf) inf.hidden = true; const mn = $('stMenu'); if (mn) mn.remove();
      panel(); const c = st.pts.reduce((a, p) => [a[0] + p.ll[0] / st.pts.length, a[1] + p.ll[1] / st.pts.length], [0, 0]); api().flyTo(c[0], c[1], st.dist + .25);
      cancelAnimationFrame(S.raf); S.raf = requestAnimationFrame(tick); if (o.play) setTimeout(() => togglePlay(true), 1600) }, O && O.on ? 0 : 450) }

  function off(keepUI) { togglePlay(false); cancelAnimationFrame(S.raf); clear(); night(false); S.k = null; S.i = -1; const O2 = OO(); if (O2) O2.noAuto = false; if (!keepUI) { const p = $('stP'); if (p) p.hidden = true } }

  function menu() { css(); const O = OO(); if (!O || !O.on) { window.nafisOrbit.open(); setTimeout(menu, 450); return } let m = $('stMenu'); if (m) m.remove(); m = document.createElement('div'); m.id = 'stMenu';
    m.innerHTML = `<div class="in"><h3>📜 HIKOYALAR · XARITADA</h3><p>Tungi Yer ustida voqealar o'z joyida: tanlang, Jarvis uchib borib hikoya qiladi.</p>${Object.entries(ST).map(([k, s]) => `<button class="c" data-k="${k}"><i>${s.ic}</i><span><b>${E(s.t)}</b><small>${E(s.s)}</small></span></button>`).join('')}<button class="c" data-k="" style="justify-content:center;margin:4px 0 0">Yopish</button></div>`;
    $('nfO').appendChild(m); m.onclick = e => { const b = e.target.closest('[data-k]'); if (e.target === m || (b && !b.dataset.k)) { m.remove(); return } if (b) on(b.dataset.k) } }

  window.nafisStory = { menu, on, off, stories: ST };

  /* ---------- Jarvis vositasi ---------- */
  const tool = { name: 'orbit_hikoya', description: "Orbital 3D globusda xaritaga bog'langan hikoyani ochadi va ijro etadi: sira — Payg'ambarimiz ﷺ hayot yo'li (22 voqea, Fil yilidan vafotigacha), yurt — Qur'onda zikr qilingan payg'ambarlar yurtlari, muqaddas — Makka, Madina, Najaf, Karbalo, Al-Aqso yo'li, afrika — Afrika 54 davlati bayroq va poytaxti. Foydalanuvchi «Payg'ambarimiz hayot yo'lini ko'rsat», «Afrika davlatlarini ko'rsat», «muqaddas joylar» desa chaqir.",
    inputSchema: { type: 'object', properties: { story: { type: 'string', enum: ['sira', 'yurt', 'muqaddas', 'afrika'] }, play: { type: 'boolean' } }, required: ['story'] },
    execute: async a => { on(a.story, { play: a.play !== false }); const st = ST[a.story]; return st ? { ok: true, ochildi: st.t, nuqtalar: st.pts.length } : { ok: false } } };
  try { if (typeof TOOLS !== 'undefined' && !TOOLS.some(t => t.name === tool.name)) TOOLS.push(tool); const _lt = localTools; localTools = function () { const t = _lt.apply(this, arguments); return t.some(x => x && x.name === tool.name) ? t : t.concat([tool]) } } catch (e) { }
})();
