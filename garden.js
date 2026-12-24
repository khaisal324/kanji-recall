// Perjalanan Menuju N4 (gabungan penguasaan Kanji + Kotoba + Bunpou) & saran langkah selanjutnya
const VOCAB_DAY_COUNTS={1:54,2:55,3:55,4:70,5:75,6:60,7:50,8:50,9:65,10:50,11:45,12:85,13:75,14:60,15:70,16:50,18:55,20:70,21:55,22:70,23:70,24:70,25:60,26:75,27:80,28:66,29:50};
const VOCAB_TOTAL_COUNT=1690;
const BUNPOU_BAB_COUNTS={1:20,2:20,3:20,4:20,5:20,6:20,7:20,8:20,9:20,10:20,11:20,12:20,13:20,14:20,15:20,16:20,17:20,18:20,19:20,20:20,21:20,22:20,23:20,24:20,25:20};
const BUNPOU_TOTAL_COUNT=500;

function computeN4Progress(){
  const latest=(stats&&stats.latest)||{};
  const kanjiTotal=DATA.length||1;
  let kanjiMastered=0;
  const kDays={};
  for(const q of DATA){
    let d=q.day;
    kDays[d]??={total:0,mastered:0,tried:0};
    kDays[d].total++;
    let v=latest[entryKey(q)];
    if(v!==undefined)kDays[d].tried++;
    if(v===true){kDays[d].mastered++;kanjiMastered++}
  }
  const vDays={};
  for(const [d,cnt] of Object.entries(VOCAB_DAY_COUNTS))vDays[Number(d)]={total:cnt,mastered:0,tried:0};
  let vocabMastered=0;
  const bBabs={};
  for(const [b,cnt] of Object.entries(BUNPOU_BAB_COUNTS))bBabs[Number(b)]={total:cnt,mastered:0,tried:0};
  let bunpouMastered=0;
  for(const [k,v] of Object.entries(latest)){
    if(k.startsWith('vocab:')){
      let d=Number(k.split(':')[1]);
      if(vDays[d]){vDays[d].tried++;if(v===true){vDays[d].mastered++;vocabMastered++}}
      else if(v===true)vocabMastered++;
    }else if(k.startsWith('bunpou:')){
      let b=Number(k.split(':')[1]);
      if(bBabs[b]){bBabs[b].tried++;if(v===true){bBabs[b].mastered++;bunpouMastered++}}
      else if(v===true)bunpouMastered++;
    }
  }
  const kanjiPct=Math.min(100,(kanjiMastered/kanjiTotal)*100);
  const vocabPct=Math.min(100,(vocabMastered/VOCAB_TOTAL_COUNT)*100);
  const bunpouPct=Math.min(100,(bunpouMastered/BUNPOU_TOTAL_COUNT)*100);
  const totalPct=(kanjiPct+vocabPct+bunpouPct)/3;
  return {kanjiMastered,kanjiTotal,kanjiPct,vocabMastered,vocabTotal:VOCAB_TOTAL_COUNT,vocabPct,bunpouMastered,bunpouTotal:BUNPOU_TOTAL_COUNT,bunpouPct,totalPct,kDays,vDays,bBabs};
}

