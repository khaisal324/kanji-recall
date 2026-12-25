// Mode kosakata (Kotoba) — selaras dengan layout, pengaturan waktu, hasil, dan format data Kanji.
let vSelected=new Set([1]),vMood='serious',vSessionMode='quiz',vDial=null,vQueue=[],vIndex=0,vAnswers=[],vClock=null,vEnd=0,vTime=0,vAnswered=false,vStartedAt=0,vFinishing=false,vNextTimer=null;
let vTimeMode='total',vTotalVal=300,vTotalDeadline=null,vTotalInterval=null,vEndedByTotal=false,vEndedEarly=false,vLimitVal=0;
window.vocabActive=false;
const vbox=document.querySelector('#vocab');let vDays=[],vocabLoading=null;

function vLoadVocab(){if(window.VOCAB_DATA)return Promise.resolve();if(vocabLoading)return vocabLoading;vocabLoading=new Promise((ok,bad)=>{let sc=document.createElement('script');sc.src='vocabulary-data.js?v=44';sc.onload=()=>ok();sc.onerror=()=>{vocabLoading=null;bad(new Error('Data kosakata gagal dimuat. Periksa koneksi.'))};document.head.append(sc)});return vocabLoading}
function vNav(mode){try{activateNav(mode)}catch(e){}}
const vKey=q=>'vocab:'+q.day+':'+q.number;
const vEsc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function vPool(){return (window.VOCAB_DATA||[]).filter(q=>vSelected.has(q.day))}

function vStop(skipAbandon){
  if(!skipAbandon&&window.vocabActive&&!vFinishing&&window.cloudRecordAbandoned){
    window.cloudRecordAbandoned({
      mode:'vocabulary',
      date:new Date().toISOString(),
      started_at:vStartedAt?new Date(vStartedAt).toISOString():null,
      duration_s:vStartedAt?Math.max(0,Math.round((Date.now()-vStartedAt)/1000)):null,
      days:[...new Set((vQueue||[]).map(q=>q.day))].sort((a,b)=>a-b),
      categories:[],
      answered:vAnswers.length,
      total:vQueue.length
    });
  }
  clearInterval(vClock);vClock=null;
  clearTimeout(vNextTimer);vNextTimer=null;
  clearInterval(vTotalInterval);vTotalInterval=null;
  vTotalDeadline=null;
  window.vocabActive=false;
  document.querySelector('#accountOpen').disabled=false;
}

function openVocabulary(presetDay){
  if(window.pvpActive){if(window.showToast)showToast('Selesaikan atau tinggalkan pertandingan terlebih dahulu.','warn');else alert('Selesaikan atau tinggalkan pertandingan terlebih dahulu.');return}
  if(!document.querySelector('#quiz').classList.contains('hidden')){if(!confirm('Akhiri sesi latihan kanji? Progres sesi tidak akan disimpan.'))return;stop()}
  if(window.bunpouActive){if(!confirm('Akhiri sesi bunpou? Progres sesi ini tidak disimpan.'))return;if(typeof bStop==='function')bStop()}
  vStop();
  if(presetDay&&!isNaN(Number(presetDay)))vSelected=new Set([Number(presetDay)]);
  show('vocab');vNav('vocab');
  if(window.VOCAB_DATA){vSetup();return}
  vbox.innerHTML='<div class="card"><p>Memuat kosakata…</p><p class="hint">Materi 1.690 kata dimuat sekali saat dibutuhkan agar beranda tetap ringan.</p></div>';
  vLoadVocab().then(()=>{if(!document.querySelector('#vDays'))vSetup()}).catch(e=>{
    vbox.innerHTML='<div class="card"><p class="pvp-error" id="vLoadErr"></p><button class="secondary" id="vRetry">Coba lagi</button></div>';
    document.querySelector('#vLoadErr').textContent=e.message;
    document.querySelector('#vRetry').onclick=()=>openVocabulary(presetDay);
  });
}
window.openVocabularyDay=day=>openVocabulary(day);

