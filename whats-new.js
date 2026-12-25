// Popup "Apa yang Baru?" (What's New) — tampil 1x per versi rilis di Beranda tanpa mengganggu sesi latihan.
(function(){
  const RELEASE = {
    version: 'v81',
    date: '25 Des 2026',
    title: 'Makin seru belajar di ZuttoKanji!',
    items: [
      { ico: '🔥', head: 'Combo Counter, Level & Lencana', desc: 'Jawab benar beruntun untuk naik combo, efek Perfect 100%, gelar Jepang, dan 8 lencana pencapaian.' },
      { ico: '📤', head: 'Kartu Bagikan Hasil (Share Card)', desc: 'Bagikan skor latihan, Max Combo, dan koleksi trofi langsung ke Story WA / IG / TikTok.' },
      { ico: '🪙', head: 'Misi Harian & Streak Freeze', desc: 'Selesaikan 3 misi ringan tiap hari di Toko Koin & lindungi streak dengan Streak Freeze.' },
      { ico: '📚', head: 'Mode Belajar Kotoba/Bunpou & Rapor Pribadi', desc: 'Latihan pemanasan tanpa nilai sebelum kuis dan cek nilai terbaikmu per Day/Bab.' },
      { ico: '♫', head: '8 Episode Choukai, PvP Cepat & Mode Offline', desc: 'Katalog listening @zutto_nihongo, cari lawan otomatis lebih cepat, dan bisa dipasang sebagai aplikasi HP.' }
    ]
  };

  const SEEN_KEY = 'kanji_seen_whats_new';

  function esc(s){
    return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  function markSeen(){
    try{ localStorage.setItem(SEEN_KEY, RELEASE.version); }catch(_){}
  }

  window.openWhatsNew = function(){
    let dlg = document.getElementById('whatsNewDialog');
    if(!dlg){
      dlg = document.createElement('dialog');
      dlg.id = 'whatsNewDialog';
      dlg.className = 'wn-dialog';
      document.body.appendChild(dlg);
    }
    dlg.innerHTML = `
      <div class="dialog-head">
        <div>
          <div class="eyebrow muted">PEMBARUAN ${esc(RELEASE.version.toUpperCase())} · ${esc(RELEASE.date.toUpperCase())}</div>
          <h2>${esc(RELEASE.title)}</h2>
        </div>
        <button type="button" class="close-button" id="wnClose" aria-label="Tutup">×</button>
      </div>
      <div class="wn-list">
        ${RELEASE.items.map(it => `
          <div class="wn-item">
            <span class="wn-ico" aria-hidden="true">${it.ico}</span>
            <div><b>${esc(it.head)}</b><p>${esc(it.desc)}</p></div>
          </div>
        `).join('')}
      </div>
      <button type="button" class="primary wn-ok" id="wnOk">Keren, mulai belajar! <span>↗</span></button>
    `;
    const closeIt = () => { markSeen(); dlg.close(); };
    dlg.querySelector('#wnClose').onclick = closeIt;
    dlg.querySelector('#wnOk').onclick = closeIt;
    dlg.oncancel = markSeen;
    if(!dlg.open) dlg.showModal();
  };

  function maybeShow(){
    try{
      if(localStorage.getItem(SEEN_KEY) === RELEASE.version) return;
    }catch(_){ return; }
    // Jangan muncul jika user tidak sedang di Beranda atau ada dialog lain yang terbuka.
    const setup = document.getElementById('setup');
    if(!setup || setup.classList.contains('hidden')) return;
    if(document.querySelector('dialog[open]')) return;
    window.openWhatsNew();
  }

  window.addEventListener('load', () => setTimeout(maybeShow, 650));
})();
