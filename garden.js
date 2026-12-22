// Perjalanan Menuju N4 (gabungan penguasaan Kanji + Kotoba) & saran langkah selanjutnya
const VOCAB_DAY_COUNTS={1:54,2:55,3:55,4:70,5:75,6:60,7:50,8:50,9:65,10:50,11:45,12:85,13:75,14:60,15:70,16:50,18:55,20:70,21:55,22:70,23:70,24:70,25:60,26:75,27:80,28:66,29:50};
const VOCAB_TOTAL_COUNT=1690;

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
  for(const [k,v] of Object.entries(latest)){
    if(!k.startsWith('vocab:'))continue;
    let parts=k.split(':');
    let d=Number(parts[1]);
    if(vDays[d]){
      vDays[d].tried++;
      if(v===true){vDays[d].mastered++;vocabMastered++}
    }else if(v===true)vocabMastered++;
  }
  const kanjiPct=Math.min(100,(kanjiMastered/kanjiTotal)*100);
  const vocabPct=Math.min(100,(vocabMastered/VOCAB_TOTAL_COUNT)*100);
  const totalPct=(kanjiPct+vocabPct)/2;
  return {kanjiMastered,kanjiTotal,kanjiPct,vocabMastered,vocabTotal:VOCAB_TOTAL_COUNT,vocabPct,totalPct,kDays,vDays};
}