function vSetup(){
  if(window.comboReset)window.comboReset();
  if(!window.VOCAB_DATA){if(vocabLoading)vocabLoading.then(()=>vSetup());else openVocabulary();return}
  if(!vDays.length)vDays=[...new Set((window.VOCAB_DATA||[]).map(x=>x.day))].sort((a,b)=>a-b);
  if(![...vSelected].some(d=>vDays.includes(d)))vSelected=new Set([vDays[0]||1]);
  vStop();
  vbox.innerHTML=`<button class="back" id="vBack" type="button">← Kembali ke beranda</button>
    <div class="eyebrow"><span></span> LATIHAN KOSAKATA <i>✦</i></div>
    <h1>Temukan kata,<br><em>perluas cerita.</em></h1>
    <p class="subtitle">Putar piringan untuk memilih hari, pilih mood latihan, lalu mulai.</p>
    <div class="layout">
      <section class="card days-card">
        <div class="card-top">
          <div class="step">01</div>
          <div><h3>Pilih materi kosakata</h3><p>Geser piringan kiri/kanan untuk memilih 1 hari.</p></div>
        </div>
        <div id="vDays"></div>
        <div class="days-footer">
          <div><span class="selection-dot"></span> <b id="vSelectedCount">Day 01 dipilih</b> <span class="slash">/</span> <span id="vWordCount">0 kosakata</span></div>
        </div>
        <div id="vMastery" class="vocab-master"></div>
        <div class="missing">ⓘ &nbsp; Materi Day 17 dan 19 belum tersedia dalam PDF. Terjemahan dapat bergantung pada konteks.</div>
      </section>
      <section class="card settings">
        <div class="card-top">
          <div class="step">02</div>
          <div><h3>Atur sesi</h3><p>Pengaturan latihan selaras dengan mode Kanji.</p></div>
        </div>
        <div class="mode-toggle" role="radiogroup" aria-label="Pilih jenis sesi kosakata">
          <button type="button" class="mode-opt ${vSessionMode!=='learn'?'active':''}" id="vModeQuiz" role="radio" aria-checked="${vSessionMode!=='learn'}" data-vmode="quiz"><b>Kuis</b><small>diuji, ada nilai</small></button>
          <button type="button" class="mode-opt ${vSessionMode==='learn'?'active':''}" id="vModeLearn" role="radio" aria-checked="${vSessionMode==='learn'}" data-vmode="learn"><b>Belajar</b><small>kartu, tanpa nilai</small></button>
        </div>
        <p class="mode-hint" id="vModeHint">${vSessionMode==='learn'?'Mode belajar: kartu kosakata + 4 pilihan. Tanpa timer, tanpa nilai, tidak masuk leaderboard.':'Kuis: pilih arti yang tepat dan dapatkan nilai. Mode Belajar memakai materi yang sama, tanpa timer.'}</p>
        <div id="vQuizOnlySettings" class="${vSessionMode==='learn'?'hidden':''}">
        <label>Mood latihan <span id="vMoodBadge">100% SOAL</span></label>
        <div class="mood-toggle" role="radiogroup" aria-label="Pilih mood latihan">
          <button type="button" class="mood-opt ${vMood==='casual'?'active':''}" id="vMoodCasual" role="radio" aria-checked="${vMood==='casual'}" data-mood="casual"><b>☕ Santai</b><small>50% soal · pemanasan</small></button>
          <button type="button" class="mood-opt ${vMood==='serious'?'active':''}" id="vMoodSerious" role="radio" aria-checked="${vMood==='serious'}" data-mood="serious"><b>🔥 Serius</b><small>100% soal · nilai rapor</small></button>
        </div>
        <input type="hidden" id="vLimit" value="1">
        <p class="hint" id="vLimitHint"></p>
        <label>Jenis waktu</label>
        <div class="time-seg" id="vTimeModeGroup" role="radiogroup" aria-label="Jenis waktu">
          <button type="button" class="time-opt ${vTimeMode==='total'?'active':''}" data-tm="total" role="radio" aria-checked="${vTimeMode==='total'}"><b>⏱ Total</b><small>1 sesi</small></button>
          <button type="button" class="time-opt ${vTimeMode==='question'?'active':''}" data-tm="question" role="radio" aria-checked="${vTimeMode==='question'}"><b>⚡ Per soal</b><small>cepat</small></button>
          <button type="button" class="time-opt ${vTimeMode==='none'?'active':''}" data-tm="none" role="radio" aria-checked="${vTimeMode==='none'}"><b>∞ Bebas</b><small>tanpa batas</small></button>
        </div>
        <input type="hidden" id="vTimeMode" value="${vTimeMode}">
        <div id="vTotalSettings" class="${vTimeMode==='total'?'':'hidden'}">
          <label>Waktu total <span>MENIT</span></label>
          <div class="dur-pills" id="vTotalTimerGroup" role="radiogroup" aria-label="Waktu total">
            ${[300,600,1800].map(sec=>`<button type="button" class="dur-pill ${vTotalVal===sec?'active':''}" data-val="${sec}" role="radio" aria-checked="${vTotalVal===sec}">${sec/60} menit</button>`).join('')}
          </div>
          <input type="hidden" id="vTotalTimer" value="${vTotalVal}">
          <p class="hint">Waktu terus berjalan selama sesi. Soal yang belum terjawab saat waktu habis dihitung salah.</p>
        </div>
        <div id="vQuestionSettings" class="${vTimeMode==='question'?'':'hidden'}">
          <label>Waktu per soal <span>DETIK</span></label>
          <div class="dur-pills" id="vSecondsGroup" role="radiogroup" aria-label="Waktu per soal">
            ${[5,10,15,20,30,60].map(sec=>{let cur=vTime||10;return `<button type="button" class="dur-pill ${cur===sec?'active':''}" data-val="${sec}" role="radio" aria-checked="${cur===sec}">${sec} dtk</button>`}).join('')}
          </div>
          <input type="hidden" id="vSeconds" value="${vTime||10}">
          <p class="hint">Jika waktu habis, soal dinilai belum tepat.</p>
        </div>
        </div>
        <button class="primary" id="vStart" type="button">${vSessionMode==='learn'?'Mulai belajar':'Mulai latihan'} <span>↗</span></button>
        <div class="settings-foot">✦ &nbsp; Satu langkah kecil untuk kemajuan besar.</div>
      </section>
    </div>
    <footer>BUILT FOR YOUR JAPANESE JOURNEY <span>がんばって！</span></footer>`;

  document.querySelector('#vBack').onclick=()=>{show('setup');vNav('home')};
  function vSyncSessionMode(){
    let isL=vSessionMode==='learn';
    let mq=document.querySelector('#vModeQuiz'),ml=document.querySelector('#vModeLearn');
    if(mq){mq.classList.toggle('active',!isL);mq.setAttribute('aria-checked',String(!isL))}
    if(ml){ml.classList.toggle('active',isL);ml.setAttribute('aria-checked',String(isL))}
    let qs=document.querySelector('#vQuizOnlySettings');if(qs)qs.classList.toggle('hidden',isL);
    let mh=document.querySelector('#vModeHint');
    if(mh)mh.textContent=isL?'Mode belajar: kartu kosakata + 4 pilihan. Tanpa timer, tanpa nilai, tidak masuk leaderboard.':'Kuis: pilih arti yang tepat dan dapatkan nilai. Mode Belajar memakai materi yang sama, tanpa timer.';
    let sb=document.querySelector('#vStart');
    if(sb)sb.innerHTML=(isL?'Mulai belajar':'Mulai latihan')+' <span>↗</span>';
  }
  document.querySelector('#vModeQuiz').onclick=()=>{vSessionMode='quiz';vSyncSessionMode()};
  document.querySelector('#vModeLearn').onclick=()=>{vSessionMode='learn';vSyncSessionMode()};
  document.querySelector('#vMoodCasual').onclick=()=>{vMood='casual';vUpdateMeta()};
  document.querySelector('#vMoodSerious').onclick=()=>{vMood='serious';vUpdateMeta()};
  document.querySelector('#vTimeModeGroup').onclick=e=>{
    let b=e.target.closest('[data-tm]');if(!b)return;
    vTimeMode=b.dataset.tm;
    document.querySelector('#vTimeMode').value=vTimeMode;
    document.querySelectorAll('#vTimeModeGroup button').forEach(x=>{let on=x===b;x.classList.toggle('active',on);x.setAttribute('aria-checked',String(on))});
    document.querySelector('#vTotalSettings').classList.toggle('hidden',vTimeMode!=='total');
    document.querySelector('#vQuestionSettings').classList.toggle('hidden',vTimeMode!=='question');
  };
  document.querySelector('#vTotalTimerGroup').onclick=e=>{
    let b=e.target.closest('[data-val]');if(!b)return;
    vTotalVal=+b.dataset.val||300;
    document.querySelector('#vTotalTimer').value=vTotalVal;
    document.querySelectorAll('#vTotalTimerGroup button').forEach(x=>{let on=x===b;x.classList.toggle('active',on);x.setAttribute('aria-checked',String(on))});
  };
  document.querySelector('#vSecondsGroup').onclick=e=>{
    let b=e.target.closest('[data-val]');if(!b)return;
    vTime=+b.dataset.val||10;
    document.querySelector('#vSeconds').value=vTime;
    document.querySelectorAll('#vSecondsGroup button').forEach(x=>{let on=x===b;x.classList.toggle('active',on);x.setAttribute('aria-checked',String(on))});
  };
  document.querySelector('#vStart').onclick=()=>vSessionMode==='learn'?vStartLearn():vStart();
  let curDay=[...vSelected][0]||vDays[0]||1;
  let items=vDays.map(d=>{
    let list=(window.VOCAB_DATA||[]).filter(x=>x.day===d);
    let good=list.filter(q=>stats.latest[vKey(q)]===true).length;
    return {value:d,title:'Day '+String(d).padStart(2,'0'),sub:list.length+' kata · '+good+' ✓'};
  });
  vDial=window.mountDayWheel(document.querySelector('#vDays'),items,curDay,val=>{
    vSelected=new Set([Number(val)]);
    vUpdateMeta();
  });
  vUpdateMeta();
}

