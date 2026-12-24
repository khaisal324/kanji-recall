/* Telemetri ringan + survey/rating untuk Kanji Recall.
   - Tidak mencatat isi jawaban, email, atau teks ketikan.
   - Bisa dimatikan user (opt-out) dari menu akun; status disimpan di localStorage.
   - Event dikirim borongan (batch) agar tetap ringan di HP lambat. */
(function(){
  const DEV_KEY='kanji_device_id', SID_KEY='kanji_sid', OPT_KEY='kanji_analytics_off';
  const SB_URL='https://fgvvlklmqlkplgayvnwr.supabase.co';
  const SB_ANON='sb_publishable__Eo2GsCZVF2_L4hbPeqd1Q_y5BEf-oV';

  function uid(){return 'd'+Math.random().toString(36).slice(2,10)+Date.now().toString(36)}
  let device='';try{device=localStorage.getItem(DEV_KEY)||'';if(!device){device=uid();localStorage.setItem(DEV_KEY,device)}}catch(e){}
  function optedOut(){try{return localStorage.getItem(OPT_KEY)==='1'}catch(e){return false}}
  function setOptOut(off){try{localStorage.setItem(OPT_KEY,off?'1':'0')}catch(e){};if(off)queue=[];paint()}

  // ---- time on app (aktif hanya saat tab terlihat) ----
  let activeMs=0,lastTick=performance.now(),sessionStart=Date.now(),sentOnce=false;
  let sid='';try{sid=sessionStorage.getItem(SID_KEY)||'';if(!sid){sid=uid();sessionStorage.setItem(SID_KEY,sid)}}catch(e){sid=uid()}
  function tick(){let now=performance.now();if(document.visibilityState==='visible')activeMs+=now-lastTick;lastTick=now}
  setInterval(tick,1000);

  // ---- queue & flush ----
  let queue=[],flushTimer=null,baseProps=null,sending=false;
  function screenName(){
    let vis=null;
    ['setup','kanji','quiz','results','library','vocab','bunpou','pvp','leaderboard','studyGroup','exam','learn','listening','shop','teacherDash','adminDash'].forEach(x=>{
      let n=document.getElementById(x);if(n&&!n.classList.contains('hidden'))vis=x;
    });
    return vis||'setup';
  }
  function detectOS(){
    let ua=navigator.userAgent||'';
    if(/android/i.test(ua))return 'Android';
    if(/iphone|ipad|ipod/i.test(ua))return 'iOS';
    if(/windows/i.test(ua))return 'Windows';
    if(/mac os x|macintosh/i.test(ua))return 'macOS';
    if(/linux/i.test(ua))return 'Linux';
    return 'Lainnya';
  }
  function detectRef(){
    try{
      let sp=new URLSearchParams(location.search);
      let utm=sp.get('utm_source')||sp.get('ref');
      if(utm)return String(utm).slice(0,48);
      if(document.referrer){
        let u=new URL(document.referrer);
        if(u.hostname&&u.hostname!==location.hostname)return u.hostname.replace(/^www\./,'').slice(0,48);
      }
    }catch(e){}
    return 'Langsung';
  }
  function token(){try{let raw=localStorage.getItem('sb-fgvvlklmqlkplgayvnwr-auth-token');if(!raw)return SB_ANON;return JSON.parse(raw).access_token||SB_ANON}catch(e){return SB_ANON}}
  function base(){
    if(baseProps)return baseProps;
    baseProps={lang:navigator.language||'',w:window.innerWidth,dpr:Math.round((window.devicePixelRatio||1)*10)/10,
      os:detectOS(),dark:document.documentElement.getAttribute('data-theme')==='dark'};
    return baseProps;
  }

  function track(name,props){
    if(optedOut()||!device)return;
    let p=Object.assign({},base(),props||{});
    queue.push({device:device,name:String(name).slice(0,48),props:p});
    // event penting langsung dikirim agar tidak hilang saat tab ditutup
    if(name==='session_end'||queue.length>=12)flush();
    if(!flushTimer)flushTimer=setTimeout(flush,20000);
  }

  function flush(useBeacon){
    clearTimeout(flushTimer);flushTimer=null;
    if(!queue.length||optedOut())return;
    let batch=queue.splice(0,40);
    let body=JSON.stringify({p_events:batch});
    let url=SB_URL+'/rest/v1/rpc/kanji_track';
    let authed=token()!==SB_ANON;
    if(useBeacon&&navigator.sendBeacon&&!authed){
      try{navigator.sendBeacon(url+'?apikey='+encodeURIComponent(SB_ANON),new Blob([body],{type:'application/json'}))}catch(e){}
      return;
    }
    if(sending){queue=batch.concat(queue);return}
    sending=true;
    fetch(url,{method:'POST',keepalive:true,headers:{'content-type':'application/json',apikey:SB_ANON,authorization:'Bearer '+token()},body:body})
      .catch(()=>{queue=batch.concat(queue).slice(0,80)})
      .finally(()=>{sending=false});
  }

  // sesi berakhir: catat durasi aktif & total
  function endSession(){
    tick();
    if(optedOut()||!device)return;
    track('session_end',{sid:sid,active_s:Math.round(activeMs/1000),total_s:Math.round((Date.now()-sessionStart)/1000),screen:screenName()});
    queue.push({device:device,name:'page_hide',props:{screen:screenName()}});
    flush(true);
    sentOnce=true;
  }
  window.addEventListener('pagehide',endSession);
  document.addEventListener('visibilitychange',()=>{
    tick();
    if(document.visibilityState==='hidden'){flush(true)}
    else{lastTick=performance.now()}
  });

  // ---- klik tombol: rekam id saja, tanpa teks ----
  // id terbaca: #id > data-testid > data-day/data-cat > aria-label > kelas+teks singkat
  function btnId(el){
    if(!el)return '';
    if(el.id)return '#'+el.id;
    for(let a of ['data-testid','data-day','data-cat','data-category','data-ans','data-r','data-reason']){
      let v=el.getAttribute(a);if(v)return a.slice(5)+':'+String(v).slice(0,24);
    }
    let aria=el.getAttribute('aria-label');if(aria)return 'aria:'+aria.slice(0,32);
    if(el.classList.contains('learn-opt'))return 'learn-opt:'+(el.dataset.type||'x');
    if(el.classList.contains('mode-opt'))return 'mode-opt:'+(el.textContent||'').trim().slice(0,12);
    let label=(el.textContent||'').trim().replace(/\s+/g,' ').slice(0,24);
    let parent=el.closest('[id]');
    return (parent?parent.id+'>':'')+'“'+label+'”';
  }
  document.addEventListener('click',function(ev){
    let el=ev.target.closest&&ev.target.closest('button,a[href],[role="button"],summary,input[type="checkbox"]');
    if(!el)return;
    track('button',{btn:btnId(el),screen:screenName()});
  },true);

  // ---- banner dilihat (untuk hitung rasio tutup vs lihat) ----
  const seenBanners=new Set();
  function watchBanners(){
    document.querySelectorAll('[id="learnPromo"],.garden-card').forEach(el=>{
      if(!el)return;
      const name=el.id==='learnPromo'?'learn_promo':'garden';
      if(seenBanners.has(name))return;
      const shown=el.offsetParent!==null&&!el.hidden&&!el.classList.contains('is-closed');
      if(shown){seenBanners.add(name);track('banner_view',{banner:name})}
    });
  }
  setInterval(watchBanners,3000);
  setTimeout(watchBanners,2500);

  // ---- navigasi layar ----
  let lastScreen=null;
  function watchScreen(){
    let cur=screenName();
    if(cur!==lastScreen){lastScreen=cur;track('screen',{screen:cur})}
  }
  setInterval(watchScreen,1200);

  // ---- survey / rating ----
  const SURVEY_KEY='kanji_survey';let surveyEl=null;
  function surveyState(){try{return JSON.parse(localStorage.getItem(SURVEY_KEY)||'{}')}catch(e){return{}}}
  function saveSurvey(o){try{localStorage.setItem(SURVEY_KEY,JSON.stringify(o))}catch(e){}}
  function sessionCount(){
    let n=0;
    try{let g=JSON.parse(localStorage.getItem('kanji_recall_stats_v1')||'{}');if(Array.isArray(g.history))n=g.history.length}catch(e){}
    try{n=Math.max(n,Number(localStorage.getItem('kanji_sessions')||0)||0)}catch(e){}
    return n;
  }

  async function maybeSurvey(){
    if(optedOut())return;
    let st=surveyState();
    if(st.done&&Date.now()-st.done<14*24*3600*1000)return;
    if(sessionCount()<3)return;
    if(Date.now()-(st.lastShow||0)<14*24*3600*1000)return;
    // Periksa waktu terakhir tampil/terkirim untuk ID perangkat ini.
    try{
      let r=await fetch(SB_URL+'/rest/v1/rpc/kanji_survey_due',{method:'POST',headers:{'content-type':'application/json',apikey:SB_ANON,authorization:'Bearer '+token()},body:JSON.stringify({p_device:device})});
      let due=await r.json();if(due===false)return;
    }catch(e){}
    if(optedOut())return; // Pengguna mungkin menonaktifkan analytics selama permintaan berlangsung.
    st.lastShow=Date.now();saveSurvey(st);
    renderSurvey();
    try{fetch(SB_URL+'/rest/v1/rpc/kanji_survey_touch',{method:'POST',headers:{'content-type':'application/json',apikey:SB_ANON,authorization:'Bearer '+token()},body:JSON.stringify({p_device:device,p_kind:'shown'})})}catch(e){}
  }

  function renderSurvey(){
    if(surveyEl||document.querySelector('#surveyCard'))return;
    let card=document.createElement('div');
    card.id='surveyCard';card.className='survey-card';card.setAttribute('role','dialog');card.setAttribute('aria-label','Rating aplikasi');
    card.innerHTML=`<div class="survey-head"><div><div class="eyebrow muted">PENDAPAT KAMU</div><h3>Seberapa mudah dipakai?</h3></div><button class="survey-close" type="button" aria-label="Tutup">×</button></div>
      <div class="survey-stars" role="radiogroup" aria-label="Rating 1 sampai 5">${[1,2,3,4,5].map(n=>`<button type="button" class="survey-star" data-r="${n}" role="radio" aria-checked="false" aria-label="${n} bintang">★</button>`).join('')}</div>
      <p class="survey-note" id="surveyNote">Ketuk bintang untuk menilai.</p>
      <div class="survey-reasons" id="surveyReasons">${['Mudah dipakai','Sulit menemukan fitur','Terlalu cepat','Ingin lebih banyak latihan','Sering macet'].map(r=>`<button type="button" class="survey-chip" data-reason="${r}">${r}</button>`).join('')}</div>
      <textarea class="survey-comment" id="surveyComment" maxlength="600" rows="2" placeholder="Masukan tambahan (opsional)"></textarea>
      <div class="survey-actions"><button class="primary" id="surveySend" type="button" disabled>Kirim</button><button class="text-btn" id="surveyLater" type="button">Nanti saja</button></div>
      <p class="survey-privacy">Dikirim tanpa email. Bisa dimatikan di menu Akun.</p>`;
    document.body.appendChild(card);
    surveyEl=card;
    let rating=0;let reasons=new Set();
    card.querySelector('.survey-close').onclick=()=>{card.remove();surveyEl=null;saveSurvey(Object.assign(surveyState(),{lastShow:Date.now()}))};
    card.querySelectorAll('.survey-star').forEach(b=>b.onclick=()=>{
      rating=+b.dataset.r;
      card.querySelectorAll('.survey-star').forEach(x=>{x.classList.toggle('on',+x.dataset.r<=rating);x.setAttribute('aria-checked',String(+x.dataset.r===rating))});
      card.querySelector('#surveyNote').textContent=rating>=4?'Terima kasih! Apa yang paling membantu?':'Apa yang paling mengganggu?';
      card.querySelector('#surveySend').disabled=false;
    });
    card.querySelectorAll('.survey-chip').forEach(b=>b.onclick=()=>{
      let r=b.dataset.reason;
      if(reasons.has(r)){reasons.delete(r);b.classList.remove('on')}else{reasons.add(r);b.classList.add('on')}
    });
    card.querySelector('#surveySend').onclick=async()=>{
      let btn=card.querySelector('#surveySend');btn.disabled=true;btn.textContent='Mengirim…';
      try{
        let r=await fetch(SB_URL+'/rest/v1/rpc/kanji_feedback_submit',{method:'POST',headers:{'content-type':'application/json',apikey:SB_ANON,authorization:'Bearer '+token()},
          body:JSON.stringify({p_rating:rating,p_reasons:[...reasons],p_comment:card.querySelector('#surveyComment').value||null,p_device:device,
            p_context:{screen:screenName(),dark:base().dark,sessions:sessionCount()}})});
        if(!r.ok)throw new Error('gagal');
        saveSurvey({done:Date.now(),lastShow:Date.now()});
        card.innerHTML='<div class="survey-thanks"><b>Terima kasih!</b><p>Masukanmu membantu aplikasi jadi lebih ringan dan jelas.</p></div>';
        setTimeout(()=>{card.remove();surveyEl=null},2200);
        track('survey_sent',{rating:rating});
      }catch(e){btn.disabled=false;btn.textContent='Kirim';card.querySelector('#surveyNote').textContent='Gagal mengirim. Coba lagi nanti.'}
    };
    card.querySelector('#surveyLater').onclick=()=>{card.remove();surveyEl=null;saveSurvey(Object.assign(surveyState(),{lastShow:Date.now()}));
      fetch(SB_URL+'/rest/v1/rpc/kanji_survey_touch',{method:'POST',headers:{'content-type':'application/json',apikey:SB_ANON,authorization:'Bearer '+token()},body:JSON.stringify({p_device:device,p_kind:'dismiss'})})};
  }

  // ---- pengaturan opt-out di menu akun ----
  function paint(){
    let box=document.getElementById('analyticsPref');if(!box)return;
    let cb=box.querySelector('input');if(cb)cb.checked=!optedOut();
  }
  function mountPref(){
    const host=document.getElementById('accountDialog');
    const signedIn=document.getElementById('signedIn');
    if(!host||!signedIn)return;
    if(!document.getElementById('analyticsPref')){
      const box=document.createElement('div');
      box.id='analyticsPref';box.className='analytics-pref';
      box.innerHTML=`<label><input type="checkbox" ${optedOut()?'':'checked'}> <span>Bantu kami dengan data penggunaan anonim</span></label><small>Hanya nama fitur, durasi, dan tombol yang diklik. Tanpa email, tanpa isi jawaban.</small>`;
      box.querySelector('input').onchange=e=>setOptOut(!e.target.checked);
      host.insertBefore(box,signedIn);
    }
    // Rating manual tetap tersedia bagi pengguna yang sudah masuk.
    if(!document.getElementById('openSurvey')){
      let b=document.createElement('button');b.id='openSurvey';b.type='button';b.className='secondary full';b.textContent='Beri rating aplikasi';
      b.onclick=()=>{let c=document.querySelector('#accountDialog');if(c&&c.close)c.close();renderSurvey()};
      signedIn.appendChild(b);
    }
  }

  // ---- API publik ----
  window.KanjiTrack=track;
  window.KanjiSurvey=maybeSurvey;
  track('app_open',{screen:screenName(),new:!localStorage.getItem('kanji_seen_before')});
  track('visit',{ref:detectRef(),screen:screenName(),sid:sid});
  try{localStorage.setItem('kanji_seen_before','1')}catch(e){}
  let mounted=false;
  function boot(){if(mounted)return;mounted=true;watchScreen();mountPref()}
  document.addEventListener('DOMContentLoaded',boot);
  if(document.readyState!=='loading')boot();
  // tawarkan survey beberapa detik setelah halaman siap (hanya bila memenuhi syarat)
  setTimeout(maybeSurvey,9000);
  window.addEventListener('kanji:survey',maybeSurvey);
})();
