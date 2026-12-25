// Generator Kartu Bagikan Hasil & Trofi (1080x1350 PNG via Canvas, 0 library eksternal, jalan offline).
(function(){
  let shareDlg = null, lastDataUrl = '', lastFilename = 'zuttokanji-hasil.png', lastShareText = '';

  function ensureDialog(){
    if(shareDlg && shareDlg.isConnected) return shareDlg;
    shareDlg = document.createElement('dialog');
    shareDlg.id = 'shareCardDialog';
    shareDlg.className = 'share-card-dialog';
    shareDlg.innerHTML = `
      <div class="dialog-head">
        <div>
          <div class="eyebrow muted">BAGIKAN PENCAPAIAN</div>
          <h2>Kartu Hasil ✦</h2>
        </div>
        <button type="button" class="close-button" id="shareCardClose" aria-label="Tutup">×</button>
      </div>
      <div class="share-preview-wrap">
        <img id="shareCardImg" alt="Pratinjau kartu hasil ZuttoKanji">
      </div>
      <div class="share-dialog-actions">
        <button type="button" class="primary" id="shareCardNative">📤 Bagikan ke WA / Story</button>
        <button type="button" class="secondary" id="shareCardDownload">⬇ Unduh PNG</button>
      </div>
      <p class="hint" style="text-align:center;margin:8px 0 0">Siap dibagikan ke WhatsApp Status, Instagram Story, atau TikTok.</p>
    `;
    document.body.appendChild(shareDlg);
    shareDlg.querySelector('#shareCardClose').onclick = () => shareDlg.close();
    shareDlg.querySelector('#shareCardDownload').onclick = downloadCard;
    shareDlg.querySelector('#shareCardNative').onclick = nativeShareCard;
    return shareDlg;
  }

  function downloadCard(){
    if(!lastDataUrl) return;
    const a = document.createElement('a');
    a.href = lastDataUrl;
    a.download = lastFilename;
    a.click();
    if(window.showToast) showToast('Gambar kartu hasil diunduh ✓', 'good');
  }

  async function nativeShareCard(){
    if(!lastDataUrl) return;
    try{
      const res = await fetch(lastDataUrl);
      const blob = await res.blob();
      const file = new File([blob], lastFilename, { type: 'image/png' });
      if(navigator.canShare && navigator.canShare({ files: [file] })){
        await navigator.share({
          files: [file],
          title: 'ZuttoKanji — Hasil Belajar',
          text: lastShareText
        });
        return;
      }
    }catch(e){
      if(e && e.name === 'AbortError') return;
    }
    downloadCard();
  }

  function roundRect(ctx, x, y, w, h, r){
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawTurtle(ctx, cx, cy, scale){
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    // Bayangan halus
    ctx.fillStyle = 'rgba(53,83,56,0.12)';
    ctx.beginPath(); ctx.ellipse(0, 32, 48, 10, 0, 0, Math.PI * 2); ctx.fill();
    // Kaki
    ctx.fillStyle = '#70946a';
    roundRect(ctx, -30, 14, 14, 18, 7); ctx.fill();
    roundRect(ctx, 14, 14, 14, 18, 7); ctx.fill();
    // Badan / perut
    ctx.fillStyle = '#9ebc89';
    ctx.beginPath(); ctx.ellipse(-2, 12, 40, 14, 0, 0, Math.PI * 2); ctx.fill();
    // Tempurung
    ctx.fillStyle = '#4e7a50';
    ctx.beginPath();
    ctx.arc(-2, 10, 38, Math.PI, 0, false);
    ctx.closePath();
    ctx.fill();
    // Garis pola tempurung
    ctx.strokeStyle = '#cde0c0';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-18, -14); ctx.lineTo(-2, -2); ctx.lineTo(14, -14);
    ctx.moveTo(-2, -2); ctx.lineTo(-2, 10);
    ctx.stroke();
    // Kepala
    ctx.fillStyle = '#a7c894';
    ctx.beginPath(); ctx.arc(44, 4, 15, 0, Math.PI * 2); ctx.fill();
    // Mata
    ctx.fillStyle = '#243c27';
    ctx.beginPath(); ctx.arc(49, 1, 3, 0, Math.PI * 2); ctx.fill();
    // Pipi merah
    ctx.fillStyle = '#e8a598';
    ctx.beginPath(); ctx.arc(43, 8, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function loadLogo(){
    return new Promise(resolve => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = 'logo-zutto.webp';
    });
  }

  function wrapCenterText(ctx, text, cx, y, maxW, lineH){
    const words = String(text || '').split(/\s+/);
    let line = '', curY = y;
    for(const w of words){
      const test = line ? line + ' ' + w : w;
      if(ctx.measureText(test).width > maxW && line){
        ctx.fillText(line, cx, curY);
        line = w;
        curY += lineH;
      }else line = test;
    }
    if(line) ctx.fillText(line, cx, curY);
    return curY;
  }

  async function resolveShareName(explicitName){
    if(explicitName) return String(explicitName).trim();
    try{
      let cached = localStorage.getItem('kanji_share_username');
      if(cached && window.cloudUser) return cached;
    }catch(_){}
    if(window.cloudUser && typeof client !== 'undefined' && client){
      try{
        let { data } = await Promise.resolve(client.rpc('kanji_profile_get')).catch(() => ({ data: null }));
        if(data && data.username){
          try{ localStorage.setItem('kanji_share_username', data.username); }catch(_){}
          return data.username;
        }
      }catch(_){}
      if(window.cloudUser.email) return window.cloudUser.email.split('@')[0];
    }
    return '';
  }

  window.openShareCard = async function(opts){
    const o = Object.assign({
      badge: 'HASIL LATIHAN',
      title: 'Kerja Bagus!',
      hero: '100%',
      heroSub: '10 / 10 benar',
      stats: [],
      note: 'Sedikit demi sedikit, menuju N4.',
      filename: 'zuttokanji-hasil.png',
      accent: '#2f5a34',
      username: ''
    }, opts || {});

    const userName = await resolveShareName(o.username);

    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');

    // 1. Latar gradien sage-krem hangat
    const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
    bg.addColorStop(0, '#eef5e9');
    bg.addColorStop(0.55, '#f7faf4');
    bg.addColorStop(1, '#e6f0df');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1080, 1350);

    // Aksen lingkaran dekoratif lembut
    ctx.fillStyle = 'rgba(130, 178, 128, 0.14)';
    ctx.beginPath(); ctx.arc(960, 140, 220, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(120, 1210, 250, 0, Math.PI * 2); ctx.fill();

    // 2. Kartu utama putih
    ctx.save();
    ctx.shadowColor = 'rgba(42, 68, 45, 0.10)';
    ctx.shadowBlur = 46;
    ctx.shadowOffsetY = 18;
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, 74, 88, 932, 1174, 44);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(53, 83, 56, 0.12)';
    ctx.lineWidth = 2;
    roundRect(ctx, 74, 88, 932, 1174, 44);
    ctx.stroke();

    // 3. Header Brand (Logo + ZuttoKanji + tanggal & username)
    const logo = await loadLogo();
    if(logo){
      ctx.save();
      roundRect(ctx, 132, 144, 62, 62, 16);
      ctx.clip();
      ctx.drawImage(logo, 132, 144, 62, 62);
      ctx.restore();
    }
    ctx.fillStyle = '#253d28';
    ctx.font = '700 34px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('ZuttoKanji', logo ? 212 : 132, 184);

    ctx.textAlign = 'right';
    const todayStr = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    const rankInfo = window.getPlayerRank ? window.getPlayerRank() : null;
    const rankStr = rankInfo ? `Lv.${rankInfo.level} ${rankInfo.rank.label}` : '';
    if(userName){
      ctx.fillStyle = '#2c5234';
      ctx.font = '700 26px system-ui, -apple-system, sans-serif';
      ctx.fillText('@' + userName.slice(0, 22), 948, 168);
      ctx.fillStyle = '#6b7e6d';
      ctx.font = '600 20px system-ui, -apple-system, sans-serif';
      ctx.fillText((rankStr ? rankStr + ' · ' : '') + todayStr, 948, 198);
    }else{
      ctx.fillStyle = '#6b7e6d';
      ctx.font = '600 22px system-ui, -apple-system, sans-serif';
      ctx.fillText((rankStr ? rankStr + ' · ' : '') + todayStr, 948, 182);
    }

    // 4. Pill kategori
    ctx.textAlign = 'center';
    const badgeTxt = String(o.badge).toUpperCase();
    ctx.font = '700 24px system-ui, -apple-system, sans-serif';
    const bw = Math.min(720, ctx.measureText(badgeTxt).width + 64);
    ctx.fillStyle = 'rgba(53, 83, 56, 0.10)';
    roundRect(ctx, 540 - bw / 2, 266, bw, 56, 28);
    ctx.fill();
    ctx.fillStyle = o.accent;
    ctx.fillText(badgeTxt, 540, 303);

    // 5. Judul utama
    ctx.fillStyle = '#1f3322';
    ctx.font = '400 56px Georgia, serif';
    ctx.fillText(String(o.title), 540, 395);

    // 6. Ilustrasi kura-kura maskot
    drawTurtle(ctx, 540, 500, 1.55);

    // 7. Angka / skor besar
    ctx.fillStyle = o.accent;
    const heroStr = String(o.hero);
    const heroSize = heroStr.length > 9 ? 76 : heroStr.length > 6 ? 104 : 144;
    ctx.font = `800 ${heroSize}px system-ui, -apple-system, sans-serif`;
    ctx.fillText(heroStr, 540, 710);

    ctx.fillStyle = '#4e6250';
    ctx.font = '600 34px system-ui, -apple-system, sans-serif';
    ctx.fillText(String(o.heroSub || ''), 540, 772);

    // 8. 3 kotak statistik
    const stats = (Array.isArray(o.stats) ? o.stats : []).slice(0, 3);
    if(stats.length){
      const gap = 24;
      const totalW = 816;
      const boxW = (totalW - gap * (stats.length - 1)) / stats.length;
      const startX = 540 - totalW / 2;
      stats.forEach((st, idx) => {
        const bx = startX + idx * (boxW + gap);
        ctx.fillStyle = '#f4f8f1';
        roundRect(ctx, bx, 838, boxW, 138, 24);
        ctx.fill();
        ctx.strokeStyle = 'rgba(53, 83, 56, 0.12)';
        ctx.lineWidth = 2;
        roundRect(ctx, bx, 838, boxW, 138, 24);
        ctx.stroke();

        ctx.fillStyle = '#243c27';
        ctx.font = '700 32px system-ui, -apple-system, sans-serif';
        ctx.fillText(String(st.value ?? '—').slice(0, 16), bx + boxW / 2, 902);

        ctx.fillStyle = '#6c7f6e';
        ctx.font = '600 20px system-ui, -apple-system, sans-serif';
        ctx.fillText(String(st.label ?? '').toUpperCase(), bx + boxW / 2, 944);
      });
    }

    // 9. Kutipan / catatan
    ctx.fillStyle = '#5a6e5c';
    ctx.font = 'italic 28px Georgia, serif';
    wrapCenterText(ctx, `“${o.note}”`, 540, 1052, 780, 40);

    // 10. Footer watermark halus @zutto_nihongo
    ctx.strokeStyle = 'rgba(53, 83, 56, 0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(132, 1134); ctx.lineTo(948, 1134); ctx.stroke();

    ctx.fillStyle = '#2c5234';
    ctx.font = '700 28px system-ui, -apple-system, sans-serif';
    ctx.fillText('ZuttoKanji  ·  @zutto_nihongo', 540, 1188);

    ctx.fillStyle = '#738775';
    ctx.font = '500 22px system-ui, -apple-system, sans-serif';
    ctx.fillText('khaisal324.github.io/kanji-recall', 540, 1226);

    lastDataUrl = canvas.toDataURL('image/png');
    lastFilename = o.filename || 'zuttokanji-hasil.png';
    lastShareText = `${o.title} (${o.hero}) di ZuttoKanji! Yuk latihan bareng: https://khaisal324.github.io/kanji-recall/ #ZuttoNihongo`;

    const dlg = ensureDialog();
    dlg.querySelector('#shareCardImg').src = lastDataUrl;
    if(!dlg.open) dlg.showModal();
    if(window.KanjiTrack) KanjiTrack('share_card_open', { badge: o.badge });
  };
})();