function vCalcCount(n){if(!n)return 0;return vMood==='casual'?Math.max(1,Math.ceil(n*0.5)):n}
function vUpdateMeta(){
  const pool=vPool(),n=pool.length,c=vCalcCount(n);
  const curDay=[...vSelected][0]||vDays[0]||1;
  let sc=document.querySelector('#vSelectedCount');if(sc)sc.textContent='Day '+String(curDay).padStart(2,'0')+' dipilih';
  let wc=document.querySelector('#vWordCount');if(wc)wc.textContent=n+' kosakata';
  let f=document.querySelector('#vLimit');if(f)f.value=c||1;
  let badge=document.querySelector('#vMoodBadge');if(badge)badge.textContent=(vMood==='casual'?'50% · ':'100% · ')+c+' SOAL';
  let hint=document.querySelector('#vLimitHint');
  if(hint)hint.textContent=vMood==='casual'
    ?`Mode Santai: ${c} dari ${n} soal (50%) untuk pemanasan & cicil materi. Tidak menggantikan nilai Serius di rapor.`
    :`Mode Serius: seluruh ${c} soal (100%) keluar & resmi masuk nilai rapor guru.`;
  let mc=document.querySelector('#vMoodCasual'),ms=document.querySelector('#vMoodSerious');
  if(mc){mc.classList.toggle('active',vMood==='casual');mc.setAttribute('aria-checked',String(vMood==='casual'))}
  if(ms){ms.classList.toggle('active',vMood==='serious');ms.setAttribute('aria-checked',String(vMood==='serious'))}
  document.querySelector('#vStart').disabled=!n||(window.cloudUser&&(!cloudReady||syncing));
  let studied=pool.filter(q=>stats.latest[vKey(q)]!==undefined).length,correct=pool.filter(q=>stats.latest[vKey(q)]===true).length;
  document.querySelector('#vMastery').textContent=`Materi terpilih: ${studied}/${n} pernah dicoba · ${correct}/${n} jawaban terakhir benar.`;
}

