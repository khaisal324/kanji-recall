// Mode tanding grup & 1v1 multi-mode (Kanji, Kotoba, Bunpou) memakai RPC kanji_race_*.
let groupKanji='',groupCurMode='kanji';
let groupRoom=null,groupTimer=null,groupTick=null,groupBusy=false,groupView='',groupRound=-1,groupFeedback='',groupFbType='',groupToken=0,groupClockEnd=0,groupClockTotal=0,groupCountEnd=0;
const groupKey=()=>`kanji_race_room_${window.cloudUser.id}`;
const G_MODES={
  kanji:{label:'Kanji',badge:'漢',unit:'kata',dayPrefix:'Day',allText:'Semua hari (campuran)'},
  vocabulary:{label:'Kotoba',badge:'語',unit:'kosakata',dayPrefix:'Day',allText:'Semua hari (campuran)'},
  bunpou:{label:'Bunpou',badge:'文',unit:'frasa',dayPrefix:'Bab',allText:'Semua bab (campuran)'}
};
function gModeInfo(m){return G_MODES[m]||G_MODES.kanji}
function gModePill(m){let x=gModeInfo(m);return `<span class="pvp-mode-pill m-${m||'kanji'}">${x.badge} ${x.label}</span>`}
function groupStop(){clearInterval(groupTimer);clearInterval(groupTick);groupTimer=null;groupTick=null;groupToken++;if(window.pvpAutoQueueStop)window.pvpAutoQueueStop();window.pvpActive=false;document.querySelector('#accountOpen').disabled=false}
function groupError(text){let e=document.querySelector('#groupError');if(e)e.textContent=text}

// Normalisasi ketat romaji/kana untuk PvP Bunpou (identik dengan bunpou.js).
const gBunpouMap=Object.assign({},typeof kanaMap!=='undefined'?kanaMap:{},{
  fa:'ふぁ',fi:'ふぃ',fe:'ふぇ',fo:'ふぉ',ti:'ち',tu:'つ',si:'し',hu:'ふ',
  va:'ゔぁ',vi:'ゔぃ',vu:'ゔ',ve:'ゔぇ',vo:'ゔぉ',
  la:'ぁ',li:'ぃ',lu:'ぅ',le:'ぇ',lo:'ぉ',xa:'ぁ',xi:'ぃ',xu:'ぅ',xe:'ぇ',xo:'ぉ',
  lya:'ゃ',lyu:'ゅ',lyo:'ょ',xya:'ゃ',xyu:'ゅ',xyo:'ょ',ltu:'っ',xtu:'っ',ltsu:'っ',
  che:'ちぇ',she:'しぇ',je:'じぇ',dyu:'ぢゅ',tye:'ちぇ',dhi:'でぃ',thi:'てぃ',wi:'うぃ',we:'うぇ'
});
function gBunpouNorm(raw,keepDash=true){
  if(typeof bNorm==='function')return bNorm(raw,keepDash);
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
    let m=null;
    for(let len=3;len>=1;len--){let sub=s.slice(i,i+len);if(gBunpouMap[sub]){m=gBunpouMap[sub];i+=len;break}}
    if(m){out+=m;continue}
    out+=c;i++;
  }
  return out;
}
function gBunpouAlts(item){
  let list=[item.answer].concat(item.alts||[]).filter(Boolean);
  let out=[];
  list.forEach(a=>{
    out.push(gBunpouNorm(a,true));
    if(/[ー-]/.test(a)){
      let h=gBunpouNorm(a,true);
      let exp=h.replace(/([ぁ-ん])ー/g,(_,prev)=>{
        let row='あかさたなはまやらわがざだばぱゃぁ'.includes(prev)?'あ'
          :'いきしちにひみりぎじぢびぴぃ'.includes(prev)?'い'
          :'うくすつぬふむゆるぐずづぶぷゅぅ'.includes(prev)?'う'
          :'えけせてねへめれげぜでべぺぇ'.includes(prev)?'え':'お';
        return prev+row;
      });
      if(exp!==h)out.push(exp);
    }
  });
  return [...new Set(out)];
}

