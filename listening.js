// Hub Konten & Listening (Choukai) — Katalog episode menuju TikTok @zutto_nihongo + tracker selesai (+koin).
(function(){
  // Tambah episode baru cukup dengan menambahkan 1 objek di daftar ZUTTO_CHOUKAI ini.
  window.ZUTTO_CHOUKAI = [
    {
      id: 'choukai-01',
      ep: '01',
      level: 'N5',
      title: 'Latihan Listening #01',
      desc: 'Latihan mendengar percakapan dasar N5 / JFT Basic.',
      url: 'https://www.tiktok.com/@zutto_nihongo/video/7719740122618449172'
    },
    {
      id: 'choukai-02',
      ep: '02',
      level: 'N5',
      title: 'Latihan Listening #02',
      desc: 'Latih kecepatan tangkap kosakata & respons singkat.',
      url: 'https://www.tiktok.com/@zutto_nihongo/video/7719741797840227590'
    },
    {
      id: 'choukai-03',
      ep: '03',
      level: 'N5',
      title: 'Latihan Listening #03',
      desc: 'Pahami inti informasi dalam dialog singkat sehari-hari.',
      url: 'https://www.tiktok.com/@zutto_nihongo/video/7719741992976059668'
    },
    {
      id: 'choukai-04',
      ep: '04',
      level: 'N5',
      title: 'Latihan Listening #04',
      desc: 'Latihan memahami pertanyaan dan pilihan jawaban audio.',
      url: 'https://www.tiktok.com/@zutto_nihongo/video/7719742326951644436'
    },
    {
      id: 'choukai-05',
      ep: '05',
      level: 'N5',
      title: 'Latihan Listening #05',
      desc: 'Biasakan telinga dengan tempo bicara bahasa Jepang alami.',
      url: 'https://www.tiktok.com/@zutto_nihongo/video/7721726106637946120'
    },
    {
      id: 'choukai-06',
      ep: '06',
      level: 'N5',
      title: 'Latihan Listening #06',
      desc: 'Latihan menyimak kata kunci waktu, tempat, dan aktivitas.',
      url: 'https://www.tiktok.com/@zutto_nihongo/video/7721726433025920264'
    },
    {
      id: 'choukai-07',
      ep: '07',
      level: 'N5',
      title: 'Latihan Listening #07',
      desc: 'Asah pemahaman konteks percakapan untuk ujian JFT/JLPT.',
      url: 'https://www.tiktok.com/@zutto_nihongo/video/7721726745925176583'
    },
    {
      id: 'choukai-08',
      ep: '08',
      level: 'N5',
      title: 'Latihan Listening #08',
      desc: 'Evaluasi ketajaman menyimak pada episode terbaru.',
      url: 'https://www.tiktok.com/@zutto_nihongo/video/7721727002931170578'
    }
  ];

  const DONE_KEY = 'kanji_choukai_done_v1';
  let activeFilter = 'all';

  function esc(v){
    return String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  function loadDone(){
    try{
      let arr = JSON.parse(localStorage.getItem(DONE_KEY) || '[]');
      return new Set(Array.isArray(arr) ? arr : []);
    }catch(_){ return new Set(); }
  }

  function saveDone(set){
    try{ localStorage.setItem(DONE_KEY, JSON.stringify([...set])); }catch(_){}
  }

  window.renderListeningHub = function(){
    const host = document.getElementById('listening');
    if(!host) return;
    const list = Array.isArray(window.ZUTTO_CHOUKAI) ? window.ZUTTO_CHOUKAI : [];
    const done = loadDone();
    const doneCount = list.filter(x => done.has(x.id)).length;
    const shown = activeFilter === 'todo'
      ? list.filter(x => !done.has(x.id))
      : activeFilter === 'done'
        ? list.filter(x => done.has(x.id))
        : list;
    const pct = list.length ? Math.round(doneCount / list.length * 100) : 0;

    host.innerHTML = `
      <button class="back" id="listeningBack" type="button">← Kembali ke beranda</button>
      <div class="listening-hero">
        <div>
          <div class="eyebrow muted"><span></span> KONTEN &amp; LISTENING <i>✦</i></div>
          <h1>Dengarkan pelan-pelan,<br><em>pahami sedikit demi sedikit.</em></h1>
          <p class="subtitle">Katalog <b>${list.length} episode choukai</b> resmi <b>@zutto_nihongo</b>. Tonton di TikTok, lalu tandai selesai untuk mencatat progresmu.</p>
        </div>
        <div class="listening-art" aria-hidden="true">聴<span>♫</span></div>
      </div>

      <section class="card ch-progress-card">
        <div class="ch-prog-top">
          <div>
            <div class="eyebrow muted">PROGRES TONTONAN CHOUKAI</div>
            <strong class="ch-prog-title">${doneCount} dari ${list.length} episode selesai</strong>
          </div>
          <span class="ch-prog-pct">${pct}%</span>
        </div>
        <div class="ch-prog-bar"><span style="width:${pct}%"></span></div>
        <div class="ch-filters" role="group" aria-label="Filter status tontonan">
          <button type="button" class="board-day-chip ${activeFilter === 'all' ? 'active' : ''}" data-chf="all">Semua (${list.length})</button>
          <button type="button" class="board-day-chip ${activeFilter === 'todo' ? 'active' : ''}" data-chf="todo">Belum ditonton (${list.length - doneCount})</button>
          <button type="button" class="board-day-chip ${activeFilter === 'done' ? 'active' : ''}" data-chf="done">Selesai (${doneCount})</button>
        </div>
      </section>

      <div class="ch-grid">
        ${shown.length ? shown.map(ep => {
          const isDone = done.has(ep.id);
          return `<article class="card ch-card ${isDone ? 'is-done' : ''}">
            <div class="ch-card-head">
              <div class="ch-cover" aria-hidden="true">
                <span>聴</span>
                <small>EP ${esc(ep.ep)}</small>
              </div>
              <div class="ch-head-meta">
                <div class="listening-tags">
                  <span>CHOUKAI</span>
                  <span>JLPT ${esc(ep.level)}</span>
                  ${isDone ? '<span class="ch-done-tag">✓ SELESAI</span>' : ''}
                </div>
                <h2>${esc(ep.title)}</h2>
              </div>
            </div>
            <p class="ch-desc">${esc(ep.desc)}</p>
            <div class="ch-actions">
              <a class="primary ch-watch" href="${esc(ep.url)}" target="_blank" rel="noopener noreferrer" data-ch-watch="${esc(ep.id)}">Tonton di TikTok <span>↗</span></a>
              <button type="button" class="secondary ch-done-btn ${isDone ? 'is-done' : ''}" data-ch-toggle="${esc(ep.id)}">${isDone ? '✓ Selesai' : '○ Tandai selesai'}</button>
            </div>
          </article>`;
        }).join('') : '<div class="card ch-empty"><p class="hint" style="margin:0">Tidak ada episode pada filter ini.</p></div>'}
      </div>

      <section class="card ch-eco-card">
        <div class="eyebrow muted">EKOSISTEM ZUTTO NIHONGO</div>
        <h3>Lanjutkan belajarmu di kanal resmi <span>✳</span></h3>
        <p class="hint" style="margin:4px 0 0">Video choukai baru, pembahasan pola kalimat, dan jadwal tanding grup rutin dibagikan di sini.</p>
        <div class="ch-eco-grid">
          <a class="ch-eco-item" href="https://www.tiktok.com/@zutto_nihongo" target="_blank" rel="noopener noreferrer">
            <span class="ch-eco-ico">♫</span>
            <span class="ch-eco-copy">
              <b>TikTok @zutto_nihongo</b>
              <small>Semua episode Choukai &amp; tips harian ↗</small>
            </span>
          </a>
          <button type="button" class="ch-eco-item" id="chGoStudy">
            <span class="ch-eco-ico">♧</span>
            <span class="ch-eco-copy">
              <b>Grup Belajar &amp; Kelas</b>
              <small>Gabung kelas, pantau progres &amp; tugas guru →</small>
            </span>
          </button>
          <button type="button" class="ch-eco-item" id="chGoPvp">
            <span class="ch-eco-ico">⚔</span>
            <span class="ch-eco-copy">
              <b>Arena PvP &amp; Tanding Grup</b>
              <small>Adu cepat Kanji, Kotoba &amp; Bunpou bersama →</small>
            </span>
          </button>
        </div>
      </section>
    `;

    const back = host.querySelector('#listeningBack');
    if(back) back.onclick = () => { show('setup'); if(typeof activateNav === 'function') activateNav('home'); };

    host.querySelectorAll('[data-chf]').forEach(btn => btn.onclick = () => {
      activeFilter = btn.dataset.chf;
      window.renderListeningHub();
    });

    host.querySelectorAll('[data-ch-watch]').forEach(a => a.onclick = () => {
      if(window.KanjiTrack) KanjiTrack('choukai_watch', { id: a.dataset.chWatch });
    });

    host.querySelectorAll('[data-ch-toggle]').forEach(btn => btn.onclick = () => {
      const id = btn.dataset.chToggle;
      const cur = loadDone();
      if(cur.has(id)){
        cur.delete(id);
        saveDone(cur);
        if(window.showToast) showToast('Status tontonan dibatalkan.', 'info');
      }else{
        cur.add(id);
        saveDone(cur);
        try{
          let td=new Date(Date.now()+7*3600000).toISOString().slice(0,10);
          let arr=JSON.parse(localStorage.getItem('kanji_missions_'+td)||'[]');
          if(!arr.includes('choukai_1')){arr.push('choukai_1');localStorage.setItem('kanji_missions_'+td,JSON.stringify(arr))}
        }catch(_){}
        if(window.KanjiTrack) KanjiTrack('choukai_done', { id });
        if(window.cloudUser && window.claimShopReward){
          window.claimShopReward('choukai', id, 1);
        }else if(window.showToast){
          showToast('✓ Episode ditandai selesai!', 'good');
        }
      }
      window.renderListeningHub();
    });

    const gs = host.querySelector('#chGoStudy');
    if(gs) gs.onclick = () => { if(window.openStudyGroups) window.openStudyGroups(); };
    const gp = host.querySelector('#chGoPvp');
    if(gp) gp.onclick = () => { if(window.openPvp) window.openPvp(); };
  };

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', window.renderListeningHub);
  else window.renderListeningHub();
})();
