// Mode Bunpou (Pola Kalimat Minna no Nihongo 1, Bab 1-25) — selaras dengan Kanji & Kotoba.
let bSelected=1,bMood='serious',bSessionMode='quiz',bDial=null,bQueue=[],bIndex=0,bAnswers=[],bClock=null,bEnd=0,bTime=0,bAnswered=false,bStartedAt=0,bFinishing=false,bNextTimer=null;
let bTimeMode='total',bTotalVal=300,bTotalDeadline=null,bTotalInterval=null,bEndedByTotal=false,bEndedEarly=false,bAutoCheck=null;
window.bunpouActive=false;
const bbox=document.querySelector('#bunpou');let bunpouLoading=null;

function bLoadData(){
  if(window.BUNPOU_DATA)return Promise.resolve();
  if(bunpouLoading)return bunpouLoading;
  bunpouLoading=new Promise((ok,bad)=>{
    let sc=document.createElement('script');
    sc.src='bunpou-data.js?v=61';
    sc.onload=()=>ok();
    sc.onerror=()=>{bunpouLoading=null;bad(new Error('Data bunpou gagal dimuat. Periksa koneksi.'))};
    document.head.append(sc);
  });
  return bunpouLoading;
}
function bNav(mode){try{activateNav(mode)}catch(e){}}
const bKey=q=>'bunpou:'+q.bab+':'+q.no;
const bEsc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function bPool(){return (window.BUNPOU_DATA||[]).filter(q=>q.bab===bSelected)}

