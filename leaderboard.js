const boardPage=document.querySelector('#leaderboard');let boardToken=0, boardMidnightTimer=null;
function escapeBoard(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function openLeaderboard(){if(window.pvpActive){alert('Selesaikan atau tinggalkan pertandingan terlebih dahulu.');return}if(!document.querySelector('#quiz').classList.contains('hidden')){if(!confirm('Akhiri sesi latihan? Progres sesi tidak akan disimpan.'))return;stop()}show('leaderboard');activateNav('leaderboard');clearTimeout(boardMidnightTimer);let token=++boardToken;if(!window.cloudUser){boardPage.innerHTML=`<button class="back" id="boardBack">← Kembali ke beranda</button><div class="card pvp-panel"><div class="eyebrow muted">PAPAN PERINGKAT</div><h2 class="pvp-title">Belajar bersama.</h2><p class="quiz-prompt">Masuk untuk melihat leaderboard dan memilih username.</p><button class="primary" id="boardLogin">Masuk / Daftar <span>↗</span></button></div>`;document.querySelector('#boardBack').onclick=boardHome;document.querySelector('#boardLogin').onclick=()=>document.querySelector('#accountOpen').click();return}boardPage.innerHTML=`<button class="back" id="boardBack">← Kembali ke beranda</button><div class="eyebrow"><span></span> BELAJAR BERSAMA <i>✦</i></div><h1>Sedikit demi sedikit,<br><em>terus bertumbuh.</em></h1><p class="subtitle">Setiap latihan berarti. Lihat kemajuan bersama komunitas.</p><div class="board-layout"><section class="card board-main"><div class="board-heading"><div><div class="eyebrow muted">HARI INI · RESET 00.00 WIB</div><h2 class="pvp-title">Leaderboard <span>✳</span></h2></div><button class="text-btn" id="boardRefresh">↻ Perbarui</button></div><p class="board-explain">Skor = jumlah jawaban benar × akurasi. Contoh: 8 benar dari 10 soal menghasilkan 8 × 80% = 6,40 poin. Hanya latihan pribadi dan PvP yang selesai hari ini (WIB) yang dihitung. Peringkat dimulai ulang setiap pukul 00.00 WIB. Peringkat 1–3 saat hari berakhir mendapat badge bertanggal.</p><div id="boardList" aria-live="polite" class="board-list">Memuat peringkat…</div><p class="board-disclaimer">Menampilkan 100 pemain teratas serta peringkatmu jika di luar 100 besar. Latihan harus tersinkron sebelum pukul 00.00 WIB untuk masuk peringkat dan badge hari itu. Skor masih dapat dimanipulasi; bukan untuk kompetisi resmi.</p></section><aside class="card board-profile"><div class="eyebrow muted">PROFIL PUBLIK</div><h2 class="pvp-title">Username kamu</h2><p class="board-explain">Hanya username dan statistik yang ditampilkan, bukan email. Kamu bisa memilih untuk tampil atau menyembunyikan diri.</p><form id="boardProfile"><label for="boardUsername">Username</label><input id="boardUsername" type="text" minlength="3" maxlength="20" pattern="[A-Za-z0-9_]{3,20}" required placeholder="Contoh: kanji_learner" autocomplete="nickname"><small>3–20 karakter: huruf, angka, dan garis bawah.</small><label class="board-checkbox"><input id="boardVisible" type="checkbox"> Tampilkan saya di leaderboard</label><button class="primary" type="submit">Simpan profil <span>↗</span></button></form><p id="boardMessage" class="account-message" role="status"></p><p class="board-disclaimer">Jika tidak dicentang, profil tidak muncul di peringkat dan badge tidak terlihat oleh lawan PvP. Menyimpan profil tidak mengubah akun atau email.</p><div class="badge-collection"><div class="eyebrow muted">KOLEKSI PENCAPAIAN</div><h3>Badge saya</h3><div id="myBadgeList">Memuat badge…</div></div></aside></div><div id="boardAdminSlot"></div><div id="insightsSlot"></div>`;document.querySelector('#boardBack').onclick=boardHome;document.querySelector('#boardRefresh').onclick=()=>loadBoard(token);document.querySelector('#boardProfile').onsubmit=saveBoardProfile;loadProfile(token);loadBoard(token);loadMyBadges(token);scheduleBoardMidnight(token);loadAdminPanel(token);loadInsights(token)}
function fmtSec(v){if(v==null)return '—';v=Math.round(v);if(v<90)return v+' dtk';let m=Math.round(v/60);return m<90?m+' mnt':(m/60).toFixed(1)+' jam'}
async function loadInsights(token){
  let slot=document.querySelector('#insightsSlot');if(!slot)return;
  try{
    let {data,error}=await client.rpc('kanji_analytics_overview',{p_days:30});if(error)throw error;
    if(token!==boardToken||!slot.isConnected)return;
    let f=data.funnel||{},fb=data.feedback||{},ret=data.retention||{};
    let bars=(data.per_day||[]).slice(-14);
    let max=Math.max(1,...bars.map(b=>Number(b.devices)||0));
    let btn=(data.buttons||[]).slice(0,10);
    let total=Number(data.clicks)||0;
    slot.innerHTML=`<section class="card board-admin insights">
      <div class="board-admin-head"><div><div class="eyebrow muted">STATISTIK PEMAKAIAN · 30 HARI</div><h2 class="pvp-title">Insight <span>✳</span></h2></div><span class="board-admin-tag">Admin</span></div>
      <div class="insight-grid">
        <div><b>${Number(data.dau)||0}</b><small>PENGGUNA HARI INI</small></div>
        <div><b>${Number(data.wau)||0}</b><small>7 HARI TERAKHIR</small></div>
        <div><b>${fmtSec(data.active_avg_s)}</b><small>DURASI AKTIF RATA-RATA</small></div>
        <div><b>${Number(data.sessions)||0}</b><small>SESI SELESAI</small></div>
      </div>
      <div class="insight-chart"><div class="eyebrow muted">PENGGUNA UNIK PER HARI</div>
        <div class="insight-bars">${bars.map(b=>`<div class="ib"><span style="height:${Math.max(4,Math.round((Number(b.devices)||0)/max*46))}px" title="${b.day}: ${b.devices}"></span><small>${String(b.day).slice(8)}</small></div>`).join('')||'<p class="hint">Belum ada data.</p>'}</div>
      </div>
      <div class="insight-cols">
        <div><div class="eyebrow muted">FUNNEL</div>
          <ul class="insight-list">
            <li><span>Kuis dimulai</span><b>${Number(f.start)||0}</b></li>
            <li><span>Kuis selesai</span><b>${Number(f.finish)||0}</b></li>
            <li><span>Belajar dimulai</span><b>${Number(f.learn)||0}</b></li>
            <li><span>Belajar selesai</span><b>${Number(f.learn_finish)||0}</b></li>
            <li><span>PvP dibuka (bukan pertandingan dimulai)</span><b>${Number(f.pvp)||0}</b></li>
          </ul></div>
        <div><div class="eyebrow muted">RETENSI</div>
          <ul class="insight-list"><li><span>Kembali hari ke-1</span><b>${ret.d1||0}%</b></li><li><span>Kembali hari ke-7</span><b>${ret.d7||0}%</b></li></ul>
          <div class="eyebrow muted" style="margin-top:12px">RATING</div>
          <ul class="insight-list"><li><span>Rata-rata</span><b>${fb.avg||0} / 5</b></li><li><span>Jumlah masukan</span><b>${Number(fb.count)||0}</b></li></ul>
        </div>
      </div>
      <div class="insight-buttons"><div class="eyebrow muted">TOMBOL PALING SERING DIPENCET</div>
        ${btn.length?btn.map(b=>`<div class="ib-row"><span>${escapeBoard(String(b.id))}</span><b>${Number(b.n)}</b></div>`).join(''):'<p class="hint">Belum ada klik tercatat.</p>'}
        <p class="hint">${total} klik tombol tercatat dalam 30 hari. Tombol tanpa bar kemungkinan jarang/tidak pernah dipakai.</p>
      </div>
      <p class="board-explain">Durasi aktif hanya menghitung saat tab terlihat. Data dikirim tanpa email; pengguna bisa mematikan di menu Akun.</p>
    </section>`;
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
        loadBoard(token);loadMyBadges(token);
      }catch(e){rep.className='board-admin-report error';rep.textContent='Gagal reset: '+e.message}
      finally{btn.disabled=false;btn.textContent=old}
    };
  }catch(e){if(token===boardToken&&slot.isConnected)slot.textContent=''}
}
function boardHome(){clearTimeout(boardMidnightTimer);boardToken++;show('setup');activateNav('home')}
async function loadProfile(token){try{let {data,error}=await client.rpc('kanji_profile_get');if(error)throw error;if(token!==boardToken||!document.querySelector('#boardUsername'))return;if(data){document.querySelector('#boardUsername').value=data.username;document.querySelector('#boardVisible').checked=data.visible}}catch(e){let x=document.querySelector('#boardMessage');if(x&&token===boardToken){x.classList.add('error');x.textContent='Gagal memuat profil: '+e.message}}}
async function saveBoardProfile(e){e.preventDefault();let form=e.currentTarget,button=form.querySelector('button'),message=document.querySelector('#boardMessage');button.disabled=true;message.classList.remove('error');message.textContent='Menyimpan…';try{let {data,error}=await client.rpc('kanji_profile_set',{p_username:document.querySelector('#boardUsername').value.trim(),p_visible:document.querySelector('#boardVisible').checked});if(error)throw error;if(!form.isConnected)return;message.textContent=data.visible?'Profil tersimpan dan tampil di leaderboard setelah memiliki soal yang tercatat.':'Profil tersimpan dan disembunyikan dari leaderboard.';loadBoard(boardToken);window.dispatchEvent(new Event('kanji:board-refresh'))}catch(err){if(form.isConnected){message.textContent=err.message;message.classList.add('error')}}finally{button.disabled=false}}
async function loadBoard(token){let list=document.querySelector('#boardList');if(!list)return;list.textContent='Memuat peringkat…';try{let {data,error}=await client.rpc('kanji_leaderboard');if(error)throw error;if(token!==boardToken||!list.isConnected)return;if(!data.length){list.innerHTML='<div class="board-empty">Belum ada pemain dengan hasil latihan yang memilih tampil. Jadilah yang pertama!</div>';return}list.innerHTML='<div class="board-table-wrap"><table class="board-table"><thead><tr><th>PERINGKAT / USERNAME</th><th>SESI</th><th>SOAL</th><th>BENAR</th><th>AKURASI</th><th>SKOR</th></tr></thead><tbody>'+data.map(r=>`<tr class="${r.is_me?'board-me':''}"><td><span class="board-rank ${r.rank<=3?'top':''}">${Number(r.rank)}</span><b>${escapeBoard(r.username)}</b>${r.is_me?'<span class="board-you">KAMU</span>':''}</td><td>${Number(r.sessions)}</td><td>${Number(r.questions)}</td><td>${Number(r.correct)}</td><td>${Number(r.accuracy).toFixed(1)}%</td><td><strong>${Number(r.score).toFixed(2)}</strong></td></tr>`).join('')+'</tbody></table></div>'}catch(e){if(token===boardToken&&list.isConnected)list.textContent='Leaderboard belum bisa dimuat: '+e.message}}
document.querySelector('#navLeaderboard').onclick=openLeaderboard;document.querySelector('#mobileLeaderboard').onclick=openLeaderboard;