function pickNextStep(p){
  const kList=Object.entries(p.kDays).map(([d,x])=>({day:Number(d),...x,pct:x.total?x.mastered/x.total*100:0})).sort((a,b)=>a.day-b.day);
  const vList=Object.entries(p.vDays).map(([d,x])=>({day:Number(d),...x,pct:x.total?x.mastered/x.total*100:0})).sort((a,b)=>a.day-b.day);
  const bList=Object.entries(p.bBabs).map(([d,x])=>({bab:Number(d),...x,pct:x.total?x.mastered/x.total*100:0})).sort((a,b)=>a.bab-b.bab);
  if(p.kanjiMastered===0&&p.vocabMastered===0&&p.bunpouMastered===0){
    return {title:'Mulai dari Kanji Day 01',desc:'Langkah pertama paling ringan: selesaikan Kanji Day 01 agar kura-kuramu mulai berjalan menuju N4.',cta:'Mulai Kanji Day 01 ↗',action:()=>window.openKanjiSetup?.(1)};
  }
  if(p.kanjiPct>=100&&p.vocabPct>=100&&p.bunpouPct>=100){
    return {title:'Selamat! Target N4 100% tercapai 🎉',desc:'Semua Kanji, Kotoba, dan Bunpou sudah dikuasai. Pertahankan ingatanmu lewat latihan rutin atau PvP.',cta:'Buka Latihan Kanji ↗',action:()=>window.openKanjiSetup?.()};
  }
  // 1. Jika ada materi yang sedang berjalan (<80%), selesaikan dulu
  const kInProg=kList.find(x=>x.tried>0&&x.pct<80);
  if(kInProg&&p.kanjiPct<=Math.min(p.vocabPct,p.bunpouPct)+15){
    return {title:`Tuntaskan Kanji Day ${String(kInProg.day).padStart(2,'0')} (${Math.round(kInProg.pct)}%)`,desc:`Baru ${kInProg.mastered} dari ${kInProg.total} kata yang dikuasai di Day ${kInProg.day}. Ulangi sekali lagi supaya tembus 80%+!`,cta:`Latihan Kanji Day ${String(kInProg.day).padStart(2,'0')} ↗`,action:()=>window.openKanjiSetup?.(kInProg.day)};
  }
  const bInProg=bList.find(x=>x.tried>0&&x.pct<80);
  if(bInProg&&p.bunpouPct<=p.kanjiPct+10){
    return {title:`Tuntaskan Bunpou Bab ${String(bInProg.bab).padStart(2,'0')} (${Math.round(bInProg.pct)}%)`,desc:`Baru ${bInProg.mastered} dari ${bInProg.total} pola dikuasai di Bab ${bInProg.bab}. Mantapkan pola kalimatmu sekarang!`,cta:`Latihan Bunpou Bab ${String(bInProg.bab).padStart(2,'0')} ↗`,action:()=>window.openBunpouBab?.(bInProg.bab)};
  }
  const vInProg=vList.find(x=>x.tried>0&&x.pct<80);
  if(vInProg&&p.vocabPct<=p.kanjiPct+10){
    return {title:`Tuntaskan Kotoba Day ${String(vInProg.day).padStart(2,'0')} (${Math.round(vInProg.pct)}%)`,desc:`Baru ${vInProg.mastered} dari ${vInProg.total} kosakata dikuasai di Day ${vInProg.day}. Lanjutkan agar progres N4 makin cepat!`,cta:`Latihan Kotoba Day ${String(vInProg.day).padStart(2,'0')} ↗`,action:()=>window.openVocabularyDay?.(vInProg.day)};
  }
  // 2. Pilih pilar dengan persentase terendah agar seimbang
  let pillars=[
    {key:'kanji',pct:p.kanjiPct},
    {key:'vocab',pct:p.vocabPct},
    {key:'bunpou',pct:p.bunpouPct}
  ].sort((a,b)=>a.pct-b.pct);
  for(let pl of pillars){
    if(pl.key==='kanji'){
      const nextK=kList.find(x=>x.pct<100);
      if(nextK)return {title:nextK.tried>0?`Sempurnakan Kanji Day ${String(nextK.day).padStart(2,'0')} (${Math.round(nextK.pct)}%)`:`Lanjut ke Kanji Day ${String(nextK.day).padStart(2,'0')}`,desc:`Penguasaan Kanji saat ini ${Math.round(p.kanjiPct)}%. Selesaikan Day ${nextK.day} (${nextK.total} kata) untuk dorong progres N4.`,cta:`Mulai Kanji Day ${String(nextK.day).padStart(2,'0')} ↗`,action:()=>window.openKanjiSetup?.(nextK.day)};
    }else if(pl.key==='bunpou'){
      const nextB=bList.find(x=>x.pct<100);
      if(nextB)return {title:nextB.tried>0?`Sempurnakan Bunpou Bab ${String(nextB.bab).padStart(2,'0')} (${Math.round(nextB.pct)}%)`:`Mulai Bunpou Bab ${String(nextB.bab).padStart(2,'0')}`,desc:`Penguasaan Bunpou saat ini ${Math.round(p.bunpouPct)}%. Latih ${nextB.total} pola kalimat Bab ${nextB.bab} menuju N4!`,cta:`Mulai Bunpou Bab ${String(nextB.bab).padStart(2,'0')} ↗`,action:()=>window.openBunpouBab?.(nextB.bab)};
    }else{
      const nextV=vList.find(x=>x.pct<100);
      if(nextV)return {title:nextV.tried>0?`Sempurnakan Kotoba Day ${String(nextV.day).padStart(2,'0')} (${Math.round(nextV.pct)}%)`:`Lanjut ke Kotoba Day ${String(nextV.day).padStart(2,'0')}`,desc:`Penguasaan Kotoba saat ini ${Math.round(p.vocabPct)}%. Seimbangkan dengan Kotoba Day ${nextV.day} (${nextV.total} kata) menuju finish N4!`,cta:`Mulai Kotoba Day ${String(nextV.day).padStart(2,'0')} ↗`,action:()=>window.openVocabularyDay?.(nextV.day)};
    }
  }
  return {title:'Lanjutkan Latihan Kanji',desc:'Pilih hari favoritmu dan jaga ritme belajar harianmu.',cta:'Buka Latihan Kanji ↗',action:()=>window.openKanjiSetup?.()};
}