// Normalisasi romaji/kana ketat sesuai keyboard IME Jepang:
// wo->を, ha->は, he->へ, wa->わ, o->お, e->え, ou->おう, oo->おお (TIDAK disamakan).
// Spasi, huruf kapital, dan tanda baca (? 。 、 「 」 …) diabaikan.
const bKanaMap=Object.assign({},typeof kanaMap!=='undefined'?kanaMap:{},{
  fa:'ふぁ',fi:'ふぃ',fe:'ふぇ',fo:'ふぉ',ti:'ち',tu:'つ',si:'し',hu:'ふ',
  va:'ゔぁ',vi:'ゔぃ',vu:'ゔ',ve:'ゔぇ',vo:'ゔぉ',
  la:'ぁ',li:'ぃ',lu:'ぅ',le:'ぇ',lo:'ぉ',xa:'ぁ',xi:'ぃ',xu:'ぅ',xe:'ぇ',xo:'ぉ',
  lya:'ゃ',lyu:'ゅ',lyo:'ょ',xya:'ゃ',xyu:'ゅ',xyo:'ょ',ltu:'っ',xtu:'っ',ltsu:'っ',
  che:'ちぇ',she:'しぇ',je:'じぇ',dyu:'ぢゅ',tye:'ちぇ',dhi:'でぃ',thi:'てぃ',wi:'うぃ',we:'うぇ'
});
function bNorm(raw,keepDash=true){
  let s=String(raw||'').normalize('NFKC').toLowerCase()
    .replace(/[\s　?？!！。、.,・「」『』()（）"“”'’…~〜]/g,'')
    .replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
  let out='';
  for(let i=0;i<s.length;){
    let c=s[i];
    if(c==='-'||c==='ー'){out+=keepDash?'ー':'';i++;continue}
    if(!/[a-z]/.test(c)){out+=c;i++;continue}
    if(c==='n'&&(i===s.length-1||(!/[aiueoyn]/.test(s[i+1])))){out+='ん';i++;continue}
    if(c==='n'&&s[i+1]==='n'){out+='ん';i+=/[aiueoy]/.test(s[i+2]||'')?1:2;continue}
    if(c===s[i+1]&&/[bcdfghjklmpqrstvwxyz]/.test(c)){out+='っ';i++;continue}
    let matched=false;
    for(let len=4;len>=1;len--){
      let part=s.slice(i,i+len);
      if(bKanaMap[part]){out+=bKanaMap[part];i+=len;matched=true;break}
    }
    if(!matched){out+=c;i++}
  }
  return out;
}
function bExpandLongVowel(kana){
  // Hanya untuk bunyi panjang katakana (ー) agar misal コーヒー bisa diketik ko-hi- atau koohii
  const vMap={あ:'あ',か:'あ',さ:'あ',た:'あ',な:'あ',は:'あ',ま:'あ',や:'あ',ら:'あ',わ:'あ',が:'あ',ざ:'あ',だ:'あ',ば:'あ',ぱ:'あ',ゃ:'あ',ぁ:'あ',
    い:'い',き:'い',し:'い',ち:'い',に:'い',ひ:'い',み:'い',り:'い',ぎ:'い',じ:'い',ぢ:'い',び:'い',ぴ:'い',ぃ:'い',
    う:'う',く:'う',す:'う',つ:'う',ぬ:'う',ふ:'う',む:'う',ゆ:'う',る:'う',ぐ:'う',ず:'う',づ:'う',ぶ:'う',ぷ:'う',ゅ:'う',ぅ:'う',
    え:'え',け:'え',せ:'え',て:'え',ね:'え',へ:'え',め:'え',れ:'え',げ:'え',ぜ:'え',で:'え',べ:'え',ぺ:'え',ぇ:'え',
    お:'お',こ:'お',そ:'お',と:'お',の:'お',ほ:'お',も:'お',よ:'お',ろ:'お',を:'お',ご:'お',ぞ:'お',ど:'お',ぼ:'お',ぽ:'お',ょ:'お',ぉ:'お'};
  let out='';
  for(let i=0;i<kana.length;i++){
    if(kana[i]==='ー'&&out.length){out+=vMap[out[out.length-1]]||'ー'}
    else out+=kana[i];
  }
  return out;
}
function bMatches(typed,q){
  let t=bNorm(typed,true);
  if(!t)return false;
  let list=Array.isArray(q.answers)&&q.answers.length?q.answers:[q.answer];
  return list.some(ans=>{
    let target=bNorm(ans,true);
    if(t===target)return true;
    if(target.includes('ー')&&t===bExpandLongVowel(target))return true;
    return false;
  });
}

function bStop(skipAbandon){
  if(!skipAbandon&&window.bunpouActive&&!bFinishing&&window.cloudRecordAbandoned){
    window.cloudRecordAbandoned({
      mode:'bunpou',
      date:new Date().toISOString(),
      started_at:bStartedAt?new Date(bStartedAt).toISOString():null,
      duration_s:bStartedAt?Math.max(0,Math.round((Date.now()-bStartedAt)/1000)):null,
      days:[bSelected],
      categories:[],
      answered:bAnswers.length,
      total:bQueue.length
    });
  }
  clearInterval(bClock);bClock=null;
  clearTimeout(bNextTimer);bNextTimer=null;
  clearTimeout(bAutoCheck);bAutoCheck=null;
  clearInterval(bTotalInterval);bTotalInterval=null;
  bTotalDeadline=null;
  window.bunpouActive=false;
  document.querySelector('#accountOpen').disabled=false;
}

function openBunpou(presetBab){
  if(window.pvpActive){if(window.showToast)showToast('Selesaikan atau tinggalkan pertandingan terlebih dahulu.','warn');else alert('Selesaikan atau tinggalkan pertandingan terlebih dahulu.');return}
  if(!document.querySelector('#quiz').classList.contains('hidden')){if(!confirm('Akhiri sesi latihan kanji? Progres sesi tidak akan disimpan.'))return;stop()}
  if(window.vocabActive){if(!confirm('Akhiri sesi kosakata? Progres sesi ini tidak disimpan.'))return;if(typeof vStop==='function')vStop()}
  bStop();
  if(presetBab&&!isNaN(Number(presetBab)))bSelected=Number(presetBab);
  show('bunpou');bNav('bunpou');
  if(window.BUNPOU_DATA){bSetup();return}
  bbox.innerHTML='<div class="card"><p>Memuat materi bunpou…</p><p class="hint">500 pola kalimat Minna no Nihongo 1 (Bab 1–25, 20 frasa/bab) dimuat sekali saat dibutuhkan.</p></div>';
  bLoadData().then(()=>{if(!document.querySelector('#bDays'))bSetup()}).catch(e=>{
    bbox.innerHTML='<div class="card"><p class="pvp-error" id="bLoadErr"></p><button class="secondary" id="bRetry" type="button">Coba lagi</button></div>';
    document.querySelector('#bLoadErr').textContent=e.message;
    document.querySelector('#bRetry').onclick=()=>openBunpou(presetBab);
  });
}
window.openBunpou=openBunpou;
window.openBunpouBab=bab=>openBunpou(bab);

function bCalcCount(n){if(!n)return 0;return bMood==='casual'?Math.max(1,Math.ceil(n*0.5)):n}

function bSetup(){
  if(window.comboReset)window.comboReset();
  if(!window.BUNPOU_DATA){if(bunpouLoading)bunpouLoading.then(()=>bSetup());else openBunpou();return}
  let babs=window.BUNPOU_BABS||[];
  if(!babs.some(x=>x.bab===bSelected))bSelected=babs[0]?babs[0].bab:1;
  bStop();
  bbox.innerHTML=`<button class="back" id="bBack" type="button">← Kembali ke beranda</button>
    <div class="eyebrow"><span></span> LATIHAN BUNPOU · MINNA NO NIHONGO 1 <i>✦</i></div>
    <h1>Rangkai pola,<br><em>bicara lebih lancar.</em></h1>
    <p class="subtitle">Putar piringan untuk memilih bab, pilih mood latihan, lalu ketik frasa bahasa Jepangnya.</p>
    <div class="layout">
      <section class="card days-card">
        <div class="card-top">
          <div class="step">01</div>
          <div><h3>Pilih materi Bunpou</h3><p>Geser piringan kiri/kanan untuk memilih 1 bab (Bab 1–25).</p></div>
        </div>
        <div id="bDays"></div>
        <div class="days-footer">
          <div><span class="selection-dot"></span> <b id="bSelectedCount">Bab 01 dipilih</b> <span class="slash">/</span> <span id="bWordCount">0 frasa</span></div>
        </div>
        <div id="bTopic" class="vocab-master"></div>
        <div class="missing">ⓘ &nbsp; Ketik romaji/hiragana sesuai keyboard Jepang (partikel <b>wo</b>, <b>ha</b>, <b>he</b>, serta <b>ou</b> ≠ <b>oo</b> dibedakan). Spasi bebas.</div>
      </section>
      <section class="card settings">
        <div class="card-top">
          <div class="step">02</div>
          <div><h3>Atur sesi</h3><p>Pengaturan latihan selaras dengan mode Kanji &amp; Kotoba.</p></div>
        </div>
        <div class="mode-toggle" role="radiogroup" aria-label="Pilih jenis sesi bunpou">
          <button type="button" class="mode-opt ${bSessionMode!=='learn'?'active':''}" id="bModeQuiz" role="radio" aria-checked="${bSessionMode!=='learn'}" data-bmode="quiz"><b>Kuis</b><small>diuji, ada nilai</small></button>
          <button type="button" class="mode-opt ${bSessionMode==='learn'?'active':''}" id="bModeLearn" role="radio" aria-checked="${bSessionMode==='learn'}" data-bmode="learn"><b>Belajar</b><small>kartu, tanpa nilai</small></button>
        </div>
        <p class="mode-hint" id="bModeHint">${bSessionMode==='learn'?'Mode belajar: kenali pola kalimat lewat 4 pilihan tanpa timer dan tanpa nilai.':'Kuis: ketik frasa bahasa Jepang dan dapatkan nilai. Mode Belajar memakai materi yang sama, tanpa timer.'}</p>
        <div id="bQuizOnlySettings" class="${bSessionMode==='learn'?'hidden':''}">
        <label>Mood latihan <span id="bMoodBadge">100% SOAL</span></label>
        <div class="mood-toggle" role="radiogroup" aria-label="Pilih mood latihan">
          <button type="button" class="mood-opt ${bMood==='casual'?'active':''}" id="bMoodCasual" role="radio" aria-checked="${bMood==='casual'}" data-mood="casual"><b>☕ Santai</b><small>50% soal · pemanasan</small></button>
          <button type="button" class="mood-opt ${bMood==='serious'?'active':''}" id="bMoodSerious" role="radio" aria-checked="${bMood==='serious'}" data-mood="serious"><b>🔥 Serius</b><small>100% soal · nilai rapor</small></button>
        </div>
        <p class="hint" id="bLimitHint"></p>
        <label>Jenis waktu</label>
        <div class="time-seg" id="bTimeModeGroup" role="radiogroup" aria-label="Jenis waktu">
          <button type="button" class="time-opt ${bTimeMode==='total'?'active':''}" data-tm="total" role="radio" aria-checked="${bTimeMode==='total'}"><b>⏱ Total</b><small>1 sesi</small></button>
          <button type="button" class="time-opt ${bTimeMode==='question'?'active':''}" data-tm="question" role="radio" aria-checked="${bTimeMode==='question'}"><b>⚡ Per soal</b><small>cepat</small></button>
          <button type="button" class="time-opt ${bTimeMode==='none'?'active':''}" data-tm="none" role="radio" aria-checked="${bTimeMode==='none'}"><b>∞ Bebas</b><small>tanpa batas</small></button>
        </div>
        <div id="bTotalSettings" class="${bTimeMode==='total'?'':'hidden'}">
          <label>Waktu total <span>MENIT</span></label>
          <div class="dur-pills" id="bTotalTimerGroup" role="radiogroup" aria-label="Waktu total">
            ${[300,600,1800].map(sec=>`<button type="button" class="dur-pill ${bTotalVal===sec?'active':''}" data-val="${sec}" role="radio" aria-checked="${bTotalVal===sec}">${sec/60} menit</button>`).join('')}
          </div>
          <p class="hint">Waktu terus berjalan selama sesi. Soal yang belum terjawab saat waktu habis dihitung salah.</p>
        </div>
        <div id="bQuestionSettings" class="${bTimeMode==='question'?'':'hidden'}">
          <label>Waktu per soal <span>DETIK</span></label>
          <div class="dur-pills" id="bSecondsGroup" role="radiogroup" aria-label="Waktu per soal">
            ${[10,15,20,30,45,60].map(sec=>{let cur=bTime||20;return `<button type="button" class="dur-pill ${cur===sec?'active':''}" data-val="${sec}" role="radio" aria-checked="${cur===sec}">${sec} dtk</button>`}).join('')}
          </div>
          <p class="hint">Jika waktu habis, soal dinilai belum tepat.</p>
        </div>
        </div>
        <button class="primary" id="bStart" type="button">${bSessionMode==='learn'?'Mulai belajar':'Mulai latihan'} <span>↗</span></button>
        <div class="settings-foot">✦ &nbsp; Satu langkah kecil untuk kemajuan besar.</div>
      </section>
    </div>
    <footer>BUILT FOR YOUR JAPANESE JOURNEY <span>がんばって！</span></footer>`;

  document.querySelector('#bBack').onclick=()=>{show('setup');bNav('home')};
  function bSyncSessionMode(){
    let isL=bSessionMode==='learn';
    let mq=document.querySelector('#bModeQuiz'),ml=document.querySelector('#bModeLearn');
    if(mq){mq.classList.toggle('active',!isL);mq.setAttribute('aria-checked',String(!isL))}
    if(ml){ml.classList.toggle('active',isL);ml.setAttribute('aria-checked',String(isL))}
    let qs=document.querySelector('#bQuizOnlySettings');if(qs)qs.classList.toggle('hidden',isL);
    let mh=document.querySelector('#bModeHint');
    if(mh)mh.textContent=isL?'Mode belajar: kenali pola kalimat lewat 4 pilihan tanpa timer dan tanpa nilai.':'Kuis: ketik frasa bahasa Jepang dan dapatkan nilai. Mode Belajar memakai materi yang sama, tanpa timer.';
    let sb=document.querySelector('#bStart');
    if(sb)sb.innerHTML=(isL?'Mulai belajar':'Mulai latihan')+' <span>↗</span>';
  }
  document.querySelector('#bModeQuiz').onclick=()=>{bSessionMode='quiz';bSyncSessionMode()};
  document.querySelector('#bModeLearn').onclick=()=>{bSessionMode='learn';bSyncSessionMode()};
  document.querySelector('#bMoodCasual').onclick=()=>{bMood='casual';bUpdateMeta()};
  document.querySelector('#bMoodSerious').onclick=()=>{bMood='serious';bUpdateMeta()};
  document.querySelector('#bTimeModeGroup').onclick=e=>{
    let b=e.target.closest('[data-tm]');if(!b)return;
    bTimeMode=b.dataset.tm;
    document.querySelectorAll('#bTimeModeGroup button').forEach(x=>{let on=x===b;x.classList.toggle('active',on);x.setAttribute('aria-checked',String(on))});
    document.querySelector('#bTotalSettings').classList.toggle('hidden',bTimeMode!=='total');
    document.querySelector('#bQuestionSettings').classList.toggle('hidden',bTimeMode!=='question');
  };
  document.querySelector('#bTotalTimerGroup').onclick=e=>{
    let b=e.target.closest('[data-val]');if(!b)return;
    bTotalVal=+b.dataset.val||300;
    document.querySelectorAll('#bTotalTimerGroup button').forEach(x=>{let on=x===b;x.classList.toggle('active',on);x.setAttribute('aria-checked',String(on))});
  };
  document.querySelector('#bSecondsGroup').onclick=e=>{
    let b=e.target.closest('[data-val]');if(!b)return;
    bTime=+b.dataset.val||20;
    document.querySelectorAll('#bSecondsGroup button').forEach(x=>{let on=x===b;x.classList.toggle('active',on);x.setAttribute('aria-checked',String(on))});
  };
  document.querySelector('#bStart').onclick=()=>bSessionMode==='learn'?bStartLearn():bStart();

  let items=babs.map(m=>{
    let list=(window.BUNPOU_DATA||[]).filter(x=>x.bab===m.bab);
    let good=list.filter(q=>stats.latest[bKey(q)]===true).length;
    return {value:m.bab,title:'Bab '+String(m.bab).padStart(2,'0'),sub:list.length+' frasa · '+good+' ✓'};
  });
  bDial=window.mountDayWheel(document.querySelector('#bDays'),items,bSelected,val=>{
    bSelected=Number(val);
    bUpdateMeta();
  });
  bUpdateMeta();
}

function bUpdateMeta(){
  const pool=bPool(),n=pool.length,c=bCalcCount(n);
  const info=(window.BUNPOU_BABS||[]).find(x=>x.bab===bSelected);
  let sc=document.querySelector('#bSelectedCount');if(sc)sc.textContent='Bab '+String(bSelected).padStart(2,'0')+' dipilih';
  let wc=document.querySelector('#bWordCount');if(wc)wc.textContent=n+' frasa';
  let badge=document.querySelector('#bMoodBadge');if(badge)badge.textContent=(bMood==='casual'?'50% · ':'100% · ')+c+' SOAL';
  let hint=document.querySelector('#bLimitHint');
  if(hint)hint.textContent=bMood==='casual'
    ?`Mode Santai: ${c} dari ${n} soal (50%) untuk pemanasan & cicil materi. Tidak menggantikan nilai Serius di rapor.`
    :`Mode Serius: seluruh ${c} soal (100%) keluar & resmi masuk nilai rapor guru.`;
  let mc=document.querySelector('#bMoodCasual'),ms=document.querySelector('#bMoodSerious');
  if(mc){mc.classList.toggle('active',bMood==='casual');mc.setAttribute('aria-checked',String(bMood==='casual'))}
  if(ms){ms.classList.toggle('active',bMood==='serious');ms.setAttribute('aria-checked',String(bMood==='serious'))}
  let st=document.querySelector('#bStart');if(st)st.disabled=!n||(window.cloudUser&&(!cloudReady||syncing));
  let studied=pool.filter(q=>stats.latest[bKey(q)]!==undefined).length,correct=pool.filter(q=>stats.latest[bKey(q)]===true).length;
  let tp=document.querySelector('#bTopic');
  if(tp)tp.innerHTML=`<b>Pola Bab ${String(bSelected).padStart(2,'0')}:</b> ${bEsc(info?info.topic:'')} · ${studied}/${n} dicoba · ${correct}/${n} dikuasai.`;
}

function bTotalExpired(){return bTotalDeadline!==null&&performance.now()>=bTotalDeadline}
function bUpdateTotalClock(){
  if(bTotalExpired()){bEndTotal();return}
  let left=Math.max(0,Math.ceil((bTotalDeadline-performance.now())/1000)),m=Math.floor(left/60),s=String(left%60).padStart(2,'0');
  let node=document.querySelector('#bClock');
  if(node)node.textContent=`◷ Sisa waktu total ${m}:${s}`;
}
function bEndTotal(){
  if(bFinishing)return;
  bEndedByTotal=true;
  bStop(true);
  for(let i=bAnswers.length;i<bQueue.length;i++)bAnswers.push({q:bQueue[i],ok:false,timeout:true,typed:'',unanswered:true});
  bFinish();
}
function bEndEarly(){
  if(bFinishing)return;
  bEndedEarly=true;
  bStop(true);
  for(let i=bAnswers.length;i<bQueue.length;i++)bAnswers.push({q:bQueue[i],ok:false,timeout:false,typed:'',unanswered:true});
  bFinish();
}

function bStart(){
  if(window.comboReset)window.comboReset();
  let pool=bPool();
  if(!pool.length||(window.cloudUser&&(!cloudReady||syncing)))return;
  let n=bCalcCount(pool.length);
  bQueue=shuffle([...pool]).slice(0,n);
  bStartedAt=Date.now();
  bIndex=0;bAnswers=[];bFinishing=false;bEndedByTotal=false;bEndedEarly=false;
  let qSec=bTimeMode==='question'?(bTime||20):0;
  bTime=qSec;
  bTotalDeadline=bTimeMode==='total'?performance.now()+bTotalVal*1000:null;
  window.bunpouActive=true;
  document.querySelector('#accountOpen').disabled=true;
  bQuestion();
  if(bTotalDeadline!==null){bUpdateTotalClock();bTotalInterval=setInterval(bUpdateTotalClock,200)}
}

function bQuestion(){
  clearInterval(bClock);bClock=null;
  clearTimeout(bNextTimer);bNextTimer=null;
  clearTimeout(bAutoCheck);bAutoCheck=null;
  if(bTotalExpired()){bEndTotal();return}
  bAnswered=false;
  let q=bQueue[bIndex];
  bbox.innerHTML=`<div class="quiz-head"><button class="back" id="bQuit" type="button">← Kembali ke pengaturan</button><span class="eyebrow muted">BUNPOU · POLA KALIMAT</span></div>
    <div class="progress"><span style="width:${bIndex/bQueue.length*100}%"></span></div>
    <div class="card quiz-card">
      <div class="quiz-meta"><span>SOAL ${bIndex+1} / ${bQueue.length}</span><span>BAB ${String(q.bab).padStart(2,'0')}</span></div>
      <div class="quiz-prompt">Ketik bahasa Jepangnya dalam hiragana atau romaji.</div>
      <div class="bunpou-question"></div>
      <div class="timer" id="bClock"></div>
      <form class="quiz-actions answer-dock" id="bAnswerForm" autocomplete="off">
        <input class="answer-input" id="bTyped" autocomplete="off" autocorrect="off" data-form-type="other" name="bunpou-${Math.random().toString(36).slice(2)}" autocapitalize="off" spellcheck="false" inputmode="text" enterkeyhint="done" placeholder="Ketik jawaban (mis. watashi ha sensei desu)" aria-label="Ketik jawaban bunpou" required>
        <div class="answer-tools"><span id="bAutoHint">Benar terdeteksi otomatis · spasi bebas</span><button type="button" id="bSkip">Lewati soal</button></div>
      </form>
      <div id="bAnswer"></div>
    </div>`;
  bbox.querySelector('.bunpou-question').textContent=q.indonesian;
  document.querySelector('#bQuit').onclick=()=>{if(confirm('Akhiri sesi sekarang? Timer dimatikan, soal tersisa dihitung salah, dan hasil langsung ditampilkan.'))bEndEarly()};
  let field=document.querySelector('#bTyped');
  function checkAuto(){
    if(bAnswered||bFinishing)return;
    let val=field.value.trim();
    if(!val)return;
    clearTimeout(bAutoCheck);
    bAutoCheck=setTimeout(()=>{
      if(bAnswered||bFinishing)return;
      if(bMatches(field.value,q))bReveal(false);
    },180);
  }
  field.addEventListener('input',checkAuto);
  field.addEventListener('compositionend',checkAuto);
  document.querySelector('#bAnswerForm').onsubmit=e=>{
    e.preventDefault();
    if(bAnswered)return;
    if(bMatches(field.value,q))bReveal(false);
    else{
      let h=document.querySelector('#bAutoHint');
      if(h)h.textContent='Belum cocok — cek partikel (wo/ha/he) & panjang vokal, atau lewati soal.';
    }
  };
  document.querySelector('#bSkip').onclick=()=>{if(!bAnswered)bReveal(false)};
  try{field.focus({preventScroll:true})}catch(_){field.focus()}

  if(bTimeMode==='total'){
    bUpdateTotalClock();
  }else if(bTimeMode==='question'&&bTime){
    bEnd=performance.now()+bTime*1000;
    bUpdateClock();
    bClock=setInterval(bUpdateClock,100);
  }else{
    document.querySelector('#bClock').textContent='◷ Tanpa batas waktu';
  }
}

function bUpdateClock(){
  let node=document.querySelector('#bClock');if(!node)return;
  let left=Math.max(0,Math.ceil((bEnd-performance.now())/1000));
  node.textContent='◷ '+left+' detik';
  if(performance.now()>=bEnd)bReveal(true);
}

function bReveal(timeout){
  if(bAnswered||bFinishing)return;
  if(bTotalExpired()){bEndTotal();return}
  if(bTimeMode==='question'&&bTime&&performance.now()>=bEnd)timeout=true;
  bAnswered=true;
  clearInterval(bClock);bClock=null;
  clearTimeout(bAutoCheck);bAutoCheck=null;
  let q=bQueue[bIndex],field=document.querySelector('#bTyped'),typed=(field?field.value:'').trim();
  let ok=!timeout&&bMatches(typed,q);
  bAnswers.push({q,ok,timeout,typed});
  let card=document.querySelector('#bunpou .quiz-card');
  if(card){card.classList.remove('card-correct','card-wrong');void card.offsetWidth;card.classList.add(ok?'card-correct':'card-wrong')}
  if(window.playAnswerSound)window.playAnswerSound(ok);
  if(field){field.readOnly=true;field.classList.add(ok?'auto-right':'auto-miss')}
  let tools=bbox.querySelector('.answer-tools');
  if(tools)tools.innerHTML=`<span id="bAutoHint">${ok?'Terdeteksi benar otomatis ✨':'Jawaban dibuka'}</span>`;
  document.querySelector('#bAnswerForm')?.classList.add('answered');
  if(bTimeMode!=='total'){let clk=document.querySelector('#bClock');if(clk)clk.textContent=timeout?'Waktu habis':ok?'Jawaban benar':'Belum tepat'}

  let ansBox=document.querySelector('#bAnswer');
  let box=document.createElement('div');
  box.className='answer '+(ok?'answer-correct':'answer-wrong');
  box.setAttribute('role','status');
  box.innerHTML=`<div class="feedback-icon" aria-hidden="true">${ok?'✓':'×'}</div>
    <div class="answer-feedback">${timeout?'Waktu habis — belum tepat':ok?'Benar! Hebat ✨':'Belum tepat — pelajari polanya'}</div>
    <strong>${bEsc(q.answer)}</strong>
    <p>${bEsc(q.indonesian)}</p>
    ${(!ok&&!timeout&&typed)?`<p class="your-answer">Jawabanmu: ${bEsc(typed)}</p>`:''}`;
  ansBox.append(box);

  function bAdvance(){
    clearTimeout(bNextTimer);bNextTimer=null;
    if(bFinishing)return;
    if(bTotalExpired()){bEndTotal();return}
    bIndex++;
    if(bIndex>=bQueue.length)bFinish();
    else bQuestion();
  }
  let nav=document.createElement('div');nav.className='next-actions';
  let nextBtn=document.createElement('button');
  nextBtn.type='button';nextBtn.className='primary';
  nextBtn.innerHTML=(bIndex+1===bQueue.length?'Lihat hasil':'Soal berikutnya')+' <span>→</span>';
  nextBtn.onclick=bAdvance;
  nav.append(nextBtn);ansBox.append(nav);
  try{nextBtn.focus({preventScroll:true})}catch(_){nextBtn.focus()}
  if(ok){
    let note=document.createElement('p');
    note.className='auto-next';
    note.textContent=bIndex+1===bQueue.length?'Menyiapkan hasil…':'Lanjut otomatis ke soal berikutnya…';
    box.append(note);
    bNextTimer=setTimeout(()=>{if(bAnswered&&!bFinishing)bAdvance()},900);
  }
}

function bFmtDur(ms){let sec=Math.max(0,Math.round(ms/1000));let m=Math.floor(sec/60),s=sec%60;return m?m+' menit '+String(s).padStart(2,'0')+' detik':s+' detik'}
function bFmtClk(d){return d.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit',second:'2-digit'})}
function bTimerSummary(){
  if(bTimeMode==='question')return 'Per soal '+bTime+' detik';
  if(bTimeMode==='total')return 'Total '+Math.round(bTotalVal/60)+' menit'+(bEndedByTotal?' (habis)':'');
  return 'Tanpa batas waktu';
}

async function bFinish(){
  if(bFinishing)return;
  bFinishing=true;
  bStop();
  if(window.comboReset)window.comboReset(true);
  let changes={},perDay={};
  for(const a of bAnswers){
    changes[bKey(a.q)]=a.ok;
    let d=a.q.bab;
    perDay[d]??={total:0,correct:0,timeout:0};
    perDay[d].total++;
    if(a.ok)perDay[d].correct++;
    if(a.timeout)perDay[d].timeout++;
  }
  let now=Date.now(),to=bAnswers.filter(a=>a.timeout).length,correct=bAnswers.filter(a=>a.ok).length;
  let babsArr=Object.keys(perDay).map(Number).sort((a,b)=>a-b);
  let timerVal=bTimeMode==='question'?bTime:bTimeMode==='total'?bTotalVal:0;
  let h={
    mode:'bunpou',
    mood:bMood,
    date:new Date(now).toISOString(),
    started_at:new Date(bStartedAt||now).toISOString(),
    duration_s:Math.max(0,Math.round((now-(bStartedAt||now))/1000)),
    timer_mode:bTimeMode||'none',
    timer_val:timerVal,
    ended_by_total:!!bEndedByTotal,
    timeouts:to,
    total:bAnswers.length,
    correct,
    days:babsArr,
    categories:[],
    perDay
  };
  bbox.innerHTML='<div class="card quiz-card"><p>Menyimpan hasil…</p></div>';
  let saved;
  if(window.cloudUser)saved=await cloudRecord({kind:'bunpou',changes,history:h});
  else{Object.assign(stats.latest,changes);stats.history.push(h);saved=saveStats();renderStats()}
  if(typeof updateGarden==='function')try{updateGarden()}catch(_){}

  let acc=bAnswers.length?Math.round(correct/bAnswers.length*100):0;
  let rows=Object.entries(perDay).sort((a,b)=>+a[0]-+b[0]).map(([bab,v])=>`<div class="session-day"><b>Bab ${String(bab).padStart(2,'0')}</b><span>${v.correct}/${v.total} benar</span></div>`).join('');
  let startD=new Date(bStartedAt||now),endD=new Date(now);
  let infoHtml=`<div class="session-info"><div class="session-info-title">Informasi sesi</div><div class="session-info-grid">
    <div><span>Mulai</span><b>${bFmtClk(startD)}</b></div>
    <div><span>Selesai</span><b>${bFmtClk(endD)}</b></div>
    <div><span>Waktu ditempuh</span><b>${bFmtDur(now-(bStartedAt||now))}</b></div>
    <div><span>Jumlah soal</span><b>${bAnswers.length}</b></div>
    <div><span>Pengaturan waktu</span><b>${bEsc(bTimerSummary())}</b></div>
    <div><span>Materi</span><b>Bab ${babsArr.join(', ')}</b></div>
  </div></div>`;
  let missed=bAnswers.filter(a=>!a.ok);
  let reviewHtml=(missed.length?'<h3>Frasa untuk diulang</h3>':'')+missed.map((a,i)=>`<div class="review-row"><div class="review-row-info"><b>${bEsc(a.q.indonesian)}</b><span>${bEsc(a.q.answer)}${a.unanswered?' · belum dijawab':a.timeout?' · waktu habis':a.typed?' · jawabanmu: '+bEsc(a.typed):''}</span></div><button type="button" class="report-btn" data-brep="${i}" title="Laporkan kesalahan soal ini">⚑</button></div>`).join('');

  bbox.innerHTML=`<button class="back" id="bResBack" type="button">← Kembali ke pengaturan</button>
    <div class="card quiz-card">
      <div class="eyebrow" style="justify-content:center">✦ &nbsp; SESI BUNPOU SELESAI</div>
      <h2 style="font:32px Georgia,serif;font-weight:400">${bEndedByTotal?'Waktu sesi habis':bEndedEarly?'Sesi diakhiri':'Kerja bagus!'}</h2>
      <p class="quiz-prompt">${bEndedByTotal||bEndedEarly?'Soal yang belum dijawab dihitung salah.':'Pola kalimat makin menempel dengan latihan rutin.'}</p>
      <div class="result-number">${correct} / ${bAnswers.length}</div>
      ${(window.comboMax&&window.comboMax()>=3)?`<div class="combo-res-pill">🔥 Rekor Combo: <b>${window.comboMax()}×</b></div>`:''}
      <p class="quiz-prompt">jawaban benar · ${bAnswers.length-correct} perlu diulang</p>
      <div class="session-summary">
        <div class="session-stat-grid">
          <div><b>${acc}%</b><small>AKURASI SESI</small></div>
          <div><b>${to}</b><small>WAKTU HABIS</small></div>
          <div><b>${babsArr.length}</b><small>BAB DILATIH</small></div>
        </div>
        <div class="session-breakdown">
          <h3>Hasil per bab</h3>
          ${rows}
          <p>Mastery dihitung dari jawaban terakhir untuk setiap frasa bunpou di seluruh sesi selesai.</p>
          ${saved?'':'<p class="save-warning">Hasil belum tersinkron. Buka menu akun untuk mencoba lagi.</p>'}
        </div>
      </div>
      ${infoHtml}
      <div class="review-list">${reviewHtml}</div>
      <div class="result-actions">
        <button class="primary" id="bAgain" type="button">Latihan lagi ↗</button>
        <button class="secondary" id="bShare" type="button">📤 Bagikan hasil</button>
        <button class="secondary" id="bHome" type="button">Ubah pengaturan</button>
      </div>
      <div class="ad-slot hidden" data-ad-slot="result"></div>
    </div>`;
  if(window.mountAllAdSlots)window.mountAllAdSlots();
  if(window.animateResultScore)window.animateResultScore(bbox,correct,bAnswers.length);
  document.querySelector('#bResBack').onclick=document.querySelector('#bHome').onclick=bSetup;
  document.querySelector('#bAgain').onclick=()=>bStart();
  let bs=document.querySelector('#bShare');
  if(bs)bs.onclick=()=>{
    let mTxt=babsArr.length===1?'Bab '+String(babsArr[0]).padStart(2,'0'):babsArr.length+' Bab';
    let durS=Math.max(0,Math.round((now-(bStartedAt||now))/1000));
    let dTxt=durS<60?durS+' dtk':Math.floor(durS/60)+'m '+(durS%60)+'d';
    let cMax=window.comboMax?window.comboMax():0;
    if(window.openShareCard)openShareCard({badge:'LATIHAN BUNPOU',title:acc>=90?'Luar Biasa!':acc>=70?'Kerja Bagus!':'Terus Semangat!',hero:acc+'%',heroSub:correct+' / '+bAnswers.length+' frasa benar',stats:[{label:'MATERI',value:mTxt},{label:cMax>=2?'MAX COMBO':'MOOD',value:cMax>=2?('🔥 '+cMax+'×'):(bMood==='casual'?'Santai':'Serius')},{label:'DURASI',value:dTxt}],note:'Pola kalimat makin menempel sedikit demi sedikit.',filename:'zuttokanji-bunpou-'+acc+'.png',accent:'#5a379c'});
  };
  bbox.querySelectorAll('[data-brep]').forEach(btn=>btn.onclick=()=>{
    let a=missed[Number(btn.dataset.brep)];
    if(a&&window.openQuestionReport)openQuestionReport({mode:'bunpou',day:a.q.bab,question:a.q.indonesian,expected:a.q.answer,userAnswer:a.typed||''});
  });
}

function bChoices(q){
  let all=(window.BUNPOU_DATA||[]).filter(x=>x.answer!==q.answer);
  let sameBab=all.filter(x=>x.bab===q.bab);
  let src=sameBab.length>=3?sameBab:all;
  let picks=[];
  let seen=new Set([q.answer]);
  let pool=src.slice();
  for(let i=pool.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
  for(let item of pool){
    if(picks.length>=3)break;
    if(!seen.has(item.answer)){seen.add(item.answer);picks.push(item.answer)}
  }
  let opts=[q.answer,...picks];
  for(let i=opts.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[opts[i],opts[j]]=[opts[j],opts[i]]}
  return opts;
}

function bStartLearn(){
  let pool=bPool().slice();
  if(!pool.length)return;
  for(let i=pool.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
  let idx=0,done=0,autoT=null,curBab=bSelected;
  function stopL(){clearTimeout(autoT);autoT=null}
  function drawCard(){
    stopL();
    if(idx>=pool.length){
      bbox.innerHTML=`<button class="back" id="blBack" type="button">← Kembali ke pengaturan</button><div class="card quiz-card learn-card"><div class="learn-eyebrow">SESI BELAJAR SELESAI ✦</div><h2 style="font:30px Georgia,serif;font-weight:400;margin:8px 0">Mantap! Semua pola sudah dikenal.</h2><p class="quiz-prompt">Kamu telah meninjau ${done} frasa Bunpou Bab ${String(curBab).padStart(2,'0')} tanpa tekanan waktu.</p><div class="result-actions"><button class="primary" id="blToQuiz" type="button">Lanjut ke Kuis Ketik ↗</button><button class="secondary" id="blAgain" type="button">Belajar lagi</button><button class="secondary" id="blSet" type="button">Pengaturan</button></div></div>`;
      document.querySelector('#blBack').onclick=document.querySelector('#blSet').onclick=bSetup;
      document.querySelector('#blAgain').onclick=bStartLearn;
      document.querySelector('#blToQuiz').onclick=()=>{bSessionMode='quiz';bStart()};
      return;
    }
    let q=pool[idx];
    let opts=bChoices(q);
    let answered=false;
    bbox.innerHTML=`<div class="learn-top"><button class="back" id="blBack" type="button">← Kembali ke pengaturan</button><div class="learn-meta"><span class="learn-chip">Bab ${q.bab}</span><span class="learn-count">Kartu ${idx+1} / ${pool.length}</span></div></div>
      <div class="learn-progress"><span style="width:${Math.round(idx/pool.length*100)}%"></span></div>
      <div class="card quiz-card learn-card" id="blCard">
        <div class="learn-eyebrow">KENALI POLA · TANPA NILAI</div>
        <div class="bunpou-question" style="margin:12px 0 6px">${bEsc(q.indonesian)}</div>
        <div class="learn-prompt">Pilih frasa Jepang yang tepat</div>
        <div class="learn-options learn-options-stack" id="blOpts">${opts.map(o=>`<button type="button" class="learn-opt" data-opt="${bEsc(o)}">${bEsc(o)}</button>`).join('')}</div>
        <div class="learn-reveal" id="blReveal" hidden><div class="learn-answer"><b>${bEsc(q.answer)}</b><span>${bEsc(q.indonesian)}</span></div><button class="secondary learn-next" id="blNext" type="button">Lanjut <span>→</span></button></div>
        <div class="learn-toast" id="blToast" role="status"></div>
      </div>
      <div class="learn-foot"><button class="text-btn" id="blSkip" type="button">Lewati kartu ini</button><button class="text-btn" id="blReport" type="button">⚑ Lapor soal</button><button class="text-btn" id="blEnd" type="button">Akhiri belajar</button></div>`;
    document.querySelector('#blBack').onclick=document.querySelector('#blEnd').onclick=()=>{stopL();bSetup()};
    document.querySelector('#blSkip').onclick=()=>{stopL();idx++;drawCard()};
    document.querySelector('#blReport').onclick=()=>{if(window.openQuestionReport)openQuestionReport({mode:'bunpou',day:q.bab,question:q.indonesian,expected:q.answer,userAnswer:''})};
    document.querySelector('#blNext').onclick=()=>{stopL();idx++;drawCard()};
    bbox.querySelectorAll('#blOpts button').forEach(btn=>btn.onclick=()=>{
      if(answered)return;
      answered=true;done++;
      let ok=btn.dataset.opt===q.answer;
      let card=document.querySelector('#blCard');
      if(card){card.classList.remove('card-correct','card-wrong');void card.offsetWidth;card.classList.add(ok?'card-correct':'card-wrong')}
      if(window.playAnswerSound)window.playAnswerSound(ok);
      bbox.querySelectorAll('#blOpts button').forEach(b=>{
        b.disabled=true;
        if(b.dataset.opt===q.answer)b.classList.add('is-right');
        else if(!ok&&b===btn)b.classList.add('is-wrong');
      });
      let rev=document.querySelector('#blReveal');if(rev)rev.hidden=false;
      let tst=document.querySelector('#blToast');if(tst)tst.textContent=ok?'Tepat! Lanjut otomatis…':'Belum tepat — perhatikan polanya ya.';
      if(ok){autoT=setTimeout(()=>{idx++;drawCard()},900)}
    });
  }
  drawCard();
}

let _nb=document.querySelector('#navBunpou');if(_nb)_nb.onclick=()=>openBunpou();
let _mb=document.querySelector('#mobileBunpou');if(_mb)_mb.onclick=()=>openBunpou();
for(const id of ['navHome','navKanji','navVocab','navBunpou','navLibrary','navStudy','navPvp','navLeaderboard','navShop','coinBadge','mobileHome','mobilePvp','mobileKanji','mobileVocab','mobileBunpou','mobileLibrary','mobileStudy','mobileExam','mobileLeaderboard','mobileShop']){
  let el=document.getElementById(id);
  if(el)el.addEventListener('click',e=>{
    if(!window.bunpouActive)return;
    if(!confirm('Akhiri sesi bunpou? Progres sesi ini tidak disimpan.')){e.preventDefault();e.stopImmediatePropagation()}
    else bStop();
  },true);
}
