/* Mode Belajar — pemanasan sebelum kuis.
   Kartu kanji + 4 pilihan cara baca (kana), sekali tap, tanpa timer, tanpa nilai.
   Tidak dicatat ke leaderboard/statistik sesi. Mastery hanya di-update bila benar. */
(function(){
  const KEY='kanji_learn_seen';
  let learnQueue=[],learnIndex=0,learnLocked=false,learnAnswer='',learnSeen=[],learnRight=0,learnWrong=[],learnDays=[],learnStartAt=0,learnActive=false,learnNextTimer=null;
  function clearLearnTimer(){if(learnNextTimer){clearTimeout(learnNextTimer);learnNextTimer=null}}

  function learnReadSeen(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){return{}}}
  function learnSaveSeen(map){try{localStorage.setItem(KEY,JSON.stringify(map))}catch(e){}}
  function learnKey(q){return q.day+'|'+q.kanji+'|'+q.reading}
  function learnFirstReading(q){return String(q.reading||'').split(/[、,／\/]/)[0].trim()}
  function learnHira(str){return [...String(str||'')].map(c=>{const n=c.charCodeAt(0);return n>=0x30a1&&n<=0x30f6?String.fromCharCode(n-0x60):c}).join('')}

  // Peluang kata muncul lebih dulu: belum pernah dikenali > sering salah > sudah dikenal.
  function learnScore(q){
    let seen=learnSeen[learnKey(q)];
    let latest=(typeof stats!=='undefined'&&stats.latest)?stats.latest[entryKey(q)]:undefined;
    let s=0;
    if(!seen)s+=40;
    if(latest===false)s+=25;else if(latest===true)s-=15;
    if(!latest&&latest!==false)s+=8;
    return s+Math.random()*6;
  }

  function learnPool(){
    let pool=(typeof selectedPool==='function'?selectedPool():[]).filter(q=>q&&q.kanji&&q.reading);
    if(!pool.length){
      let days=(typeof selected!=='undefined'&&selected.size)?[...selected]:[1];
      pool=(typeof DATA!=='undefined'?DATA:[]).filter(q=>days.includes(q.day));
    }
    return pool;
  }

  function learnStart(){
    try{
    let foot0=document.querySelector('.learn-foot');
    if(foot0)foot0.classList.remove('is-hidden');
    let pool=learnPool();
    if(!pool.length){if(window.showToast)showToast('Pilih setidaknya satu hari atau kategori terlebih dahulu.','warn');else alert('Pilih setidaknya satu hari atau kategori terlebih dahulu.');return}
    learnQueue=pool.slice().sort((a,b)=>learnScore(b)-learnScore(a));
    learnIndex=0;learnRight=0;learnWrong=[];learnLocked=false;learnActive=true;
    learnDays=[...new Set(learnQueue.map(q=>q.day))].sort((a,b)=>a-b);
    learnStartAt=Date.now();
    document.body.classList.add('learn-mode');
    show('learn');
    if(window.KanjiTrack)KanjiTrack('learn_start',{cards:learnQueue.length,days:learnDays.length});
    learnRender();
    if(window.applyLight)applyLight(localStorage.getItem('kanji_light')==='1',false);
    }catch(err){console.error('learnStart',err);if(window.showToast)showToast('Mode belajar gagal dimulai: '+err.message,'bad');else alert('Mode belajar gagal dimulai: '+err.message)}
  }

  function learnShow(idx){
    clearLearnTimer();
    let card=document.querySelector('#learnCard');
    if(card)card.classList.remove('card-correct','card-wrong');
    learnIndex=idx;
    let q=learnQueue[idx];
    let chip=document.querySelector('#learnDayChip');
    let count=document.querySelector('#learnCount');
    let bar=document.querySelector('#learnBar');
    if(chip)chip.textContent='Day '+q.day;
    if(count)count.textContent='Kartu '+(idx+1)+' / '+learnQueue.length;
    if(bar)bar.style.width=(idx/learnQueue.length*100)+'%';
    let kanji=document.querySelector('#learnKanji');
    if(kanji){kanji.textContent=q.kanji;if(window.fitExamKanji)fitExamKanji()}
    let reveal=document.querySelector('#learnReveal');
    if(reveal)reveal.hidden=true;
    let toast=document.querySelector('#learnToast');
    if(toast){toast.textContent='';toast.className='learn-toast'}
    let prompt=document.querySelector('#learnPrompt');
    if(prompt)prompt.textContent='Pilih cara baca yang benar';
    let box=document.querySelector('#learnOptions');
    if(!box)return;
    let answer=learnFirstReading(q);learnAnswer=answer;
    let wrongs=learnDecoys(q,answer);
    let opts=shuffleLearn([answer,...wrongs]);
    box.innerHTML=opts.map(t=>`<button type="button" class="learn-opt" data-opt="${t.replace(/"/g,'&quot;')}" data-ans="${answer.replace(/"/g,'&quot;')}">${t}</button>`).join('');
    box.querySelectorAll('.learn-opt').forEach(b=>{
      b.onclick=()=>learnPick(b.dataset.opt,b.dataset.ans||answer,q);
      b.setAttribute('aria-label','Baca '+b.dataset.opt);
    });
    learnLocked=false;
    let first=box.querySelector('.learn-opt');
    if(first&&document.activeElement&&document.activeElement.closest&&document.activeElement.closest('#learn'))first.focus({preventScroll:true});
  }

  // Pengecoh: cara baca lain dari data yang panjangnya mirip, supaya tidak asal tebak.
  function learnDecoys(q,answer){
    let baseH=learnHira(answer);
    let pool=(typeof DATA!=='undefined'?DATA:[]).filter(x=>x.reading&&x.kanji!==q.kanji);
    let scored=pool.map(x=>{
      let r=learnFirstReading(x);
      let h=learnHira(r);
      let diff=Math.abs(h.length-baseH.length);
      let first=String(h).charAt(0)===String(baseH).charAt(0)?-2:0;
      let last=String(h).slice(-1)===String(baseH).slice(-1)?-1:0;
      return {r,h,diff,first,last};
    }).filter(x=>learnHira(x.r)!==baseH);
    scored.sort((a,b)=>(a.diff+a.first+a.last)-(b.diff+b.first+b.last));
    let out=[],seen=new Set([baseH]);
    for(let x of scored){
      if(seen.has(x.h))continue;
      seen.add(x.h);out.push(x.r);
      if(out.length>=3)break;
    }
    return out;
  }
  function shuffleLearn(arr){let a=arr.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}

  function learnPick(typed,answer,q){
    if(learnLocked)return;
    learnLocked=true;
    clearLearnTimer();
    let ok=learnHira(typed)===learnHira(answer);
    let card=document.querySelector('#learnCard');
    if(card){card.classList.remove('card-correct','card-wrong');void card.offsetWidth;card.classList.add(ok?'card-correct':'card-wrong')}
    if(window.playAnswerSound)window.playAnswerSound(ok);
    let box=document.querySelector('#learnOptions');
    if(box)box.querySelectorAll('.learn-opt').forEach(b=>{
      b.disabled=true;
      if(learnHira(b.dataset.opt)===learnHira(answer))b.classList.add('is-right');
      else if(b.dataset.opt===typed)b.classList.add('is-wrong');
    });
    let toast=document.querySelector('#learnToast');
    if(toast){toast.textContent=ok?'Tepat!':'Belum – yang ini '+answer;toast.className='learn-toast '+(ok?'ok':'miss')}
    if(ok)learnRight++;else learnWrong.push(q);
    // penanda "sudah pernah dikenali" (lokal saja, tidak masuk leaderboard)
    let map=learnReadSeen();let k=learnKey(q);
    if(!map[k]||map[k]<5)map[k]=(map[k]||0)+1;
    learnSaveSeen(map);
    let reveal=document.querySelector('#learnReveal');
    if(reveal)reveal.hidden=false;
    let reading=document.querySelector('#learnReading');
    let meaning=document.querySelector('#learnMeaning');
    if(reading)reading.textContent=q.reading;
    if(meaning)meaning.textContent=q.meaning||'';
    let next=document.querySelector('#learnNext');
    if(ok){
      if(next)next.hidden=true;
      learnNextTimer=setTimeout(()=>{if(learnActive&&learnLocked)learnNextCard()},900);
    }else{
      if(next){next.hidden=false;next.focus({preventScroll:true})}
    }
  }

  function learnRender(){
    if(!learnQueue.length)return;
    if(learnIndex>=learnQueue.length){learnFinish();return}
    learnShow(learnIndex);
  }

  function learnNextCard(){
    clearLearnTimer();
    learnIndex++;
    if(learnIndex>=learnQueue.length){learnFinish();return}
    learnRender();
  }

  function learnSkip(){
    clearLearnTimer();
    if(learnIndex<learnQueue.length-1){learnIndex++;learnRender()}
    else{learnFinish()}
  }

  function learnFinish(){
    clearLearnTimer();
    learnActive=false;
    let card0=document.querySelector('#learnCard');
    if(card0)card0.classList.remove('card-correct','card-wrong');
    document.body.classList.remove('learn-mode');
    let secs=Math.max(1,Math.min(4*3600,Math.round((Date.now()-(learnStartAt||Date.now()))/1000))); // batasi agar durasi tak masuk akal tidak merusak rata-rata
    if(window.KanjiTrack)KanjiTrack('learn_finish',{right:learnRight,wrong:learnWrong.length,secs:secs,cards:learnQueue.length});
    let total=learnRight+learnWrong.length;
    let pct=total?Math.round(learnRight/total*100):0;
    let box=document.querySelector('#learnCard');
    if(!box)return;
    box.classList.add('is-done');
    box.innerHTML=`<div class="learn-eyebrow">PEMANASAN SELESAI</div>
      <div class="learn-done-badge">✓</div>
      <h2 class="learn-done-title">Sudah kenal ${learnRight} kanji.</h2>
      <p class="learn-prompt">${secs} detik · ${learnRight}/${total} tepat · tanpa nilai, tanpa tekanan.</p>
      ${learnWrong.length?`<div class="learn-again"><b>Diulang sebentar:</b><div class="learn-again-list">${learnWrong.slice(0,8).map(q=>`<span lang="ja">${q.kanji}<small>${learnFirstReading(q)}</small></span>`).join('')}</div></div>`:''}
      <div class="learn-finish-actions">
        <button class="primary" id="learnGoQuiz" type="button">Lanjut kuis ↗</button>
        <button class="secondary" id="learnAgain" type="button">Ulangi kartu</button>
        <button class="text-btn" id="learnHome" type="button">Kembali ke pengaturan</button>
      </div>`;
    let bar=document.querySelector('#learnBar');if(bar)bar.style.width='100%';
    let foot=document.querySelector('.learn-foot');
    if(foot)foot.classList.add('is-hidden');
    let go=document.querySelector('#learnGoQuiz');
    if(go)go.onclick=()=>learnToQuiz();
    let again=document.querySelector('#learnAgain');
    if(again)again.onclick=()=>{learnFinishReset();learnStart()};
    let home=document.querySelector('#learnHome');
    if(home)home.onclick=learnExit;
  }

  function learnFinishReset(){
    let card=document.querySelector('#learnCard');
    if(!card)return;
    card.classList.remove('is-done');
    card.innerHTML=`<div class="learn-eyebrow">KENALI DULU · TANPA NILAI</div>
      <div class="learn-kanji" id="learnKanji" lang="ja">漢</div>
      <div class="learn-prompt" id="learnPrompt">Pilih cara baca yang benar</div>
      <div class="learn-options" id="learnOptions"></div>
      <div class="learn-reveal" id="learnReveal" hidden>
        <div class="learn-answer"><b id="learnReading">かんじ</b><span id="learnMeaning">kanji</span></div>
        <button class="secondary learn-next" id="learnNext" type="button">Lanjut <span>→</span></button>
      </div>
      <div class="learn-toast" id="learnToast" role="status"></div>`;
    bindCard();
  }

  function learnToQuiz(){
    let days=learnDays.length?learnDays:[...selected];
    if(typeof selected!=='undefined'){
      selected.clear();
      days.forEach(d=>selected.add(d));
      if(typeof renderDays==='function')renderDays();
      let lim=document.querySelector('#limit');
      if(lim&&typeof selectedPool==='function')lim.value=Math.max(1,selectedPool().length);
    }
    // Pastikan mode kembali ke Kuis supaya tombol Mulai tidak membuka kartu lagi.
    learnSetMode('quiz');
    let start=document.querySelector('#start');
    if(start){start.click();return}
    show('setup');
  }

  function learnExit(){
    clearLearnTimer();
    learnActive=false;
    document.body.classList.remove('learn-mode');
    document.querySelector('.learn-foot')?.classList.remove('is-hidden');
    let card=document.querySelector('#learnCard');
    if(card)card.classList.remove('card-correct','card-wrong');
    show('kanji');
    // Toggle tetap di posisi terakhir (Belajar), supaya Mulai berikutnya membuka kartu lagi.
  }

  function bindCard(){
    let next=document.querySelector('#learnNext');
    if(next)next.onclick=learnNextCard;
    let skip=document.querySelector('#learnSkip');
    if(skip)skip.onclick=learnSkip;
    let rep=document.querySelector('#learnReport');
    if(rep)rep.onclick=()=>{
      let q=learnQueue[learnIndex];
      if(q&&window.openQuestionReport)openQuestionReport({mode:'learn',day:q.day,question:q.kanji+(q.meaning?' ('+q.meaning+')':''),expected:q.reading,userAnswer:''});
    };
    let end=document.querySelector('#learnEnd');
    if(end)end.onclick=()=>{const msg=learnRight?'Akhiri sesi belajar? Progres belajar tidak masuk leaderboard.':'Akhiri sesi belajar?';if(confirm(msg))learnFinish()};
    let back=document.querySelector('#learnBack');
    if(back)back.onclick=learnExit;
  }

  // Toggle Kuis / Belajar
  function learnSetMode(mode){
    let isLearn=mode==='learn';
    let q=document.querySelector('#modeQuiz'),l=document.querySelector('#modeLearn');
    let hint=document.querySelector('#modeHint'),qs=document.querySelector('#quizOnlySettings'),st=document.querySelector('#start');
    if(q&&l){
      q.classList.toggle('active',!isLearn);l.classList.toggle('active',isLearn);
      q.setAttribute('aria-checked',String(!isLearn));l.setAttribute('aria-checked',String(isLearn));
    }
    if(qs)qs.classList.toggle('hidden',isLearn);
    if(st)st.innerHTML=isLearn?'Mulai belajar <span>↗</span>':'Mulai latihan <span>↗</span>';
    if(hint)hint.textContent=isLearn
      ?'Mode belajar: kartu kanji + pilihan cara baca. Tanpa timer, tanpa nilai, tidak masuk leaderboard.'
      :'Kuis: kamu mengetik jawaban dan mendapat nilai. Mode Belajar memakai materi yang sama, tanpa timer.';
    try{localStorage.setItem('kanji_session_mode',mode)}catch(e){}
  }

  function learnBoot(){
    bindCard();
    let q=document.querySelector('#modeQuiz'),l=document.querySelector('#modeLearn');
    if(q)q.onclick=()=>learnSetMode('quiz');
    if(l)l.onclick=()=>{learnSetMode('learn')};
    // Tombol Mulai mengikuti toggle: mode Belajar langsung membuka kartu.
    let start=document.querySelector('#start');
    if(start&&!start.dataset.learnBound){
      start.dataset.learnBound='1';
      start.addEventListener('click',function(ev){
        let mode='quiz';try{mode=localStorage.getItem('kanji_session_mode')||'quiz'}catch(e){}
        if(mode==='learn'){ev.preventDefault();ev.stopPropagation();learnStart()}
      },false);
    }
    let promo=document.querySelector('#learnPromoStart');
    if(promo)promo.onclick=()=>{learnSetMode('learn');learnStart()};
    // Kartu promosi tidak ikut menutup dirinya saat diklik.
    let promoCard=document.querySelector('#learnPromo');
    if(promoCard)promoCard.addEventListener('click',ev=>{if(ev.target.closest('#learnPromoX,#learnPromoHide'))ev.stopPropagation()},true);
    let hide=document.querySelector('#learnPromoX')||document.querySelector('#learnPromoHide');
    if(hide)hide.onclick=()=>{let p=document.querySelector('#learnPromo');if(p)p.hidden=true;try{localStorage.setItem('kanji_learn_promo','0')}catch(e){}if(window.KanjiTrack)KanjiTrack('banner_close',{banner:'learn_promo'})};
    try{if(localStorage.getItem('kanji_learn_promo')==='0'){let p=document.querySelector('#learnPromo');if(p)p.hidden=true}}catch(e){}
    let saved='quiz';try{saved=localStorage.getItem('kanji_session_mode')||'quiz'}catch(e){}
    learnSetMode(saved==='learn'?'learn':'quiz');
    window.learnStart=learnStart;window.learnExit=learnExit;window.learnSetMode=learnSetMode;
    window.__learnReady=true;
  }

  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',learnBoot);
  else learnBoot();
})();