function updateGarden(){
  const card=document.querySelector('#n4JourneyCard');
  if(!card)return;
  const p=computeN4Progress();
  const pctNum=Math.round(p.totalPct);
  const clamped=Math.max(0,Math.min(100,p.totalPct));
  const elPct=document.querySelector('#n4Percent');if(elPct)elPct.textContent=pctNum+'%';
  const elFill=document.querySelector('#n4Fill');if(elFill)elFill.style.width=clamped.toFixed(1)+'%';
  const elTurtle=document.querySelector('#n4Turtle');if(elTurtle)elTurtle.style.left=`clamp(18px, ${clamped.toFixed(1)}%, calc(100% - 18px))`;
  const elFinish=document.querySelector('#n4Finish');if(elFinish)elFinish.classList.toggle('reached',p.kanjiPct>=100&&p.vocabPct>=100&&p.bunpouPct>=100);
  const elSub=document.querySelector('#n4Subtitle');
  if(elSub){
    elSub.textContent=(p.kanjiPct>=100&&p.vocabPct>=100&&p.bunpouPct>=100)
      ?'Kura-kura sudah mencapai garis finish N4! Semua Kanji, Kotoba & Bunpou dikuasai 100%.'
      :`Kura-kura sudah berjalan ${pctNum}% menuju garis finish N4. Capai 100% Kanji, Kotoba & Bunpou untuk menyelesaikannya.`;
  }
  const kPctEl=document.querySelector('#n4KanjiPct');if(kPctEl)kPctEl.textContent=Math.round(p.kanjiPct)+'%';
  const kBarEl=document.querySelector('#n4KanjiBar');if(kBarEl)kBarEl.style.width=p.kanjiPct.toFixed(1)+'%';
  const kMetaEl=document.querySelector('#n4KanjiMeta');if(kMetaEl)kMetaEl.textContent=`${p.kanjiMastered} / ${p.kanjiTotal}`;
  const vPctEl=document.querySelector('#n4VocabPct');if(vPctEl)vPctEl.textContent=Math.round(p.vocabPct)+'%';
  const vBarEl=document.querySelector('#n4VocabBar');if(vBarEl)vBarEl.style.width=p.vocabPct.toFixed(1)+'%';
  const vMetaEl=document.querySelector('#n4VocabMeta');if(vMetaEl)vMetaEl.textContent=`${p.vocabMastered} / ${p.vocabTotal.toLocaleString('id-ID')}`;
  const bPctEl=document.querySelector('#n4BunpouPct');if(bPctEl)bPctEl.textContent=Math.round(p.bunpouPct)+'%';
  const bBarEl=document.querySelector('#n4BunpouBar');if(bBarEl)bBarEl.style.width=p.bunpouPct.toFixed(1)+'%';
  const bMetaEl=document.querySelector('#n4BunpouMeta');if(bMetaEl)bMetaEl.textContent=`${p.bunpouMastered} / ${p.bunpouTotal}`;

  const rec=pickNextStep(p);
  const tEl=document.querySelector('#n4NextTitle');if(tEl)tEl.textContent=rec.title;
  const dEl=document.querySelector('#n4NextDesc');if(dEl)dEl.textContent=rec.desc;
  const bEl=document.querySelector('#n4NextBtn');if(bEl){bEl.textContent=rec.cta;bEl.onclick=rec.action}
}
updateGarden();
const themeButton=document.querySelector('#themeToggle');
function syncMobilePrefs(){
  let dark=document.documentElement.dataset.theme==='dark';
  let tState=document.querySelector('#mobileMoreThemeState');
  let tBtn=document.querySelector('#mobileMoreTheme');
  if(tState)tState.textContent=dark?'Gelap':'Terang';
  if(tBtn)tBtn.classList.toggle('is-on',dark);
  let light=document.body.classList.contains('no-anim');
  let aState=document.querySelector('#mobileMoreAnimState');
  let aBtn=document.querySelector('#mobileMoreAnim');
  if(aState)aState.textContent=light?'Aktif':'Mati';
  if(aBtn)aBtn.classList.toggle('is-on',light);
}
function setTheme(dark){document.documentElement.dataset.theme=dark?'dark':'light';themeButton.setAttribute('aria-pressed',String(dark));themeButton.setAttribute('aria-label',dark?'Aktifkan tema terang':'Aktifkan tema gelap');themeButton.innerHTML=dark?'☀ <span>Terang</span>':'☾ <span>Gelap</span>';try{localStorage.setItem('kanji_theme',dark?'dark':'light')}catch(e){}syncMobilePrefs()}
let initialTheme='light';try{initialTheme=localStorage.getItem('kanji_theme')||'light'}catch(e){}setTheme(initialTheme==='dark');themeButton.onclick=()=>setTheme(document.documentElement.dataset.theme!=='dark');
(document.querySelector('#quickStart')||{set onclick(v){}}).onclick=()=>{const count=selectedPool().length;if(!count){if(window.showToast)showToast('Pilih setidaknya satu hari atau kategori terlebih dahulu.','warn');else alert('Pilih setidaknya satu hari atau kategori terlebih dahulu.');return}const start=document.querySelector('#start');if(!start||start.disabled)return;let limit=$('#limit');if(!limit)return;limit.value=Math.min(5,count);start.click()};