function gVocabList(){return typeof VOCAB_DATA!=='undefined'?VOCAB_DATA:(window.VOCABULARY_DATA||[])}
async function gEnsureModeData(mode){
  if(mode==='vocabulary'&&!gVocabList().length&&window.loadFeature)await window.loadFeature('vocabulary-data.js');
  if(mode==='bunpou'&&!window.BUNPOU_DATA&&window.loadFeature)await window.loadFeature('bunpou-data.js');
}
function gModeDataset(mode){
  if(mode==='vocabulary'){
    let list=gVocabList();
    let ds=[...new Set(list.map(x=>x.day))].sort((a,b)=>a-b);
    return {days:ds,countDay:d=>list.filter(x=>x.day===d).length,countDays:arr=>list.filter(x=>arr.includes(x.day)).length};
  }
  if(mode==='bunpou'){
    let list=window.BUNPOU_DATA||[];
    let ds=[...new Set(list.map(x=>x.bab))].sort((a,b)=>a-b);
    return {days:ds,countDay:d=>list.filter(x=>x.bab===d).length,countDays:arr=>list.filter(x=>arr.includes(x.bab)).length};
  }
  return {days:days,countDay:d=>DATA.filter(x=>x.day===d).length,countDays:arr=>DATA.filter(x=>arr.includes(x.day)).length};
}

