const boardPage=document.querySelector('#leaderboard');let boardToken=0, boardMidnightTimer=null, boardSelectedDay=null;
function escapeBoard(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function wibTodayStr(){return new Date(Date.now()+7*3600000).toISOString().slice(0,10)}
function shiftDateStr(iso,delta){let d=new Date(iso+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+delta);return d.toISOString().slice(0,10)}
function fmtBoardDayLabel(iso){return new Date(iso+'T00:00:00Z').toLocaleDateString('id-ID',{weekday:'short',day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})}

function openLeaderboard(){
  if(window.pvpActive){if(window.showToast)showToast('Selesaikan atau tinggalkan pertandingan terlebih dahulu.','warn');else alert('Selesaikan atau tinggalkan pertandingan terlebih dahulu.');return}
  if(!document.querySelector('#quiz').classList.contains('hidden')){if(!confirm('Akhiri sesi latihan? Progres sesi tidak akan disimpan.'))return;stop()}
  show('leaderboard');activateNav('leaderboard');clearTimeout(boardMidnightTimer);
  let token=++boardToken;boardSelectedDay=null;
  if(!window.cloudUser){
    boardPage.innerHTML=`<button class="back" id="boardBack">← Kembali ke beranda</button><div class="card pvp-panel"><div class="eyebrow muted">PAPAN PERINGKAT</div><h2 class="pvp-title">Belajar bersama.</h2><p class="quiz-prompt">Masuk untuk melihat leaderboard dan memilih username.</p><button class="primary" id="boardLogin">Masuk / Daftar <span>↗</span></button></div>`;
    document.querySelector('#boardBack').onclick=boardHome;
    document.querySelector('#boardLogin').onclick=()=>document.querySelector('#accountOpen').click();
    return;
  }
  let today=wibTodayStr(),minDay=shiftDateStr(today,-90);
  boardPage.innerHTML=`<button class="back" id="boardBack">← Kembali ke beranda</button>
    <div class="eyebrow"><span></span> BELAJAR BERSAMA <i>✦</i></div>
    <h1>Sedikit demi sedikit,<br><em>terus bertumbuh.</em></h1>
    <p class="subtitle">Setiap latihan berarti. Lihat kemajuan bersama komunitas.</p>
    <div class="board-layout">
      <section class="card board-main">
        <div class="board-heading">
          <div>
            <div class="eyebrow muted" id="boardDayEyebrow">HARI INI · RESET 00.00 WIB</div>
            <h2 class="pvp-title">Leaderboard <span>✳</span></h2>
          </div>
          <button class="text-btn" id="boardRefresh">↻ Perbarui</button>
        </div>
        <div class="board-date-bar" role="region" aria-label="Pilih tanggal peringkat">
          <button type="button" class="board-day-chip active" id="boardBtnToday">Hari ini</button>
          <button type="button" class="board-day-chip" id="boardBtnYesterday">Kemarin</button>
          <div class="board-date-nav">
            <button type="button" class="board-day-step" id="boardPrevDay" aria-label="Tanggal sebelumnya">‹</button>
            <input type="date" id="boardDateInput" value="${today}" min="${minDay}" max="${today}" aria-label="Pilih tanggal leaderboard">
            <button type="button" class="board-day-step" id="boardNextDay" aria-label="Tanggal berikutnya" disabled>›</button>
          </div>
        </div>
        <p class="board-explain" id="boardExplain">Skor = jumlah jawaban benar × akurasi. Contoh: 8 benar dari 10 soal menghasilkan 8 × 80% = 6,40 poin. Hanya latihan pribadi dan PvP yang selesai hari ini (WIB) yang dihitung. Peringkat dimulai ulang setiap pukul 00.00 WIB. Peringkat 1–3 saat hari berakhir mendapat badge bertanggal.</p>
        <div id="boardList" aria-live="polite" class="board-list">Memuat peringkat…</div>
        <p class="board-disclaimer">Menampilkan 100 pemain teratas serta peringkatmu jika di luar 100 besar. Latihan harus tersinkron sebelum pukul 00.00 WIB untuk masuk peringkat dan badge hari itu. Skor masih dapat dimanipulasi; bukan untuk kompetisi resmi.</p>
      </section>
      <aside class="card board-profile">
        <div class="eyebrow muted">PROFIL PUBLIK</div>
        <h2 class="pvp-title">Username &amp; Nama</h2>
        <p class="board-explain">Hanya username dan statistik yang ditampilkan di leaderboard publik, bukan email atau nama asli.</p>
        <form id="boardProfile">
          <label for="boardUsername">Username</label>
          <input id="boardUsername" type="text" minlength="3" maxlength="20" pattern="[A-Za-z0-9_]{3,20}" required placeholder="Contoh: kanji_learner" autocomplete="nickname">
          <small>3–20 karakter: huruf, angka, dan garis bawah.</small>
          <label for="boardFullName">Nama asli <span class="muted">(untuk rapor guru)</span></label>
          <input id="boardFullName" type="text" maxlength="60" placeholder="Contoh: Budi Santoso" autocomplete="name">
          <small>Hanya tampil di rapor guru grup belajarmu, bukan di papan peringkat publik.</small>
          <label class="board-checkbox"><input id="boardVisible" type="checkbox"> Tampilkan saya di leaderboard</label>
          <button class="primary" type="submit">Simpan profil <span>↗</span></button>
        </form>
        <p id="boardMessage" class="account-message" role="status"></p>
        <p class="board-disclaimer">Jika tidak dicentang, profil tidak muncul di peringkat dan badge tidak terlihat oleh lawan PvP. Menyimpan profil tidak mengubah akun atau email.</p>
        <div class="badge-collection"><div class="eyebrow muted">KOLEKSI PENCAPAIAN</div><h3>Badge saya</h3><div id="myBadgeList">Memuat badge…</div></div>
      </aside>
    </div>`;

  document.querySelector('#boardBack').onclick=boardHome;
  document.querySelector('#boardRefresh').onclick=()=>loadBoard(token,boardSelectedDay);
  document.querySelector('#boardProfile').onsubmit=saveBoardProfile;
  wireBoardDateControls(token);
  loadProfile(token);
  loadBoard(token,null);
  loadMyBadges(token);
  scheduleBoardMidnight(token);
}

function wireBoardDateControls(token){
  let btnToday=document.querySelector('#boardBtnToday');
  let btnYest=document.querySelector('#boardBtnYesterday');
  let btnPrev=document.querySelector('#boardPrevDay');
  let btnNext=document.querySelector('#boardNextDay');
  let input=document.querySelector('#boardDateInput');
  if(!input)return;
  function selectDay(dayStr){
    let today=wibTodayStr(),minDay=shiftDateStr(today,-90);
    input.max=today;input.min=minDay;
    if(!dayStr||dayStr>=today){boardSelectedDay=null;input.value=today}
    else{
      if(dayStr<minDay)dayStr=minDay;
      boardSelectedDay=dayStr;input.value=dayStr;
    }
    let yest=shiftDateStr(today,-1);
    btnToday.classList.toggle('active',!boardSelectedDay);
    btnYest.classList.toggle('active',boardSelectedDay===yest);
    btnNext.disabled=!boardSelectedDay;
    btnPrev.disabled=(boardSelectedDay||today)<=minDay;
    loadBoard(token,boardSelectedDay);
  }
  btnToday.onclick=()=>selectDay(null);
  btnYest.onclick=()=>selectDay(shiftDateStr(wibTodayStr(),-1));
  btnPrev.onclick=()=>selectDay(shiftDateStr(boardSelectedDay||wibTodayStr(),-1));
  btnNext.onclick=()=>selectDay(shiftDateStr(boardSelectedDay||wibTodayStr(),1));
  input.onchange=()=>{if(input.value)selectDay(input.value)};
}

function fmtSec(v){if(v==null)return '—';v=Math.round(v);if(v<90)return v+' dtk';let m=Math.round(v/60);return m<90?m+' mnt':(m/60).toFixed(1)+' jam'}
function fmtDurLong(v){if(v==null||isNaN(v))return '—';v=Math.max(0,Math.round(v));if(v<60)return v+' dtk';let m=Math.floor(v/60),s=v%60;if(m<60)return m+' mnt'+(s?' '+s+' dtk':'');let h=Math.floor(m/60),rm=m%60;return h+' jam'+(rm?' '+rm+' mnt':'')}
function fmtWibDateTime(iso){if(!iso)return '—';let d=new Date(iso);return isNaN(d)?'—':d.toLocaleString('id-ID',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'})}
function fmtWibTime(iso){if(!iso)return '—';let d=new Date(iso);return isNaN(d)?'—':d.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit',second:'2-digit',timeZone:'Asia/Jakarta'})}

let teacherXlsxLoading=null;
function loadTeacherXlsx(){
  if(window.XLSX)return Promise.resolve();
  if(teacherXlsxLoading)return teacherXlsxLoading;
  teacherXlsxLoading=new Promise((ok,bad)=>{
    let sc=document.createElement('script');
    sc.src='xlsx.min.js?v=43';
    sc.onload=ok;
    sc.onerror=()=>{teacherXlsxLoading=null;bad(new Error('Pustaka Excel gagal dimuat'))};
    document.head.append(sc);
  });
  return teacherXlsxLoading;
}

function fmtTimerLabel(mode,val,endedByTotal){
  if(!mode)return '—';
  let base=mode==='question'?('Per soal '+(val||0)+' dtk'):mode==='total'?('Total '+fmtDurLong(val||0)):mode==='none'?'Tanpa timer':mode;
  return endedByTotal?base+' (habis)':base;
}
function fmtMateriLabel(days,cats,mode){
  const catNames={verb:'Kata kerja',iadj:'Sifat-i',naadj:'Sifat-na'};
  if(Array.isArray(cats)&&cats.length)return cats.map(c=>catNames[c]||c).join(', ');
  if(Array.isArray(days)&&days.length){
    let sorted=[...days].map(Number).filter(n=>!isNaN(n)).sort((a,b)=>a-b);
    let pfx=mode==='bunpou'?'Bab ':'Day ';
    let unit=mode==='bunpou'?'bab':'hari';
    if(sorted.length<=5)return pfx+sorted.join(', ');
    return pfx+sorted[0]+'–'+sorted[sorted.length-1]+' ('+sorted.length+' '+unit+')';
  }
  return '—';
}

async function loadTeacherPanel(token){
  let slot=document.querySelector('#teacherSlot');if(!slot)return;
  try{
    let {data,error}=await client.rpc('kanji_teacher_groups');if(error)throw error;
    if(token!==boardToken||!slot.isConnected)return;
    if(!data||!data.is_teacher){slot.innerHTML='';return}
    if(window.setAdStaffStatus)window.setAdStaffStatus(true);
    let groups=Array.isArray(data.groups)?data.groups:[];
    if(!groups.length){
      slot.innerHTML=`<section class="card board-admin teacher-panel"><div class="board-admin-head"><div><div class="eyebrow muted">KHUSUS GURU</div><h2 class="pvp-title">Rapor Siswa <span>✳</span></h2></div><span class="board-admin-tag">Guru</span></div><p class="board-explain">Akun Anda memiliki akses guru, tetapi belum menjadi ketua/admin di Grup Belajar mana pun. Buka menu <b>Grup belajar</b> untuk membuat atau mengelola grup kelas.</p></section>`;
      return;
    }
    let state={groupId:groups[0].id,days:14,mode:'all',materi:'all',search:'',tab:'students',weeklyFilter:'all',studentFilter:'',report:null};
    slot.innerHTML=`<section class="card board-admin teacher-panel">
      <div class="board-admin-head">
        <div>
          <div class="eyebrow muted">KHUSUS GURU · PENGGANTI SCREENSHOT</div>
          <h2 class="pvp-title">Rapor Aktivitas Siswa <span>✳</span></h2>
        </div>
        <span class="board-admin-tag">Guru</span>
      </div>
      <p class="board-explain">Pilih <b>Materi (Day / Bab)</b> yang ditugaskan untuk otomatis melihat <b>attempt nilai tertinggi</b> tiap siswa beserta durasi, format timer, timeout, dan waktu tercatat di server. Nama memprioritaskan <b>Nama asli</b> profil siswa.</p>
      <div class="teacher-controls">
        <label><span>Grup kelas</span><select id="tGroup">${groups.map(g=>`<option value="${escapeBoard(g.id)}">${escapeBoard(g.name)} (${Number(g.member_count)} anggota)</option>`).join('')}</select></label>
        <label><span>Rentang</span><select id="tDays"><option value="1">Hari ini (24 jam)</option><option value="7">7 hari terakhir</option><option value="14" selected>14 hari terakhir</option><option value="30">30 hari terakhir</option><option value="90">90 hari terakhir</option></select></label>
        <label><span>Jenis</span><select id="tMode"><option value="all">Semua (Kanji, Kotoba &amp; Bunpou)</option><option value="kanji">Kanji saja</option><option value="vocabulary">Kotoba saja</option><option value="bunpou">Bunpou saja</option></select></label>
        <label><span>Materi (Day/Bab)</span><select id="tMateri"><option value="all">Semua materi</option></select></label>
        <label><span>Cari siswa</span><input type="search" id="tSearch" placeholder="Ketik nama siswa…" autocomplete="off"></label>
      </div>
      <div class="teacher-bar">
        <div class="teacher-tabs" role="tablist">
          <button type="button" class="board-day-chip active" id="tTabStudents" role="tab" aria-selected="true">Rapor Nilai Tertinggi</button>
          <button type="button" class="board-day-chip" id="tTabSessions" role="tab" aria-selected="false">Detail Sesi</button>
          <button type="button" class="board-day-chip" id="tTabWeekly" role="tab" aria-selected="false">📅 Keaktifan Mingguan</button>
          <button type="button" class="board-day-chip" id="tTabTasks" role="tab" aria-selected="false">📌 Tugas &amp; Pengumuman</button>
        </div>
        <div class="teacher-actions">
          <button type="button" class="text-btn" id="tReload">↻ Muat ulang</button>
          <button type="button" class="secondary" id="tExport">⬇ Unduh Excel (.xlsx)</button>
        </div>
      </div>
      <div id="tFilterChip" class="teacher-filter-chip hidden"></div>
      <div id="tBody" class="teacher-body" aria-live="polite">Memuat rapor siswa…</div>
    </section>`;

    const bodyEl=slot.querySelector('#tBody');
    const chipEl=slot.querySelector('#tFilterChip');
    const materiEl=slot.querySelector('#tMateri');

    function sessionMateriKey(s){
      if(Array.isArray(s.categories)&&s.categories.length)return 'cat:'+[...s.categories].sort().join(',');
      if(Array.isArray(s.days)&&s.days.length){
        let sorted=[...new Set(s.days.map(Number).filter(n=>!isNaN(n)))].sort((a,b)=>a-b);
        if(sorted.length===1)return 'day:'+sorted[0];
        if(sorted.length>1)return 'combo:'+sorted.join(',');
      }
      return '';
    }
    function materiKeyLabel(key,modeOverride){
      let m=modeOverride||state.mode;
      if(!key||key==='all')return 'Semua materi';
      if(key.startsWith('day:'))return (m==='bunpou'?'Bab ':'Day ')+key.slice(4);
      if(key.startsWith('cat:')){
        const catNames={verb:'Kata kerja',iadj:'Sifat-i',naadj:'Sifat-na'};
        return key.slice(4).split(',').map(c=>catNames[c]||c).join(', ');
      }
      if(key.startsWith('combo:')){
        let arr=key.slice(6).split(',').map(Number);
        return fmtMateriLabel(arr,null,m);
      }
      return key;
    }
    function populateMateriOptions(){
      let sessions=(state.report&&state.report.sessions)||[];
      let counts=new Map();
      let combos=new Set();
      let cats=new Set();
      for(let s of sessions){
        if(state.mode!=='all'&&s.mode!==state.mode)continue;
        let k=sessionMateriKey(s);
        if(!k)continue;
        counts.set(k,(counts.get(k)||0)+1);
        if(k.startsWith('combo:'))combos.add(k);
        else if(k.startsWith('cat:'))cats.add(k);
      }
      let opts=['<option value="all">Semua materi</option>'];
      let dayOpts=[];
      let maxD=state.mode==='bunpou'?25:29;
      let pfx=state.mode==='bunpou'?'Bab ':'Day ';
      for(let d=1;d<=maxD;d++){
        let k='day:'+d,n=counts.get(k)||0;
        dayOpts.push(`<option value="${k}">${pfx}${d}${n?' ('+n+' sesi)':''}</option>`);
      }
      opts.push(`<optgroup label="${state.mode==='bunpou'?'Per Bab (Bunpou 1–25)':'Per Day (khusus 1 Day)'}">`+dayOpts.join('')+'</optgroup>');
      if(cats.size){
        let catOpts=[...cats].sort().map(k=>`<option value="${escapeBoard(k)}">${escapeBoard(materiKeyLabel(k))} (${counts.get(k)} sesi)</option>`);
        opts.push('<optgroup label="Kategori Kanji">'+catOpts.join('')+'</optgroup>');
      }
      if(combos.size){
        let comboOpts=[...combos].sort((a,b)=>(counts.get(b)||0)-(counts.get(a)||0)).map(k=>`<option value="${escapeBoard(k)}">${escapeBoard(materiKeyLabel(k))} (${counts.get(k)} sesi)</option>`);
        opts.push('<optgroup label="Gabungan hari (tercatat)">'+comboOpts.join('')+'</optgroup>');
      }
      materiEl.innerHTML=opts.join('');
      if([...materiEl.options].some(o=>o.value===state.materi))materiEl.value=state.materi;
      else{state.materi='all';materiEl.value='all'}
    }
    function matchesMateri(s){
      if(!state.materi||state.materi==='all')return true;
      return sessionMateriKey(s)===state.materi;
    }

    function filteredSessions(){
      if(!state.report)return [];
      let q=state.search.trim().toLowerCase();
      return (state.report.sessions||[]).filter(s=>{
        if(state.mode!=='all'&&s.mode!==state.mode)return false;
        if(!matchesMateri(s))return false;
        if(state.studentFilter&&s.user_id!==state.studentFilter)return false;
        if(q&&!(String(s.display_name||'').toLowerCase().includes(q)||String(s.username||'').toLowerCase().includes(q)))return false;
        return true;
      });
    }
    function filteredStudents(){
      if(!state.report)return [];
      let q=state.search.trim().toLowerCase();
      return (state.report.students||[]).filter(s=>{
        if(q&&!(String(s.display_name||'').toLowerCase().includes(q)||String(s.username||'').toLowerCase().includes(q)))return false;
        return true;
      });
    }

    function isCasualSession(s){
      if(!s)return false;
      if(s.mood==='casual')return true;
      if(s.mood==='serious')return false;
      if(Array.isArray(s.days)&&s.days.length===1&&!(Array.isArray(s.categories)&&s.categories.length)){
        let d=Number(s.days[0]);
        let expected=s.mode==='vocabulary'
          ?((typeof VOCAB_DAY_COUNTS!=='undefined'&&VOCAB_DAY_COUNTS[d])||0)
          :s.mode==='bunpou'
            ?20
            :((typeof DATA!=='undefined')?DATA.filter(x=>x.day===d).length:0);
        if(expected>0&&Number(s.total)<expected*0.75)return true;
      }
      return false;
    }
    function isBetterSession(cand,cur){
      if(!cur)return true;
      // Mode Serius (100% soal) selalu diprioritaskan di atas mode Santai (50% soal)
      let cas1=isCasualSession(cand),cas2=isCasualSession(cur);
      if(cas1!==cas2)return !cas1;
      let a1=Number(cand.accuracy)||0,a2=Number(cur.accuracy)||0;
      if(a1!==a2)return a1>a2;
      let c1=Number(cand.correct)||0,c2=Number(cur.correct)||0;
      if(c1!==c2)return c1>c2;
      let t1=Number(cand.total)||0,t2=Number(cur.total)||0;
      if(t1!==t2)return t1>t2;
      return (Date.parse(cand.completed_at)||0)>(Date.parse(cur.completed_at)||0);
    }
    function emptyUserEntry(){return {kanji:null,vocabulary:null,bunpou:null,kanjiCount:0,vocabCount:0,bunpouCount:0,kanjiBatal:0,vocabBatal:0,bunpouBatal:0}}
    function computeBestSessions(){
      let byUser=new Map();
      let sessions=(state.report&&state.report.sessions)||[];
      for(let s of sessions){
        if(!(Number(s.total)>0))continue;
        if(!matchesMateri(s))continue;
        let mode=s.mode==='vocabulary'?'vocabulary':s.mode==='bunpou'?'bunpou':'kanji';
        let entry=byUser.get(s.user_id);
        if(!entry){entry=emptyUserEntry();byUser.set(s.user_id,entry)}
        if(mode==='vocabulary')entry.vocabCount++;
        else if(mode==='bunpou')entry.bunpouCount++;
        else entry.kanjiCount++;
        if(isBetterSession(s,entry[mode]))entry[mode]=s;
      }
      let abandoned=(state.report&&state.report.abandoned)||[];
      for(let a of abandoned){
        if(!matchesMateri(a))continue;
        let mode=a.mode==='vocabulary'?'vocabulary':a.mode==='bunpou'?'bunpou':'kanji';
        let entry=byUser.get(a.user_id);
        if(!entry){entry=emptyUserEntry();byUser.set(a.user_id,entry)}
        if(mode==='vocabulary')entry.vocabBatal++;
        else if(mode==='bunpou')entry.bunpouBatal++;
        else entry.kanjiBatal++;
      }
      let bestSet=new Set();
      for(let entry of byUser.values()){
        if(entry.kanji)bestSet.add(entry.kanji);
        if(entry.vocabulary)bestSet.add(entry.vocabulary);
        if(entry.bunpou)bestSet.add(entry.bunpou);
      }
      return {byUser,bestSet};
    }
    function fmtBestCell(best,attemptCount,batalCount,fallbackTotal,fallbackAcc,isFilteredMateri,mode){
      let batalTag=batalCount>0?(' · '+batalCount+'x batal'):'';
      if(!best){
        if(!isFilteredMateri&&fallbackTotal>0)return `<b>${Number(fallbackAcc).toFixed(0)}%</b> <small class="t-sub">${fallbackTotal} sesi (di luar 500 terbaru)${batalTag}</small>`;
        if(batalCount>0)return `<span class="muted">—</span><small class="t-sub warn">${batalCount}x batal (belum selesai)</small>`;
        return '<span class="muted">—</span>';
      }
      let parts=[];
      if(best.duration_s!=null)parts.push(fmtDurLong(best.duration_s));
      let tLbl=fmtTimerLabel(best.timer_mode,best.timer_val,best.ended_by_total);
      if(tLbl!=='—')parts.push(tLbl);
      if(Number(best.timeouts)>0)parts.push(Number(best.timeouts)+' timeout');
      parts.push(fmtWibDateTime(best.completed_at));
      let shownCount=isFilteredMateri?attemptCount:(fallbackTotal||attemptCount);
      if(shownCount>1)parts.push('terbaik dr '+shownCount+'x');
      if(batalCount>0)parts.push(batalCount+'x batal');
      let materi=fmtMateriLabel(best.days,best.categories,mode||best.mode);
      let materiTag=(!isFilteredMateri&&materi!=='—')?' · '+escapeBoard(materi):'';
      let casualTag=isCasualSession(best)?' <span class="t-casual-pill">Santai</span>':'';
      return `<b>${Number(best.accuracy).toFixed(0)}%</b> <small>(${Number(best.correct)}/${Number(best.total)}${materiTag})</small>${casualTag}<small class="t-sub">${escapeBoard(parts.join(' · '))}</small>`;
    }

    function renderTeacherBody(){
      let tabStudents=slot.querySelector('#tTabStudents');
      let tabSessions=slot.querySelector('#tTabSessions');
      let tabWeekly=slot.querySelector('#tTabWeekly');
      let tabTasks=slot.querySelector('#tTabTasks');
      tabStudents.classList.toggle('active',state.tab==='students');
      tabStudents.setAttribute('aria-selected',String(state.tab==='students'));
      tabSessions.classList.toggle('active',state.tab==='sessions');
      tabSessions.setAttribute('aria-selected',String(state.tab==='sessions'));
      if(tabWeekly){
        tabWeekly.classList.toggle('active',state.tab==='weekly');
        tabWeekly.setAttribute('aria-selected',String(state.tab==='weekly'));
      }
      if(tabTasks){
        tabTasks.classList.toggle('active',state.tab==='tasks');
        tabTasks.setAttribute('aria-selected',String(state.tab==='tasks'));
      }
      if(state.tab==='tasks'){
        chipEl.classList.add('hidden');chipEl.innerHTML='';
        renderTeacherTasks();
        return;
      }
      if(!state.report){bodyEl.textContent='Belum ada data rapor.';return}
      if(state.tab==='weekly'){
        chipEl.classList.add('hidden');chipEl.innerHTML='';
        renderTeacherWeekly();
        return;
      }
      let {byUser,bestSet}=computeBestSessions();
      let isFilteredMateri=state.materi&&state.materi!=='all';
      let materiName=materiKeyLabel(state.materi);

      if(state.studentFilter){
        let st=(state.report.students||[]).find(x=>x.user_id===state.studentFilter);
        chipEl.classList.remove('hidden');
        chipEl.innerHTML=`Menampilkan sesi milik: <b>${escapeBoard(st?st.display_name:'Siswa')}</b>${isFilteredMateri?' · <b>'+escapeBoard(materiName)+'</b>':''} <button type="button" class="text-btn" id="tClearStudent">Tampilkan semua ✕</button>`;
        chipEl.querySelector('#tClearStudent').onclick=()=>{state.studentFilter='';renderTeacherBody()};
      }else{chipEl.classList.add('hidden');chipEl.innerHTML=''}

      if(state.tab==='students'){
        let list=filteredStudents();
        if(!list.length){bodyEl.innerHTML='<p class="hint">Tidak ada siswa yang cocok.</p>';return}
        let doneCount=list.filter(s=>{
          let b=byUser.get(s.user_id);
          if(state.mode==='kanji')return !!(b&&b.kanji);
          if(state.mode==='vocabulary')return !!(b&&b.vocabulary);
          if(state.mode==='bunpou')return !!(b&&b.bunpou);
          return isFilteredMateri?!!(b&&(b.kanji||b.vocabulary||b.bunpou)):((s.kanji_sessions||0)+(s.vocab_sessions||0)+(s.bunpou_sessions||0))>0;
        }).length;
        let materiNote=isFilteredMateri?` untuk <b>${escapeBoard(materiName)}</b>`:'';
        if(state.mode==='all'){
          bodyEl.innerHTML=`<p class="hint">${doneCount} dari ${list.length} anggota sudah mengerjakan${materiNote} dalam ${state.days} hari terakhir. Nilai yang tampil adalah <b>attempt tertinggi</b> tiap siswa. Klik nama siswa untuk melihat semua attempt-nya.</p>
            <div class="board-table-wrap"><table class="board-table teacher-table">
              <thead><tr><th>NAMA SISWA</th><th>KANJI${isFilteredMateri?' ('+escapeBoard(materiKeyLabel(state.materi,'kanji')).toUpperCase()+')':''}</th><th>KOTOBA${isFilteredMateri?' ('+escapeBoard(materiKeyLabel(state.materi,'vocabulary')).toUpperCase()+')':''}</th><th>BUNPOU${isFilteredMateri?' ('+escapeBoard(materiKeyLabel(state.materi,'bunpou')).toUpperCase()+')':''}</th><th>AKTIVITAS TERAKHIR</th></tr></thead>
              <tbody>${list.map(s=>{
                let sub=s.full_name&&s.username?`<small class="t-sub">@${escapeBoard(s.username)}</small>`:(!s.full_name?`<small class="t-sub warn">Belum isi nama asli</small>`:'');
                let b=byUser.get(s.user_id)||emptyUserEntry();
                return `<tr>
                  <td><button type="button" class="t-name-btn" data-tuser="${escapeBoard(s.user_id)}">${escapeBoard(s.display_name)}</button>${sub}</td>
                  <td>${fmtBestCell(b.kanji,b.kanjiCount,b.kanjiBatal,s.kanji_sessions,s.kanji_accuracy,isFilteredMateri,'kanji')}</td>
                  <td>${fmtBestCell(b.vocabulary,b.vocabCount,b.vocabBatal,s.vocab_sessions,s.vocab_accuracy,isFilteredMateri,'vocabulary')}</td>
                  <td>${fmtBestCell(b.bunpou,b.bunpouCount,b.bunpouBatal,s.bunpou_sessions||0,s.bunpou_accuracy||0,isFilteredMateri,'bunpou')}</td>
                  <td>${fmtWibDateTime(s.last_activity)}</td>
                </tr>`;
              }).join('')}</tbody>
            </table></div>`;
        }else{
          let modeKey=state.mode==='vocabulary'?'vocabulary':state.mode==='bunpou'?'bunpou':'kanji';
          let label=modeKey==='vocabulary'?'Kotoba':modeKey==='bunpou'?'Bunpou':'Kanji';
          bodyEl.innerHTML=`<p class="hint">${doneCount} dari ${list.length} anggota sudah mengerjakan <b>${label}${isFilteredMateri?' · '+escapeBoard(materiName):''}</b> dalam ${state.days} hari terakhir. Menampilkan <b>attempt tertinggi</b> tiap siswa.</p>
            <div class="board-table-wrap"><table class="board-table teacher-table">
              <thead><tr><th>NAMA SISWA</th><th>NILAI TERTINGGI</th><th>MATERI</th><th>DURASI</th><th>TIMER</th><th>TIMEOUT</th><th>WAKTU SELESAI (WIB)</th><th>ATTEMPT</th></tr></thead>
              <tbody>${list.map(s=>{
                let sub=s.full_name&&s.username?`<small class="t-sub">@${escapeBoard(s.username)}</small>`:(!s.full_name?`<small class="t-sub warn">Belum isi nama asli</small>`:'');
                let entry=byUser.get(s.user_id)||emptyUserEntry();
                let b=entry[modeKey];
                let attCount=isFilteredMateri
                  ?(modeKey==='vocabulary'?entry.vocabCount:modeKey==='bunpou'?entry.bunpouCount:entry.kanjiCount)
                  :(modeKey==='vocabulary'?s.vocab_sessions:modeKey==='bunpou'?(s.bunpou_sessions||0):s.kanji_sessions);
                let batalCount=modeKey==='vocabulary'?entry.vocabBatal:modeKey==='bunpou'?entry.bunpouBatal:entry.kanjiBatal;
                let batalSub=batalCount>0?`<small class="t-sub warn">${batalCount}x batal</small>`:'';
                if(!b){
                  return `<tr>
                    <td><button type="button" class="t-name-btn" data-tuser="${escapeBoard(s.user_id)}">${escapeBoard(s.display_name)}</button>${sub}</td>
                    <td colspan="6"><span class="muted">${(!isFilteredMateri&&attCount>0)?'Data di luar 500 sesi terbaru':'Belum mengerjakan '+label+(isFilteredMateri?' '+escapeBoard(materiName):'')}</span></td>
                    <td>${attCount||0}${batalSub}</td>
                  </tr>`;
                }
                let pace=(b.duration_s!=null&&b.total>0)?`<small class="t-sub">${(b.duration_s/b.total).toFixed(1)} dtk/soal</small>`:'';
                let casualTag=isCasualSession(b)?' <span class="t-casual-pill">Santai</span>':'';
                return `<tr>
                  <td><button type="button" class="t-name-btn" data-tuser="${escapeBoard(s.user_id)}">${escapeBoard(s.display_name)}</button>${sub}</td>
                  <td><strong>${Number(b.accuracy).toFixed(0)}%</strong> <small>(${Number(b.correct)}/${Number(b.total)})</small>${casualTag}</td>
                  <td>${escapeBoard(fmtMateriLabel(b.days,b.categories,modeKey))}</td>
                  <td>${fmtDurLong(b.duration_s)}${pace}</td>
                  <td>${escapeBoard(fmtTimerLabel(b.timer_mode,b.timer_val,b.ended_by_total))}</td>
                  <td>${Number(b.timeouts)||0}</td>
                  <td>${fmtWibDateTime(b.completed_at)}</td>
                  <td>${attCount||1}x${batalSub}</td>
                </tr>`;
              }).join('')}</tbody>
            </table></div>`;
        }
        bodyEl.querySelectorAll('[data-tuser]').forEach(b=>b.onclick=()=>{state.studentFilter=b.dataset.tuser;state.tab='sessions';renderTeacherBody()});
      }else{
        let sess=filteredSessions();
        if(!sess.length){bodyEl.innerHTML='<p class="hint">Belum ada sesi latihan pada filter ini.</p>';return}
        bodyEl.innerHTML=`<p class="hint">Menampilkan ${sess.length} attempt${isFilteredMateri?' untuk <b>'+escapeBoard(materiName)+'</b>':''}. Sesi bertanda <b>★ Tertinggi</b> adalah nilai yang otomatis masuk ke rapor siswa.</p>
          <div class="board-table-wrap"><table class="board-table teacher-table">
            <thead><tr><th>WAKTU (WIB)</th><th>NAMA SISWA</th><th>JENIS</th><th>MATERI</th><th>NILAI</th><th>DURASI</th><th>TIMER</th><th>TIMEOUT</th><th>SERVER</th></tr></thead>
            <tbody>${sess.map(s=>{
              let pace=(s.duration_s!=null&&s.total>0)?`<small class="t-sub">${(s.duration_s/s.total).toFixed(1)} dtk/soal</small>`:'';
              let startNote=s.started_at?`<small class="t-sub">Mulai ${fmtWibTime(s.started_at)}</small>`:'';
              let modePill=s.mode==='vocabulary'?'<span class="mode-pill vocab">Kotoba</span>':s.mode==='bunpou'?'<span class="mode-pill bunpou">Bunpou</span>':'<span class="mode-pill kanji">Kanji</span>';
              let bestTag=bestSet.has(s)?' <span class="t-best-pill">★ Tertinggi</span>':'';
              let casualTag=isCasualSession(s)?' <span class="t-casual-pill">Santai</span>':'';
              return `<tr>
                <td><b>${fmtWibDateTime(s.completed_at)}</b>${startNote}</td>
                <td><b>${escapeBoard(s.display_name)}</b>${s.full_name&&s.username?`<small class="t-sub">@${escapeBoard(s.username)}</small>`:''}</td>
                <td>${modePill}</td>
                <td>${escapeBoard(fmtMateriLabel(s.days,s.categories,s.mode))}</td>
                <td><strong>${Number(s.correct)}/${Number(s.total)}</strong> <small>(${Number(s.accuracy).toFixed(0)}%)</small>${bestTag}${casualTag}</td>
                <td>${fmtDurLong(s.duration_s)}${pace}</td>
                <td>${escapeBoard(fmtTimerLabel(s.timer_mode,s.timer_val,s.ended_by_total))}</td>
                <td>${Number(s.timeouts)||0}</td>
                <td><small>${fmtWibDateTime(s.received_at)}</small></td>
              </tr>`;
            }).join('')}</tbody>
          </table></div>`;
      }
    }

    function renderTeacherWeekly(){
      let today=wibTodayStr();
      let days7=[];
      for(let i=6;i>=0;i--)days7.push(shiftDateStr(today,-i));
      let daySet=new Set(days7);
      let sessions=(state.report&&state.report.sessions)||[];
      let counts=new Map();
      let totalSess7=0;
      for(let s of sessions){
        if(state.mode!=='all'&&s.mode!==state.mode)continue;
        if(!s.completed_at)continue;
        let dStr=new Date(Date.parse(s.completed_at)+7*3600000).toISOString().slice(0,10);
        if(!daySet.has(dStr))continue;
        totalSess7++;
        let m=counts.get(s.user_id);
        if(!m){m={};counts.set(s.user_id,m)}
        m[dStr]=(m[dStr]||0)+1;
      }
      let allStu=filteredStudents().map(s=>{
        let m=counts.get(s.user_id)||{};
        let activeDays=0,total=0;
        for(let d of days7){let n=m[d]||0;if(n>0){activeDays++;total+=n}}
        return Object.assign({},s,{wMap:m,wDays:activeDays,wTotal:total});
      });
      let activeCnt=allStu.filter(s=>s.wTotal>0).length;
      let zeroCnt=allStu.length-activeCnt;
      let shown=state.weeklyFilter==='zero'?allStu.filter(s=>s.wTotal===0):state.weeklyFilter==='active'?allStu.filter(s=>s.wTotal>0):allStu;
      shown.sort((a,b)=>state.weeklyFilter==='zero'?a.display_name.localeCompare(b.display_name):(b.wDays-a.wDays||b.wTotal-a.wTotal||a.display_name.localeCompare(b.display_name)));

      const wdNames=['Min','Sen','Sel','Rab','Kam','Jum','Sab'];
      let colHeads=days7.map(d=>{
        let dt=new Date(d+'T00:00:00Z');
        let wd=wdNames[dt.getUTCDay()];
        return `<th class="wk-col">${wd}<small>${d.slice(8)}</small></th>`;
      }).join('');

      bodyEl.innerHTML=`
        <div class="wk-kpis">
          <div class="wk-kpi"><b>${activeCnt} / ${allStu.length}</b><small>AKTIF 7 HARI INI</small></div>
          <div class="wk-kpi ${zeroCnt>0?'warn':''}"><b>${zeroCnt}</b><small>BELUM LATIHAN (0 SESI)</small></div>
          <div class="wk-kpi"><b>${totalSess7}</b><small>TOTAL SESI 7 HARI</small></div>
        </div>
        <div class="wk-filters">
          <button type="button" class="board-day-chip ${state.weeklyFilter==='all'?'active':''}" data-wkf="all">Semua (${allStu.length})</button>
          <button type="button" class="board-day-chip ${state.weeklyFilter==='zero'?'active':''}" data-wkf="zero">⚠️ Belum latihan (${zeroCnt})</button>
          <button type="button" class="board-day-chip ${state.weeklyFilter==='active'?'active':''}" data-wkf="active">✅ Aktif (${activeCnt})</button>
        </div>
        ${shown.length?`<div class="board-table-wrap"><table class="board-table teacher-table wk-table">
          <thead><tr><th>NAMA SISWA</th>${colHeads}<th>HARI</th><th>SESI</th></tr></thead>
          <tbody>${shown.map(s=>{
            let sub=s.full_name&&s.username?`<small class="t-sub">@${escapeBoard(s.username)}</small>`:(!s.full_name?`<small class="t-sub warn">Belum isi nama asli</small>`:'');
            let cells=days7.map(d=>{
              let n=s.wMap[d]||0;
              return `<td class="wk-cell">${n>0?`<span class="wk-dot on" title="${d}: ${n} sesi">${n}</span>`:'<span class="wk-dot off">·</span>'}</td>`;
            }).join('');
            return `<tr>
              <td><button type="button" class="t-name-btn" data-tuser="${escapeBoard(s.user_id)}">${escapeBoard(s.display_name)}</button>${sub}</td>
              ${cells}
              <td><b>${s.wDays}/7</b></td>
              <td>${s.wTotal}</td>
            </tr>`;
          }).join('')}</tbody>
        </table></div>`:'<p class="hint">Tidak ada siswa pada filter ini.</p>'}`;

      bodyEl.querySelectorAll('[data-wkf]').forEach(b=>b.onclick=()=>{state.weeklyFilter=b.dataset.wkf;renderTeacherWeekly()});
      bodyEl.querySelectorAll('[data-tuser]').forEach(b=>b.onclick=()=>{state.studentFilter=b.dataset.tuser;state.tab='sessions';renderTeacherBody()});
    }

    async function renderTeacherTasks(){
      let grpObj=groups.find(g=>g.id===state.groupId)||groups[0];
      bodyEl.innerHTML=`<div class="asg-wrap">
        <form id="asgForm" class="asg-form">
          <div class="eyebrow muted">BUAT TUGAS / PENGUMUMAN · ${escapeBoard(grpObj?grpObj.name:'KELAS')}</div>
          <div class="asg-grid">
            <label><span>Jenis</span>
              <select id="asgMode">
                <option value="kanji">漢 Tugas Kanji</option>
                <option value="vocabulary">語 Tugas Kotoba</option>
                <option value="bunpou">文 Tugas Bunpou</option>
                <option value="announcement">📢 Pengumuman saja</option>
              </select>
            </label>
            <label id="asgDayWrap"><span id="asgDayLbl">Materi (Day)</span>
              <select id="asgDay"></select>
            </label>
            <label><span>Tenggat (opsional)</span>
              <input type="date" id="asgDue" min="${wibTodayStr()}">
            </label>
          </div>
          <div class="asg-grid asg-grid-2">
            <label><span>Judul tugas (opsional)</span>
              <input type="text" id="asgTitle" maxlength="140" placeholder="Otomatis: Tugas Kanji Day 01">
            </label>
            <label><span>Catatan / instruksi (opsional)</span>
              <input type="text" id="asgNote" maxlength="500" placeholder="Misal: Kerjakan mode Serius sebelum jam 21.00">
            </label>
          </div>
          <div class="asg-submit-row">
            <button type="submit" class="primary" id="asgSubmit">Kirim ke Beranda Siswa <span>↗</span></button>
            <span id="asgMsg" class="hint" role="status"></span>
          </div>
        </form>
        <div class="asg-list-head"><div class="eyebrow muted">TUGAS AKTIF DI KELAS INI</div></div>
        <div id="asgList" aria-live="polite"><p class="hint">Memuat daftar tugas…</p></div>
      </div>`;

      const modeSel=bodyEl.querySelector('#asgMode');
      const dayWrap=bodyEl.querySelector('#asgDayWrap');
      const dayLbl=bodyEl.querySelector('#asgDayLbl');
      const daySel=bodyEl.querySelector('#asgDay');
      const titleInp=bodyEl.querySelector('#asgTitle');
      const noteInp=bodyEl.querySelector('#asgNote');
      const dueInp=bodyEl.querySelector('#asgDue');
      const msgEl=bodyEl.querySelector('#asgMsg');
      const listEl=bodyEl.querySelector('#asgList');

      function syncDayPicker(){
        let m=modeSel.value;
        if(m==='announcement'){
          dayWrap.classList.add('hidden');
          titleInp.placeholder='Misal: Besok kuis dadakan Bab 5!';
          return;
        }
        dayWrap.classList.remove('hidden');
        let max=m==='bunpou'?25:29;
        let pfx=m==='bunpou'?'Bab ':'Day ';
        dayLbl.textContent=m==='bunpou'?'Materi (Bab)':'Materi (Day)';
        let cur=Number(daySel.value)||1;
        let opts=[];
        for(let i=1;i<=max;i++)opts.push(`<option value="${i}">${pfx}${String(i).padStart(2,'0')}</option>`);
        daySel.innerHTML=opts.join('');
        daySel.value=String(Math.min(cur,max));
        let lbl=m==='kanji'?'Kanji':m==='vocabulary'?'Kotoba':'Bunpou';
        titleInp.placeholder=`Otomatis: Tugas ${lbl} ${pfx}${String(daySel.value).padStart(2,'0')}`;
      }
      modeSel.onchange=syncDayPicker;
      daySel.onchange=()=>{
        let m=modeSel.value;
        let pfx=m==='bunpou'?'Bab ':'Day ';
        let lbl=m==='kanji'?'Kanji':m==='vocabulary'?'Kotoba':'Bunpou';
        titleInp.placeholder=`Otomatis: Tugas ${lbl} ${pfx}${String(daySel.value).padStart(2,'0')}`;
      };
      syncDayPicker();

      async function loadTaskList(){
        try{
          let {data:res,error}=await client.rpc('kanji_assignment_list_teacher',{p_group:state.groupId});
          if(error)throw error;
          if(token!==boardToken||!listEl.isConnected)return;
          let items=Array.isArray(res?.items)?res.items:[];
          if(!items.length){
            listEl.innerHTML='<p class="hint">Belum ada tugas atau pengumuman aktif untuk kelas ini.</p>';
            return;
          }
          listEl.innerHTML=items.map(it=>{
            let mBadge=it.mode==='kanji'?'<span class="mode-pill kanji">Kanji</span>'
              :it.mode==='vocabulary'?'<span class="mode-pill vocab">Kotoba</span>'
              :it.mode==='bunpou'?'<span class="mode-pill bunpou">Bunpou</span>'
              :'<span class="mode-pill ann">Pengumuman</span>';
            let prog=it.mode==='announcement'?'':`<span class="asg-prog">✅ <b>${Number(it.done_count)||0}/${Number(it.total_members)||0}</b> siswa selesai</span>`;
            let due=it.due_date?` · Tenggat ${escapeBoard(fmtBoardDayLabel(it.due_date))}`:'';
            let checkBtn=it.mode!=='announcement'&&it.target_day
              ?`<button type="button" class="text-btn" data-asg-check="${escapeBoard(it.mode)}" data-asg-day="${Number(it.target_day)}">Cek nilai di rapor →</button>`:'';
            return `<div class="asg-item">
              <div class="asg-item-main">
                <div class="asg-item-top">${mBadge}<strong>${escapeBoard(it.title)}</strong>${prog}</div>
                ${it.note?`<p class="asg-item-note">${escapeBoard(it.note)}</p>`:''}
                <small class="t-sub">Dibuat ${fmtWibDateTime(it.created_at)}${due}</small>
              </div>
              <div class="asg-item-actions">${checkBtn}<button type="button" class="text-btn asg-del" data-asg-del="${escapeBoard(it.id)}">Hapus</button></div>
            </div>`;
          }).join('');
          listEl.querySelectorAll('[data-asg-check]').forEach(btn=>btn.onclick=()=>{
            state.mode=btn.dataset.asgCheck;
            slot.querySelector('#tMode').value=state.mode;
            populateMateriOptions();
            state.materi='day:'+btn.dataset.asgDay;
            if([...materiEl.options].some(o=>o.value===state.materi))materiEl.value=state.materi;
            state.tab='students';
            renderTeacherBody();
          });
          listEl.querySelectorAll('[data-asg-del]').forEach(btn=>btn.onclick=async()=>{
            if(!confirm('Hapus tugas ini dari Beranda siswa?'))return;
            btn.disabled=true;
            try{
              let {error}=await client.rpc('kanji_assignment_delete',{p_id:btn.dataset.asgDel});
              if(error)throw error;
              if(window.showToast)showToast('Tugas dihapus.','good');
              loadTaskList();
            }catch(err){btn.disabled=false;if(window.showToast)showToast('Gagal menghapus: '+err.message,'bad')}
          });
        }catch(e){
          if(listEl.isConnected)listEl.innerHTML=`<p class="pvp-error">Gagal memuat tugas: ${escapeBoard(e.message)}</p>`;
        }
      }

      bodyEl.querySelector('#asgForm').onsubmit=async e=>{
        e.preventDefault();
        let btn=bodyEl.querySelector('#asgSubmit');
        btn.disabled=true;msgEl.textContent='Mengirim…';
        try{
          let m=modeSel.value;
          let {error}=await client.rpc('kanji_assignment_create',{
            p_group:state.groupId,
            p_mode:m,
            p_day:m==='announcement'?null:Number(daySel.value),
            p_title:titleInp.value.trim()||null,
            p_note:noteInp.value.trim()||null,
            p_due_date:dueInp.value||null
          });
          if(error)throw error;
          titleInp.value='';noteInp.value='';dueInp.value='';
          msgEl.textContent='Terkirim ke Beranda siswa ✓';
          if(window.showToast)showToast('📌 Tugas berhasil dikirim ke kelas!','good');
          loadTaskList();
        }catch(err){
          msgEl.textContent='Gagal: '+err.message;
        }finally{btn.disabled=false}
      };

      loadTaskList();
    }

    async function fetchTeacherReport(){
      if(state.tab==='tasks'){renderTeacherTasks();return}
      bodyEl.textContent='Memuat rapor siswa…';
      try{
        let {data:rep,error:err}=await client.rpc('kanji_teacher_report',{p_group:state.groupId,p_days:state.days});
        if(err)throw err;
        if(token!==boardToken||!slot.isConnected)return;
        state.report=rep;
        populateMateriOptions();
        renderTeacherBody();
      }catch(e){
        if(token===boardToken&&slot.isConnected)bodyEl.innerHTML=`<p class="pvp-error">Gagal memuat rapor: ${escapeBoard(e.message)}</p>`;
      }
    }

    function exportTeacherExcel(){
      if(!state.report){if(window.showToast)showToast('Data rapor belum dimuat.','warn');else alert('Data rapor belum dimuat.');return}
      let gName=String(state.report.group?.name||'grup').replace(/[^A-Za-z0-9_-]+/g,'-').slice(0,30);
      let isFilteredMateri=state.materi&&state.materi!=='all';
      let mTag=isFilteredMateri?('-'+String(materiKeyLabel(state.materi)).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')):'';
      let dateTag=wibTodayStr();
      let {byUser,bestSet}=computeBestSessions();
      let stuRows=filteredStudents().map(s=>{
        let b=byUser.get(s.user_id)||emptyUserEntry();
        let bk=b.kanji,bv=b.vocabulary,bb=b.bunpou;
        let row={'Nama Siswa':s.display_name,'Username':s.username||''};
        if(isFilteredMateri)row['Filter Materi']=materiKeyLabel(state.materi);
        if(state.mode==='all'||state.mode==='kanji'){
          Object.assign(row,{
            'Kanji Nilai Tertinggi (%)':bk?Number(bk.accuracy)||0:'',
            'Kanji Benar':bk?Number(bk.correct)||0:'',
            'Kanji Total Soal':bk?Number(bk.total)||0:'',
            'Kanji Materi':bk?fmtMateriLabel(bk.days,bk.categories,'kanji'):'',
            'Kanji Durasi (dtk)':bk&&bk.duration_s!=null?bk.duration_s:'',
            'Kanji Format Timer':bk?fmtTimerLabel(bk.timer_mode,bk.timer_val,bk.ended_by_total):'',
            'Kanji Timeout':bk?Number(bk.timeouts)||0:'',
            'Kanji Waktu Selesai (WIB)':bk?fmtWibDateTime(bk.completed_at):'',
            'Attempt Kanji':isFilteredMateri?b.kanjiCount:s.kanji_sessions,
            'Batal Kanji':b.kanjiBatal||0
          });
        }
        if(state.mode==='all'||state.mode==='vocabulary'){
          Object.assign(row,{
            'Kotoba Nilai Tertinggi (%)':bv?Number(bv.accuracy)||0:'',
            'Kotoba Benar':bv?Number(bv.correct)||0:'',
            'Kotoba Total Soal':bv?Number(bv.total)||0:'',
            'Kotoba Materi':bv?fmtMateriLabel(bv.days,bv.categories,'vocabulary'):'',
            'Kotoba Durasi (dtk)':bv&&bv.duration_s!=null?bv.duration_s:'',
            'Kotoba Format Timer':bv?fmtTimerLabel(bv.timer_mode,bv.timer_val,bv.ended_by_total):'',
            'Kotoba Timeout':bv?Number(bv.timeouts)||0:'',
            'Kotoba Waktu Selesai (WIB)':bv?fmtWibDateTime(bv.completed_at):'',
            'Attempt Kotoba':isFilteredMateri?b.vocabCount:s.vocab_sessions,
            'Batal Kotoba':b.vocabBatal||0
          });
        }
        if(state.mode==='all'||state.mode==='bunpou'){
          Object.assign(row,{
            'Bunpou Nilai Tertinggi (%)':bb?Number(bb.accuracy)||0:'',
            'Bunpou Benar':bb?Number(bb.correct)||0:'',
            'Bunpou Total Soal':bb?Number(bb.total)||0:'',
            'Bunpou Materi':bb?fmtMateriLabel(bb.days,bb.categories,'bunpou'):'',
            'Bunpou Durasi (dtk)':bb&&bb.duration_s!=null?bb.duration_s:'',
            'Bunpou Format Timer':bb?fmtTimerLabel(bb.timer_mode,bb.timer_val,bb.ended_by_total):'',
            'Bunpou Timeout':bb?Number(bb.timeouts)||0:'',
            'Bunpou Waktu Selesai (WIB)':bb?fmtWibDateTime(bb.completed_at):'',
            'Attempt Bunpou':isFilteredMateri?b.bunpouCount:(s.bunpou_sessions||0),
            'Batal Bunpou':b.bunpouBatal||0
          });
        }
        row['Aktivitas Terakhir (WIB)']=fmtWibDateTime(s.last_activity);
        return row;
      });
      let sesRows=filteredSessions().map(s=>({
        'Selesai (WIB)':fmtWibDateTime(s.completed_at),
        'Mulai (WIB)':s.started_at?fmtWibTime(s.started_at):'—',
        'Nama Siswa':s.display_name,
        'Username':s.username||'',
        'Jenis':s.mode==='vocabulary'?'Kotoba':s.mode==='bunpou'?'Bunpou':'Kanji',
        'Status':bestSet.has(s)?'Nilai Tertinggi':'',
        'Materi':fmtMateriLabel(s.days,s.categories,s.mode),
        'Benar':Number(s.correct)||0,
        'Total Soal':Number(s.total)||0,
        'Nilai (%)':Number(s.accuracy)||0,
        'Durasi (dtk)':s.duration_s!=null?s.duration_s:'',
        'Format Timer':fmtTimerLabel(s.timer_mode,s.timer_val,s.ended_by_total),
        'Timeout':Number(s.timeouts)||0,
        'Tercatat Server (WIB)':fmtWibDateTime(s.received_at)
      }));
      loadTeacherXlsx().then(()=>{
        if(!window.XLSX)throw new Error('no xlsx');
        let wb=XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(stuRows.length?stuRows:[{'Info':'Belum ada data'}]),'Rapor Nilai Tertinggi');
        XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(sesRows.length?sesRows:[{'Info':'Belum ada sesi'}]),'Detail Sesi');
        XLSX.writeFile(wb,`rapor-${gName}${mTag}-${dateTag}.xlsx`);
      }).catch(()=>{
        // Fallback CSV jika pustaka Excel gagal dimuat
        let rows=stuRows.length?stuRows:sesRows;
        if(!rows.length){if(window.showToast)showToast('Tidak ada data untuk diunduh.','warn');else alert('Tidak ada data untuk diunduh.');return}
        let cols=Object.keys(rows[0]);
        let csv=[cols.join(',')].concat(rows.map(r=>cols.map(c=>'"'+String(r[c]??'').replace(/"/g,'""')+'"').join(','))).join('\n');
        let blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'});
        let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`rapor-${gName}${mTag}-${dateTag}.csv`;a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),1500);
      });
    }

    slot.querySelector('#tGroup').onchange=e=>{state.groupId=e.target.value;state.studentFilter='';fetchTeacherReport()};
    slot.querySelector('#tDays').onchange=e=>{state.days=+e.target.value||14;fetchTeacherReport()};
    slot.querySelector('#tMode').onchange=e=>{state.mode=e.target.value;populateMateriOptions();renderTeacherBody()};
    materiEl.onchange=e=>{state.materi=e.target.value;renderTeacherBody()};
    slot.querySelector('#tSearch').oninput=e=>{state.search=e.target.value;renderTeacherBody()};
    slot.querySelector('#tTabStudents').onclick=()=>{state.tab='students';if(!state.report)fetchTeacherReport();else renderTeacherBody()};
    slot.querySelector('#tTabSessions').onclick=()=>{state.tab='sessions';if(!state.report)fetchTeacherReport();else renderTeacherBody()};
    slot.querySelector('#tTabWeekly').onclick=()=>{state.tab='weekly';if(!state.report)fetchTeacherReport();else renderTeacherBody()};
    slot.querySelector('#tTabTasks').onclick=()=>{state.tab='tasks';renderTeacherBody()};
    slot.querySelector('#tReload').onclick=fetchTeacherReport;
    slot.querySelector('#tExport').onclick=exportTeacherExcel;
    fetchTeacherReport();
  }catch(e){if(token===boardToken&&slot.isConnected)slot.innerHTML=''}
}

async function loadInsights(token,daysOpt){
  let slot=document.querySelector('#insightsSlot');if(!slot)return;
  let curDays=Number(daysOpt)||30;
  try{
    let {data,error}=await client.rpc('kanji_analytics_overview',{p_days:curDays});if(error)throw error;
    if(token!==boardToken||!slot.isConnected)return;
    let f=data.funnel||{},fb=data.feedback||{},ret=data.retention||{},tr=data.traffic||{};
    let bars=(data.per_day||[]).slice(-(curDays<=14?14:30));
    let max=Math.max(1,...bars.map(b=>Number(b.devices)||0));
    let hours=Array.isArray(tr.hourly_wib)?tr.hourly_wib:[];
    let hMax=Math.max(1,...hours.map(x=>Number(x.n)||0));
    let sources=Array.isArray(tr.sources)?tr.sources:[];
    let devSplit=Array.isArray(tr.devices_split)?tr.devices_split:[];
    let osSplit=Array.isArray(tr.os_split)?tr.os_split:[];
    let screens=Array.isArray(data.screens)?data.screens:[];
    let btn=(data.buttons||[]).slice(0,10);
    let total=Number(data.clicks)||0;
    const screenNames={setup:'Beranda',kanji:'Kanji',vocab:'Kotoba',bunpou:'Bunpou',quiz:'Kuis',results:'Hasil',pvp:'PvP',leaderboard:'Peringkat',studyGroup:'Grup Belajar',library:'Pustaka',shop:'Toko Koin',learn:'Mode Belajar',exam:'Mode Ujian',listening:'Listening'};
    let devTotal=Math.max(1,devSplit.reduce((s,x)=>s+(Number(x.n)||0),0));
    slot.innerHTML=`<section class="card board-admin insights">
      <div class="board-admin-head">
        <div>
          <div class="eyebrow muted">TRAFFIC &amp; ANALITIK WEBSITE · ${curDays} HARI</div>
          <h2 class="pvp-title">Traffic &amp; Insight <span>✳</span></h2>
        </div>
        <div class="insight-head-right">
          <span class="live-pill"><i class="live-dot"></i> ${Number(data.online_now)||0} aktif (15 mnt)</span>
          <span class="board-admin-tag">Admin</span>
        </div>
      </div>
      <div class="insight-range-bar">
        <div class="rep-filters">
          <button type="button" class="board-day-chip ${curDays===7?'active':''}" data-idays="7">7 hari</button>
          <button type="button" class="board-day-chip ${curDays===30?'active':''}" data-idays="30">30 hari</button>
          <button type="button" class="board-day-chip ${curDays===90?'active':''}" data-idays="90">90 hari</button>
        </div>
        <button type="button" class="text-btn" id="insightRefresh">↻ Perbarui</button>
      </div>
      <div class="insight-grid insight-grid-6">
        <div><b>${Number(data.dau)||0}</b><small>HARI INI (DAU)</small></div>
        <div><b>${Number(data.wau)||0}</b><small>7 HARI (WAU)</small></div>
        <div><b>${Number(data.mau)||0}</b><small>30 HARI (MAU)</small></div>
        <div><b>${Number(data.total_users)||0}</b><small>AKUN (+${Number(data.new_users_7d)||0} / 7H)</small></div>
        <div><b>${fmtSec(data.active_avg_s)}</b><small>DURASI AKTIF</small></div>
        <div><b>${Number(data.sessions)||0}</b><small>SESI SELESAI</small></div>
      </div>
      <div class="insight-chart">
        <div class="eyebrow muted">TRAFFIC PENGUNJUNG UNIK PER HARI (WIB)</div>
        <div class="insight-bars">${bars.map(b=>`<div class="ib"><span style="height:${Math.max(4,Math.round((Number(b.devices)||0)/max*54))}px" title="${b.day}: ${b.devices} perangkat · ${b.events||0} aktivitas"></span><small>${String(b.day).slice(8)}</small></div>`).join('')||'<p class="hint">Belum ada data.</p>'}</div>
      </div>
      <div class="insight-chart">
        <div class="eyebrow muted">JAM RAMAI PENGUNJUNG (WIB · 00–23)</div>
        <div class="insight-bars insight-hours">${hours.map(x=>`<div class="ib"><span style="height:${Math.max(3,Math.round((Number(x.n)||0)/hMax*44))}px" title="Jam ${String(x.h).padStart(2,'0')}:00 WIB — ${x.n} perangkat"></span><small>${x.h%3===0?String(x.h).padStart(2,'0'):''}</small></div>`).join('')}</div>
      </div>
      <div class="insight-cols">
        <div>
          <div class="eyebrow muted">SUMBER TRAFFIC (REFERRER)</div>
          <ul class="insight-list">${sources.length?sources.map(s=>`<li><span>${escapeBoard(String(s.src))}</span><b>${Number(s.n)}</b></li>`).join(''):'<li><span class="muted">Mulai tercatat setelah pembaruan ini</span><b>—</b></li>'}</ul>
          <div class="eyebrow muted" style="margin-top:12px">PERANGKAT &amp; OS</div>
          <ul class="insight-list">${devSplit.map(d=>`<li><span>${escapeBoard(String(d.type))}</span><b>${Number(d.n)} (${Math.round((Number(d.n)||0)/devTotal*100)}%)</b></li>`).join('')}${osSplit.length?osSplit.slice(0,4).map(o=>`<li><span class="muted">OS: ${escapeBoard(String(o.os))}</span><b>${Number(o.n)}</b></li>`).join(''):''}</ul>
        </div>
        <div>
          <div class="eyebrow muted">HALAMAN TERPOPULER</div>
          <ul class="insight-list">${screens.length?screens.slice(0,8).map(s=>`<li><span>${escapeBoard(screenNames[s.name]||s.name)}</span><b>${Number(s.n)}</b></li>`).join(''):'<li><span class="muted">Belum ada data halaman</span><b>—</b></li>'}</ul>
        </div>
      </div>
      <div class="insight-cols" style="margin-top:14px">
        <div><div class="eyebrow muted">FUNNEL BELAJAR</div>
          <ul class="insight-list">
            <li><span>Kuis dimulai</span><b>${Number(f.start)||0}</b></li>
            <li><span>Kuis selesai</span><b>${Number(f.finish)||0}</b></li>
            <li><span>Belajar dimulai</span><b>${Number(f.learn)||0}</b></li>
            <li><span>Belajar selesai</span><b>${Number(f.learn_finish)||0}</b></li>
            <li><span>PvP dibuka</span><b>${Number(f.pvp)||0}</b></li>
          </ul></div>
        <div><div class="eyebrow muted">RETENSI &amp; RATING</div>
          <ul class="insight-list">
            <li><span>Kembali hari ke-1</span><b>${ret.d1||0}%</b></li>
            <li><span>Kembali hari ke-7</span><b>${ret.d7||0}%</b></li>
            <li><span>Rating rata-rata</span><b>${fb.avg||0} / 5 (${Number(fb.count)||0})</b></li>
            <li><span>Total aktivitas (${curDays}h)</span><b>${(Number(data.events)||0).toLocaleString('id-ID')}</b></li>
          </ul>
        </div>
      </div>
      <div class="insight-buttons"><div class="eyebrow muted">TOMBOL PALING SERING DIPENCET</div>
        ${btn.length?btn.map(b=>`<div class="ib-row"><span>${escapeBoard(String(b.id))}</span><b>${Number(b.n)}</b></div>`).join(''):'<p class="hint">Belum ada klik tercatat.</p>'}
        <p class="hint">${total.toLocaleString('id-ID')} klik tombol tercatat dalam ${curDays} hari terakhir.</p>
      </div>
      <p class="board-explain">Zona waktu grafik: WIB (Asia/Jakarta). Durasi aktif hanya menghitung saat tab terlihat; data anonim tanpa email.</p>
    </section>`;
    slot.querySelectorAll('[data-idays]').forEach(b=>b.onclick=()=>loadInsights(token,Number(b.dataset.idays)));
    let rf=slot.querySelector('#insightRefresh');if(rf)rf.onclick=()=>loadInsights(token,curDays);
  }catch(e){if(token===boardToken&&slot.isConnected)slot.innerHTML=''}
}

function boardClock(iso){let d=new Date(iso);return isNaN(d)?'—':d.toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short'})}
async function loadAdminPanel(token){
  let slot=document.querySelector('#boardAdminSlot');if(!slot)return;
  try{
    let {data,error}=await client.rpc('kanji_board_status');if(error)throw error;
    if(token!==boardToken||!slot.isConnected)return;
    if(!data||!data.admin){slot.innerHTML='';return}
    slot.innerHTML=`<section class="card board-admin"><div class="board-admin-head"><div><div class="eyebrow muted">KHUSUS ADMIN</div><h2 class="pvp-title">Reset papan &amp; ruang</h2></div><span class="board-admin-tag">Admin</span></div>
      <p class="board-explain">Mengosongkan papan peringkat mulai sekarang (resmi seperti reset 00.00 WIB) <b>dan</b> menonaktifkan semua ruang tanding, ujian, dan duel yang masih terbuka agar beban Supabase ringan. Statistik pribadi tiap pemain tidak dihapus.</p>
      <p class="board-admin-meta" id="boardAdminMeta">${data.last_reset?'Reset terakhir: '+boardClock(data.last_reset):'Belum pernah direset hari ini'}</p>
      <label class="board-admin-check"><input type="checkbox" id="boardAdminRooms" checked> Ikut nonaktifkan semua ruang aktif</label>
      <button class="secondary board-admin-btn" id="boardAdminReset" type="button">↻ Reset papan peringkat</button>
      <p class="board-admin-report" id="boardAdminReport" role="status"></p></section>`;
    document.querySelector('#boardAdminReset').onclick=async()=>{
      let btn=document.querySelector('#boardAdminReset'),rep=document.querySelector('#boardAdminReport');
      let rooms=document.querySelector('#boardAdminRooms').checked;
      if(!confirm('Reset papan peringkat sekarang?'+(rooms?' Semua ruang tanding/ujian/duel aktif juga akan dinonaktifkan.':'')))return;
      btn.disabled=true;let old=btn.textContent;btn.textContent='Mereset…';
      try{
        let {data:res,error}=await client.rpc('kanji_admin_reset_board',{p_deactivate:rooms});if(error)throw error;
        rep.className='board-admin-report ok';
        rep.textContent='Papan direset pukul '+boardClock(res.reset_at)+'.'+(rooms?' '+res.rooms_cancelled+' ruang tanding, '+res.exams_closed+' ujian, '+res.duels_closed+' duel, '+res.groups_cancelled+' grup, '+res.points_cancelled+' poin dinonaktifkan.':'');
        document.querySelector('#boardAdminMeta').textContent='Reset terakhir: '+boardClock(res.reset_at);
        loadBoard(token,boardSelectedDay);loadMyBadges(token);
      }catch(e){rep.className='board-admin-report error';rep.textContent='Gagal reset: '+e.message}
      finally{btn.disabled=false;btn.textContent=old}
    };
  }catch(e){if(token===boardToken&&slot.isConnected)slot.textContent=''}
}
function boardHome(){clearTimeout(boardMidnightTimer);boardToken++;show('setup');activateNav('home')}
async function loadProfile(token){
  try{
    let {data,error}=await client.rpc('kanji_profile_get');if(error)throw error;
    if(token!==boardToken||!document.querySelector('#boardUsername'))return;
    if(data){
      document.querySelector('#boardUsername').value=data.username||'';
      document.querySelector('#boardVisible').checked=!!data.visible;
      let fn=document.querySelector('#boardFullName');if(fn)fn.value=data.full_name||'';
    }
  }catch(e){let x=document.querySelector('#boardMessage');if(x&&token===boardToken){x.classList.add('error');x.textContent='Gagal memuat profil: '+e.message}}
}
async function saveBoardProfile(e){
  e.preventDefault();
  let form=e.currentTarget,button=form.querySelector('button'),message=document.querySelector('#boardMessage');
  button.disabled=true;message.classList.remove('error');message.textContent='Menyimpan…';
  try{
    let fnEl=document.querySelector('#boardFullName');
    let fullName=fnEl?fnEl.value.trim():'';
    let {data,error}=await client.rpc('kanji_profile_set_v2',{
      p_username:document.querySelector('#boardUsername').value.trim(),
      p_visible:document.querySelector('#boardVisible').checked,
      p_full_name:fullName||null
    });
    if(error)throw error;
    if(!form.isConnected)return;
    message.textContent=data.visible?'Profil & nama asli tersimpan dan tampil di leaderboard setelah memiliki soal yang tercatat.':'Profil & nama asli tersimpan (disembunyikan dari leaderboard publik).';
    loadBoard(boardToken,boardSelectedDay);
    window.dispatchEvent(new Event('kanji:board-refresh'));
  }catch(err){if(form.isConnected){message.textContent=err.message;message.classList.add('error')}}
  finally{button.disabled=false}
}
async function loadBoard(token,dayStr){
  let list=document.querySelector('#boardList');if(!list)return;
  let eye=document.querySelector('#boardDayEyebrow');
  let explain=document.querySelector('#boardExplain');
  let isArchive=!!dayStr;
  if(eye)eye.textContent=isArchive?('ARSIP HARIAN · '+fmtBoardDayLabel(dayStr).toUpperCase()+' (WIB)'):'HARI INI · RESET 00.00 WIB';
  if(explain)explain.textContent=isArchive
    ?('Menampilkan arsip peringkat untuk '+fmtBoardDayLabel(dayStr)+' (WIB). Skor = jumlah jawaban benar × akurasi.')
    :'Skor = jumlah jawaban benar × akurasi. Contoh: 8 benar dari 10 soal menghasilkan 8 × 80% = 6,40 poin. Hanya latihan pribadi dan PvP yang selesai hari ini (WIB) yang dihitung. Peringkat dimulai ulang setiap pukul 00.00 WIB. Peringkat 1–3 saat hari berakhir mendapat badge bertanggal.';
  list.textContent='Memuat peringkat…';
  try{
    let rows=[];
    if(isArchive){
      let {data,error}=await client.rpc('kanji_leaderboard_day',{p_day:dayStr});if(error)throw error;
      rows=Array.isArray(data?.rows)?data.rows:[];
    }else{
      let {data,error}=await client.rpc('kanji_leaderboard');if(error)throw error;
      rows=Array.isArray(data)?data:[];
    }
    if(token!==boardToken||!list.isConnected)return;
    if(!rows.length){
      list.innerHTML=isArchive
        ?'<div class="board-empty">Belum ada hasil latihan yang tercatat pada tanggal ini.</div>'
        :'<div class="board-empty">Belum ada pemain dengan hasil latihan yang memilih tampil. Jadilah yang pertama!</div>';
      return;
    }
    list.innerHTML='<div class="board-table-wrap"><table class="board-table"><thead><tr><th>PERINGKAT / USERNAME</th><th>SESI</th><th>SOAL</th><th>BENAR</th><th>AKURASI</th><th>SKOR</th></tr></thead><tbody>'+rows.map(r=>`<tr class="${r.is_me?'board-me':''}"><td><span class="board-rank ${r.rank<=3?'top':''}">${Number(r.rank)}</span><button type="button" class="board-user-btn" data-puser="${escapeBoard(r.username)}" title="Lihat profil &amp; trofi">${escapeBoard(r.username)}</button>${r.is_me?'<span class="board-you">KAMU</span>':''}</td><td>${Number(r.sessions)}</td><td>${Number(r.questions)}</td><td>${Number(r.correct)}</td><td>${Number(r.accuracy).toFixed(1)}%</td><td><strong>${Number(r.score).toFixed(2)}</strong></td></tr>`).join('')+'</tbody></table></div>';
  }catch(e){if(token===boardToken&&list.isConnected)list.textContent='Leaderboard belum bisa dimuat: '+e.message}
}
document.querySelector('#navLeaderboard').onclick=openLeaderboard;document.querySelector('#mobileLeaderboard').onclick=openLeaderboard;

function closeMoreSheet(){
  let ms=document.getElementById('mobileMoreSheet'),mb=document.getElementById('mobileMoreBackdrop'),mbtn=document.getElementById('mobileMore');
  if(ms)ms.classList.add('hidden');if(mb)mb.classList.add('hidden');if(mbtn)mbtn.setAttribute('aria-expanded','false');
}

async function openTeacherDash(){
  if(window.pvpActive){if(window.showToast)showToast('Selesaikan atau tinggalkan pertandingan terlebih dahulu.','warn');return}
  if(!document.querySelector('#quiz').classList.contains('hidden')){if(!confirm('Akhiri sesi latihan kanji?'))return;stop()}
  if(window.vocabActive){if(!confirm('Akhiri sesi kosakata?'))return;if(typeof vStop==='function')vStop()}
  if(window.bunpouActive){if(!confirm('Akhiri sesi bunpou?'))return;if(typeof bStop==='function')bStop()}
  closeMoreSheet();
  show('teacherDash');
  if(typeof activateNav==='function')activateNav('teacher');
  const box=document.getElementById('teacherDash');
  if(!box)return;
  const token=++boardToken;
  box.innerHTML=`<button class="back" id="teacherBack" type="button">← Kembali ke beranda</button>
    <div class="eyebrow"><span></span> RUANG PENGAJAR <i>✦</i></div>
    <h1>Rapor<br><em>Aktivitas Siswa.</em></h1>
    <p class="subtitle">Pantau nilai tertinggi per materi, detail attempt, dan unduh rapor Excel untuk grup kelasmu.</p>
    <div id="teacherSlot"><div class="card"><p class="hint" style="margin:0">Memuat rapor siswa…</p></div></div>`;
  document.getElementById('teacherBack').onclick=boardHome;
  await loadTeacherPanel(token);
  const slot=document.getElementById('teacherSlot');
  if(token===boardToken&&slot&&!slot.innerHTML.trim()){
    slot.innerHTML='<div class="card"><p class="pvp-error">Halaman ini khusus untuk akun Guru.</p></div>';
  }
}

let adminDashTab='traffic';
async function openAdminDash(initialTab){
  if(window.pvpActive){if(window.showToast)showToast('Selesaikan atau tinggalkan pertandingan terlebih dahulu.','warn');return}
  if(!document.querySelector('#quiz').classList.contains('hidden')){if(!confirm('Akhiri sesi latihan kanji?'))return;stop()}
  if(window.vocabActive){if(!confirm('Akhiri sesi kosakata?'))return;if(typeof vStop==='function')vStop()}
  if(window.bunpouActive){if(!confirm('Akhiri sesi bunpou?'))return;if(typeof bStop==='function')bStop()}
  closeMoreSheet();
  if(initialTab)adminDashTab=initialTab;
  show('adminDash');
  if(typeof activateNav==='function')activateNav('admin');
  const box=document.getElementById('adminDash');
  if(!box)return;
  const token=++boardToken;
  box.innerHTML=`<button class="back" id="adminBack" type="button">← Kembali ke beranda</button>
    <div class="eyebrow"><span></span> KHUSUS PENGELOLA WEBSITE <i>✦</i></div>
    <h1>Panel<br><em>Admin.</em></h1>
    <div class="card"><p class="hint" style="margin:0">Memeriksa hak akses admin…</p></div>`;
  document.getElementById('adminBack').onclick=boardHome;

  try{
    const [aRes,rRes]=await Promise.all([
      Promise.resolve(client.rpc('kanji_board_status')).catch(()=>({data:null})),
      Promise.resolve(client.rpc('kanji_reports_list',{p_status:'open',p_limit:1})).catch(()=>({data:null}))
    ]);
    if(token!==boardToken||!box.isConnected)return;
    const isAdmin=!!(aRes?.data?.admin);
    const openReports=Number(rRes?.data?.open_count||0);
    if(!isAdmin){
      box.innerHTML=`<button class="back" id="adminBack" type="button">← Kembali ke beranda</button>
        <div class="card"><p class="pvp-error">Halaman ini khusus untuk Admin website.</p></div>`;
      document.getElementById('adminBack').onclick=boardHome;
      return;
    }

    function renderDash(){
      box.innerHTML=`<button class="back" id="adminBack" type="button">← Kembali ke beranda</button>
        <div class="eyebrow"><span></span> KHUSUS PENGELOLA WEBSITE <i>✦</i></div>
        <h1>Panel<br><em>Admin.</em></h1>
        <p class="subtitle">Pantau traffic masuk, tindak lanjuti laporan kesalahan soal, dan kelola papan peringkat.</p>
        <div class="admin-tabs" role="tablist">
          <button type="button" class="admin-tab ${adminDashTab==='traffic'?'active':''}" data-atab="traffic" role="tab" aria-selected="${adminDashTab==='traffic'}">📈 Traffic &amp; Insight</button>
          <button type="button" class="admin-tab ${adminDashTab==='reports'?'active':''}" data-atab="reports" role="tab" aria-selected="${adminDashTab==='reports'}">⚑ Laporan Soal <span id="dashRepBadge" class="report-badge ${openReports>0?'':'hidden'}">${openReports}</span></button>
          <button type="button" class="admin-tab ${adminDashTab==='control'?'active':''}" data-atab="control" role="tab" aria-selected="${adminDashTab==='control'}">⚙️ Kontrol Papan</button>
        </div>
        <div id="adminTabHost"></div>`;
      document.getElementById('adminBack').onclick=boardHome;
      box.querySelectorAll('[data-atab]').forEach(b=>b.onclick=()=>{adminDashTab=b.dataset.atab;renderDash()});
      const host=document.getElementById('adminTabHost');
      if(adminDashTab==='traffic'){
        host.innerHTML='<div id="insightsSlot"><div class="card"><p class="hint" style="margin:0">Memuat data traffic &amp; insight…</p></div></div>';
        loadInsights(token);
      }else if(adminDashTab==='reports'){
        host.innerHTML='<section class="card board-admin"><div class="board-admin-head"><div><div class="eyebrow muted">MASUKAN KUALITAS SOAL</div><h2 class="pvp-title">Laporan Kesalahan Soal <span>✳</span></h2></div><span class="board-admin-tag">Admin</span></div><div id="dashReportsBody"></div></section>';
        if(window.renderQuestionReportsTab)window.renderQuestionReportsTab(document.getElementById('dashReportsBody'),document.getElementById('dashRepBadge'));
      }else if(adminDashTab==='control'){
        host.innerHTML='<div id="boardAdminSlot"><div class="card"><p class="hint" style="margin:0">Memuat kontrol papan…</p></div></div>';
        loadAdminPanel(token);
      }
    }
    renderDash();
  }catch(e){
    if(token===boardToken&&box.isConnected){
      box.innerHTML=`<button class="back" id="adminBack" type="button">← Kembali ke beranda</button><div class="card"><p class="pvp-error">Gagal memuat panel admin: ${escapeBoard(e.message||e)}</p></div>`;
      document.getElementById('adminBack').onclick=boardHome;
    }
  }
}
window.openTeacherDash=openTeacherDash;
window.openAdminDash=openAdminDash;
let _nt=document.getElementById('navTeacher');if(_nt)_nt.onclick=()=>openTeacherDash();
let _mt=document.getElementById('mobileTeacher');if(_mt)_mt.onclick=()=>openTeacherDash();
let _na=document.getElementById('navAdmin');if(_na)_na.onclick=()=>openAdminDash();
let _ma=document.getElementById('mobileAdmin');if(_ma)_ma.onclick=()=>openAdminDash();
window['__ready_leaderboard.js']=true;

function scheduleBoardMidnight(token){clearTimeout(boardMidnightTimer);let shifted=Date.now()+7*3600000;let wait=86400000-(shifted%86400000)+1000;boardMidnightTimer=setTimeout(()=>{if(token===boardToken&&!boardPage.classList.contains("hidden")){if(!boardSelectedDay)loadBoard(token,null);scheduleBoardMidnight(token)}},wait)}

function badgeLabel(rank){return ({1:'Emas · Peringkat 1',2:'Perak · Peringkat 2',3:'Perunggu · Peringkat 3'})[rank]||'Badge'}
function badgeDate(date){return new Date(date+'T00:00:00Z').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})}
function badgeMarkup(b){return `<span class="achievement-badge rank-${Number(b.rank)}"><b>${['','🥇','🥈','🥉'][Number(b.rank)]||'✦'} ${badgeLabel(Number(b.rank))}</b><small>${escapeBoard(badgeDate(b.date))}</small></span>`}
async function loadMyBadges(token){let box=document.querySelector('#myBadgeList');try{let {data,error}=await client.rpc('kanji_my_badges');if(error)throw error;if(token!==boardToken||!box?.isConnected)return;if(!data.length){box.innerHTML='<p class="board-explain">Belum ada badge. Tiga pemain teratas pada akhir hari mendapat badge bertanggal.</p>';return}box.innerHTML='<div class="badge-grid">'+data.map(badgeMarkup).join('')+'</div>'}catch(e){if(box&&token===boardToken&&box.isConnected)box.textContent='Badge belum bisa dimuat: '+e.message}}