// Satu tombol "Ringan" mengatur animasi sekaligus mode hemat.
const motionButton=document.querySelector('#animToggle');
const motionQuery=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
function lightState(){try{return localStorage.getItem('kanji_light')==='1'}catch(e){return false}}
function applyLight(on,persist=true){
  let active=on||motionQuery.matches;
  document.documentElement.classList.toggle('reduce-motion',on);
  document.body.classList.toggle('no-anim',active);
  if(motionButton){motionButton.setAttribute('aria-pressed',String(active));motionButton.classList.toggle('active',active);motionButton.setAttribute('aria-label',active?'Mode ringan aktif: animasi dan kura-kura dimatikan. Klik untuk menyalakan kembali.':'Aktifkan mode ringan: matikan animasi dan kura-kura.');motionButton.innerHTML=active?'⚡ <span>Ringan aktif</span>':'⚡ <span>Mode ringan</span>'}
  if(persist){try{localStorage.setItem('kanji_light',on?'1':'0');localStorage.setItem('kanji_reduce_motion',String(on));localStorage.setItem('kanji_no_anim',active?'1':'0')}catch(e){}}
  let view=document.querySelector('#turtleView');if(view)view.style.display=active?'none':'';
  syncMobilePrefs();
}
applyLight(lightState());
if(motionButton)motionButton.onclick=()=>applyLight(!lightState());
if(motionQuery.addEventListener)motionQuery.addEventListener('change',()=>applyLight(lightState(),false));