function groupHome(kind="group"){
  groupStop();groupRoom=null;groupView='';
  if(!window.cloudUser){pvpEl.innerHTML='<button class="back" id="groupBack" type="button">← Kembali</button><div class="card pvp-panel"><h2>Masuk untuk bermain bersama.</h2><button class="primary" id="groupLogin" type="button">Masuk / Daftar <span>↗</span></button></div>';document.querySelector('#groupBack').onclick=renderOnlineLobby;document.querySelector('#groupLogin').onclick=()=>document.querySelector('#accountOpen').click();return}
  let gMode='kanji',gDay=days[0]||1,gAllDays=false,gMood='serious',gSec=15,gPub=false;
  pvpEl.innerHTML=`<button class="back" id="groupBack" type="button">← Kembali ke pilihan online</button>
    <div class="eyebrow"><span></span> ${kind==='duel'?'ADU CEPAT · 1 VS 1':'TANDING GRUP · HINGGA 40 PEMAIN'} <i>✦</i></div>
    <h1>Tanding grup,<br><em>adu cepat bersama.</em></h1>
    <p class="subtitle">Pilih Kanji, Kotoba, atau Bunpou — soal serentak, kecepatan menentukan poin!</p>
    <div class="pvp-layout">
      <section class="card settings">
        <div class="card-top"><div class="step">01</div><div><h3 id="groupMatTitle">Pilih materi tanding</h3><p id="groupMatSub">Pilih mode dulu, lalu putar piringan atau aktifkan semua.</p></div></div>
        <div class="pvp-mode-tabs" id="groupModeBox" role="radiogroup" aria-label="Pilih mode materi tanding">
          <button type="button" class="pvp-mode-tab active" data-mode="kanji" role="radio" aria-checked="true"><span>漢</span><b>Kanji</b><small>Ketik bacaan</small></button>
          <button type="button" class="pvp-mode-tab" data-mode="vocabulary" role="radio" aria-checked="false"><span>語</span><b>Kotoba</b><small>4 pilihan</small></button>
          <button type="button" class="pvp-mode-tab" data-mode="bunpou" role="radio" aria-checked="false"><span>文</span><b>Bunpou</b><small>Ketik frasa</small></button>
        </div>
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
  function gPoolDays(){let ds=gModeDataset(gMode).days;return gAllDays?[...ds]:[gDay]}
  function gRefresh(){
    let info=gModeInfo(gMode),set=gModeDataset(gMode),ds=gPoolDays(),total=set.countDays(ds);
    let rawCount=gMood==='casual'?Math.max(1,Math.ceil(total*0.5)):total;
    let count=gAllDays?Math.min(gMood==='casual'?15:30,total):rawCount;
    document.querySelector('#groupLimit').value=count||1;
    document.querySelector('#groupAllToggle').textContent='✦ '+info.allText;
    document.querySelector('#groupSelLabel').textContent=gAllDays
      ?`${info.dayPrefix==='Bab'?'Semua bab':'Semua hari'} (${ds.length} ${info.dayPrefix==='Bab'?'bab':'hari'})`
      :(`${info.dayPrefix} ${String(gDay).padStart(2,'0')} dipilih`);
    document.querySelector('#groupPoolCount').textContent=`${total} ${info.unit}`;
    document.querySelector('#groupMoodBadge').textContent=(gMood==='casual'?'50% · ':'100% · ')+count+' SOAL';
    document.querySelector('#groupLimitHint').textContent=gAllDays
      ?`Campuran acak ${count} soal ${info.label} dari seluruh materi.`
      :`${count} soal ${info.label} dari ${info.dayPrefix} ${String(gDay).padStart(2,'0')} (${gMood==='casual'?'Santai 50%':'Serius 100%'}).`;
    document.querySelector('#groupCreate').disabled=!total;
    document.querySelector('#groupAllToggle').classList.toggle('active',gAllDays);
  }
  function gMountDial(){
    let info=gModeInfo(gMode),set=gModeDataset(gMode),host=document.querySelector('#groupDays');
    if(!host)return;
    if(!set.days.includes(gDay))gDay=set.days[0]||1;
    let items=set.days.map(d=>({value:d,title:`${info.dayPrefix} ${String(d).padStart(2,'0')}`,sub:`${set.countDay(d)} ${info.unit}`}));
    if(window.mountDayWheel){
      window.mountDayWheel(host,items,gDay,val=>{gDay=Number(val);gAllDays=false;gRefresh()});
    }
    gRefresh();
  }
  async function gSwitchMode(mode){
    if(mode===gMode)return;
    gMode=mode;gAllDays=false;
    document.querySelectorAll('#groupModeBox button').forEach(x=>{let on=x.dataset.mode===mode;x.classList.toggle('active',on);x.setAttribute('aria-checked',String(on))});
    let host=document.querySelector('#groupDays');
    if((mode==='vocabulary'&&!gVocabList().length)||(mode==='bunpou'&&!window.BUNPOU_DATA)){
      if(host)host.innerHTML=`<p class="hint" style="padding:18px;text-align:center">Memuat data ${gModeInfo(mode).label}…</p>`;
      document.querySelector('#groupCreate').disabled=true;
      try{await gEnsureModeData(mode)}catch(e){groupError(e.message);return}
    }
    if(gMode!==mode)return;
    gDay=gModeDataset(mode).days[0]||1;
    gMountDial();
  }
  document.querySelector('#groupModeBox').onclick=e=>{let b=e.target.closest('[data-mode]');if(b)gSwitchMode(b.dataset.mode)};
  gMountDial();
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
  document.querySelector('#groupCreate').onclick=async()=>{
    let ds=gPoolDays();
    if(!ds.length)return groupError('Pilih minimal satu materi.');
    let lim=Math.max(1,Math.floor(+document.querySelector('#groupLimit').value)||1);
    await groupCallJoin('kanji_race_create',{p_public:kind==='group'&&gPub,p_days:ds,p_kind:kind,p_seconds:gSec,p_limit:lim,p_mode:gMode});
  };
  document.querySelector('#groupJoin').onclick=()=>groupJoin(document.querySelector('#groupCode').value,document.querySelector('#groupRole').value==='true');
  document.querySelector('#groupRefresh').onclick=groupList;
  groupList();
}
async function groupList(){let box=document.querySelector('#groupList');if(!box)return;let {data,error}=await client.rpc('kanji_race_list');if(!document.querySelector('#groupList'))return;if(error){box.textContent='Gagal memuat: '+error.message;return}box.innerHTML=data.length?data.map(r=>`<div class="history-row"><div><b>${escapeText(r.host)} ${gModePill(r.mode)}</b><small>${r.players}/40 pemain · ${r.status==='waiting'?'Menunggu':'Sedang bermain'} · ${r.seconds} detik</small></div><div><button class="text-btn" data-group-code="${escapeText(r.code)}" data-watch="${r.status==='playing'}">${r.status==='playing'?'Tonton':'Gabung'}</button></div></div>`).join(''):'<p class="hint">Belum ada room publik.</p>';box.querySelectorAll('button').forEach(b=>b.onclick=()=>groupJoin(b.dataset.groupCode,b.dataset.watch==='true'))}
function groupJoin(code,watch){code=code.trim().toUpperCase();if(!/^[A-F0-9]{8}$/.test(code))return groupError('Masukkan kode room 8 karakter.');groupCallJoin('kanji_race_join',{p_code:code,p_spectator:watch})}
async function groupCallJoin(fn,args){if(groupBusy)return;groupBusy=true;groupError('Menghubungkan…');try{let {data,error}=await client.rpc(fn,args);if(error)throw error;groupRoom=data.room_id;localStorage.setItem(groupKey(),groupRoom);window.pvpActive=true;document.querySelector('#accountOpen').disabled=true;groupPollStart()}catch(e){groupError(e.message)}finally{groupBusy=false}}
function openGroup(){if(!window.cloudUser){groupHome();return}let saved=localStorage.getItem(groupKey());if(saved){groupRoom=saved;window.pvpActive=true;document.querySelector('#accountOpen').disabled=true;groupPollStart()}else groupHome()}
function groupPollStart(){clearInterval(groupTimer);groupView='';groupRound=-1;groupFeedback='';groupFbType='';groupClockEnd=0;groupCountEnd=0;let token=++groupToken;pvpEl.innerHTML='<div class="card"><p>Menghubungkan…</p><p id="groupError" class="pvp-error"></p><button id="groupLeave" class="secondary full">Tinggalkan room</button></div>';document.querySelector('#groupLeave').onclick=groupLeave;groupPoll(token);groupTimer=setInterval(()=>groupPoll(token),2000);clearInterval(groupTick);groupTick=setInterval(groupClockTick,100)}
let groupBadgeRoom=null,groupBadgeLoading=false;
let groupPolling=false;
async function groupPoll(token){if(groupPolling||!groupRoom)return;groupPolling=true;try{let {data:d,error}=await client.rpc('kanji_race_state',{p_room:groupRoom});if(token!==groupToken)return;if(error)throw error;let view=d.status+(d.status==='playing'?':'+d.round+':'+d.my_role+':'+d.my_forfeited+':'+(d.countdown>0?'countdown':'question'):'');if(view!==groupView){groupView=view;if(d.round!==groupRound){groupRound=d.round;groupFeedback='';groupFbType=''}groupRender(d)}groupUpdate(d)}catch(e){if(token===groupToken)groupError('Koneksi bermasalah. Sambungkan kembali dalam 30 detik agar tidak kalah. '+e.message)}finally{groupPolling=false}}
function groupRender(d){
  groupClockEnd=0;groupClockTotal=0;groupCountEnd=0;
  let mode=d.mode||'kanji',info=gModeInfo(mode);
  groupCurMode=mode;
  if(mode==='bunpou'&&!window.BUNPOU_DATA&&window.loadFeature)window.loadFeature('bunpou-data.js').catch(()=>{});
  if(!document.querySelector('#groupMain')){
    raceReset();
    pvpEl.innerHTML=`<button class="back" id="groupLeave">← Tinggalkan room</button><div class="eyebrow muted">ROOM ${escapeText(d.code)} · ${info.label.toUpperCase()} · ${d.public?'PUBLIK':'PRIVAT'}</div>${raceShell()}<div class="pvp-layout group-play"><section class="card group-main-card"><div id="groupMain"></div><p id="groupFeedback" class="quiz-prompt group-fb" role="status"></p><p id="groupPrevious" class="hint" role="status"></p><p id="groupError" class="pvp-error" role="status"></p></section><section class="card"><div id="raceOpponentBadges"></div><h2 id="groupBoardTitle">Leaderboard room</h2><p class="hint">Poin diperbarui setiap selesai soal. Skor sama berbagi peringkat.</p><div id="groupMembers" class="lb-scroll"></div></section></div>`;
    document.querySelector('#groupLeave').onclick=groupLeave;
  }
  let gCard=document.querySelector('.group-main-card');
  if(gCard)gCard.classList.remove('card-correct','card-wrong');
  let main=document.querySelector('#groupMain');
  if(d.status==='waiting'){
    if(d.kind==='auto'){
      main.innerHTML=`<div class="pvp-queue-box"><div class="pvp-queue-ring" aria-hidden="true"><span>⚔</span></div><div class="eyebrow muted" style="justify-content:center">MENCARI LAWAN OTOMATIS</div><h2 style="margin:6px 0 4px">Menunggu lawan…</h2><div class="pvp-queue-time" id="pvpQueueElapsed">00:00</div><p id="pvpQueueStatus" class="pvp-queue-status">Mencari lawan yang cocok…</p><div class="online-presence-pill" id="pvpQueueCount" style="margin:10px auto 0"><span class="op-dot" aria-hidden="true"></span><span>Memuat antrean…</span></div><p class="hint" style="margin-top:12px">${d.total} soal ${info.label} · ${d.seconds} detik per soal. Pertandingan dimulai otomatis saat lawan ditemukan.</p></div>`;
      if(window.pvpAutoQueueStart)window.pvpAutoQueueStart(groupRoom);
    }else{
      if(window.pvpAutoQueueStop)window.pvpAutoQueueStop();
      main.innerHTML=`<div style="margin-bottom:8px">${gModePill(mode)}</div><h2>Menunggu pemain</h2><p>Bagikan kode <strong class="group-code">${escapeText(d.code)}</strong>. Minimal dua pemain untuk memulai · ${d.total} soal ${info.label}.</p>${d.host?'<button class="primary" id="groupStart">Mulai pertandingan →</button>':'<p class="hint">Menunggu host memulai…</p>'}`;
      if(d.host)document.querySelector('#groupStart').onclick=async()=>{let {error}=await client.rpc('kanji_race_start',{p_room:groupRoom});if(error)groupError(error.message);else groupPoll(groupToken)};
    }
  }else if(d.status==='playing'&&d.countdown>0){
    if(window.pvpAutoQueueStop)window.pvpAutoQueueStop();
    main.innerHTML='<div class="gq-count" id="groupLights" data-v="3"><div class="gq-lights"><i></i><i></i><i></i></div><div class="eyebrow muted">PERTANDINGAN DIMULAI DALAM</div><div class="gq-count-num" id="groupCountdown">3</div><p class="hint">Siapkan jarimu — jawaban cepat memberi poin lebih besar!</p></div>';
  }else if(d.status==='playing'){
    if(window.pvpAutoQueueStop)window.pvpAutoQueueStop();
    let dayLabel=`${info.dayPrefix.toUpperCase()} ${d.day}`;
    let promptHtml=mode==='kanji'
      ?`<div class="quiz-kanji gq-kanji">${escapeText(d.kanji)}</div>`
      :`<div class="bunpou-question gq-prompt">${escapeText(d.kanji)}</div>`;
    let inputHtml='';
    if(d.my_role==='player'&&!d.my_forfeited){
      if(mode==='vocabulary'){
        let opts=Array.isArray(d.options)?d.options:[];
        inputHtml=`<div class="group-vocab-options" id="groupVocabOpts">${opts.map((opt,idx)=>`<button type="button" class="vocab-option" data-opt="${escapeText(opt)}" ${d.answered?'disabled':''}><span>${idx+1}</span><b>${escapeText(opt)}</b></button>`).join('')}</div>`;
      }else{
        let ph=mode==='bunpou'?'Ketik frasa Jepang (romaji / kana) · Enter untuk kirim':'Ketik cara baca · benar terdeteksi otomatis';
        let tip=mode==='bunpou'?'Partikel IME: wo→を, ha→は, he→へ':'Benar otomatis terdeteksi';
        inputHtml=`<form id="groupAnswer" class="answer-dock" autocomplete="off"><input class="answer-input" id="groupInput" autocomplete="off" autocorrect="off" data-form-type="other" name="practice-${Math.random().toString(36).slice(2)}" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="${ph}" required maxlength="150"><div class="answer-tools"><span>${tip}</span><button type="button" id="groupSkip">Lewati soal</button></div></form>`;
      }
    }else if(d.my_forfeited){
      inputHtml='<p class="hint">Kamu dinyatakan kalah karena keluar atau terputus lebih dari 30 detik. Kamu dapat menonton.</p>';
    }else{
      inputHtml='<p class="hint">👀 Kamu menonton pertandingan.</p>';
    }
    main.innerHTML=`<div class="gq-top"><div class="eyebrow muted">SOAL ${d.round+1} / ${d.total} · ${dayLabel}</div><div class="gq-clock" id="groupClock"></div></div><div class="timebar"><i id="timeFill"></i></div>${promptHtml}${inputHtml}`;
    let animOff=document.body.classList.contains('no-anim')||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raceHost=document.querySelector('#turtleView');if(raceHost)raceHost.style.display=animOff?'none':'';
    if(mode==='vocabulary'){
      let box=document.querySelector('#groupVocabOpts');
      if(box){
        box.querySelectorAll('button').forEach(btn=>{
          btn.onclick=()=>groupSubmitChoice(btn.dataset.opt,btn);
        });
      }
    }else{
      let f=document.querySelector('#groupAnswer');
      if(f){
        f.onsubmit=groupSubmit;
        let i=document.querySelector('#groupInput');
        if(i&&!d.answered){
          i.addEventListener('input',()=>{
            let typed=i.value.trim();if(i.disabled||!typed)return;
            if(mode==='bunpou'){
              let known=(window.BUNPOU_DATA||[]).find(x=>x.indonesian===d.kanji);
              if(!known)return;
              let n=gBunpouNorm(typed,true),alts=gBunpouAlts(known);
              if(alts.includes(n))f.requestSubmit();
            }else{
              let known=(typeof DATA!=='undefined'?DATA:[]).find(x=>x.kanji===d.kanji);
              if(!known)return;
              let valid=known.reading.split(/[、,／/]/).map(normalize);
              if(valid.includes(normalize(typed))||answerMatches(typed,known.reading))f.requestSubmit();
            }
          });
          document.querySelector('#groupSkip').onclick=()=>{if(!i.disabled){i.value='zz-lewati';f.requestSubmit()}};
          try{i.focus({preventScroll:true})}catch(e){}
          if(window.schedulePin)schedulePin();
        }
      }
    }
  }else if(d.status==='finished'){
    let me=d.members.find(m=>m.me&&m.role==='player');
    groupSummary(d);
    main.innerHTML=`<div class="eyebrow muted">HASIL AKHIR · ${info.label.toUpperCase()}</div><h2>Pertandingan selesai!</h2>${racePodium(d)}${me?`<p class="gq-result">${me.forfeited?'Kamu kalah karena keluar atau terputus.':d.finish_reason==='last_player'&&d.winner_me?'Kamu menang karena menjadi pemain terakhir.':d.finish_reason==='all_disconnected'?'Pertandingan berakhir tanpa pemenang.':'Kamu finis di peringkat <b>#'+me.rank+'</b>.'} <b>${me.score} poin</b> · ${me.correct} benar.</p>`:''}<p class="hint">Pemain dengan skor sama berbagi peringkat. Lihat hasil lengkap pada leaderboard room.</p>${me?'<div class="pvp-finish-actions"><button class="secondary" id="groupShareRes" type="button">📤 Bagikan hasil</button></div>':''}`;
    let gsBtn=document.querySelector('#groupShareRes');
    if(gsBtn&&me)gsBtn.onclick=()=>{if(window.openShareCard)openShareCard({badge:'ARENA PVP · '+info.label.toUpperCase(),title:me.rank===1?'Juara #1 Arena!':'Peringkat #'+me.rank+' Arena!',hero:me.score+' poin',heroSub:`${me.correct}/${d.total} benar · peringkat #${me.rank}`,stats:[{label:'PERINGKAT',value:'#'+me.rank},{label:'MATERI',value:info.label},{label:'JUMLAH SOAL',value:String(d.total||0)}],note:'Adu cepat bareng komunitas ZuttoKanji!',filename:'zuttokanji-arena.png'})};
    raceConfetti();
  }else main.innerHTML='<h2>Room ditutup.</h2>';
}
function groupClockTick(){let now=performance.now(),c=document.querySelector('#groupClock');if(c&&groupClockEnd){let left=Math.max(0,groupClockEnd-now);c.textContent=`◷ ${Math.ceil(left/1000)} detik`;let f=document.querySelector('#timeFill');if(f){let r=groupClockTotal?Math.min(1,left/(groupClockTotal*1000)):0;f.style.width=(r*100)+'%';f.className=r<.25?'danger':r<.5?'warn':''}}let n=document.querySelector('#groupCountdown');if(n&&groupCountEnd){let v=Math.max(0,Math.ceil((groupCountEnd-now)/1000));if(n.textContent!=v){n.textContent=v;n.classList.remove('beat');void n.offsetWidth;n.classList.add('beat');let l=document.querySelector('#groupLights');if(l)l.dataset.v=v}}}
function groupUpdate(d){
  let members=document.querySelector('#groupMembers');if(!members)return;
  let now=performance.now();
  if(d.status==='playing'){
    if(d.countdown>0){let e=now+d.countdown*1000;if(!groupCountEnd||Math.abs(e-groupCountEnd)>1500)groupCountEnd=e}
    else{let e=now+d.remaining*1000;if(!groupClockEnd||Math.abs(e-groupClockEnd)>1500)groupClockEnd=e;groupClockTotal=Math.max(groupClockTotal,d.seconds||0,d.remaining||0)}
  }
  let players=d.members.filter(m=>m.role==='player'),top=Math.max(1,...players.map(m=>m.score||0)),medal=['','🥇','🥈','🥉'];
  members.innerHTML=d.members.map(m=>m.role==='player'?`<div class="lb-row${m.me?' me':''}${m.rank!=null&&m.rank<=3&&(top>1||d.status==='finished')?' top top-'+m.rank:''}"><span class="lb-rank">${m.forfeited?'–':m.rank!=null&&m.rank<=3&&(top>1||d.status==='finished')?medal[m.rank]:'#'+m.rank}</span><div class="lb-main"><b>${escapeText(m.name)}${m.me?' (kamu)':''}</b><div class="lb-bar"><i style="width:${Math.round((m.score||0)/top*100)}%"></i></div><small>${m.forfeited?'Kalah · keluar / terputus':'#'+m.rank} · ${m.correct} benar</small></div><div class="history-score"><b>${m.score}</b><small>poin</small></div></div>`:`<div class="lb-row spec${m.me?' me':''}"><span class="lb-rank">👀</span><div class="lb-main"><b>${escapeText(m.name)}${m.me?' (kamu)':''}</b><small>Spectator</small></div></div>`).join('');
  let input=document.querySelector('#groupInput');
  if(input&&d.answered){input.disabled=true;let form=document.querySelector('#groupAnswer');if(form)form.classList.add('answered');if(!groupFeedback){groupFeedback='Jawaban terkirim. Menunggu soal berikutnya.';groupFbType='wait'}}
  let vBox=document.querySelector('#groupVocabOpts');
  if(vBox&&d.answered){vBox.querySelectorAll('button').forEach(b=>b.disabled=true);if(!groupFeedback){groupFeedback='Jawaban terkirim. Menunggu soal berikutnya.';groupFbType='wait'}}
  let fb=document.querySelector('#groupFeedback');
  if(fb){fb.textContent=groupFeedback;fb.className='quiz-prompt group-fb '+(groupFeedback?groupFbType:'')}
  let previous=document.querySelector('#groupPrevious');
  if(d.last_feedback){
    let f=d.last_feedback,ansTxt=d.mode==='vocabulary'?('Jawaban benar: '+f.reading):d.mode==='bunpou'?('Jawaban benar: '+(f.meaning||f.reading)):('Cara baca yang benar: '+f.reading+' · '+f.meaning);
    previous.textContent=(f.timeout?'Waktu habis · 0 poin.':f.correct?'Soal sebelumnya benar · '+f.points+' poin.':'Soal sebelumnya salah · 0 poin.')+' '+ansTxt;
  }else previous.textContent='';
  groupKanji=d.kanji||'';
  raceUpdate(d);
  if((d.kind==='duel'||d.kind==='auto')&&d.members.filter(m=>m.role==='player').length===2)groupLoadBadges();
  groupClockTick();
}
function groupApplyFeedback(data,mode){
  let ansTxt=mode==='vocabulary'?data.reading:mode==='bunpou'?(data.meaning||data.reading):(data.reading+' · '+data.meaning);
  groupFeedback=data.correct?'✅ Benar! +'+data.points+' poin':('❌ Salah. Jawaban: '+ansTxt+' · 0 poin');
  groupFbType=data.correct?'good':'bad';
  let fb=document.querySelector('#groupFeedback');
  if(fb){fb.textContent=groupFeedback;fb.className='quiz-prompt group-fb '+groupFbType}
  let gCard=document.querySelector('.group-main-card');
  if(gCard){gCard.classList.remove('card-correct','card-wrong');void gCard.offsetWidth;gCard.classList.add(data.correct?'card-correct':'card-wrong')}
  if(window.playAnswerSound)window.playAnswerSound(!!data.correct);
}
async function groupSubmitChoice(opt,btn){
  let box=document.querySelector('#groupVocabOpts'),round=groupRound;
  if(!box||btn.disabled)return;
  box.querySelectorAll('button').forEach(b=>b.disabled=true);
  try{
    let {data,error}=await client.rpc('kanji_race_submit',{p_room:groupRoom,p_round:round,p_answer:opt});
    if(error)throw error;
    if(round===groupRound){
      btn.classList.add(data.correct?'good':'bad');
      if(!data.correct){
        box.querySelectorAll('button').forEach(b=>{if(b.dataset.opt===data.reading)b.classList.add('good')});
      }
      groupApplyFeedback(data,'vocabulary');
    }
  }catch(err){
    if(round===groupRound){box.querySelectorAll('button').forEach(b=>b.disabled=false);groupError(err.message)}
  }
}
async function groupSubmit(e){
  e.preventDefault();
  let input=document.querySelector('#groupInput'),round=groupRound,mode=groupCurMode||'kanji';
  if(!input||input.disabled)return;
  input.disabled=true;
  try{
    let raw=input.value,payload='';
    if(mode==='bunpou'){
      let known=(window.BUNPOU_DATA||[]).find(x=>x.indonesian===groupKanji);
      let norm=gBunpouNorm(raw,true);
      if(known&&gBunpouAlts(known).includes(norm))payload=known.answer;
      else payload=norm||raw.trim();
    }else{
      let known=(typeof DATA!=='undefined'?DATA:[]).find(x=>x.kanji===groupKanji);
      let sent=window.answerForSubmit?answerForSubmit(raw,known?known.reading:''):raw;
      payload=normalize(sent);
    }
    let {data,error}=await client.rpc('kanji_race_submit',{p_room:groupRoom,p_round:round,p_answer:payload});
    if(error)throw error;
    if(round===groupRound){
      groupApplyFeedback(data,mode);
      let form=document.querySelector('#groupAnswer');if(form)form.classList.add('answered');
    }
  }catch(err){
    if(round===groupRound){input.disabled=false;let form=document.querySelector('#groupAnswer');if(form)form.classList.remove('answered');groupError(err.message)}
  }
}
async function groupLeave(){if(groupRoom&&!confirm('Tinggalkan room? Jika pertandingan sedang berlangsung, kamu langsung dinyatakan kalah.'))return;let id=groupRoom;try{let {error}=await client.rpc('kanji_race_leave',{p_room:id});if(error)throw error;localStorage.removeItem(groupKey());groupStop();groupRoom=null;renderOnlineLobby()}catch(e){if(confirm('Gagal menghubungi server. Hapus room dari perangkat ini? Jika pertandingan masih berlangsung, kamu akan kalah setelah 30 detik tanpa koneksi.')){localStorage.removeItem(groupKey());groupStop();groupRoom=null;renderOnlineLobby();groupError('Room dihapus dari perangkat; status di server belum dipastikan.')}else groupError('Gagal keluar: '+e.message)}}

