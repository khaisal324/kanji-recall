// Paket Gamifikasi & Game Feel ZuttoKanji: Level/Gelar Jepang, Lencana Pencapaian, Perfect Clear, Score Count-Up, Kura-kura Interaktif, Roll-up Koin, & Detak Timer Kritis.
(function(){
  const ACH_KEY = 'kanji_ach_unlocked_v1';
  const LVL_KEY = 'kanji_last_level_v1';
  const BEST_COMBO_KEY = 'kanji_best_combo_ever_v1';
  let audioCtx = null, lastTickSec = -1;

  function isNoAnim(){
    return document.body.classList.contains('no-anim') || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function getAudio(){
    if(window.soundMuted) return null;
    try{
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if(!Ctx) return null;
      if(!audioCtx) audioCtx = new Ctx();
      if(audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    }catch(_){ return null; }
  }

  // 1. Fanfare kemenangan (Perfect Clear 100% / Level Up)
  window.playVictoryFanfare = function(){
    const ctx = getAudio();
    if(!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const base = ctx.currentTime + 0.04;
    notes.forEach((f, i) => {
      try{
        const osc = ctx.createOscillator(), g = ctx.createGain();
        osc.type = i === 3 ? 'triangle' : 'sine';
        const t = base + i * 0.085;
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.11, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (i === 3 ? 0.42 : 0.22));
        osc.connect(g); g.connect(ctx.destination);
        osc.start(t); osc.stop(t + (i === 3 ? 0.44 : 0.24));
      }catch(_){}
    });
  };

  function playCoinCling(){
    const ctx = getAudio();
    if(!ctx) return;
    try{
      const t = ctx.currentTime + 0.02;
      [987.77, 1318.51].forEach((f, i) => {
        const osc = ctx.createOscillator(), g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t + i * 0.07);
        g.gain.setValueAtTime(0.0001, t + i * 0.07);
        g.gain.exponentialRampToValueAtTime(0.08, t + i * 0.07 + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.07 + 0.2);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(t + i * 0.07); osc.stop(t + i * 0.07 + 0.22);
      });
    }catch(_){}
  }

  function playTimerTick(){
    const ctx = getAudio();
    if(!ctx) return;
    try{
      const t = ctx.currentTime;
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.055, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(t); osc.stop(t + 0.07);
    }catch(_){}
  }

  // Konfeti perayaan ringan
  window.spawnConfettiBurst = function(){
    if(isNoAnim()) return;
    const wrap = document.createElement('div');
    wrap.className = 'gm-confetti';
    const colors = ['#355338', '#4ade80', '#f59e0b', '#fb7185', '#60a5fa', '#a78bfa'];
    for(let i = 0; i < 36; i++){
      const p = document.createElement('i');
      p.style.left = (10 + Math.random() * 80).toFixed(1) + '%';
      p.style.background = colors[i % colors.length];
      p.style.animationDelay = (Math.random() * 0.35).toFixed(2) + 's';
      p.style.animationDuration = (1.5 + Math.random() * 1.1).toFixed(2) + 's';
      p.style.setProperty('--dx', ((Math.random() - 0.5) * 140).toFixed(0) + 'px');
      wrap.appendChild(p);
    }
    document.body.appendChild(wrap);
    setTimeout(() => wrap.remove(), 2900);
  };

  // 2. Animasi Score Count-Up di layar hasil
  window.animateResultScore = function(rootEl, correct, total){
    const target = rootEl ? rootEl.querySelector('.result-number') : document.querySelector('.result-number');
    const c = Number(correct) || 0, t = Number(total) || 0;
    if(target && !isNoAnim() && c > 0){
      const dur = 420, start = performance.now();
      function step(now){
        const p = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        target.textContent = `${Math.round(c * eased)} / ${t}`;
        if(p < 1) requestAnimationFrame(step);
        else target.textContent = `${c} / ${t}`;
      }
      requestAnimationFrame(step);
    }
    // Perfect Clear (100% dengan minimal 3 soal)
    if(t >= 3 && c === t){
      window.spawnConfettiBurst();
      window.playVictoryFanfare();
      if(target && !target.parentElement.querySelector('.perfect-pill')){
        const pill = document.createElement('div');
        pill.className = 'perfect-pill';
        pill.textContent = '💯 PERFECT CLEAR!';
        target.insertAdjacentElement('afterend', pill);
      }
    }
    // Catat max combo tertinggi sepanjang masa
    try{
      const cm = window.comboMax ? window.comboMax() : 0;
      const prev = Number(localStorage.getItem(BEST_COMBO_KEY) || 0);
      if(cm > prev) localStorage.setItem(BEST_COMBO_KEY, String(cm));
    }catch(_){}
    setTimeout(() => { window.renderPlayerLevel(); window.renderAchievements(true); }, 120);
  };

  // 3. Roll-up angka saldo koin di header
  const origPaintCoin = window.paintCoinBadge;
  let lastCoins = null;
  window.paintCoinBadge = function(val){
    const num = Number(val);
    const badge = document.getElementById('coinBadge');
    const sp = badge ? badge.querySelector('span') : null;
    if(typeof origPaintCoin === 'function') origPaintCoin(val);
    if(!Number.isFinite(num) || !sp) return;
    if(lastCoins !== null && num > lastCoins && !isNoAnim()){
      const from = lastCoins, to = num, start = performance.now(), dur = 450;
      playCoinCling();
      badge.classList.remove('coin-pop');
      void badge.offsetWidth;
      badge.classList.add('coin-pop');
      function step(now){
        const p = Math.min(1, (now - start) / dur);
        sp.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3))).toLocaleString('id-ID');
        if(p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
    lastCoins = num;
  };

  // 4. Level & Gelar Jepang (XP Progression)
  const RANKS = [
    { min: 20, kanji: '将軍', label: 'Shogun N4', icon: '👑' },
    { min: 15, kanji: '師範', label: 'Shihan', icon: '🏯' },
    { min: 10, kanji: '達人', label: 'Tatsujin', icon: '🎋' },
    { min: 6,  kanji: '侍',   label: 'Samurai', icon: '⚔️' },
    { min: 3,  kanji: '旅人', label: 'Tabibito', icon: '🚶' },
    { min: 1,  kanji: '見習い', label: 'Minarai', icon: '🌱' }
  ];

  window.getPlayerRank = function(){
    const hist = (typeof stats !== 'undefined' && Array.isArray(stats.history)) ? stats.history : [];
    let totalCorrect = 0;
    for(const h of hist) totalCorrect += Number(h.correct) || 0;
    let choukaiN = 0;
    try{ choukaiN = (JSON.parse(localStorage.getItem('kanji_choukai_done_v1') || '[]')).length; }catch(_){}
    const xp = totalCorrect * 10 + hist.length * 25 + choukaiN * 30;
    const level = Math.floor(Math.sqrt(xp / 80)) + 1;
    const curFloor = (level - 1) * (level - 1) * 80;
    const nextFloor = level * level * 80;
    const pct = Math.max(0, Math.min(100, Math.round((xp - curFloor) / Math.max(1, nextFloor - curFloor) * 100)));
    const rank = RANKS.find(r => level >= r.min) || RANKS[RANKS.length - 1];
    return { xp, level, pct, nextXp: nextFloor - xp, rank };
  };

  window.renderPlayerLevel = function(){
    const card = document.getElementById('n4JourneyCard');
    if(!card) return;
    const info = window.getPlayerRank();
    let strip = document.getElementById('playerRankStrip');
    if(!strip){
      strip = document.createElement('div');
      strip.id = 'playerRankStrip';
      strip.className = 'rank-strip';
      const head = card.querySelector('.n4-head');
      if(head) head.insertAdjacentElement('afterend', strip);
      else card.prepend(strip);
    }
    strip.innerHTML = `
      <span class="rank-pill">${info.rank.icon} <b>Lv.${info.level}</b> · ${info.rank.kanji} ${info.rank.label}</span>
      <div class="rank-bar-wrap" title="${info.xp.toLocaleString('id-ID')} XP · butuh ${info.nextXp} XP lagi ke Lv.${info.level + 1}">
        <div class="rank-bar"><span style="width:${info.pct}%"></span></div>
        <small>${info.xp.toLocaleString('id-ID')} XP</small>
      </div>`;

    try{
      const prev = Number(localStorage.getItem(LVL_KEY) || 0);
      if(prev > 0 && info.level > prev){
        window.spawnConfettiBurst();
        window.playVictoryFanfare();
        if(window.showToast) showToast(`✨ LEVEL UP! Lv.${info.level} ${info.rank.kanji} ${info.rank.label}`, 'good');
      }
      localStorage.setItem(LVL_KEY, String(info.level));
    }catch(_){}
  };

  // 5. Lencana Pencapaian (Achievements)
  const ACH_DEFS = [
    { id: 'first_step', ico: '🌱', name: 'Langkah Pertama', desc: 'Selesaikan 1 sesi latihan' },
    { id: 'perfect_1',  ico: '💯', name: 'Perfeksionis', desc: 'Raih 100% di 1 sesi' },
    { id: 'combo_10',   ico: '🔥', name: 'Mesin Combo', desc: 'Capai 10× combo beruntun' },
    { id: 'speed_run',  ico: '⚡', name: 'Kilat', desc: '≥15 soal selesai < 2 menit' },
    { id: 'choukai_3',  ico: '🎧', name: 'Pendengar Setia', desc: 'Tonton 3 episode Choukai' },
    { id: 'night_owl',  ico: '🦉', name: 'Burung Hantu', desc: 'Latihan lewat jam 21.00 WIB' },
    { id: 'streak_5',   ico: '🗓️', name: 'Konsisten 5 Hari', desc: 'Raih streak 5 hari aktif' },
    { id: 'centurion',  ico: '🏆', name: 'Pejuang 500 Soal', desc: 'Jawab benar ≥500 soal' }
  ];

  function computeAchievements(){
    const hist = (typeof stats !== 'undefined' && Array.isArray(stats.history)) ? stats.history : [];
    let totalOk = 0, hasPerfect = false, hasSpeed = false, hasNight = false;
    const daySet = new Set();
    for(const h of hist){
      const c = Number(h.correct) || 0, t = Number(h.total) || 0;
      totalOk += c;
      if(t >= 3 && c === t) hasPerfect = true;
      if(t >= 15 && h.duration_s != null && Number(h.duration_s) > 0 && Number(h.duration_s) < 120) hasSpeed = true;
      if(h.date){
        const wib = new Date(Date.parse(h.date) + 7 * 3600000);
        if(!isNaN(wib)){
          if(wib.getUTCHours() >= 21 || wib.getUTCHours() < 4) hasNight = true;
          daySet.add(wib.toISOString().slice(0, 10));
        }
      }
    }
    let bestRun = 0, run = 0, prevTs = null;
    for(const d of [...daySet].sort()){
      const ts = Date.parse(d + 'T00:00:00Z');
      if(prevTs !== null && Math.round((ts - prevTs) / 86400000) === 1) run++;
      else run = 1;
      if(run > bestRun) bestRun = run;
      prevTs = ts;
    }
    let choukaiN = 0, bestCombo = 0;
    try{ choukaiN = (JSON.parse(localStorage.getItem('kanji_choukai_done_v1') || '[]')).length; }catch(_){}
    try{ bestCombo = Math.max(Number(localStorage.getItem(BEST_COMBO_KEY) || 0), window.comboMax ? window.comboMax() : 0); }catch(_){}

    return {
      first_step: hist.length >= 1,
      perfect_1: hasPerfect,
      combo_10: bestCombo >= 10,
      speed_run: hasSpeed,
      choukai_3: choukaiN >= 3,
      night_owl: hasNight,
      streak_5: bestRun >= 5,
      centurion: totalOk >= 500
    };
  }

  window.renderAchievements = function(announceNew){
    const map = computeAchievements();
    let saved = new Set();
    try{ saved = new Set(JSON.parse(localStorage.getItem(ACH_KEY) || '[]')); }catch(_){}
    let newly = [];
    for(const def of ACH_DEFS){
      if(map[def.id] && !saved.has(def.id)){
        saved.add(def.id);
        newly.push(def);
      }
    }
    if(newly.length){
      try{ localStorage.setItem(ACH_KEY, JSON.stringify([...saved])); }catch(_){}
      if(announceNew && window.showToast){
        showToast(`🏅 Lencana terbuka: ${newly[0].ico} ${newly[0].name}!`, 'good');
      }
    }
    const host = document.getElementById('ankiAnalytics');
    if(!host) return;
    let box = document.getElementById('achBlock');
    if(!box){
      box = document.createElement('div');
      box.id = 'achBlock';
      box.className = 'anki-block ach-block';
      host.appendChild(box);
    }
    const unlockedCount = ACH_DEFS.filter(d => map[d.id] || saved.has(d.id)).length;
    box.innerHTML = `
      <div class="anki-block-head"><b>Lencana Pencapaian (${unlockedCount}/${ACH_DEFS.length})</b><small>Terbuka otomatis saat belajar</small></div>
      <div class="ach-grid">${ACH_DEFS.map(d => {
        const on = map[d.id] || saved.has(d.id);
        return `<div class="ach-item ${on ? 'is-on' : ''}"><span>${d.ico}</span><div><b>${d.name}</b><small>${d.desc}</small></div></div>`;
      }).join('')}</div>`;
  };

  // 6. Kura-kura interaktif di Beranda (#n4Turtle)
  const TURTLE_CHEERS = ['がんばろう！', 'すごいね！', 'あと少し！', '毎日コツコツ！', 'ナイス！', 'N4まで一緒だよ！'];
  function wireInteractiveTurtle(){
    const t = document.getElementById('n4Turtle');
    if(!t || t.dataset.gmWired) return;
    t.dataset.gmWired = '1';
    t.style.cursor = 'pointer';
    t.title = 'Ketuk kura-kura!';
    t.onclick = () => {
      if(!isNoAnim()){
        t.classList.remove('turtle-hop');
        void t.offsetWidth;
        t.classList.add('turtle-hop');
      }
      let b = t.querySelector('.turtle-say');
      if(!b){
        b = document.createElement('span');
        b.className = 'turtle-say';
        t.appendChild(b);
      }
      b.textContent = TURTLE_CHEERS[Math.floor(Math.random() * TURTLE_CHEERS.length)];
      b.classList.remove('show');
      void b.offsetWidth;
      b.classList.add('show');
      clearTimeout(t._sayT);
      t._sayT = setTimeout(() => b.classList.remove('show'), 1900);
    };
  }

  // 7. Detak adrenalin 5 detik terakhir pada timer kuis & PvP
  setInterval(() => {
    const el = document.querySelector('#quiz:not(.hidden) #clock, #vocab:not(.hidden) #vClock, #bunpou:not(.hidden) #bClock, #pvp:not(.hidden) #groupClock');
    if(!el){ lastTickSec = -1; return; }
    const txt = el.textContent || '';
    const m = txt.match(/(\d+)\s*detik/i) || txt.match(/\b0:0([1-5])\b/);
    const sec = m ? Number(m[1]) : 99;
    const critical = sec > 0 && sec <= 5 && !/habis|benar|tepat|bebas/i.test(txt);
    el.classList.toggle('timer-critical', critical);
    if(critical && sec <= 3 && sec !== lastTickSec){
      lastTickSec = sec;
      playTimerTick();
    }else if(!critical){
      lastTickSec = -1;
    }
  }, 250);

  function bootGamify(){
    wireInteractiveTurtle();
    window.renderPlayerLevel();
    window.renderAchievements(false);
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootGamify);
  else bootGamify();
  window.addEventListener('kanji:board-refresh', () => setTimeout(bootGamify, 80));
})();
