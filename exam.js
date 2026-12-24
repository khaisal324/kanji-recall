// Mode ujian grup. Layar penuh, tanpa animasi, untuk guru/admin.
let examRoom=null,examState=null,examTimer=null,examActive=false,examLastRound=-1,examAnswered=false,examErrors=0;
let examPerf={materi:new Set(),hari:new Set(),benar:0,salah:0,kosong:0};

function examKey(){return 'kanji_exam_room'}
function examQuestion(d){
  if(!d)return null;
  if(d.kanji||d.reading)return {kanji:d.kanji,reading:d.reading,meaning:d.meaning,day:d.day};
  return null;
}
(function examAutoResume(){try{let saved=localStorage.getItem(examKey());if(!saved)return;window.addEventListener('load',()=>{setTimeout(()=>{if(!document.querySelector('#cloudStatus')||/Mode lokal/.test(document.querySelector('#cloudStatus').textContent))return;examOpenRoom(saved)},1200)})}catch(e){}})();
function examSetActive(on){examActive=on;window.pvpActive=on;document.querySelector('#accountOpen').disabled=on}
function examStop(){clearInterval(examTimer);examTimer=null;examSetActive(false)}
function examScreen(){document.body.classList.add('exam-mode');show('exam');activateNav('study')}
function examExit(){examStop();examRoom=null;localStorage.removeItem(examKey());document.body.classList.remove('exam-mode');show('study');document.querySelector('#navStudy').click()}
function examFmt(sec){sec=Math.max(0,Math.round(sec||0));let h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;return h?h+'j '+m+'m':m?m+'m '+String(s).padStart(2,'0')+'s':s+'s'}
function examClock(iso){let d=new Date(iso);return isNaN(d)?'—':d.toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short'})}
function examValue(node,text){node.textContent=text;return node}
function escapeText(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function examBytes(iso){let d=new Date(iso);return isNaN(d)?'—':d.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit',second:'2-digit'})}

const EXAM_LOCAL='exams_done_v1';
function examDoneList(){try{return JSON.parse(localStorage.getItem(EXAM_LOCAL)||'[]')}catch(e){return[]}}
function examDoneSave(list){try{localStorage.setItem(EXAM_LOCAL,JSON.stringify(list.slice(0,40)))}catch(e){}}
function examRecordDone(state){
  let key=examRoom;let list=examDoneList();
  if(list.some(x=>x.key===key))return;
  let ended=new Date(state.ended_at||state.now||Date.now());
  let started=new Date(state.started_at||ended);
  if(isNaN(started))started=ended;
  if(isNaN(ended))ended=new Date();
  list.unshift({key,title:state.title,code:state.code||'',value:state.my_value,correct:state.my_correct,total:state.total,
    started_at:started.toISOString(),ended_at:ended.toISOString(),duration:Math.max(0,Math.round((ended-started)/1000)),count:(state.players||[]).length});
  examDoneSave(list);
}

/* ---------- DAFTAR UJIAN ---------- */
function examOpen(){document.body.classList.remove('exam-mode');show('exam');activateNav('study');examHome()}
function examHome(){
  examSetActive(false);
  const box=document.querySelector('#exam');box.classList.add('exam-surface');
  box.innerHTML=`<button class="back" id="examBack">← Kembali ke grup belajar</button>
  <div class="exam-head"><div><div class="eyebrow"><span></span> MODE UJIAN · HANYA GRUP <i>✦</i></div><h1>Ujian kanji, <em>lebih tenang.</em></h1><p class="subtitle">Buat ujian untuk kelas atau grup belajar. Nilai 0–100 dihitung otomatis dari jawaban benar ÷ jumlah soal. Tanpa animasi, ringan untuk semua perangkat.</p></div><div class="exam-head-art" aria-hidden="true">試</div></div>
  <div class="exam-warn" id="examLightWarn" hidden>Mode ini memakai data dari server dan sudah dioptimalkan tanpa animasi.</div>
  <details class="card exam-create exam-panel" id="examCreate"><summary><span class="exam-sum-icon">＋</span><span><b>Jadwalkan ujian baru</b><small>Atur materi, jumlah soal, waktu, dan cara mulai.</small></span><i class="exam-chev">▾</i></summary>
    <form id="examForm">
      <label>Nama ujian<input class="answer-input" id="examTitle" maxlength="80" placeholder="Contoh: Ulangan Kanji Day 1–3" required></label>
      <p class="exam-label">Materi</p>
      <div class="exam-days" id="examDays"></div>
      <div class="exam-inline"><button type="button" class="text-btn" id="examAll">Pilih semua</button><button type="button" class="text-btn" id="examNone">Hapus pilihan</button><span id="examPoolHint" class="hint"></span></div>
      <div class="exam-field-row">
        <label>Jumlah soal<input class="answer-input" type="number" id="examLimit" min="1" value="10"></label>
        <label>Waktu per soal<select id="examSeconds"><option value="20">20 detik</option><option value="30" selected>30 detik</option><option value="45">45 detik</option><option value="60">60 detik</option><option value="90">90 detik</option><option value="120">2 menit</option></select></label>
        <label>Cara mulai<select id="examMode"><option value="manual">Oleh guru (manual)</option><option value="auto">Otomatis sesuai jadwal</option></select></label>
        <label>Jadwal mulai<input class="answer-input" type="datetime-local" id="examWhen" required></label>
      </div>
      <p class="hint">Peserta yang bergabung setelah waktu mulai tidak bisa ikut. Nilai langsung tersedia dalam format 0–100.</p>
      <p id="examCreateError" class="pvp-error" role="alert"></p>
      <button class="primary" type="submit">Simpan jadwal ujian <span>→</span></button>
    </form>
  </details>
  <section class="card exam-panel"><div class="exam-section-head"><div><div class="eyebrow muted">UJIAN SAYA</div><h2>Jadwal dan riwayat</h2></div><button class="text-btn" id="examRefresh">↻ Perbarui</button></div><div id="examList" aria-live="polite"><p class="hint">Memuat ujian…</p></div></section>
  <section class="card exam-panel"><div class="exam-section-head"><div><div class="eyebrow muted">HASIL DI PERANGKAT</div><h2>Nilai terakhir</h2></div><button class="text-btn" id="examClearLocal">Bersihkan</button></div><div id="examLocal"></div></section>`;
  document.querySelector('#examBack').onclick=()=>{show('study');document.querySelector('#navStudy').click()};
  examFillDays();examBindCreateForm();examLoadList();examRenderLocal();
  window.dispatchEvent(new Event('exam:opened'));
}
function examFillDays(){
  const wrap=document.querySelector('#examDays');
  const list=[1,2,3,4,5];
  let days=[...new Set(DATA.map(x=>x.day))].filter(d=>d<=28).sort((a,b)=>a-b);
  wrap.innerHTML=days.map(d=>`<label class="exam-day"><input type="checkbox" value="${d}" ${list.includes(d)?'checked':''}><span>Day ${String(d).padStart(2,'0')}</span><small>${DATA.filter(x=>x.day===d).length}</small></label>`).join('');
  const refresh=()=>{const sel=[...wrap.querySelectorAll('input:checked')].map(x=>+x.value);const pool=DATA.filter(x=>sel.includes(x.day)).length;const f=document.querySelector('#examLimit');f.max=pool||1;if(+f.value>pool)f.value=pool||1;document.querySelector('#examPoolHint').textContent=`${sel.length} hari · ${pool} soal tersedia`;document.querySelector('#examForm').querySelector('.primary').disabled=!pool};
  wrap.onchange=refresh;
  document.querySelector('#examAll').onclick=()=>{wrap.querySelectorAll('input').forEach(x=>x.checked=true);refresh()};
  document.querySelector('#examNone').onclick=()=>{wrap.querySelectorAll('input').forEach(x=>x.checked=false);refresh()};
  refresh();
  const when=document.querySelector('#examWhen');let soon=new Date(Date.now()+15*60000);soon.setMinutes(soon.getMinutes()-soon.getTimezoneOffset());when.value=soon.toISOString().slice(0,16);
}
function examBindCreateForm(){
  document.querySelector('#examForm').onsubmit=async e=>{
    e.preventDefault();
    const err=document.querySelector('#examCreateError');err.textContent='';
    const days=[...document.querySelectorAll('#examDays input:checked')].map(x=>+x.value);
    if(!days.length){err.textContent='Pilih minimal satu hari.';return}
    const active=document.querySelector('#examCreate').open;document.querySelector('#examCreate').open=true;
    let btn=e.currentTarget.querySelector('.primary');btn.disabled=true;btn.textContent='Menyimpan…';
    try{
      let {data,error}=await client.rpc('kanji_exam_create',{p_title:document.querySelector('#examTitle').value,p_days:days,p_seconds:+document.querySelector('#examSeconds').value,p_limit:Math.floor(+document.querySelector('#examLimit').value),p_start_mode:document.querySelector('#examMode').value,p_starts_at:new Date(document.querySelector('#examWhen').value).toISOString()});
      if(error)throw error;
      examLoadList();
      examToast('Ujian tersimpan. Kode: '+data.code);
      document.querySelector('#examTitle').value='';
    }catch(e2){err.textContent=e2.message}finally{btn.disabled=false;btn.innerHTML='Simpan jadwal ujian <span>→</span>'}
  };
  document.querySelector('#examRefresh').onclick=examLoadList;
  document.querySelector('#examClearLocal').onclick=()=>{if(confirm('Hapus daftar nilai di perangkat ini?')){examDoneSave([]);examRenderLocal()}};
}
let examToastTimer=null;
function examToast(text){let box=document.querySelector('#examToast');if(!box){box=document.createElement('div');box.id='examToast';document.querySelector('#exam').prepend(box)}box.textContent=text;box.classList.add('show');clearTimeout(examToastTimer);examToastTimer=setTimeout(()=>box.classList.remove('show'),4200)}
async function examLoadList(){
  const list=document.querySelector('#examList');if(!list)return;
  try{
    let {data,error}=await client.rpc('kanji_exam_list');if(error)throw error;
    if(!document.querySelector('#examList'))return;
    if(!data.length){list.innerHTML='<div class="study-empty"><span>試</span><b>Belum ada ujian</b><p>Buat ujian pertama untuk kelasmu. Kode room dibagikan otomatis.</p></div>';return}
    list.innerHTML=data.map(x=>{let state=x.past?'Selesai':(x.status==='playing'?'Sedang berjalan':'Terjadwal');let join=x.host_me?'Kelola →':'Masuk →';
      return `<div class="exam-row${x.past?' past':''}"><div class="exam-row-main"><div class="exam-row-title"><b>${escapeText(x.title)}</b><span class="exam-chip ${x.past?'off':'on'}">${state}</span>${x.host_me?'<span class="exam-chip host">GURU</span>':''}</div><small>${examClock(x.starts_at)} · ${x.total} soal · ${x.seconds} detik/soal · ${x.count} peserta</small><div class="exam-code">Kode <b>${escapeText(x.code)}</b><button class="text-btn" data-copy="${escapeText(x.code)}" type="button">Salin</button></div></div><button class="secondary exam-join" data-room="${escapeText(x.room_id)}" ${x.past&&!x.joined&&!x.host_me?'disabled':''}>${join}</button></div>`}).join('');
    list.querySelectorAll('[data-copy]').forEach(b=>b.onclick=async()=>{try{await navigator.clipboard.writeText(b.dataset.copy);b.textContent='Tersalin'}catch(e){b.textContent=b.dataset.copy}});
    list.querySelectorAll('.exam-join').forEach(b=>b.onclick=()=>examOpenRoom(b.dataset.room));
  }catch(e){list.innerHTML='<p class="pvp-error">Gagal memuat ujian: '+escapeText(e.message)+'</p>'}
}
function examRenderLocal(){
  const box=document.querySelector('#examLocal');if(!box)return;
  const list=examDoneList();
  if(!list.length){box.innerHTML='<p class="hint">Belum ada hasil ujian di perangkat ini.</p>';document.querySelector('#examClearLocal').hidden=true;return}
  box.innerHTML=list.map(x=>`<div class="exam-local-row"><div><b>${escapeText(x.title||'Ujian')}</b><small>${examClock(x.ended_at)} · ${examFmt(x.duration)}</small></div><strong>${x.value}<small>/100</small></strong><span class="hint">${x.correct}/${x.total} benar · ${x.count} peserta</span><button class="text-btn" type="button" data-xls-key="${escapeText(x.key)}">Excel</button></div>`).join('');
  box.querySelectorAll('[data-xls-key]').forEach(b=>b.onclick=()=>{let item=examDoneList().find(x=>x.key===b.dataset.xlsKey);if(item)examDownloadSummaryXls(item)})
}

/* ---------- ROOM UJIAN ---------- */
async function examOpenRoom(room){
  examRoom=room;localStorage.setItem(examKey(),room);examSetActive(true);examLastRound=-1;examAnswered=false;
  examScreen();
  document.querySelector('#exam').classList.remove('exam-surface');
  document.querySelector('#exam').innerHTML='<div class="exam-wrap"><p class="hint">Menyiapkan ujian…</p><p id="examError" class="pvp-error" role="status"></p><button class="secondary" id="examLeave">Keluar</button></div>';
  document.querySelector('#examLeave').onclick=examLeave;
  examLoop();
}
function examError(text){let e=document.querySelector('#examError');if(e)e.textContent=text}
async function examLeave(){
  if(!examRoom){examExit();return}
  let host=examState&&examState.host;
  let msg=host?'Ujian akan ditutup untuk semua peserta. Lanjutkan?':'Keluar dari ujian? Nilai tetap tersimpan jika ujian sudah selesai.';
  if(!confirm(msg))return;
  try{if(host)await client.rpc('kanji_exam_action',{p_room:examRoom,p_action:'close'});else await client.rpc('kanji_race_leave',{p_room:examRoom})}catch(e){}
  examExit();
}
async function examLoop(){
  if(!examRoom)return;
  try{
    let {data,error}=await client.rpc('kanji_exam_state',{p_room:examRoom});
    if(error)throw error;
    examState=data;examErrors=0;
    if(data.status==='waiting')examWaiting(data);
    else if(data.status==='playing')examPlaying(data);
    else examFinished(data);
    if(document.querySelector('#examToast')&&document.querySelector('#examToast').classList.contains('show'))examKeepToast();
  }catch(e){
    examError('Koneksi bermasalah: '+e.message+'. Mencoba lagi…');
    examErrors++;
    if(examErrors>=4){examStop();examSetActive(false);}
  }finally{
    if(examActive){clearTimeout(examTimer);examTimer=setTimeout(examLoop,2000)}
  }
}
function examKeepToast(){let t=document.querySelector('#examToast');if(t&&!t.isConnected)document.querySelector('#exam').prepend(t)}
function examWaiting(d){
  let box=document.querySelector('#exam .exam-wrap');
  if(!box||!box.dataset.waiting){
    document.querySelector('#exam').innerHTML=`<div class="exam-wrap exam-wait">
      <div class="exam-top"><button class="back" id="examLeaveTop">← Keluar</button><span class="eyebrow muted">ROOM UJIAN</span></div>
      <div class="card exam-panel">
        <div class="exam-eyebrow">MENUNGGU DIMULAI</div>
        <h1 class="exam-title" id="exTitle"></h1>
        <p class="exam-sub" id="exSub"></p>
        <div class="exam-code big">Kode ujian <b id="exCode"></b><button class="text-btn" id="exCopy" type="button">Salin</button></div>
        <div class="exam-countdown" id="exCountdown" aria-live="polite"></div>
        <div class="exam-meta" id="exMeta"></div>
        <div class="exam-roster" id="exRoster"></div>
        <div class="exam-host-actions" id="exHost"></div>
        <p class="hint">Peserta yang bergabung setelah waktu mulai tidak bisa ikut. Ujian memulai otomatis bila dijadwalkan atau setelah guru menekan tombol mulai.</p>
      </div>
      <p id="examError" class="pvp-error" role="status"></p></div>`;
    document.querySelector('#exam .exam-wrap').dataset.waiting='1';
    document.querySelector('#examLeaveTop').onclick=examLeave;
  }
  document.querySelector('#exTitle').textContent=d.title;
  document.querySelector('#exSub').textContent=`Diadakan oleh ${d.host_name}. ${d.total} soal · ${d.seconds} detik per soal · dimulai ${d.start_mode==='auto'?'otomatis':'oleh guru'}.`;
  document.querySelector('#exCode').textContent=d.code||'—';
  let copy=document.querySelector('#exCopy');copy.onclick=async()=>{try{await navigator.clipboard.writeText(d.code);copy.textContent='Tersalin'}catch(e){copy.textContent=d.code}};
  let cd=document.querySelector('#exCountdown');
  if(d.countdown>0){cd.innerHTML=`<span>Mulai dalam</span><b>${examFmt(d.countdown)}</b>`}
  else if(d.start_mode==='manual'){cd.innerHTML='<span>Menunggu</span><b>guru memulai ujian</b>'}
  else{cd.innerHTML='<span>Segera</span><b>memulai…</b>'}
  document.querySelector('#exMeta').innerHTML=`<span>Mulai <b>${examClock(d.starts_at)}</b></span><span>Peserta <b id="exCount">${d.players.length}</b></span><span>Mode <b>Tanding ujian</b></span>`;
  document.querySelector('#exRoster').innerHTML='<p class="exam-roster-title">Peserta</p>'+d.players.map(p=>`<span class="exam-pill">${escapeText(p.name)}${p.me?' (kamu)':''}</span>`).join('');
  let hostBox=document.querySelector('#exHost');
  if(d.host){
    hostBox.innerHTML=`<div class="exam-btn-row"><button class="primary" id="exStart" ${d.status!=='waiting'?'disabled':''}>Mulai sekarang <span>→</span></button><button class="secondary" id="exClose">Tutup ujian</button></div>`;
    document.querySelector('#exStart').onclick=async()=>{let b=document.querySelector('#exStart');b.disabled=true;b.textContent='Memulai…';try{let {error}=await client.rpc('kanji_exam_start',{p_room:examRoom});if(error)throw error;examLoop()}catch(e){examError(e.message);b.disabled=false;b.innerHTML='Mulai sekarang <span>→</span>'}};
    document.querySelector('#exClose').onclick=async()=>{if(!confirm('Tutup ujian ini? Peserta tidak bisa masuk lagi.'))return;try{let {error}=await client.rpc('kanji_exam_action',{p_room:examRoom,p_action:'close'});if(error)throw error;examExit()}catch(e){examError(e.message)}};
  }else{
    hostBox.innerHTML='<button class="secondary" id="exLeave2">Keluar dari room</button>';
    document.querySelector('#exLeave2').onclick=examLeave;
  }
}
function examPlaying(d){
  if(d.round!==examLastRound){
    examLastRound=d.round;examAnswered=false;examPerf={materi:new Set(),hari:new Set(),benar:0,salah:0,kosong:0};
    document.querySelector('#exam').innerHTML=`<div class="exam-play">
      <div class="exam-top"><span class="eyebrow muted">UJIAN · SOAL <b id="exRound">${d.round+1}</b> / ${d.total}</span><span class="exam-spacer"></span><span class="exam-timer-simple" id="exTimer">${d.remaining}s</span></div>
      <p class="exam-hintline" id="exHintline">Mode ujian · nilai 0–100 · tanpa animasi</p>
      <div class="progress exam-progress"><span id="exProgress" style="width:${d.round/d.total*100}%"></span></div>
      <div class="exam-question"><div class="exam-kanji" id="exKanji"></div></div>
      <form class="exam-answer" id="exForm" autocomplete="off"><input class="answer-input" id="exInput" autocomplete="off" autocorrect="off" data-form-type="other" name="practice-${Math.random().toString(36).slice(2)}" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="Ketik cara baca (hiragana/romaji)" aria-label="Jawaban" required><div class="answer-tools"><span> benar terdeteksi otomatis </span><button type="button" id="exSkip">Lewati</button></div></form>
      <p class="exam-feedback" id="exFeedback" role="status"></p>
      <div class="exam-live" id="exLive"></div>
      <div class="exam-mini" id="exMini"></div>
      <p id="examError" class="pvp-error" role="status"></p></div>`;
    let q=examQuestion(d);window.examCurrent=q;
    window.examPrestart=(d.remaining||0)>(d.seconds||0);
    document.querySelector('#exKanji').textContent=(d.kanji||(q&&q.kanji))||'…';
    document.querySelector('#exForm').onsubmit=e=>{e.preventDefault();examSubmit()};
    let input=document.querySelector('#exInput');
    input.addEventListener('input',()=>{let typed=input.value.trim();if(!typed||examAnswered)return;let cur=examQuestion(d)||{},char=d.kanji||cur.kanji;let item=char?DATA.find(x=>x.kanji===char):null;if(!item&&cur.reading)item={reading:cur.reading};if(!item)return;let valid=item.reading.split(/[、,／/]/).map(normalize);if(valid.includes(normalize(typed))||answerMatches(typed,item.reading))examSubmit()});
    document.querySelector('#exSkip').onclick=()=>{if(!examAnswered){let i=document.querySelector('#exInput');i.value='zz-lewati';examSubmit()}};
    if(window.examPrestart){input.disabled=true;input.placeholder='Bersiap… soal segera dimulai'}
    else input.focus({preventScroll:true});
    if(window.fitExamKanji)fitExamKanji();
  }
  document.querySelector('#exTimer').textContent=d.remaining+'s';
  document.querySelector('#exRound').textContent=d.round+1;
  document.querySelector('#exProgress').style.width=(d.round/d.total*100)+'%';
  // live info (ringan)
  let live=document.querySelector('#exLive');live.innerHTML=`<span>Terjawab <b>${d.my_attempts}</b>/${d.total}</span><span>Benar <b>${d.my_correct}</b></span><span>Nilai sementara <b>${d.my_value ?? 0}</b>/100</span>`;
  let mini=document.querySelector('#exMini');mini.innerHTML=`<span>Peserta ${d.players.filter(p=>!p.forfeited).length}</span><span>Sisa waktu total ${examFmt(Math.max(0,(d.remaining||0)+(d.total-d.round-1)*(d.seconds||0)))}</span>`;
  let input=document.querySelector('#exInput');
  if(input&&d.closed){input.disabled=true}
  let prestart=(d.remaining||0)>(d.seconds||0);
  if(input&&!examAnswered){
    if(prestart&&!input.disabled){input.disabled=true;input.placeholder='Bersiap… soal segera dimulai'}
    else if(!prestart&&input.disabled&&!d.closed){input.disabled=false;input.placeholder='Ketik cara baca (hiragana/romaji)';input.focus({preventScroll:true})}
  }
  if(prestart){let t=document.querySelector('#exTimer');if(t)t.textContent='mulai '+Math.max(0,(d.remaining||0)-(d.seconds||0))+'s'}
}
async function examSubmit(){
  if(examAnswered||!examRoom)return;examAnswered=true;
  let input=document.querySelector('#exInput');let answer=input?input.value.trim():'';
  if(input)input.readOnly=true;
  try{
    let cur=window.examCurrent||{};
    let kana=normalize(answer);
    let curValid=cur.reading?cur.reading.split(/[、,／/]/).map(normalize):[];
    let asRomaji=!!cur.reading&&answerMatches(answer,cur.reading);
    let send=kana;
    if(asRomaji&&!curValid.includes(kana))send=cur.reading.split(/[、,／/]/)[0];
    let {data,error}=await client.rpc('kanji_race_submit',{p_room:examRoom,p_round:examState.round,p_answer:send});
    if(error)throw error;
    let fb=document.querySelector('#exFeedback');
    if(fb){fb.className='exam-feedback '+(data.correct?'ok':'miss');fb.textContent=(data.correct?'Benar. ':'Belum tepat. ')+'Jawaban: '+data.reading+' · '+data.meaning}
    examPerf[data.correct?'benar':'salah']++;examPerf.hari.add(examState?examState.round:0);
  }catch(e){
    examAnswered=false;
    if(input)input.readOnly=false;
    examError(e.message+'. Tunggu soal berikutnya bila waktu sudah habis.');
  }
}
function examFinished(d){
  examStop();
  document.querySelector('#exam').classList.remove('exam-surface');
  let ended=d.ended_at?new Date(d.ended_at):new Date();
  let started=d.started_at?new Date(d.started_at):ended;
  let startIso=isNaN(started)?new Date().toISOString():started.toISOString();
  let endIso=isNaN(ended)?new Date().toISOString():ended.toISOString();
  let duration=Math.max(0,Math.round((ended-started)/1000));
  let total=d.total||d.round+1;
  let unanswered=Math.max(0,(d.my_attempts||0)-(d.my_correct||0));
  let rows=d.players.map((p,i)=>`<div class="exam-score-row ${p.me?'me':''}"><span>${i+1}</span><b>${escapeText(p.name)}${p.me?' (kamu)':''}</b><small>${p.correct}/${total} benar${p.forfeited?' · keluar':''}</small><strong>${p.value}</strong></div>`).join('');
  let myRank=d.players.findIndex(p=>p.me)+1;
  let stats=d.stats||{};
  document.querySelector('#exam').innerHTML=`<div class="exam-wrap exam-done">
    <button class="back" id="examDoneBack">← Kembali ke daftar ujian</button>
    <div class="card exam-panel exam-result">
      <div class="exam-eyebrow">UJIAN SELESAI</div>
      <h1 class="exam-title">${escapeText(d.title)}</h1>
      ${d.my_value!=null?`<div class="exam-big-value">${d.my_value}<small>/100</small></div><p class="exam-sub">Nilai kamu · ${d.my_correct||0} benar dari ${total} soal${myRank?' · peringkat '+myRank:''}</p>`:`<p class="exam-sub">Kamu tidak mengerjakan soal pada ujian ini.</p>`}
      <div class="exam-info-grid">
        <div><span>Mulai</span><b>${examClock(startIso)}</b></div>
        <div><span>Selesai</span><b>${examClock(endIso)}</b></div>
        <div><span>Waktu ditempuh</span><b>${examFmt(duration)}</b></div>
        <div><span>Jumlah soal</span><b>${total}</b></div>
        <div><span>Waktu per soal</span><b>${d.seconds} detik</b></div>
        <div><span>Animasi</span><b>Nonaktif</b></div>
        <div><span>Rata-rata kelas</span><b>${stats.average??'—'}/100</b></div>
        <div><span>Peserta</span><b>${d.players.length}</b></div>
      </div>
      <div class="exam-note">Nilai = jawaban benar ÷ jumlah soal × 100 (dibulatkan). Garis waktu: mulai ${examClock(startIso)}, selesai ${examClock(endIso)}, ditempuh ${examFmt(duration)}.</div>
      <div class="exam-btn-row">
        ${d.host?'<button class="primary" id="examXls">Unduh nilai Excel <span>↓</span></button>':''}
        <button class="secondary" id="examCopyText">Salin rekap</button>
        <button class="secondary" id="examDoneExit">Selesai</button>
      </div>
      <div class="exam-score-head"><b>Nilai peserta</b><small>Skor 0–100</small></div>
      <div class="exam-score-list">${rows||'<p class="hint">Belum ada nilai.</p>'}</div>
    </div>
    <p id="examError" class="pvp-error" role="status"></p></div>`;
  examRecordDone(d);
  document.querySelector('#examDoneBack').onclick=examExit;
  document.querySelector('#examDoneExit').onclick=examExit;
  document.querySelector('#examCopyText').onclick=async()=>{
    try{await navigator.clipboard.writeText(examRecapText(d,total));document.querySelector('#examCopyText').textContent='Tersalin'}catch(e){document.querySelector('#examCopyText').textContent='Gagal menyalin'}
  };
  if(d.host){document.querySelector('#examXls').onclick=()=>examDownloadXls(d,total);window.examExamSummary=d}
}
function examRecapText(d,total){
  let head=['Ujian: '+d.title,'Mulai: '+examClock(d.started_at),'Selesai: '+examClock(d.ended_at),'Jumlah soal: '+total,'','Nama;Benar;Nilai'].join('\n');
  return head+'\n'+d.players.map((p,i)=>`${p.name};${p.correct};${p.value}`).join('\n');
}
let xlsxLoading=null;
function loadXlsx(){if(window.XLSX)return Promise.resolve();if(xlsxLoading)return xlsxLoading;xlsxLoading=new Promise((ok,bad)=>{let sc=document.createElement('script');sc.src='xlsx.min.js?v=43';sc.onload=ok;sc.onerror=()=>{xlsxLoading=null;bad(new Error('Pustaka Excel gagal dimuat'))};document.head.append(sc)});return xlsxLoading}
function examDownloadSummaryXls(item){loadXlsx().then(()=>{if(!window.XLSX)return;let ws=XLSX.utils.json_to_sheet([{Ujian:item.title,Tanggal:examClock(item.ended_at),'Nilai (0-100)':item.value,'Benar':item.correct,'Jumlah soal':item.total,'Waktu ditempuh':examFmt(item.duration)}]);let wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Nilai');XLSX.writeFile(wb,'nilai-'+String(item.title||'ujian').replace(/[^A-Za-z0-9_-]+/g,'-').slice(0,40)+'.xlsx')}).catch(()=>{if(window.showToast)showToast('Excel gagal dimuat; periksa koneksi lalu coba lagi.','bad');else alert('Excel gagal dimuat; periksa koneksi lalu coba lagi.')})}
function examDownloadXls(d,total){loadXlsx().then(()=>examDownloadXlsNow(d,total)).catch(()=>examDownloadXlsNow(d,total,true));}
function examDownloadXlsNow(d,total,forceCsv){
  let rows=d.players.map((p,i)=>({No:i+1,Nama:p.name,Nilai:p.value,Benar:p.correct,TotalSoal:total,Selesai:d.ended_at?new Date(d.ended_at).toLocaleString('id-ID'):''}));
  if(window.XLSX&&!forceCsv){
    let ws=XLSX.utils.json_to_sheet(rows);
    ws['!cols']=[{wch:6},{wch:28},{wch:8},{wch:9},{wch:11},{wch:22}];
    let wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Nilai');
    XLSX.writeFile(wb,'nilai-ujian-'+String(d.title||'ujian').replace(/[^A-Za-z0-9_-]+/g,'-').slice(0,40)+'.xlsx');
    return;
  }
  let csv='No,Nama,Nilai,Benar,Total Soal\n'+rows.map(r=>`${r.No},"${r.Nama.replace(/"/g,'""')}",${r.Nilai},${r.Benar},${r.TotalSoal}`).join('\n');
  let blob=new Blob([csv],{type:'text/csv;charset=utf-8'});
  let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='nilai-ujian.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
window.examOpen=examOpen;window.examOpenRoom=examOpenRoom;
document.addEventListener('click',e=>{let b=e.target.closest('#homeExam');if(b)examOpen()});
