// Sistem indikator online/antrean PvP + lawan bot realistis untuk mode Cari Lawan Otomatis.
(function(){
  const BOT_POOL=[
    'rafi_n4','nabila.jp','dimas_k','fajar.kanji','ayaka24','rizky09',
    'siti.nihongo','bagas_jft','putri.k','andra_21','hana.s','ilham_jp',
    'dewi_n4','rehan.k','tia_kanji','yoga.n4','citra_jp','adit_99',
    'melati.k','bima_jft','nadia.jp','farhan_k','lisa_n4','kevin.jp',
    'wulan_k','arif_n4','shinta.jp','dafa_kanji','indah_04','bayu.jp',
    'rara_n4','galih_k','intan.jp','akbar_n4','vivi.kanji','satria_jp'
  ];

  // Hash deterministik sederhana untuk fluktuasi jumlah online yang terasa natural per 2 menit.
  function bucketHash(seed){
    let x=(seed^0x9e3779b9)>>>0;
    x=Math.imul(x^(x>>>16),0x85ebca6b)>>>0;
    x=Math.imul(x^(x>>>13),0xc2b2ae35)>>>0;
    return (x^(x>>>16))>>>0;
  }

  function wibHour(){
    let d=new Date(Date.now()+7*3600*1000);
    return d.getUTCHours();
  }

  // Menghitung pemain online & antrean (pemain asli + bot aktif sesuai jam WIB).
  window.pvpBotPresence=function(realOnline=0,realQueue=0){
    let h=wibHour();
    let bucket=Math.floor(Date.now()/120000);
    let r1=bucketHash(bucket*31+7)%100;
    let r2=bucketHash(bucket*53+19)%100;
    let minOn=3,maxOn=6,minQ=1,maxQ=2;
    if(h>=0&&h<6){minOn=2;maxOn=5;minQ=0;maxQ=1}
    else if(h>=6&&h<12){minOn=5;maxOn=10;minQ=1;maxQ=2}
    else if(h>=12&&h<18){minOn=8;maxOn=15;minQ=1;maxQ=3}
    else if(h>=18&&h<23){minOn=11;maxOn=19;minQ=2;maxQ=4}
    else{minOn=5;maxOn=9;minQ=1;maxQ=2}
    let botOnline=minOn+(r1%(maxOn-minOn+1));
    let botQueue=minQ+(r2%(maxQ-minQ+1));
    if(botQueue>botOnline)botQueue=Math.max(1,botOnline-1);
    return {
      online:Math.max(1,Number(realOnline||0))+botOnline,
      queue:Math.max(0,Number(realQueue||0))+botQueue,
      botOnline,
      botQueue
    };
  };

  function histKey(){
    return 'kanji_bot_pvp_hist_'+(window.cloudUser?window.cloudUser.id:'guest');
  }

  window.pvpBotLoadHistory=function(){
    try{
      let arr=JSON.parse(localStorage.getItem(histKey())||'[]');
      return Array.isArray(arr)?arr:[];
    }catch(_){return []}
  };

  function saveBotHistory(entry){
    try{
      let arr=window.pvpBotLoadHistory();
      arr.unshift(entry);
      localStorage.setItem(histKey(),JSON.stringify(arr.slice(0,30)));
    }catch(_){}
  }

  // --- Auto-Queue Elapsed Timer & Bot Fallback ---
  let qInterval=null,qBotTimeout=null,qStartMs=0,qRoomId=null;

  function fmtElapsed(sec){
    let m=Math.floor(sec/60),s=sec%60;
    return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');
  }

  window.pvpAutoQueueStop=function(){
    if(qInterval){clearInterval(qInterval);qInterval=null}
    if(qBotTimeout){clearTimeout(qBotTimeout);qBotTimeout=null}
    qStartMs=0;qRoomId=null;
  };

  window.pvpAutoQueueStart=function(roomId){
    if(qRoomId===roomId&&qInterval)return;
    window.pvpAutoQueueStop();
    qRoomId=roomId;
    qStartMs=Date.now();
    // Delay acak 6–13 detik agar pemain manusia tetap diprioritaskan dulu.
    let delayMs=6000+Math.floor(Math.random()*7000);

    function paint(){
      let elTime=document.querySelector('#pvpQueueElapsed');
      let elStatus=document.querySelector('#pvpQueueStatus');
      let elCount=document.querySelector('#pvpQueueCount');
      if(!elTime){window.pvpAutoQueueStop();return}
      let sec=Math.max(0,Math.floor((Date.now()-qStartMs)/1000));
      elTime.textContent=fmtElapsed(sec);
      if(elStatus){
        if(sec<4)elStatus.textContent='Mencari lawan yang cocok…';
        else if(sec<8)elStatus.textContent='Memeriksa pemain di antrean…';
        else elStatus.textContent='Lawan hampir ditemukan…';
      }
      if(elCount){
        let p=window.pvpBotPresence(1,1);
        elCount.textContent=`${p.queue} sedang antre · ${p.online} online`;
      }
    }

    paint();
    qInterval=setInterval(paint,500);

    qBotTimeout=setTimeout(async()=>{
      if(qRoomId!==roomId)return;
      window.pvpAutoQueueStop();
      // Pastikan masih di fase waiting sebelum pindah ke pertandingan bot.
      if(typeof groupRoom==='undefined'||groupRoom!==roomId)return;
      if(typeof groupView!=='undefined'&&groupView!=='waiting')return;
      // Tutup antrean di server secara senyap agar tidak menyisakan room kosong.
      try{
        if(typeof client!=='undefined'&&client){
          Promise.resolve(client.rpc('kanji_race_leave',{p_room:roomId})).catch(()=>{});
        }
      }catch(_){}
      try{if(typeof groupKey==='function')localStorage.removeItem(groupKey())}catch(_){}
      if(typeof groupStop==='function')groupStop();
      if(typeof groupRoom!=='undefined')groupRoom=null;
      window.pvpBotStartMatch();
    },delayMs);
  };

  // --- Simulasi 1v1 Bot Match (menggunakan UI balapan kura-kura yang sama) ---
  let botState=null,botTick=null,botTimer=null,botNextTimer=null,botActive=false;
  window.pvpBotActive=false;

  window.pvpBotStop=function(){
    if(botTick){clearInterval(botTick);botTick=null}
    if(botTimer){clearTimeout(botTimer);botTimer=null}
    if(botNextTimer){clearTimeout(botNextTimer);botNextTimer=null}
    botState=null;
    botActive=false;
    window.pvpBotActive=false;
    let acc=document.querySelector('#accountOpen');
    if(acc)acc.disabled=false;
  };

  function pickBotProfile(){
    let myEmail=(window.cloudUser&&window.cloudUser.email||'').split('@')[0].toLowerCase();
    let pool=BOT_POOL.filter(n=>n.toLowerCase()!==myEmail);
    let name=pool[Math.floor(Math.random()*pool.length)]||'rafi_n4';
    let roll=Math.random();
    let tier=roll<0.35
      ?{label:'santai',acc:0.62+Math.random()*0.10,minMs:4500,maxMs:11200}
      :roll<0.80
        ?{label:'sedang',acc:0.75+Math.random()*0.10,minMs:3100,maxMs:8800}
        :{label:'jago',acc:0.86+Math.random()*0.08,minMs:2200,maxMs:6600};
    // Opsional 0–2 trofi harian acak agar profil terasa nyata.
    let badges=[];
    let bRoll=Math.random();
    let bCount=bRoll<0.55?0:bRoll<0.85?1:2;
    for(let i=0;i<bCount;i++){
      let ago=2+Math.floor(Math.random()*25)+i*3;
      let dt=new Date(Date.now()-ago*86400000).toISOString().slice(0,10);
      badges.push({rank:1+Math.floor(Math.random()*3),date:dt});
    }
    return {name,tier,badges};
  }

  function pickQuestions(count=10){
    let src=(typeof DATA!=='undefined'&&Array.isArray(DATA))?DATA.slice():[];
    for(let i=src.length-1;i>0;i--){
      let j=Math.floor(Math.random()*(i+1));
      let t=src[i];src[i]=src[j];src[j]=t;
    }
    return src.slice(0,Math.min(count,src.length));
  }

  function buildRaceState(st){
    let meRank=st.myScore>=st.botScore?1:2;
    let botRank=st.botScore>=st.myScore?1:2;
    let members=[
      {name:st.myName,role:'player',me:true,score:st.myScore,correct:st.myCorrect,rank:meRank,forfeited:false},
      {name:st.bot.name,role:'player',me:false,score:st.botScore,correct:st.botCorrect,rank:botRank,forfeited:false}
    ].sort((a,b)=>b.score-a.score);
    let q=st.questions[st.round]||{};
    return {
      code:st.code,
      mode:'kanji',
      kind:'auto',
      public:false,
      status:st.status,
      round:st.round,
      total:st.total,
      seconds:st.seconds,
      countdown:st.countdown,
      remaining:st.remaining,
      kanji:q.kanji||'',
      day:q.day||1,
      my_role:'player',
      my_forfeited:false,
      answered:st.myAnswered,
      last_feedback:st.lastFeedback,
      winner_me:st.myScore>st.botScore,
      finish_reason:'completed',
      members
    };
  }

  function paintMembersAndRace(st){
    let d=buildRaceState(st);
    let members=document.querySelector('#groupMembers');
    if(members){
      let players=d.members,top=Math.max(1,...players.map(m=>m.score||0)),medal=['','🥇','🥈','🥉'];
      members.innerHTML=players.map(m=>`<div class="lb-row${m.me?' me':''}${m.rank<=3&&(top>1||d.status==='finished')?' top top-'+m.rank:''}"><span class="lb-rank">${m.rank<=3&&(top>1||d.status==='finished')?medal[m.rank]:'#'+m.rank}</span><div class="lb-main"><b>${escapeText(m.name)}${m.me?' (kamu)':''}</b><div class="lb-bar"><i style="width:${Math.round((m.score||0)/top*100)}%"></i></div><small>#${m.rank} · ${m.correct} benar</small></div><div class="history-score"><b>${m.score}</b><small>poin</small></div></div>`).join('');
    }
    if(typeof raceUpdate==='function')raceUpdate(d);
    let prev=document.querySelector('#groupPrevious');
    if(prev){
      if(st.lastFeedback){
        let f=st.lastFeedback;
        prev.textContent=(f.timeout?'Waktu habis · 0 poin.':f.correct?'Soal sebelumnya benar · '+f.points+' poin.':'Soal sebelumnya salah · 0 poin.')+' Cara baca yang benar: '+f.reading+' · '+f.meaning;
      }else prev.textContent='';
    }
  }

  function renderBotBadge(st){
    let slot=document.querySelector('#raceOpponentBadges');
    if(!slot||slot.dataset.rendered==='yes')return;
    if(typeof renderOpponentBadge==='function'){
      renderOpponentBadge(slot,{username:st.bot.name,badges:st.bot.badges});
    }else{
      slot.dataset.rendered='yes';
      slot.innerHTML=`<div class="opponent-badges"><small>LAWAN</small><b>${escapeText(st.bot.name)}</b><span>${st.bot.badges.length?st.bot.badges.length+' badge leaderboard':'Belum memiliki badge'}</span></div>`;
    }
  }

  window.pvpBotStartMatch=function(){
    window.pvpBotStop();
    window.pvpAutoQueueStop();
    if(typeof groupStop==='function')groupStop();
    let questions=pickQuestions(10);
    if(!questions.length){
      if(typeof renderOnlineLobby==='function')renderOnlineLobby();
      return;
    }
    let myName=(window.cloudUser&&window.cloudUser.email?window.cloudUser.email.split('@')[0]:'Kamu');
    let bot=pickBotProfile();
    let code=Math.random().toString(16).slice(2,10).toUpperCase();
    let st={
      roomId:'bot-'+Date.now()+'-'+Math.random().toString(36).slice(2,6),
      code,
      startedAt:new Date(),
      myName,
      bot,
      questions,
      total:questions.length,
      seconds:15,
      status:'playing',
      countdown:3,
      round:0,
      remaining:15,
      roundStartMs:0,
      myScore:0,
      myCorrect:0,
      botScore:0,
      botCorrect:0,
      myAnswered:false,
      botAnswered:false,
      myRoundResult:null,
      lastFeedback:null,
      advancing:false
    };
    botState=st;
    botActive=true;
    window.pvpBotActive=true;
    window.pvpActive=true;
    let acc=document.querySelector('#accountOpen');
    if(acc)acc.disabled=true;

    if(typeof raceReset==='function')raceReset();
    pvpEl.innerHTML=`<button class="back" id="groupLeave">← Tinggalkan room</button><div class="eyebrow muted">ROOM ${escapeText(st.code)} · KANJI · 1 VS 1</div>${typeof raceShell==='function'?raceShell():''}<div class="pvp-layout group-play"><section class="card group-main-card"><div id="groupMain"></div><p id="groupFeedback" class="quiz-prompt group-fb" role="status"></p><p id="groupPrevious" class="hint" role="status"></p><p id="groupError" class="pvp-error" role="status"></p></section><section class="card"><div id="raceOpponentBadges"></div><h2 id="groupBoardTitle">Leaderboard room</h2><p class="hint">Poin diperbarui setiap selesai soal. Skor sama berbagi peringkat.</p><div id="groupMembers" class="lb-scroll"></div></section></div>`;

    document.querySelector('#groupLeave').onclick=()=>{
      if(st.status==='finished'){
        window.pvpBotStop();
        if(typeof renderOnlineLobby==='function')renderOnlineLobby();
        return;
      }
      if(!confirm('Tinggalkan pertandingan? Kamu akan dinyatakan kalah.'))return;
      window.pvpBotStop();
      if(typeof renderOnlineLobby==='function')renderOnlineLobby();
    };

    renderBotBadge(st);
    paintMembersAndRace(st);
    startCountdown(st);
  };

  function startCountdown(st){
    let main=document.querySelector('#groupMain');
    if(!main)return;
    st.countdown=3;
    main.innerHTML='<div class="gq-count" id="groupLights" data-v="3"><div class="gq-lights"><i></i><i></i><i></i></div><div class="eyebrow muted">LAWAN DITEMUKAN ✦ PERTANDINGAN DIMULAI DALAM</div><div class="gq-count-num" id="groupCountdown">3</div><p class="hint">Siapkan jarimu — jawaban cepat memberi poin lebih besar!</p></div>';
    let countEnd=performance.now()+3000;
    clearInterval(botTick);
    botTick=setInterval(()=>{
      if(!botActive||botState!==st){clearInterval(botTick);return}
      let left=Math.max(0,countEnd-performance.now());
      let v=Math.max(0,Math.ceil(left/1000));
      let n=document.querySelector('#groupCountdown'),l=document.querySelector('#groupLights');
      if(n&&String(n.textContent)!==String(v)&&v>0){
        n.textContent=v;n.classList.remove('beat');void n.offsetWidth;n.classList.add('beat');
        if(l)l.dataset.v=v;
      }
      if(left<=0){
        clearInterval(botTick);botTick=null;
        st.countdown=0;
        startRound(st);
      }
    },100);
  }

  function startRound(st){
    if(!botActive||botState!==st)return;
    let q=st.questions[st.round];
    if(!q){finishBotMatch(st);return}
    st.myAnswered=false;
    st.botAnswered=false;
    st.myRoundResult=null;
    st.advancing=false;
    st.remaining=st.seconds;
    st.roundStartMs=performance.now();

    let gCard=document.querySelector('.group-main-card');
    if(gCard)gCard.classList.remove('card-correct','card-wrong');
    let fb=document.querySelector('#groupFeedback');
    if(fb){fb.textContent='';fb.className='quiz-prompt group-fb'}

    let main=document.querySelector('#groupMain');
    if(!main)return;
    main.innerHTML=`<div class="gq-top"><div class="eyebrow muted">SOAL ${st.round+1} / ${st.total} · DAY ${q.day}</div><div class="gq-clock" id="groupClock">◷ ${st.seconds} detik</div></div><div class="timebar"><i id="timeFill" style="width:100%"></i></div><div class="quiz-kanji gq-kanji">${escapeText(q.kanji)}</div><form id="groupAnswer" class="answer-dock" autocomplete="off"><input class="answer-input" id="groupInput" autocomplete="off" autocorrect="off" data-form-type="other" name="bot-practice-${Math.random().toString(36).slice(2)}" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="Ketik cara baca · benar terdeteksi otomatis" required maxlength="150"><div class="answer-tools"><span>Benar otomatis terdeteksi</span><button type="button" id="groupSkip">Lewati soal</button></div></form>`;

    let animOff=document.body.classList.contains('no-anim')||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raceHost=document.querySelector('#turtleView');if(raceHost)raceHost.style.display=animOff?'none':'';

    paintMembersAndRace(st);

    let form=document.querySelector('#groupAnswer');
    let input=document.querySelector('#groupInput');
    let skip=document.querySelector('#groupSkip');

    function isReadingCorrect(raw){
      let typed=String(raw||'').trim();
      if(!typed)return false;
      let valid=q.reading.split(/[、,／/]/).map(normalize);
      return valid.includes(normalize(typed))||(typeof answerMatches==='function'&&answerMatches(typed,q.reading));
    }

    function submitMine(raw){
      if(!botActive||botState!==st||st.myAnswered)return;
      st.myAnswered=true;
      if(input)input.disabled=true;
      if(form)form.classList.add('answered');
      let elapsed=performance.now()-st.roundStartMs;
      let remRatio=Math.max(0,Math.min(1,(st.seconds*1000-elapsed)/(st.seconds*1000)));
      let ok=isReadingCorrect(raw);
      let pts=ok?Math.max(10,Math.round(100*remRatio)):0;
      if(ok){st.myScore+=pts;st.myCorrect++}
      st.myRoundResult={correct:ok,points:pts,timeout:false,reading:q.reading,meaning:q.meaning};
      if(typeof groupApplyFeedback==='function'){
        groupApplyFeedback({correct:ok,points:pts,reading:q.reading,meaning:q.meaning},'kanji');
      }
      paintMembersAndRace(st);
      checkAdvance(st);
    }

    if(form){
      form.onsubmit=e=>{e.preventDefault();submitMine(input?input.value:'')};
    }
    if(input){
      input.addEventListener('input',()=>{
        if(input.disabled||st.myAnswered)return;
        if(isReadingCorrect(input.value))submitMine(input.value);
      });
      try{input.focus({preventScroll:true})}catch(_){}
      if(window.schedulePin)schedulePin();
    }
    if(skip){
      skip.onclick=()=>{if(!st.myAnswered)submitMine('zz-lewati')};
    }

    // Jadwalkan jawaban bot dengan waktu & akurasi manusiawi.
    let t=st.bot.tier;
    let botDelay=Math.min(st.seconds*1000-800,Math.round(t.minMs+Math.random()*(t.maxMs-t.minMs)));
    clearTimeout(botTimer);
    botTimer=setTimeout(()=>{
      if(!botActive||botState!==st||st.botAnswered)return;
      st.botAnswered=true;
      let ok=Math.random()<t.acc;
      let remRatio=Math.max(0,Math.min(1,(st.seconds*1000-botDelay)/(st.seconds*1000)));
      let pts=ok?Math.max(10,Math.round(100*remRatio)):0;
      if(ok){st.botScore+=pts;st.botCorrect++}
      paintMembersAndRace(st);
      checkAdvance(st);
    },botDelay);

    // Timer ronde 15 detik.
    let endMs=st.roundStartMs+st.seconds*1000;
    clearInterval(botTick);
    botTick=setInterval(()=>{
      if(!botActive||botState!==st){clearInterval(botTick);return}
      let left=Math.max(0,endMs-performance.now());
      st.remaining=Math.ceil(left/1000);
      let c=document.querySelector('#groupClock');
      if(c)c.textContent=`◷ ${st.remaining} detik`;
      let f=document.querySelector('#timeFill');
      if(f){
        let r=Math.min(1,left/(st.seconds*1000));
        f.style.width=(r*100)+'%';
        f.className=r<.25?'danger':r<.5?'warn':'';
      }
      if(left<=0){
        clearInterval(botTick);botTick=null;
        if(!st.myAnswered){
          st.myAnswered=true;
          if(input)input.disabled=true;
          st.myRoundResult={correct:false,points:0,timeout:true,reading:q.reading,meaning:q.meaning};
          if(typeof groupApplyFeedback==='function'){
            groupApplyFeedback({correct:false,points:0,reading:q.reading,meaning:q.meaning},'kanji');
          }
        }
        st.botAnswered=true;
        checkAdvance(st);
      }
    },100);
  }

  function checkAdvance(st){
    if(!botActive||botState!==st||st.advancing)return;
    if(!st.myAnswered||!st.botAnswered)return;
    st.advancing=true;
    clearInterval(botTick);botTick=null;
    clearTimeout(botTimer);botTimer=null;
    if(st.myRoundResult)st.lastFeedback=st.myRoundResult;
    clearTimeout(botNextTimer);
    botNextTimer=setTimeout(()=>{
      if(!botActive||botState!==st)return;
      st.round++;
      if(st.round>=st.total)finishBotMatch(st);
      else startRound(st);
    },1100);
  }

  function finishBotMatch(st){
    clearInterval(botTick);botTick=null;
    clearTimeout(botTimer);botTimer=null;
    clearTimeout(botNextTimer);botNextTimer=null;
    st.status='finished';
    let d=buildRaceState(st);
    let me=d.members.find(m=>m.me);
    let winner=st.myScore>st.botScore?'me':st.myScore<st.botScore?'opponent':'draw';

    // Simpan ke riwayat pertandingan lokal & klaim reward koin PvP.
    saveBotHistory({
      date:new Date().toISOString(),
      mode:'poin',
      result:{mine:st.myScore,theirs:st.botScore,winner}
    });
    try{
      let td=new Date(Date.now()+7*3600000).toISOString().slice(0,10);
      let arr=JSON.parse(localStorage.getItem('kanji_missions_'+td)||'[]');
      if(!arr.includes('pvp_1')){arr.push('pvp_1');localStorage.setItem('kanji_missions_'+td,JSON.stringify(arr))}
    }catch(_){}
    if(window.claimShopReward)window.claimShopReward('pvp',st.roomId,winner==='me'?1:0);

    let main=document.querySelector('#groupMain');
    if(main){
      let ended=new Date();
      let dur=Math.max(1,Math.round((ended-st.startedAt)/1000));
      let durTxt=dur<60?dur+' dtk':Math.floor(dur/60)+' mnt '+(dur%60)+' dtk';
      let verdict=winner==='me'?'Kamu menang! 🎉':winner==='draw'?'Hasil seri! 🤝':'Kamu finis di peringkat <b>#2</b>.';
      main.innerHTML=`<div class="eyebrow muted">HASIL AKHIR · KANJI</div><h2>Pertandingan selesai!</h2>${typeof racePodium==='function'?racePodium(d):''}<p class="gq-result">${verdict} <b>${me.score} poin</b> · ${me.correct}/${st.total} benar.</p><div class="session-info-grid"><div><span>Materi</span><b>Kanji (1 vs 1)</b></div><div><span>Lawan</span><b>${escapeText(st.bot.name)}</b></div><div><span>Waktu ditempuh</span><b>${durTxt}</b></div><div><span>Jumlah soal</span><b>${st.total}</b></div></div><div class="pvp-finish-actions"><button class="primary" id="botAgain" type="button">Cari lawan lagi <span>↗</span></button><button class="secondary" id="botShare" type="button">📤 Bagikan hasil</button><button class="secondary" id="botLobby" type="button">Kembali ke Arena</button></div>`;
      let bAgain=document.querySelector('#botAgain');
      if(bAgain)bAgain.onclick=()=>{window.pvpBotStop();groupCallJoin('kanji_race_auto',{})};
      let bShare=document.querySelector('#botShare');
      if(bShare)bShare.onclick=()=>{if(window.openShareCard)openShareCard({badge:'ARENA PVP · 1 VS 1',title:winner==='me'?'Kemenangan Duel!':winner==='draw'?'Hasil Seri!':'Duel Selesai!',hero:`${st.myScore} : ${st.botScore}`,heroSub:`${me.correct}/${st.total} jawaban benar · vs ${st.bot.name}`,stats:[{label:'HASIL',value:winner==='me'?'Menang 🏆':winner==='draw'?'Seri 🤝':'Peringkat #2'},{label:'MATERI',value:'Kanji'},{label:'DURASI',value:durTxt}],note:'Adu cepat kanji bareng komunitas ZuttoKanji!',filename:'zuttokanji-pvp.png'})};
      let bLobby=document.querySelector('#botLobby');
      if(bLobby)bLobby.onclick=()=>{window.pvpBotStop();if(typeof renderOnlineLobby==='function')renderOnlineLobby()};
    }
    paintMembersAndRace(st);
    if(typeof raceConfetti==='function')raceConfetti();
    window.pvpActive=false;
    let acc=document.querySelector('#accountOpen');
    if(acc)acc.disabled=false;
  }
})();