function vChoices(q){let ban={'memakai':['かぶる','かける','履く','着る'],'mulai':['始める'],'memulai (kata kerja)':['始まる'],'memberi':['くれる'],'jam':['腕時計'],'cepat':['速い','早い'],'mandi':['お風呂'],'kafe':['カフェ'],'gemuk':['太い']};let norm=s=>s.toLowerCase().trim();let excluded=new Set([q.answer,...(ban[norm(q.indonesian)]||[]).map(a=>VOCAB_KANA[a]||a),...(window.VOCAB_DATA||[]).filter(x=>norm(x.indonesian)===norm(q.indonesian)).map(x=>x.answer)]);let gloss=new Set(VOCAB_GLOSSES[q.answer]||[]);let groups=[['はやい','早い','速い'],['いい','良い','よい'],['うれしい','嬉しい','楽しい'],['面白い','楽しい'],['家','住宅'],['コンビニ','コンビニエンスストア'],['切符','チケット'],['お客さん','お客様'],['かばん','バッグ'],['間違える','間違いをする'],['休み','休日'],['静か','静かな'],['ごみ','ゴミ'],['うさぎ','兎'],['りんご','林檎'],['探す','調べる']];for(let group of groups){group=group.map(a=>VOCAB_KANA[a]||a);if(group.includes(q.answer))group.forEach(a=>excluded.add(a))}let candidates=(window.VOCAB_DATA||[]).filter(x=>!excluded.has(x.answer)&&!(VOCAB_GLOSSES[x.answer]||[]).some(g=>gloss.has(g)));let same=shuffle([...new Set(candidates.filter(x=>x.type===q.type).map(x=>x.answer))]);let other=shuffle([...new Set(candidates.map(x=>x.answer).filter(a=>!same.includes(a)))]);return shuffle([q.answer,...same.concat(other).slice(0,3)])}

function vTotalExpired(){return vTotalDeadline!==null&&performance.now()>=vTotalDeadline}
function vUpdateTotalClock(){
  if(vTotalExpired()){vEndTotal();return}
  let left=Math.max(0,Math.ceil((vTotalDeadline-performance.now())/1000)),m=Math.floor(left/60),s=String(left%60).padStart(2,'0');
  let node=document.querySelector('#vClock');
  if(node)node.textContent=`◷ Sisa waktu total ${m}:${s}`;
}
function vEndTotal(){
  if(vFinishing)return;
  vEndedByTotal=true;
  vStop(true);
  for(let i=vAnswers.length;i<vQueue.length;i++)vAnswers.push({q:vQueue[i],ok:false,timeout:true,unanswered:true});
  vFinish();
}
function vEndEarly(){
  if(vFinishing)return;
  vEndedEarly=true;
  vStop(true);
  for(let i=vAnswers.length;i<vQueue.length;i++)vAnswers.push({q:vQueue[i],ok:false,timeout:false,unanswered:true});
  vFinish();
}