async function groupLoadBadges(){let slot=document.querySelector('#raceOpponentBadges');if(!slot||slot.dataset.rendered==='yes'||groupBadgeLoading)return;let room=groupRoom;groupBadgeLoading=true;try{let {data,error}=await client.rpc('kanji_race_opponent_badges',{p_room:room});if(error)throw error;if(room===groupRoom&&slot.isConnected&&data)renderOpponentBadge(slot,data)}catch(e){if(room===groupRoom&&slot.isConnected)slot.textContent='Badge lawan belum bisa dimuat.'}finally{groupBadgeLoading=false}}

// Ringkasan sesi tanding grup: jam selesai dan waktu yang ditempuh.
function groupSummary(d){try{
  if(!sessionStorage.getItem('race_summary_'+groupRoom)){try{sessionStorage.setItem('race_summary_'+groupRoom,JSON.stringify({started_at:new Date(Date.now()-(d.total||1)*(d.seconds||30)*1000).toISOString()}))}catch(e){}}
  if(d.status!=='finished')return;try{let td=new Date(Date.now()+7*3600000).toISOString().slice(0,10);let arr=JSON.parse(localStorage.getItem('kanji_missions_'+td)||'[]');if(!arr.includes('pvp_1')){arr.push('pvp_1');localStorage.setItem('kanji_missions_'+td,JSON.stringify(arr))}}catch(_){}if(window.claimShopReward&&groupRoom)window.claimShopReward('pvp',groupRoom,d.winner_me?1:0);let key='race_summary_'+groupRoom;
  let ended=new Date();let store=null;
  try{store=JSON.parse(sessionStorage.getItem(key)||'null')}catch(e){}
  if(!store){store={started_at:new Date(Date.now()-(d.total||1)*(d.seconds||30)*1000).toISOString(),ended_at:ended.toISOString()};try{sessionStorage.setItem(key,JSON.stringify(store))}catch(e){}}else if(!store.ended_at){store.ended_at=ended.toISOString();try{sessionStorage.setItem(key,JSON.stringify(store))}catch(e){}}
  let started=new Date(store.started_at);let dur=Math.max(0,Math.round((new Date(store.ended_at)-started)/1000));
  let box=document.querySelector('#groupSummary');
  if(!box){box=document.createElement('div');box.id='groupSummary';box.className='session-info-grid';document.querySelector('#groupMain').append(box)}
  let durTxt=(typeof examFmt==='function')?examFmt(dur):(dur<60?dur+' dtk':Math.floor(dur/60)+' mnt '+(dur%60)+' dtk');
  box.innerHTML=`<div><span>Materi</span><b>${gModeInfo(d.mode).label}</b></div><div><span>Jam mulai</span><b>${started.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}</b></div><div><span>Jam selesai</span><b>${new Date(store.ended_at).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}</b></div><div><span>Waktu ditempuh</span><b>${durTxt}</b></div><div><span>Jumlah soal</span><b>${d.total||0}</b></div><div><span>Waktu per soal</span><b>${d.seconds||0} detik</b></div>`;
}catch(e){}}