function scheduleBoardMidnight(token){clearTimeout(boardMidnightTimer);let shifted=Date.now()+7*3600000;let wait=86400000-(shifted%86400000)+1000;boardMidnightTimer=setTimeout(()=>{if(token===boardToken&&!boardPage.classList.contains("hidden")){loadBoard(token);scheduleBoardMidnight(token)}},wait)}

function badgeLabel(rank){return ({1:'Emas · Peringkat 1',2:'Perak · Peringkat 2',3:'Perunggu · Peringkat 3'})[rank]||'Badge'}
function badgeDate(date){return new Date(date+'T00:00:00Z').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})}
function badgeMarkup(b){return `<span class="achievement-badge rank-${Number(b.rank)}"><b>${['','🥇','🥈','🥉'][Number(b.rank)]||'✦'} ${badgeLabel(Number(b.rank))}</b><small>${escapeBoard(badgeDate(b.date))}</small></span>`}
async function loadMyBadges(token){let box=document.querySelector('#myBadgeList');try{let {data,error}=await client.rpc('kanji_my_badges');if(error)throw error;if(token!==boardToken||!box?.isConnected)return;if(!data.length){box.innerHTML='<p class="board-explain">Belum ada badge. Tiga pemain teratas pada akhir hari mendapat badge bertanggal.</p>';return}box.innerHTML='<div class="badge-grid">'+data.map(badgeMarkup).join('')+'</div>'}catch(e){if(box&&token===boardToken&&box.isConnected)box.textContent='Badge belum bisa dimuat: '+e.message}}