let _heroStart=document.querySelector('#heroStart');
if(_heroStart)_heroStart.onclick=()=>window.openKanjiSetup?.();
let _navKanji=document.querySelector('#navKanji');
if(_navKanji)_navKanji.onclick=()=>window.openKanjiSetup?.();
let _mobileKanji=document.querySelector('#mobileKanji');
if(_mobileKanji)_mobileKanji.onclick=()=>window.openKanjiSetup?.();
let _kanjiBack=document.querySelector('#kanjiBack');
if(_kanjiBack)_kanjiBack.onclick=()=>{show('setup');activateNav('home')};
document.querySelector('#mobileHome').onclick=()=>document.querySelector('#navHome').click();

// Panel "Renshuu!" (3 pilihan mengambang: Kotoba · Kanji · Bunpou) & Panel "Lainnya"
(function initMobilePopups(){
  const rBtn=document.querySelector('#mobileRenshuu');
  const rMenu=document.querySelector('#renshuuMenu');
  const rBack=document.querySelector('#renshuuBackdrop');
  const mBtn=document.querySelector('#mobileMore');
  const sheet=document.querySelector('#mobileMoreSheet');
  const backdrop=document.querySelector('#mobileMoreBackdrop');
  const closeBtn=document.querySelector('#mobileMoreClose');

  function setRenshuu(open){
    if(!rMenu||!rBack||!rBtn)return;
    if(open)setMore(false);
    rMenu.classList.toggle('hidden',!open);
    rBack.classList.toggle('hidden',!open);
    rBtn.setAttribute('aria-expanded',String(open));
  }
  function setMore(open){
    if(!sheet||!backdrop||!mBtn)return;
    if(open&&rMenu&&!rMenu.classList.contains('hidden'))setRenshuu(false);
    sheet.classList.toggle('hidden',!open);
    backdrop.classList.toggle('hidden',!open);
    mBtn.setAttribute('aria-expanded',String(open));
    if(open)syncMobilePrefs();
  }
  if(rBtn)rBtn.onclick=()=>setRenshuu(rMenu.classList.contains('hidden'));
  if(rBack)rBack.onclick=()=>setRenshuu(false);
  ['#mobileVocab','#mobileKanji','#mobileBunpou'].forEach(sel=>{
    let el=document.querySelector(sel);
    if(el)el.addEventListener('click',()=>setRenshuu(false));
  });

  if(mBtn)mBtn.onclick=()=>setMore(sheet.classList.contains('hidden'));
  if(closeBtn)closeBtn.onclick=()=>setMore(false);
  if(backdrop)backdrop.onclick=()=>setMore(false);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){setRenshuu(false);setMore(false)}});
  ['#mobileLibrary','#mobileStudy','#mobileListening'].forEach(sel=>{
    let el=document.querySelector(sel);
    if(el)el.addEventListener('click',()=>setMore(false));
  });
  let examBtn=document.querySelector('#mobileExam');
  if(examBtn)examBtn.onclick=()=>{setMore(false);if(window.examOpen)window.examOpen();else document.querySelector('#homeExam')?.click()};
  let mAnim=document.querySelector('#mobileMoreAnim');
  if(mAnim)mAnim.onclick=()=>motionButton?.click();
  let mTheme=document.querySelector('#mobileMoreTheme');
  if(mTheme)mTheme.onclick=()=>themeButton?.click();
  syncMobilePrefs();
})();


