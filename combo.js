// Combo Counter lintas mode (Kanji, Kotoba, Bunpou, Mode Belajar, & PvP) dengan audio pentatonik meningkat & animasi halus.
(function(){
  const SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
  let count = 0, best = 0, hideTimer = null, ctx = null;

  function isNoAnim(){
    return document.body.classList.contains('no-anim') || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function ensureHud(){
    let el = document.getElementById('comboHud');
    if(!el){
      el = document.createElement('div');
      el.id = 'comboHud';
      el.className = 'combo-hud hidden';
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    return el;
  }

  function playComboChime(n){
    if(window.soundMuted || n < 2) return;
    try{
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if(!Ctx) return;
      if(!ctx) ctx = new Ctx();
      if(ctx.state === 'suspended') ctx.resume().catch(() => {});
      const t = ctx.currentTime + 0.06;
      const freq = SCALE[Math.min(SCALE.length - 1, n - 2)];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.11, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);

      // Chord perayaan di kelipatan 5 (5x, 10x, 15x, dst.)
      if(n % 5 === 0){
        const osc2 = ctx.createOscillator();
        const g2 = ctx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(freq * 1.25, t + 0.05);
        g2.gain.setValueAtTime(0.0001, t + 0.05);
        g2.gain.exponentialRampToValueAtTime(0.09, t + 0.07);
        g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
        osc2.connect(g2);
        g2.connect(ctx.destination);
        osc2.start(t + 0.05);
        osc2.stop(t + 0.36);
        if(navigator.vibrate && !isNoAnim()){
          try{ navigator.vibrate([14, 24, 18]); }catch(_){}
        }
      }
    }catch(_){}
  }

  function tierFor(n){
    if(n >= 20) return { cls: 't4', icon: '👑', label: 'DEWA N4!' };
    if(n >= 10) return { cls: 't3', icon: '🌟', label: 'UNSTOPPABLE!' };
    if(n >= 5)  return { cls: 't2', icon: '⚡', label: 'ON FIRE!' };
    return { cls: 't1', icon: '🔥', label: 'COMBO' };
  }

  function spawnMilestoneBurst(n, tier){
    if(isNoAnim()) return;
    const b = document.createElement('div');
    b.className = 'combo-burst ' + tier.cls;
    b.textContent = `${tier.icon} ${n}× ${tier.label}`;
    document.body.appendChild(b);
    setTimeout(() => b.remove(), 1150);
  }

  window.comboReset = function(keepBest){
    clearTimeout(hideTimer);
    hideTimer = null;
    count = 0;
    if(!keepBest) best = 0;
    const hud = document.getElementById('comboHud');
    if(hud){
      hud.className = 'combo-hud hidden';
      hud.innerHTML = '';
    }
  };

  window.comboGet = function(){ return count; };
  window.comboMax = function(){ return best; };

  window.comboHit = function(ok){
    clearTimeout(hideTimer);
    hideTimer = null;
    const hud = ensureHud();

    if(ok){
      count++;
      if(count > best) best = count;
      playComboChime(count);
      if(count < 2) return;

      const tier = tierFor(count);
      hud.className = `combo-hud ${tier.cls}`;
      hud.innerHTML = `<span class="cb-ico">${tier.icon}</span><b class="cb-num">${count}×</b><span class="cb-lbl">${tier.label}</span>`;
      if(!isNoAnim()){
        hud.classList.remove('pop');
        void hud.offsetWidth;
        hud.classList.add('pop');
      }
      if(count % 5 === 0) spawnMilestoneBurst(count, tier);
    }else{
      const prev = count;
      count = 0;
      if(prev >= 3){
        hud.className = 'combo-hud broken';
        hud.innerHTML = `<span class="cb-lbl">Combo ${prev}× terputus</span>`;
        hideTimer = setTimeout(() => {
          hud.className = 'combo-hud hidden';
          hud.innerHTML = '';
        }, 950);
      }else{
        hud.className = 'combo-hud hidden';
        hud.innerHTML = '';
      }
    }
  };

  // Kaitkan otomatis ke window.playAnswerSound sehingga semua mode kuis, belajar, & PvP langsung aktif.
  const origPlay = window.playAnswerSound;
  window.playAnswerSound = function(ok){
    if(typeof origPlay === 'function') origPlay(ok);
    window.comboHit(!!ok);
  };
})();
