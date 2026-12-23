// Mode tanding grup memakai RPC terpisah dari PvP 1v1.
let groupKanji='';
let groupRoom=null,groupTimer=null,groupTick=null,groupBusy=false,groupView='',groupRound=-1,groupFeedback='',groupFbType='',groupToken=0,groupClockEnd=0,groupClockTotal=0,groupCountEnd=0;
const groupKey=()=>`kanji_race_room_${window.cloudUser.id}`;
function groupStop(){clearInterval(groupTimer);clearInterval(groupTick);groupTimer=null;groupTick=null;groupToken++;window.pvpActive=false;document.querySelector('#accountOpen').disabled=false}
function groupError(text){let e=document.querySelector('#groupError');if(e)e.textContent=text}
function groupHome(kind="group"){
  groupStop();groupRoom=null;groupView='';
  if(!window.cloudUser){pvpEl.innerHTML='<button class="back" id="groupBack" type="button">← Kembali</button><div class="card pvp-panel"><h2>Masuk untuk bermain bersama.</h2><button class="primary" id="groupLogin" type="button">Masuk / Daftar <span>↗</span></button></div>';document.querySelector('#groupBack').onclick=renderOnlineLobby;document.querySelector('#groupLogin').onclick=()=>document.querySelector('#accountOpen').click();return}
  let gDay=days[0]||1,gAllDays=false,gMood='serious',gSec=15,gPub=false;
  pvpEl.innerHTML=`<button class="back" id="groupBack" type="button">← Kembali ke pilihan online</button>
    <div class="eyebrow"><span></span> ${kind==='duel'?'ADU KANJI · 1 VS 1':'TANDING GRUP · HINGGA 40 PEMAIN'} <i>✦</i></div>
    <h1>Tanding grup,<br><em>satu kanji demi satu.</em></h1>
    <p class="subtitle">Soal serentak, kecepatan menentukan poin. Skor tertinggi menang!</p>
    <div class="pvp-layout">
      <section class="card settings">
        <div class="card-top"><div class="step">01</div><div><h3>Pilih materi Kanji</h3><p>Putar piringan untuk memilih 1 hari, atau aktifkan semua hari.</p></div></div>
        <div id="groupDays"></div>
        <div class="dial-cats"><button type="button" class="dial-cat-chip" id="groupAllToggle">✦ Semua hari (campuran)</button></div>
        <div class="days-footer"><div><span class="selection-dot"></span> <b id="groupSelLabel">Day 01 dipilih</b> <span class="slash">/</span> <span id="groupPoolCount">0 soal</span></div></div>
        <label>Mood jumlah soal <span id="groupMoodBadge">100% SOAL</span></label>
        <div class="mood-toggle" id="groupMoodBox" role="radiogroup" aria-label="Pilih mood jumlah soal">
          <button type="button" class="mood-opt" data-gm="casual" role="radio" aria-checked="false"><b>☕ Santai</b><small>50% soal · cepat</small></button>
          <button type="button" class="mood-opt active" data-gm="serious" role="radio" aria-checked="true"><b>🔥 Serius</b><small>100% soal · penuh</small></button>
        </div>
        <p id="groupLimitHint" class="hint"></p>
        <label>Waktu per soal <span>DETIK</span></label>
        <div class="dur-pills" id="groupSecBox" role="radiogroup" aria-label="Waktu per soal">
          ${[10,15,20,30,60].map(sec=>`<button type="button" class="dur-pill ${sec===15?'active':''}" data-val="${sec}" role="radio" aria-checked="${sec===15}">${sec} dtk</button>`).join('')}
        </div>
        <div id="groupPublicWrap">
          <label>Visibilitas room</label>
          <div class="mood-toggle" id="groupPubBox" role="radiogroup" aria-label="Visibilitas room">
            <button type="button" class="mood-opt active" data-pub="false" role="radio" aria-checked="true"><b>🔒 Privat</b><small>Hanya lewat kode</small></button>
            <button type="button" class="mood-opt" data-pub="true" role="radio" aria-checked="false"><b>🌐 Publik</b><small>Tampil di daftar</small></button>
          </div>
        </div>
        <input type="hidden" id="groupLimit" value="10">
        <input type="hidden" id="groupSeconds" value="15">
        <input type="hidden" id="groupPublic" value="false">
        <button class="primary" id="groupCreate" type="button">Buat room <span>↗</span></button>
      </section>
      <section class="card"><h2>Gabung room</h2><input class="answer-input pvp-code-input" id="groupCode" maxlength="8" placeholder="Kode room" aria-label="Kode room"><label class="pvp-setting-label">Masuk sebagai</label><select id="groupRole"><option value="false">Pemain</option><option value="true">Spectator</option></select><button class="secondary full" id="groupJoin" type="button">Gabung →</button><div class="pvp-divider"><span>ROOM PUBLIK</span></div><button class="text-btn" id="groupRefresh" type="button">↻ Perbarui daftar</button><div id="groupList">Memuat…</div></section>
    </div>
    <p class="pvp-notice">Jawaban benar mendapat hingga 100 poin (makin cepat makin besar); salah atau waktu habis 0 poin. Jika keluar saat bertanding langsung gugur; jika koneksi terputus ada 30 detik untuk kembali.</p>
    <p id="groupError" class="pvp-error" role="status"></p>`;

  document.querySelector('#groupBack').onclick=renderOnlineLobby;
  function gPoolDays(){return gAllDays?[...days]:[gDay]}
  function gRefresh(){
    let ds=gPoolDays(),total=DATA.filter(x=>ds.includes(x.day)).length;
    let rawCount=gMood==='casual'?Math.max(1,Math.ceil(total*0.5)):total;
    let count=gAllDays?Math.min(gMood==='casual'?15:30,total):rawCount;
    document.querySelector('#groupLimit').value=count||1;
    document.querySelector('#groupSelLabel').textContent=gAllDays?`Semua hari (${ds.length} hari)`:('Day '+String(gDay).padStart(2,'0')+' dipilih');
    document.querySelector('#groupPoolCount').textContent=total+' kata';
    document.querySelector('#groupMoodBadge').textContent=(gMood==='casual'?'50% · ':'100% · ')+count+' SOAL';
    document.querySelector('#groupLimitHint').textContent=gAllDays
      ?`Campuran acak ${count} soal dari seluruh hari yang tersedia.`
      :`${count} soal dari Day ${String(gDay).padStart(2,'0')} (${gMood==='casual'?'Santai 50%':'Serius 100%'}).`;
    document.querySelector('#groupCreate').disabled=!total;
    document.querySelector('#groupAllToggle').classList.toggle('active',gAllDays);
  }
  let items=days.map(d=>({value:d,title:'Day '+String(d).padStart(2,'0'),sub:DATA.filter(x=>x.day===d).length+' kata'}));
  if(window.mountDayWheel){
    window.mountDayWheel(document.querySelector('#groupDays'),items,gDay,val=>{gDay=Number(val);gAllDays=false;gRefresh()});
  }
  document.querySelector('#groupAllToggle').onclick=()=>{gAllDays=!gAllDays;gRefresh()};
  document.querySelector('#groupMoodBox').onclick=e=>{
    let b=e.target.closest('[data-gm]');if(!b)return;
    gMood=b.dataset.gm;
    document.querySelectorAll('#groupMoodBox button').forEach(x=>{let on=x===b;x.classList.toggle('active',on);x.setAttribute('aria-checked',String(on))});
    gRefresh();
  };
  document.querySelector('#groupSecBox').onclick=e=>{
    let b=e.target.closest('[data-val]');if(!b)return;
    gSec=+b.dataset.val||15;
    document.querySelector('#groupSeconds').value=gSec;
    document.querySelectorAll('#groupSecBox button').forEach(x=>{let on=x===b;x.classList.toggle('active',on);x.setAttribute('aria-checked',String(on))});
  };
  document.querySelector('#groupPubBox').onclick=e=>{
    let b=e.target.closest('[data-pub]');if(!b)return;
    gPub=b.dataset.pub==='true';
    document.querySelector('#groupPublic').value=String(gPub);
    document.querySelectorAll('#groupPubBox button').forEach(x=>{let on=x===b;x.classList.toggle('active',on);x.setAttribute('aria-checked',String(on))});
  };
  gRefresh();
  document.querySelector('#groupCreate').onclick=async()=>{
    let ds=gPoolDays();
    if(!ds.length)return groupError('Pilih minimal satu hari.');
    let lim=Math.max(1,Math.floor(+document.querySelector('#groupLimit').value)||1);
    await groupCallJoin('kanji_race_create',{p_public:kind==='group'&&gPub,p_days:ds,p_kind:kind,p_seconds:gSec,p_limit:lim});
  };
  document.querySelector('#groupJoin').onclick=()=>groupJoin(document.querySelector('#groupCode').value,document.querySelector('#groupRole').value==='true');
  document.querySelector('#groupRefresh').onclick=groupList;
  groupList();
}
async function groupList(){let box=document.querySelector('#groupList');if(!box)return;let {data,error}=await client.rpc('kanji_race_list');if(!document.querySelector('#groupList'))return;if(error){box.textContent='Gagal memuat: '+error.message;return}box.innerHTML=data.length?data.map(r=>`<div class="history-row"><div><b>${escapeText(r.host)}</b><small>${r.players}/40 pemain · ${r.status==='waiting'?'Menunggu':'Sedang bermain'} · ${r.seconds} detik</small></div><div><button class="text-btn" data-group-code="${escapeText(r.code)}" data-watch="${r.status==='playing'}">${r.status==='playing'?'Tonton':'Gabung'}</button></div></div>`).join(''):'<p class="hint">Belum ada room publik.</p>';box.querySelectorAll('button').forEach(b=>b.onclick=()=>groupJoin(b.dataset.groupCode,b.dataset.watch==='true'))}
function groupJoin(code,watch){code=code.trim().toUpperCase();if(!/^[A-F0-9]{8}$/.test(code))return groupError('Masukkan kode room 8 karakter.');groupCallJoin('kanji_race_join',{p_code:code,p_spectator:watch})}
async function groupCallJoin(fn,args){if(groupBusy)return;groupBusy=true;groupError('Menghubungkan…');try{let {data,error}=await client.rpc(fn,args);if(error)throw error;groupRoom=data.room_id;localStorage.setItem(groupKey(),groupRoom);window.pvpActive=true;document.querySelector('#accountOpen').disabled=true;groupPollStart()}catch(e){groupError(e.message)}finally{groupBusy=false}}
function openGroup(){if(!window.cloudUser){groupHome();return}let saved=localStorage.getItem(groupKey());if(saved){groupRoom=saved;window.pvpActive=true;document.querySelector('#accountOpen').disabled=true;groupPollStart()}else groupHome()}
function groupPollStart(){clearInterval(groupTimer);groupView='';groupRound=-1;groupFeedback='';groupFbType='';groupClockEnd=0;groupCountEnd=0;let token=++groupToken;pvpEl.innerHTML='<div class="card"><p>Menghubungkan…</p><p id="groupError" class="pvp-error"></p><button id="groupLeave" class="secondary full">Tinggalkan room</button></div>';document.querySelector('#groupLeave').onclick=groupLeave;groupPoll(token);groupTimer=setInterval(()=>groupPoll(token),2000);clearInterval(groupTick);groupTick=setInterval(groupClockTick,100)}
let groupBadgeRoom=null,groupBadgeLoading=false;
let groupPolling=false;
async function groupPoll(token){if(groupPolling||!groupRoom)return;groupPolling=true;try{let {data:d,error}=await client.rpc('kanji_race_state',{p_room:groupRoom});if(token!==groupToken)return;if(error)throw error;let view=d.status+(d.status==='playing'?':'+d.round+':'+d.my_role+':'+d.my_forfeited+':'+(d.countdown>0?'countdown':'question'):'');if(view!==groupView){groupView=view;if(d.round!==groupRound){groupRound=d.round;groupFeedback='';groupFbType=''}groupRender(d)}groupUpdate(d)}catch(e){if(token===groupToken)groupError('Koneksi bermasalah. Sambungkan kembali dalam 30 detik agar tidak kalah. '+e.message)}finally{groupPolling=false}}
function groupRender(d){groupClockEnd=0;groupClockTotal=0;groupCountEnd=0;if(!document.querySelector('#groupMain')){raceReset();pvpEl.innerHTML=`<button class="back" id="groupLeave">← Tinggalkan room</button><div class="eyebrow muted">ROOM ${escapeText(d.code)} · ${d.public?'PUBLIK':'PRIVAT'}</div>${raceShell()}<div class="pvp-layout group-play"><section class="card group-main-card"><div id="groupMain"></div><p id="groupFeedback" class="quiz-prompt group-fb" role="status"></p><p id="groupPrevious" class="hint" role="status"></p><p id="groupError" class="pvp-error" role="status"></p></section><section class="card"><div id="raceOpponentBadges"></div><h2 id="groupBoardTitle">Leaderboard room</h2><p class="hint">Poin diperbarui setiap selesai soal. Skor sama berbagi peringkat.</p><div id="groupMembers" class="lb-scroll"></div></section></div>`;document.querySelector('#groupLeave').onclick=groupLeave}let main=document.querySelector('#groupMain');if(d.status==='waiting'){main.innerHTML=`<h2>Menunggu pemain</h2><p>Bagikan kode <strong class="group-code">${escapeText(d.code)}</strong>. Minimal dua pemain untuk memulai · ${d.total} soal.</p>${d.kind==='auto'?'<p class="hint">Sedang mencari lawan otomatis…</p>':d.host?'<button class="primary" id="groupStart">Mulai pertandingan →</button>':'<p class="hint">Menunggu host memulai…</p>'}`;if(d.host&&d.kind!=='auto')document.querySelector('#groupStart').onclick=async()=>{let {error}=await client.rpc('kanji_race_start',{p_room:groupRoom});if(error)groupError(error.message);else groupPoll(groupToken)}}else if(d.status==='playing'&&d.countdown>0){main.innerHTML='<div class="gq-count" id="groupLights" data-v="3"><div class="gq-lights"><i></i><i></i><i></i></div><div class="eyebrow muted">PERTANDINGAN DIMULAI DALAM</div><div class="gq-count-num" id="groupCountdown">3</div><p class="hint">Siapkan jarimu — jawaban cepat memberi poin lebih besar!</p></div>'}else if(d.status==='playing'){main.innerHTML=`<div class="gq-top"><div class="eyebrow muted">SOAL ${d.round+1} / ${d.total} · DAY ${d.day}</div><div class="gq-clock" id="groupClock"></div></div><div class="timebar"><i id="timeFill"></i></div><div class="quiz-kanji gq-kanji">${escapeText(d.kanji)}</div>${d.my_role==='player'&&!d.my_forfeited?'<form id="groupAnswer" class="answer-dock" autocomplete="off"><input class="answer-input" id="groupInput" autocomplete="off" autocorrect="off" data-form-type="other" name="practice-${Math.random().toString(36).slice(2)}" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="Ketik cara baca · benar terdeteksi otomatis" required maxlength="100"><div class="answer-tools"><span>Benar otomatis terdeteksi</span><button type="button" id="groupSkip">Lewati soal</button></div></form>':d.my_forfeited?'<p class="hint">Kamu dinyatakan kalah karena keluar atau terputus lebih dari 30 detik. Kamu dapat menonton.</p>':'<p class="hint">👀 Kamu menonton pertandingan.</p>'}`;let animOff=document.body.classList.contains('no-anim')||window.matchMedia('(prefers-reduced-motion: reduce)').matches;let raceHost=document.querySelector('#turtleView');if(raceHost)raceHost.style.display=animOff?'none':'';let f=document.querySelector('#groupAnswer');if(f){f.onsubmit=groupSubmit;let i=document.querySelector('#groupInput');if(i&&!d.answered){i.addEventListener('input',()=>{let typed=i.value.trim();if(i.disabled||!typed)return;let known=(typeof DATA!=='undefined'?DATA:[]).find(x=>x.kanji===d.kanji);if(!known)return;let valid=known.reading.split(/[、,／/]/).map(normalize);if(valid.includes(normalize(typed))||answerMatches(typed,known.reading))f.requestSubmit()});document.querySelector('#groupSkip').onclick=()=>{if(!i.disabled){i.value='zz-lewati';f.requestSubmit()}};try{i.focus({preventScroll:true})}catch(e){}if(window.schedulePin)schedulePin()}}}else if(d.status==='finished'){let me=d.members.find(m=>m.me&&m.role==='player');groupSummary(d);main.innerHTML=`<div class="eyebrow muted">HASIL AKHIR</div><h2>Pertandingan selesai!</h2>${racePodium(d)}${me?`<p class="gq-result">${me.forfeited?'Kamu kalah karena keluar atau terputus.':d.finish_reason==='last_player'&&d.winner_me?'Kamu menang karena menjadi pemain terakhir.':d.finish_reason==='all_disconnected'?'Pertandingan berakhir tanpa pemenang.':'Kamu finis di peringkat <b>#'+me.rank+'</b>.'} <b>${me.score} poin</b> · ${me.correct} benar.</p>`:''}<p class="hint">Pemain dengan skor sama berbagi peringkat. Lihat hasil lengkap pada leaderboard room.</p>`;raceConfetti()}else main.innerHTML='<h2>Room ditutup.</h2>'}
function groupClockTick(){let now=performance.now(),c=document.querySelector('#groupClock');if(c&&groupClockEnd){let left=Math.max(0,groupClockEnd-now);c.textContent=`◷ ${Math.ceil(left/1000)} detik`;let f=document.querySelector('#timeFill');if(f){let r=groupClockTotal?Math.min(1,left/(groupClockTotal*1000)):0;f.style.width=(r*100)+'%';f.className=r<.25?'danger':r<.5?'warn':''}}let n=document.querySelector('#groupCountdown');if(n&&groupCountEnd){let v=Math.max(0,Math.ceil((groupCountEnd-now)/1000));if(n.textContent!=v){n.textContent=v;n.classList.remove('beat');void n.offsetWidth;n.classList.add('beat');let l=document.querySelector('#groupLights');if(l)l.dataset.v=v}}}
function groupUpdate(d){let members=document.querySelector('#groupMembers');if(!members)return;let now=performance.now();if(d.status==='playing'){if(d.countdown>0){let e=now+d.countdown*1000;if(!groupCountEnd||Math.abs(e-groupCountEnd)>1500)groupCountEnd=e}else{let e=now+d.remaining*1000;if(!groupClockEnd||Math.abs(e-groupClockEnd)>1500)groupClockEnd=e;groupClockTotal=Math.max(groupClockTotal,d.seconds||0,d.remaining||0)}}let players=d.members.filter(m=>m.role==='player'),top=Math.max(1,...players.map(m=>m.score||0)),medal=['','🥇','🥈','🥉'];members.innerHTML=d.members.map(m=>m.role==='player'?`<div class="lb-row${m.me?' me':''}${m.rank!=null&&m.rank<=3&&(top>1||d.status==='finished')?' top top-'+m.rank:''}"><span class="lb-rank">${m.forfeited?'–':m.rank!=null&&m.rank<=3&&(top>1||d.status==='finished')?medal[m.rank]:'#'+m.rank}</span><div class="lb-main"><b>${escapeText(m.name)}${m.me?' (kamu)':''}</b><div class="lb-bar"><i style="width:${Math.round((m.score||0)/top*100)}%"></i></div><small>${m.forfeited?'Kalah · keluar / terputus':'#'+m.rank} · ${m.correct} benar</small></div><div class="history-score"><b>${m.score}</b><small>poin</small></div></div>`:`<div class="lb-row spec${m.me?' me':''}"><span class="lb-rank">👀</span><div class="lb-main"><b>${escapeText(m.name)}${m.me?' (kamu)':''}</b><small>Spectator</small></div></div>`).join('');let input=document.querySelector('#groupInput');if(input&&d.answered){input.disabled=true;let form=document.querySelector('#groupAnswer');if(form)form.classList.add('answered');if(!groupFeedback){groupFeedback='Jawaban terkirim. Menunggu soal berikutnya.';groupFbType='wait'}}let fb=document.querySelector('#groupFeedback');if(fb){fb.textContent=groupFeedback;fb.className='quiz-prompt group-fb '+(groupFeedback?groupFbType:'')}let previous=document.querySelector('#groupPrevious');if(d.last_feedback){let f=d.last_feedback;previous.textContent=(f.timeout?'Waktu habis · 0 poin.':f.correct?'Soal sebelumnya benar · '+f.points+' poin.':'Soal sebelumnya salah · 0 poin.')+' Cara baca yang benar: '+f.reading+' · '+f.meaning}else previous.textContent='';groupKanji=d.kanji||'';raceUpdate(d);if((d.kind==='duel'||d.kind==='auto')&&d.members.filter(m=>m.role==='player').length===2)groupLoadBadges();groupClockTick()}
async function groupSubmit(e){e.preventDefault();let input=document.querySelector('#groupInput'),round=groupRound;if(!input||input.disabled)return;input.disabled=true;try{let raw=input.value;let known=(typeof DATA!=='undefined'?DATA:[]).find(x=>x.kanji===groupKanji);let sent=window.answerForSubmit?answerForSubmit(raw,known?known.reading:''):raw;let {data,error}=await client.rpc('kanji_race_submit',{p_room:groupRoom,p_round:round,p_answer:normalize(sent)});if(error)throw error;if(round===groupRound){groupFeedback=data.correct?'✅ Benar! +'+data.points+' poin':'❌ Salah. Cara baca yang benar: '+data.reading+' · '+data.meaning+' · 0 poin';groupFbType=data.correct?'good':'bad';let fb=document.querySelector('#groupFeedback');fb.textContent=groupFeedback;fb.className='quiz-prompt group-fb '+groupFbType;let gCard=document.querySelector('.group-main-card');if(gCard){gCard.classList.remove('card-correct','card-wrong');void gCard.offsetWidth;gCard.classList.add(data.correct?'card-correct':'card-wrong')}if(window.playAnswerSound)window.playAnswerSound(!!data.correct);let form=document.querySelector('#groupAnswer');if(form)form.classList.add('answered')}}catch(err){if(round===groupRound){input.disabled=false;let form=document.querySelector('#groupAnswer');if(form)form.classList.remove('answered');groupError(err.message)}}}
async function groupLeave(){if(groupRoom&&!confirm('Tinggalkan room? Jika pertandingan sedang berlangsung, kamu langsung dinyatakan kalah.'))return;let id=groupRoom;try{let {error}=await client.rpc('kanji_race_leave',{p_room:id});if(error)throw error;localStorage.removeItem(groupKey());groupStop();groupRoom=null;renderOnlineLobby()}catch(e){if(confirm('Gagal menghubungi server. Hapus room dari perangkat ini? Jika pertandingan masih berlangsung, kamu akan kalah setelah 30 detik tanpa koneksi.')){localStorage.removeItem(groupKey());groupStop();groupRoom=null;renderOnlineLobby();groupError('Room dihapus dari perangkat; status di server belum dipastikan.')}else groupError('Gagal keluar: '+e.message)}}