function vStart(){
  if(window.comboReset)window.comboReset();
  let pool=vPool();
  if(!pool.length||(window.cloudUser&&(!cloudReady||syncing)))return;
  let n=vCalcCount(pool.length);
  vLimitVal=n;
  let tmEl=document.querySelector('#vTimeMode');
  if(tmEl)vTimeMode=tmEl.value;
  let ttEl=document.querySelector('#vTotalTimer');
  if(ttEl)vTotalVal=+ttEl.value||300;
  let qsEl=document.querySelector('#vSeconds');
  vTime=vTimeMode==='question'?(+(qsEl?qsEl.value:10)||10):0;
  vQueue=shuffle([...pool]).slice(0,n);
  vStartedAt=Date.now();
  vIndex=0;vAnswers=[];vFinishing=false;vEndedByTotal=false;vEndedEarly=false;
  vTotalDeadline=vTimeMode==='total'?performance.now()+vTotalVal*1000:null;
  window.vocabActive=true;
  document.querySelector('#accountOpen').disabled=true;
  vQuestion();
  if(vTotalDeadline!==null){vUpdateTotalClock();vTotalInterval=setInterval(vUpdateTotalClock,200)}
}

function vQuestion(){
  clearInterval(vClock);vClock=null;
  clearTimeout(vNextTimer);vNextTimer=null;
  if(vTotalExpired()){vEndTotal();return}
  vAnswered=false;
  let q=vQueue[vIndex],opts=vChoices(q);
  vbox.innerHTML=`<div class="quiz-head"><button class="back" id="vQuit" type="button">← Kembali ke pengaturan</button><span class="eyebrow muted">KOSAKATA · INDONESIA → JEPANG</span></div>
    <div class="progress"><span style="width:${vIndex/vQueue.length*100}%"></span></div>
    <div class="card quiz-card">
      <div class="quiz-meta"><span>SOAL ${vIndex+1} / ${vQueue.length}</span><span>DAY ${String(q.day).padStart(2,'0')}</span></div>
      <div class="quiz-prompt">Apa bahasa Jepangnya?</div>
      <div class="vocab-question"></div>
      <div class="timer" id="vClock"></div>
      <div class="vocab-options" id="vOptions"></div>
      <div id="vFeedback" role="status"></div>
      <div id="vNextSlot"></div>
    </div>`;
  vbox.querySelector('.vocab-question').textContent=q.indonesian;
  const wrap=document.querySelector('#vOptions');
  for(let a of opts){
    let b=document.createElement('button');
    b.type='button';b.className='vocab-option';b.textContent=a;
    b.onclick=()=>vReveal(a,false);
    wrap.append(b);
  }
  document.querySelector('#vQuit').onclick=()=>{if(confirm('Akhiri sesi sekarang? Timer dimatikan, soal tersisa dihitung salah, dan hasil langsung ditampilkan.'))vEndEarly()};
  if(vTimeMode==='total'){
    vUpdateTotalClock();
  }else if(vTimeMode==='question'&&vTime){
    vEnd=performance.now()+vTime*1000;
    vUpdateClock();
    vClock=setInterval(vUpdateClock,100);
  }else{
    document.querySelector('#vClock').textContent='◷ Tanpa batas waktu';
  }
}

function vUpdateClock(){
  let node=document.querySelector('#vClock');if(!node)return;
  let left=Math.max(0,Math.ceil((vEnd-performance.now())/1000));
  node.textContent='◷ '+left+' detik';
  if(performance.now()>=vEnd)vReveal(null,true);
}

function vReveal(choice,timeout){
  if(vAnswered||vFinishing)return;
  if(vTotalExpired()){vEndTotal();return}
  if(vTimeMode==='question'&&vTime&&performance.now()>=vEnd)timeout=true;
  vAnswered=true;
  clearInterval(vClock);vClock=null;
  let q=vQueue[vIndex],ok=!timeout&&choice===q.answer;
  vAnswers.push({q,ok,timeout});
  let vCard=document.querySelector('#vocab .quiz-card');
  if(vCard){vCard.classList.remove('card-correct','card-wrong');void vCard.offsetWidth;vCard.classList.add(ok?'card-correct':'card-wrong')}
  if(window.playAnswerSound)window.playAnswerSound(ok);
  document.querySelectorAll('#vOptions button').forEach(b=>{
    b.disabled=true;
    if(b.textContent===q.answer)b.classList.add('correct');
    else if(!timeout&&b.textContent===choice)b.classList.add('wrong');
  });
  let feedback=document.querySelector('#vFeedback');
  feedback.className='answer '+(ok?'answer-correct':'answer-wrong');
  feedback.textContent=(timeout?'Waktu habis. ':ok?'Benar! ':'Belum tepat. ')+'Jawaban: '+q.answer;
  function vAdvance(){
    clearTimeout(vNextTimer);vNextTimer=null;
    if(vFinishing)return;
    if(vTotalExpired()){vEndTotal();return}
    vIndex++;
    if(vIndex>=vQueue.length)vFinish();
    else vQuestion();
  }
  let b=document.createElement('button');
  b.type='button';b.className='primary';
  b.innerHTML=(vIndex+1===vQueue.length?'Lihat hasil':'Soal berikutnya')+' <span>→</span>';
  b.onclick=vAdvance;
  document.querySelector('#vNextSlot').append(b);
  b.focus();
  if(ok){
    let note=document.createElement('p');
    note.className='auto-next';
    note.textContent=vIndex+1===vQueue.length?'Menyiapkan hasil…':'Lanjut otomatis ke soal berikutnya…';
    feedback.append(note);
    vNextTimer=setTimeout(()=>{if(vAnswered&&!vFinishing)vAdvance()},900);
  }
}