function pickNextStep(p){
  const kList=Object.entries(p.kDays).map(([d,x])=>({day:Number(d),...x,pct:x.total?x.mastered/x.total*100:0})).sort((a,b)=>a.day-b.day);
  const vList=Object.entries(p.vDays).map(([d,x])=>({day:Number(d),...x,pct:x.total?x.mastered/x.total*100:0})).sort((a,b)=>a.day-b.day);
  if(p.kanjiMastered===0&&p.vocabMastered===0){
    return {title:'Mulai dari Kanji Day 01',desc:'Langkah pertama paling ringan: selesaikan Kanji Day 01 agar kura-kuramu mulai berjalan menuju N4.',cta:'Mulai Kanji Day 01 ↗',action:()=>window.openKanjiSetup?.(1)};
  }
  if(p.kanjiPct>=100&&p.vocabPct>=100){
    return {title:'Selamat! Target N4 100% tercapai 🎉',desc:'Semua Kanji dan Kotoba sudah dikuasai. Pertahankan ingatanmu lewat latihan acak atau cek papan peringkat.',cta:'Buka Latihan Kanji ↗',action:()=>window.openKanjiSetup?.()};
  }
  // 1. Jika ada Day Kanji yang sedang berjalan (pernah dicoba tapi < 80%)
  const kInProg=kList.find(x=>x.tried>0&&x.pct<80);
  if(kInProg&&p.kanjiPct<=p.vocabPct+15){
    return {title:`Tuntaskan Kanji Day ${String(kInProg.day).padStart(2,'0')} (${Math.round(kInProg.pct)}%)`,desc:`Baru ${kInProg.mastered} dari ${kInProg.total} kata yang dikuasai di Day ${kInProg.day}. Ulangi sekali lagi supaya tembus 80%+!`,cta:`Latihan Kanji Day ${String(kInProg.day).padStart(2,'0')} ↗`,action:()=>window.openKanjiSetup?.(kInProg.day)};
  }
  // 2. Jika ada Day Kotoba yang sedang berjalan (pernah dicoba tapi < 80%)
  const vInProg=vList.find(x=>x.tried>0&&x.pct<80);
  if(vInProg&&p.vocabPct<p.kanjiPct+10){
    return {title:`Tuntaskan Kotoba Day ${String(vInProg.day).padStart(2,'0')} (${Math.round(vInProg.pct)}%)`,desc:`Baru ${vInProg.mastered} dari ${vInProg.total} kosakata yang dikuasai di Day ${vInProg.day}. Lanjutkan agar progres N4 makin cepat!`,cta:`Latihan Kotoba Day ${String(vInProg.day).padStart(2,'0')} ↗`,action:()=>window.openVocabularyDay?.(vInProg.day)};
  }
  // 3. Seimbangkan antara Kanji dan Kotoba: pilih yang persentasenya lebih rendah
  if(p.kanjiPct<=p.vocabPct){
    const nextK=kList.find(x=>x.pct<100);
    if(nextK){
      const label=nextK.tried>0?`Sempurnakan Kanji Day ${String(nextK.day).padStart(2,'0')} (${Math.round(nextK.pct)}%)`:`Lanjut ke Kanji Day ${String(nextK.day).padStart(2,'0')}`;
      return {title:label,desc:`Penguasaan Kanji saat ini ${Math.round(p.kanjiPct)}%. Selesaikan Day ${nextK.day} (${nextK.total} kata) untuk dorong progres N4.`,cta:`Mulai Kanji Day ${String(nextK.day).padStart(2,'0')} ↗`,action:()=>window.openKanjiSetup?.(nextK.day)};
    }
  }
  const nextV=vList.find(x=>x.pct<100);
  if(nextV){
    const label=nextV.tried>0?`Sempurnakan Kotoba Day ${String(nextV.day).padStart(2,'0')} (${Math.round(nextV.pct)}%)`:`Lanjut ke Kotoba Day ${String(nextV.day).padStart(2,'0')}`;
    return {title:label,desc:`Penguasaan Kotoba saat ini ${Math.round(p.vocabPct)}%. Seimbangkan dengan Kotoba Day ${nextV.day} (${nextV.total} kata) menuju finish N4!`,cta:`Mulai Kotoba Day ${String(nextV.day).padStart(2,'0')} ↗`,action:()=>window.openVocabularyDay?.(nextV.day)};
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
  const elFinish=document.querySelector('#n4Finish');if(elFinish)elFinish.classList.toggle('reached',p.kanjiPct>=100&&p.vocabPct>=100);
  const elSub=document.querySelector('#n4Subtitle');
  if(elSub){
    elSub.textContent=(p.kanjiPct>=100&&p.vocabPct>=100)
      ?'Kura-kura sudah mencapai garis finish N4! Semua Kanji & Kotoba dikuasai 100%.'
      :`Kura-kura sudah berjalan ${pctNum}% menuju garis finish N4. Capai 100% Kanji & Kotoba untuk menyelesaikannya.`;
  }
  const kPctEl=document.querySelector('#n4KanjiPct');if(kPctEl)kPctEl.textContent=Math.round(p.kanjiPct)+'%';
  const kBarEl=document.querySelector('#n4KanjiBar');if(kBarEl)kBarEl.style.width=p.kanjiPct.toFixed(1)+'%';
  const kMetaEl=document.querySelector('#n4KanjiMeta');if(kMetaEl)kMetaEl.textContent=`${p.kanjiMastered} / ${p.kanjiTotal} dikuasai`;
  const vPctEl=document.querySelector('#n4VocabPct');if(vPctEl)vPctEl.textContent=Math.round(p.vocabPct)+'%';
  const vBarEl=document.querySelector('#n4VocabBar');if(vBarEl)vBarEl.style.width=p.vocabPct.toFixed(1)+'%';
  const vMetaEl=document.querySelector('#n4VocabMeta');if(vMetaEl)vMetaEl.textContent=`${p.vocabMastered} / ${p.vocabTotal.toLocaleString('id-ID')} dikuasai`;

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
(document.querySelector('#quickStart')||{set onclick(v){}}).onclick=()=>{const count=selectedPool().length;if(!count){alert('Pilih setidaknya satu hari atau kategori terlebih dahulu.');return}const start=document.querySelector('#start');if(!start||start.disabled)return;let limit=$('#limit');if(!limit)return;limit.value=Math.min(5,count);start.click()};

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

// Panel "Lainnya" untuk navigasi bawah mobile
(function initMobileMoreSheet(){
  const btn=document.querySelector('#mobileMore');
  const sheet=document.querySelector('#mobileMoreSheet');
  const backdrop=document.querySelector('#mobileMoreBackdrop');
  const closeBtn=document.querySelector('#mobileMoreClose');
  if(!btn||!sheet||!backdrop)return;
  function setOpen(open){
    sheet.classList.toggle('hidden',!open);
    backdrop.classList.toggle('hidden',!open);
    btn.setAttribute('aria-expanded',String(open));
    if(open)syncMobilePrefs();
  }
  btn.onclick=()=>setOpen(sheet.classList.contains('hidden'));
  if(closeBtn)closeBtn.onclick=()=>setOpen(false);
  backdrop.onclick=()=>setOpen(false);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!sheet.classList.contains('hidden'))setOpen(false)});
  ['#mobileLibrary','#mobileStudy','#mobilePvp','#mobileListening'].forEach(sel=>{
    let el=document.querySelector(sel);
    if(el)el.addEventListener('click',()=>setOpen(false));
  });
  let examBtn=document.querySelector('#mobileExam');
  if(examBtn)examBtn.onclick=()=>{setOpen(false);if(window.examOpen)window.examOpen();else document.querySelector('#homeExam')?.click()};
  let mAnim=document.querySelector('#mobileMoreAnim');
  if(mAnim)mAnim.onclick=()=>motionButton?.click();
  let mTheme=document.querySelector('#mobileMoreTheme');
  if(mTheme)mTheme.onclick=()=>themeButton?.click();
  syncMobilePrefs();
})();