async function groupLoadBadges(){let slot=document.querySelector('#raceOpponentBadges');if(!slot||slot.dataset.rendered==='yes'||groupBadgeLoading)return;let room=groupRoom;groupBadgeLoading=true;try{let {data,error}=await client.rpc('kanji_race_opponent_badges',{p_room:room});if(error)throw error;if(room===groupRoom&&slot.isConnected&&data)renderOpponentBadge(slot,data)}catch(e){if(room===groupRoom&&slot.isConnected)slot.textContent='Badge lawan belum bisa dimuat.'}finally{groupBadgeLoading=false}}

// Ringkasan sesi tanding grup: jam selesai dan waktu yang ditempuh.
function groupSummary(d){try{
  if(!sessionStorage.getItem('race_summary_'+groupRoom)){try{sessionStorage.setItem('race_summary_'+groupRoom,JSON.stringify({started_at:new Date(Date.now()-(d.total||1)*(d.seconds||30)*1000).toISOString()}))}catch(e){}}
  if(d.status!=='finished')return;let key='race_summary_'+groupRoom;
  let ended=new Date();let store=null;
  try{store=JSON.parse(sessionStorage.getItem(key)||'null')}catch(e){}
  if(!store){store={started_at:new Date(Date.now()-(d.total||1)*(d.seconds||30)*1000).toISOString(),ended_at:ended.toISOString()};try{sessionStorage.setItem(key,JSON.stringify(store))}catch(e){}}else if(!store.ended_at){store.ended_at=ended.toISOString();try{sessionStorage.setItem(key,JSON.stringify(store))}catch(e){}}
  let started=new Date(store.started_at);let dur=Math.max(0,Math.round((new Date(store.ended_at)-started)/1000));
  let box=document.querySelector('#groupSummary');
  if(!box){box=document.createElement('div');box.id='groupSummary';box.className='session-info-grid';document.querySelector('#groupMain').append(box)}
  let durTxt=(typeof examFmt==='function')?examFmt(dur):(dur<60?dur+' dtk':Math.floor(dur/60)+' mnt '+(dur%60)+' dtk');
  box.innerHTML=`<div><span>Jam mulai</span><b>${started.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}</b></div><div><span>Jam selesai</span><b>${new Date(store.ended_at).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}</b></div><div><span>Waktu ditempuh</span><b>${durTxt}</b></div><div><span>Jumlah soal</span><b>${d.total||0}</b></div><div><span>Waktu per soal</span><b>${d.seconds||0} detik</b></div><div><span>Animasi</span><b>${document.body.classList.contains('no-anim')||window.matchMedia('(prefers-reduced-motion: reduce)').matches?'Nonaktif':'Aktif'}</b></div>`;
}catch(e){}}