function vFmtDur(ms){let sec=Math.max(0,Math.round(ms/1000));let m=Math.floor(sec/60),s=sec%60;return m?m+' menit '+String(s).padStart(2,'0')+' detik':s+' detik'}
function vFmtClk(d){return d.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit',second:'2-digit'})}
function vTimerSummary(){
  if(vTimeMode==='question')return 'Per soal '+vTime+' detik';
  if(vTimeMode==='total')return 'Total '+Math.round(vTotalVal/60)+' menit'+(vEndedByTotal?' (habis)':'');
  return 'Tanpa batas waktu';
}

async function vFinish(){
  if(vFinishing)return;
  vFinishing=true;
  vStop();
  if(window.comboReset)window.comboReset(true);
  let changes={},perDay={};
  for(const a of vAnswers){
    changes[vKey(a.q)]=a.ok;
    let d=a.q.day;
    perDay[d]??={total:0,correct:0,timeout:0};
    perDay[d].total++;
    if(a.ok)perDay[d].correct++;
    if(a.timeout)perDay[d].timeout++;
  }
  let vNow=Date.now();
  let vTo=vAnswers.filter(a=>a.timeout).length;
  let correct=vAnswers.filter(a=>a.ok).length;
  let daysArr=Object.keys(perDay).map(Number).sort((a,b)=>a-b);
  let timerVal=vTimeMode==='question'?vTime:vTimeMode==='total'?vTotalVal:0;
  let h={
    mode:'vocabulary',
    mood:vMood,
    date:new Date(vNow).toISOString(),
    started_at:new Date(vStartedAt||vNow).toISOString(),
    duration_s:Math.max(0,Math.round((vNow-(vStartedAt||vNow))/1000)),
    timer_mode:vTimeMode||'none',
    timer_val:timerVal,
    ended_by_total:!!vEndedByTotal,
    timeouts:vTo,
    total:vAnswers.length,
    correct,
    days:daysArr,
    categories:[],
    perDay
  };
  vbox.innerHTML='<div class="card quiz-card"><p>Menyimpan hasil…</p></div>';
  let saved;
  if(window.cloudUser)saved=await cloudRecord({kind:'vocabulary',changes,history:h});
  else{Object.assign(stats.latest,changes);stats.history.push(h);saved=saveStats();renderStats()}
  if(typeof updateGarden==='function')try{updateGarden()}catch(_){}

  let acc=vAnswers.length?Math.round(correct/vAnswers.length*100):0;
  let rows=Object.entries(perDay).sort((a,b)=>+a[0]-+b[0]).map(([day,v])=>`<div class="session-day"><b>Day ${day}</b><span>${v.correct}/${v.total} benar</span></div>`).join('');
  let startD=new Date(vStartedAt||vNow),endD=new Date(vNow);
  let infoHtml=`<div class="session-info"><div class="session-info-title">Informasi sesi</div><div class="session-info-grid">
    <div><span>Mulai</span><b>${vFmtClk(startD)}</b></div>
    <div><span>Selesai</span><b>${vFmtClk(endD)}</b></div>
    <div><span>Waktu ditempuh</span><b>${vFmtDur(vNow-(vStartedAt||vNow))}</b></div>
    <div><span>Jumlah soal</span><b>${vAnswers.length}</b></div>
    <div><span>Pengaturan waktu</span><b>${vEsc(vTimerSummary())}</b></div>
    <div><span>Materi</span><b>Day ${daysArr.join(', ')}</b></div>
  </div></div>`;
  let missed=vAnswers.filter(a=>!a.ok);
  let reviewHtml=(missed.length?'<h3>Kata untuk diulang</h3>':'')+missed.map((a,i)=>`<div class="review-row"><div class="review-row-info"><b>${vEsc(a.q.indonesian)} · ${vEsc(a.q.answer)}</b><span>Day ${a.q.day}${a.unanswered?(a.timeout?' · belum dijawab (waktu habis)':' · belum dijawab'):a.timeout?' · waktu habis':''}</span></div><button type="button" class="report-btn" data-vrep="${i}" title="Laporkan kesalahan soal ini">⚑</button></div>`).join('');

  vbox.innerHTML=`<button class="back" id="vResBack" type="button">← Kembali ke pengaturan</button>
    <div class="card quiz-card">
      <div class="eyebrow" style="justify-content:center">✦ &nbsp; SESI KOSAKATA SELESAI</div>
      <h2 style="font:32px Georgia,serif;font-weight:400">${vEndedByTotal?'Waktu sesi habis':vEndedEarly?'Sesi diakhiri':'Kerja bagus!'}</h2>
      <p class="quiz-prompt">${vEndedByTotal||vEndedEarly?'Soal yang belum dijawab dihitung salah.':'Terus latih kosakata sedikit demi sedikit setiap hari.'}</p>
      <div class="result-number">${correct} / ${vAnswers.length}</div>
      ${(window.comboMax&&window.comboMax()>=3)?`<div class="combo-res-pill">🔥 Rekor Combo: <b>${window.comboMax()}×</b></div>`:''}
      <p class="quiz-prompt">jawaban benar · ${vAnswers.length-correct} perlu diulang</p>
      <div class="session-summary">
        <div class="session-stat-grid">
          <div><b>${acc}%</b><small>AKURASI SESI</small></div>
          <div><b>${vTo}</b><small>WAKTU HABIS</small></div>
          <div><b>${daysArr.length}</b><small>HARI DILATIH</small></div>
        </div>
        <div class="session-breakdown">
          <h3>Hasil per materi</h3>
          ${rows}
          <p>Mastery dihitung dari jawaban terakhir untuk setiap kosakata di seluruh sesi selesai.</p>
          ${saved?'':'<p class="save-warning">Hasil belum tersinkron. Buka menu akun untuk mencoba lagi.</p>'}
        </div>
      </div>
      ${infoHtml}
      <div class="review-list">${reviewHtml}</div>
      <div class="result-actions">
        <button class="primary" id="vAgain" type="button">Latihan lagi ↗</button>
        <button class="secondary" id="vShare" type="button">📤 Bagikan hasil</button>
        <button class="secondary" id="vHome" type="button">Ubah pengaturan</button>
      </div>
      <div class="ad-slot hidden" data-ad-slot="result"></div>
    </div>`;
  if(window.mountAllAdSlots)window.mountAllAdSlots();
  if(window.animateResultScore)window.animateResultScore(vbox,correct,vAnswers.length);
  document.querySelector('#vResBack').onclick=document.querySelector('#vHome').onclick=vSetup;
  document.querySelector('#vAgain').onclick=()=>vStart();
  let vs=document.querySelector('#vShare');
  if(vs)vs.onclick=()=>{
    let mTxt=daysArr.length===1?'Day '+String(daysArr[0]).padStart(2,'0'):daysArr.length+' Hari';
    let durS=Math.max(0,Math.round((now-(vStartedAt||now))/1000));
    let dTxt=durS<60?durS+' dtk':Math.floor(durS/60)+'m '+(durS%60)+'d';
    let cMax=window.comboMax?window.comboMax():0;
    if(window.openShareCard)openShareCard({badge:'LATIHAN KOTOBA',title:acc>=90?'Luar Biasa!':acc>=70?'Kerja Bagus!':'Terus Semangat!',hero:acc+'%',heroSub:correct+' / '+vAnswers.length+' kosakata benar',stats:[{label:'MATERI',value:mTxt},{label:cMax>=2?'MAX COMBO':'MOOD',value:cMax>=2?('🔥 '+cMax+'×'):(vMood==='casual'?'Santai':'Serius')},{label:'DURASI',value:dTxt}],note:'Kosakata makin nempel dengan latihan rutin.',filename:'zuttokanji-kotoba-'+acc+'.png'});
  };
  vbox.querySelectorAll('[data-vrep]').forEach(btn=>btn.onclick=()=>{
    let a=missed[Number(btn.dataset.vrep)];
    if(a&&window.openQuestionReport)openQuestionReport({mode:'vocabulary',day:a.q.day,question:a.q.indonesian,expected:a.q.answer,userAnswer:a.typed||''});
  });
}

function vStartLearn(){
  let pool=vPool().slice();
  if(!pool.length)return;
  for(let i=pool.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
  let idx=0,done=0,autoT=null,curDay=[...vSelected][0]||1;
  function stopL(){clearTimeout(autoT);autoT=null}
  function drawCard(){
    stopL();
    if(idx>=pool.length){
      vbox.innerHTML=`<button class="back" id="vlBack" type="button">← Kembali ke pengaturan</button><div class="card quiz-card learn-card"><div class="learn-eyebrow">SESI BELAJAR SELESAI ✦</div><h2 style="font:30px Georgia,serif;font-weight:400;margin:8px 0">Mantap! Semua kartu sudah dikenal.</h2><p class="quiz-prompt">Kamu telah meninjau ${done} kosakata Day ${String(curDay).padStart(2,'0')} tanpa tekanan waktu.</p><div class="result-actions"><button class="primary" id="vlToQuiz" type="button">Lanjut ke Kuis ↗</button><button class="secondary" id="vlAgain" type="button">Belajar lagi</button><button class="secondary" id="vlSet" type="button">Pengaturan</button></div></div>`;
      document.querySelector('#vlBack').onclick=document.querySelector('#vlSet').onclick=vSetup;
      document.querySelector('#vlAgain').onclick=vStartLearn;
      document.querySelector('#vlToQuiz').onclick=()=>{vSessionMode='quiz';vStart()};
      return;
    }
    let q=pool[idx];
    let opts=vChoices(q);
    let answered=false;
    vbox.innerHTML=`<div class="learn-top"><button class="back" id="vlBack" type="button">← Kembali ke pengaturan</button><div class="learn-meta"><span class="learn-chip">Day ${q.day}</span><span class="learn-count">Kartu ${idx+1} / ${pool.length}</span></div></div>
      <div class="learn-progress"><span style="width:${Math.round(idx/pool.length*100)}%"></span></div>
      <div class="card quiz-card learn-card" id="vlCard">
        <div class="learn-eyebrow">KENALI DULU · TANPA NILAI</div>
        <div class="bunpou-question" style="margin:12px 0 6px">${vEsc(q.indonesian)}</div>
        <div class="learn-prompt">Pilih bahasa Jepang yang tepat</div>
        <div class="learn-options" id="vlOpts">${opts.map(o=>`<button type="button" class="learn-opt" data-opt="${vEsc(o)}">${vEsc(o)}</button>`).join('')}</div>
        <div class="learn-reveal" id="vlReveal" hidden><div class="learn-answer"><b>${vEsc(q.answer)}</b><span>${vEsc(q.indonesian)}</span></div><button class="secondary learn-next" id="vlNext" type="button">Lanjut <span>→</span></button></div>
        <div class="learn-toast" id="vlToast" role="status"></div>
      </div>
      <div class="learn-foot"><button class="text-btn" id="vlSkip" type="button">Lewati kartu ini</button><button class="text-btn" id="vlReport" type="button">⚑ Lapor soal</button><button class="text-btn" id="vlEnd" type="button">Akhiri belajar</button></div>`;
    document.querySelector('#vlBack').onclick=document.querySelector('#vlEnd').onclick=()=>{stopL();vSetup()};
    document.querySelector('#vlSkip').onclick=()=>{stopL();idx++;drawCard()};
    document.querySelector('#vlReport').onclick=()=>{if(window.openQuestionReport)openQuestionReport({mode:'vocabulary',day:q.day,question:q.indonesian,expected:q.answer,userAnswer:''})};
    document.querySelector('#vlNext').onclick=()=>{stopL();idx++;drawCard()};
    vbox.querySelectorAll('#vlOpts button').forEach(btn=>btn.onclick=()=>{
      if(answered)return;
      answered=true;done++;
      let ok=btn.dataset.opt===q.answer;
      let card=document.querySelector('#vlCard');
      if(card){card.classList.remove('card-correct','card-wrong');void card.offsetWidth;card.classList.add(ok?'card-correct':'card-wrong')}
      if(window.playAnswerSound)window.playAnswerSound(ok);
      vbox.querySelectorAll('#vlOpts button').forEach(b=>{
        b.disabled=true;
        if(b.dataset.opt===q.answer)b.classList.add('is-right');
        else if(!ok&&b===btn)b.classList.add('is-wrong');
      });
      let rev=document.querySelector('#vlReveal');if(rev)rev.hidden=false;
      let tst=document.querySelector('#vlToast');if(tst)tst.textContent=ok?'Tepat! Lanjut otomatis…':'Belum tepat — perhatikan jawabannya ya.';
      if(ok){autoT=setTimeout(()=>{idx++;drawCard()},900)}
    });
  }
  drawCard();
}

let _vo=document.querySelector('#vocabOpen');if(_vo)_vo.onclick=()=>openVocabulary();
document.querySelector('#navVocab').onclick=()=>openVocabulary();
document.querySelector('#mobileVocab').onclick=()=>openVocabulary();
for(const id of ['navHome','navKanji','navBunpou','navLibrary','navVocab','navStudy','navPvp','navLeaderboard','navShop','coinBadge','mobileHome','mobileKanji','mobileBunpou','mobileLibrary','mobileVocab','mobileStudy','mobileExam','mobilePvp','mobileLeaderboard','mobileShop']){
  let el=document.getElementById(id);
  if(el)el.addEventListener('click',e=>{
    if(!window.vocabActive)return;
    if(!confirm('Akhiri sesi kosakata? Progres sesi ini tidak disimpan.')){e.preventDefault();e.stopImmediatePropagation()}
    else vStop();
  },true);
}
