// Unified entry point: join, discover, or create an online room.
let onlineLobbyToken=0,onlinePresenceTimer=null;
function updateOnlinePresence(realOnline=0,realQueue=0){
  let el=document.querySelector('#onlinePresencePill');
  if(!el)return;
  let p=window.pvpBotPresence?window.pvpBotPresence(realOnline,realQueue):{online:Math.max(1,realOnline),queue:realQueue};
  el.innerHTML=`<span class="op-dot" aria-hidden="true"></span><b>${p.online} online</b><i>·</i><span>${p.queue} sedang antre</span>`;
}
function renderOnlineLobby(){
  clearInterval(onlinePresenceTimer);onlinePresenceTimer=null;
  pvpStop();if(typeof groupStop==='function')groupStop();pvpRoom=null;pvpPhase='';pvpIndex=-1;const historyToken=++pvpViewToken,token=++onlineLobbyToken;
  pvpEl.innerHTML=`<button class="back" id="onlineBack">← Kembali ke beranda</button>
  <div class="eyebrow"><span></span> ARENA ONLINE <i>✦</i></div>
  <h1>Adu cepat,<br><em>belajar lebih seru.</em></h1><p class="subtitle">Tantang lawan otomatis, buat room 1 vs 1, atau tanding ramai-ramai bareng kelas.</p>
  <div class="online-hero">
    <div class="online-hero-art" aria-hidden="true">対<span>戦</span></div>
    <div class="online-hero-body">
      <div class="online-hero-pills"><span class="online-presence-pill" id="onlinePresencePill" aria-live="polite"><span class="op-dot" aria-hidden="true"></span><b>Memuat…</b></span><span>⚔ 1 vs 1</span><span>10 soal</span><span>15 dtk/soal</span></div>
      <h2>Cari lawan otomatis</h2>
      <p>Langsung dipasangkan dengan pemain lain yang sedang online.</p>
      <button class="primary" id="onlineAuto">Cari lawan sekarang <span>↗</span></button>
    </div>
  </div>
  <div class="pvp-stat-strip" id="pvpStatStrip">
    <div class="pvp-mini-stat"><span class="pms-ico mint">🏆</span><div><b id="pvpStatWins">—</b><small>MENANG</small></div></div>
    <div class="pvp-mini-stat"><span class="pms-ico peach">⚔</span><div><b id="pvpStatTotal">—</b><small>MATCH</small></div></div>
    <div class="pvp-mini-stat"><span class="pms-ico lavender">✦</span><div><b id="pvpStatRate">—</b><small>WIN RATE</small></div></div>
  </div>
  <div class="online-cards">
    <section class="card online-card online-card-accent">
      <div class="online-card-top"><span class="online-icon">✳</span><span class="online-number">01 / BUAT ROOM</span></div>
      <h2>Mulai permainanmu</h2>
      <p>Pilih Kanji, Kotoba, atau Bunpou, atur materi &amp; waktu, lalu bagikan kode ke teman.</p>
      <div class="online-create">
        <button class="online-create-btn" id="onlineCreateSolo"><span class="oc-left"><span class="oc-badge mint">⚔</span><span><b>Duel 1 vs 1</b><small>Tantang satu teman · skor kecepatan</small></span></span><span class="oc-arr">↗</span></button>
        <button class="online-create-btn" id="onlineCreateGroup"><span class="oc-left"><span class="oc-badge peach">👥</span><span><b>Tanding Grup</b><small>Hingga 40 pemain + mode spectator</small></span></span><span class="oc-arr">↗</span></button>
      </div>
    </section>
    <section class="card online-card">
      <div class="online-card-top"><span class="online-icon">⌁</span><span class="online-number">02 / GABUNG KODE</span></div>
      <h2>Punya kode room?</h2>
      <p>Masukkan kode 6 atau 8 karakter dari host untuk langsung masuk.</p>
      <form id="onlineJoinForm">
        <div class="online-code-row">
          <input class="answer-input online-code" id="onlineCode" maxlength="8" placeholder="CONTOH: A1B2C3" autocomplete="off" aria-label="Kode room" required>
          <button class="primary online-join-btn" type="submit">Gabung →</button>
        </div>
        <label class="online-watch"><input type="checkbox" id="onlineSpectator"> Masuk sebagai spectator <small>(khusus tanding grup)</small></label>
      </form>
    </section>
  </div>
  <section class="card online-rooms"><div class="online-rooms-head"><div><div class="eyebrow muted">TEMUKAN TEMAN BERMAIN</div><h2>Room publik <span>✳</span></h2><p>Gabung room tanding grup yang sedang terbuka atau tonton langsung.</p></div><button class="text-btn" id="onlineRefresh">↻ Perbarui</button></div><div id="onlineRoomList" aria-live="polite">Memuat room…</div></section><p id="pvpError" class="pvp-error" role="status"></p><p id="groupError" class="pvp-error" role="status"></p><details class="mastery-details pvp-hist-details"><summary class="mastery-summary"><div class="section-heading"><div><div class="eyebrow muted">REKAM JEJAK</div><h2 class="pvp-title" style="margin:4px 0 0">Riwayat pertandingan <span>✳</span></h2></div><span class="mastery-toggle" aria-hidden="true"><span class="m-open">Lihat ▾</span><span class="m-close">Tutup ▴</span></span></div></summary><section class="card pvp-history-card"><div id="pvpHistory">Memuat…</div></section></details>`;
  document.querySelector('#onlineBack').onclick=goHome;
  document.querySelector('#onlineAuto').onclick=()=>groupCallJoin('kanji_race_auto',{});
  document.querySelector('#onlineJoinForm').onsubmit=e=>{e.preventDefault();const code=document.querySelector('#onlineCode').value.trim().toUpperCase(),watch=document.querySelector('#onlineSpectator').checked;groupError('');pvpError('');if(/^[A-F0-9]{8}$/.test(code))groupJoin(code,watch);else if(/^[A-F0-9]{6}$/.test(code)){if(watch){pvpError('Spectator hanya tersedia untuk room tanding grup.');return}pvpMatch('join',null,code)}else pvpError('Masukkan kode room 8 karakter.')};
  document.querySelector('#onlineCreateSolo').onclick=onlineCreateSolo;
  document.querySelector('#onlineCreateGroup').onclick=onlineCreateGroup;
  document.querySelector('#onlineRefresh').onclick=()=>onlineLoadRooms(token);
  updateOnlinePresence(1,0);
  onlinePresenceTimer=setInterval(()=>{if(token!==onlineLobbyToken||!document.querySelector('#onlinePresencePill')){clearInterval(onlinePresenceTimer);return}updateOnlinePresence(1,0)},15000);
  onlineLoadRooms(token);loadPvpHistory(historyToken);
}
function onlineCreateSolo(){onlineLobbyToken++;clearInterval(onlinePresenceTimer);groupHome('duel');document.querySelector('#groupBack').textContent='← Kembali ke pilihan online';document.querySelector('#groupBack').onclick=renderOnlineLobby;let layout=pvpEl.querySelector('.pvp-layout');layout.classList.add('online-single');if(layout.children.length>1)layout.lastElementChild.hidden=true;pvpEl.querySelector('h1').innerHTML='Buat room,<br><em>1 vs 1.</em>';pvpEl.querySelector('.subtitle').textContent='Putar piringan untuk pilih materi, atur mood & waktu, lalu undang satu teman.';let pw=document.querySelector('#groupPublicWrap');if(pw)pw.hidden=true}
function onlineCreateGroup(){onlineLobbyToken++;clearInterval(onlinePresenceTimer);groupHome('group');document.querySelector('#groupBack').textContent='← Kembali ke pilihan online';document.querySelector('#groupBack').onclick=renderOnlineLobby;let layout=pvpEl.querySelector('.pvp-layout');layout.classList.add('online-single');if(layout.children.length>1)layout.lastElementChild.hidden=true;pvpEl.querySelector('h1').innerHTML='Buat room,<br><em>tanding grup.</em>';pvpEl.querySelector('.subtitle').textContent='Putar piringan untuk pilih materi, atur mood & waktu, lalu undang teman bermain.'}
async function onlineLoadRooms(token){let box=document.querySelector('#onlineRoomList');if(!box)return;box.textContent='Memuat room…';try{let {data,error}=await client.rpc('kanji_race_list');if(error)throw error;if(token!==onlineLobbyToken||!box.isConnected)return;let realPlayers=data.reduce((s,r)=>s+(Number(r.players)||0),0);let realWaiting=data.filter(r=>r.status==='waiting').length;updateOnlinePresence(realPlayers+1,realWaiting);if(!data.length){box.innerHTML='<div class="online-empty"><span>☁</span><div><b>Belum ada room publik</b><small>Coba perbarui atau buat room sendiri.</small></div></div>';return}box.innerHTML=data.map(r=>`<div class="online-room-row"><div><b>${escapeText(r.host)} ${typeof gModePill==='function'?gModePill(r.mode):''}</b><small>${r.players}/40 pemain · ${r.status==='waiting'?'Menunggu':'Sedang bermain'} · ${r.total} soal · ${r.seconds} detik per soal</small></div><div class="online-room-actions">${r.status==='waiting'?`<button class="text-btn" data-code="${escapeText(r.code)}" data-watch="false">Gabung →</button>`:''}<button class="text-btn" data-code="${escapeText(r.code)}" data-watch="true">Tonton →</button></div></div>`).join('');box.querySelectorAll('button').forEach(b=>b.onclick=()=>groupJoin(b.dataset.code,b.dataset.watch==='true'))}catch(e){if(token===onlineLobbyToken&&box.isConnected)box.textContent='Gagal memuat room: '+e.message}}
