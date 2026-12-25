const STATS_KEY='kanji_recall_stats_v1';
function emptyStats(){return {latest:{},history:[],misses:{}}}
function readGuest(){try{let x=JSON.parse(localStorage.getItem(STATS_KEY));return x&&x.latest&&Array.isArray(x.history)?Object.assign({misses:{}},x):emptyStats()}catch(e){return emptyStats()}}
let stats=readGuest();
function entryKey(q){return JSON.stringify([q.day,q.no,q.kanji,q.reading])}
function saveStats(){try{localStorage.setItem(STATS_KEY,JSON.stringify(stats));return true}catch(e){return false}}
function dayMastery(day){let items=DATA.filter(q=>q.day===day),seen=0,correct=0;items.forEach(q=>{let v=stats.latest[entryKey(q)];if(v!==undefined){seen++;if(v)correct++}});return{total:items.length,seen,correct,percent:items.length?Math.round(correct/items.length*100):0}}
function masteryLabel(m){if(!m.seen)return 'Belum mulai';if(m.percent>=80)return 'Mahir';if(m.percent>=40)return 'Berkembang';return 'Mulai belajar'}
function localDayKey(d){let dt=d instanceof Date?d:new Date(d);if(isNaN(dt))return '';return dt.getFullYear()+'-'+String(dt.getMonth()+1).padStart(2,'0')+'-'+String(dt.getDate()).padStart(2,'0')}
function escStat(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}

function renderAnkiAnalytics(){
  let host=document.querySelector('#ankiAnalytics');
  if(!host)return;
  let hist=Array.isArray(stats.history)?stats.history:[];
  let byDay={};
  let totalQ=0,totalOk=0;
  for(let h of hist){
    let k=localDayKey(h.date);
    let t=Number(h.total)||0,c=Number(h.correct)||0;
    totalQ+=t;totalOk+=c;
    if(!k)continue;
    if(!byDay[k])byDay[k]={sessions:0,total:0,correct:0};
    byDay[k].sessions++;byDay[k].total+=t;byDay[k].correct+=c;
  }
  // Hitung streak saat ini & rekor streak terpanjang
  let today=new Date();today.setHours(12,0,0,0);
  let curStreak=0,bestStreak=0,run=0;
  let activeDays=Object.keys(byDay).sort();
  let prevTs=null;
  for(let dk of activeDays){
    let p=dk.split('-').map(Number);
    let ts=new Date(p[0],p[1]-1,p[2],12).getTime();
    if(prevTs!==null&&Math.round((ts-prevTs)/86400000)===1)run++;
    else run=1;
    if(run>bestStreak)bestStreak=run;
    prevTs=ts;
  }
  let todayKey=localDayKey(today);
  let yest=new Date(today.getTime()-86400000),yestKey=localDayKey(yest);
  let frozenSet=new Set();
  try{
    let fc=JSON.parse(localStorage.getItem('kanji_freeze_cache')||'null');
    if(fc&&Array.isArray(fc.days))fc.days.forEach(d=>frozenSet.add(d));
    // Jika kemarin bolos tapi 2 hari lalu aktif & punya Streak Freeze, lindungi otomatis sekali.
    let twoAgoKey=localDayKey(new Date(today.getTime()-2*86400000));
    if(!byDay[yestKey]&&!frozenSet.has(yestKey)&&byDay[twoAgoKey]&&fc&&fc.freezes>0&&window.cloudUser&&typeof client!=='undefined'&&client&&!window.__freezeAutoTried){
      window.__freezeAutoTried=true;
      Promise.resolve(client.rpc('kanji_shop_use_freeze',{p_day:yestKey})).then(r=>{
        if(r&&r.data&&r.data.used){
          try{localStorage.setItem('kanji_freeze_cache',JSON.stringify({freezes:r.data.streak_freezes,days:r.data.frozen_days||[]}))}catch(_){}
          if(window.showToast)showToast('🧊 Streak Freeze otomatis melindungi streak kemarin!','good');
          renderAnkiAnalytics();
        }
      }).catch(()=>{});
    }
  }catch(_){}
  let cursor=byDay[todayKey]?new Date(today):(byDay[yestKey]||frozenSet.has(yestKey))?new Date(yest):null;
  while(cursor&&(byDay[localDayKey(cursor)]||frozenSet.has(localDayKey(cursor)))){curStreak++;cursor=new Date(cursor.getTime()-86400000)}

  // Heatmap 91 hari (13 minggu x 7 hari)
  let hmCells=[],active90=0;
  for(let i=90;i>=0;i--){
    let d=new Date(today.getTime()-i*86400000);
    let k=localDayKey(d);
    let info=byDay[k];
    let q=info?info.total:0;
    if(q>0)active90++;
    let lvl=q===0?0:q<15?1:q<40?2:q<80?3:4;
    let label=d.toLocaleDateString('id-ID',{day:'numeric',month:'short'})+(q?`: ${q} soal (${info.sessions} sesi, ${Math.round(info.correct/Math.max(1,q)*100)}% benar)`:': Belum ada latihan');
    hmCells.push(`<span class="hm-cell l${lvl}" title="${escStat(label)}" aria-label="${escStat(label)}"></span>`);
  }

  // Grafik tren 14 hari terakhir
  let trendDays=[],max14=1;
  for(let i=13;i>=0;i--){
    let d=new Date(today.getTime()-i*86400000);
    let k=localDayKey(d),info=byDay[k]||{total:0,correct:0,sessions:0};
    if(info.total>max14)max14=info.total;
    trendDays.push({d,k,total:info.total,correct:info.correct,pct:info.total?Math.round(info.correct/info.total*100):0});
  }
  let trendBars=trendDays.map(t=>{
    let hPct=t.total?Math.max(12,Math.round(t.total/max14*100)):4;
    let tone=!t.total?'empty':t.pct>=80?'high':t.pct>=50?'mid':'low';
    let tip=`${t.d.toLocaleDateString('id-ID',{day:'numeric',month:'short'})}: ${t.total} soal`+(t.total?` · ${t.pct}% benar`:'');
    return `<div class="tr-col" title="${escStat(tip)}"><div class="tr-bar-wrap"><span class="tr-bar ${tone}" style="height:${hPct}%"></span></div><small>${t.d.getDate()}</small></div>`;
  }).join('');

  // Maturity breakdown (Kanji 887 + Kotoba 1690 + Bunpou 500)
  let latest=stats.latest||{};
  let kGood=0,kWeak=0,vGood=0,vWeak=0,bGood=0,bWeak=0;
  let weakKanji=[];
  let misses=stats.misses||{};
  for(let q of DATA){
    let k=entryKey(q),v=latest[k];
    if(v===true)kGood++;
    else if(v===false){kWeak++;weakKanji.push({q,miss:misses[k]||1})}
  }
  for(let k in latest){
    if(k.startsWith('vocab:')){if(latest[k]===true)vGood++;else if(latest[k]===false)vWeak++}
    else if(k.startsWith('bunpou:')){if(latest[k]===true)bGood++;else if(latest[k]===false)bWeak++}
  }
  let allTotal=DATA.length+1690+500;
  let allGood=kGood+vGood+bGood,allWeak=kWeak+vWeak+bWeak,allNew=Math.max(0,allTotal-allGood-allWeak);
  let pGood=Math.round(allGood/allTotal*1000)/10,pWeak=Math.round(allWeak/allTotal*1000)/10;
  weakKanji.sort((a,b)=>b.miss-a.miss||a.q.day-b.q.day);
  let topWeak=weakKanji.slice(0,10);
  let avgAcc=totalQ?Math.round(totalOk/totalQ*100):0;

  host.innerHTML=`
    <div class="anki-head">
      <div><div class="eyebrow muted">ANALISIS BELAJAR · ALA ANKI</div><h3>Rekam jejak &amp; fokus ulang <span>✦</span></h3></div>
    </div>
    <div class="anki-kpis">
      <div class="anki-kpi"><span class="ak-ico">🔥</span><div><b>${curStreak} hari</b><small>Streak · Rekor ${bestStreak}h</small></div></div>
      <div class="anki-kpi"><span class="ak-ico">🎯</span><div><b>${avgAcc}%</b><small>Akurasi (${totalQ} soal)</small></div></div>
      <div class="anki-kpi"><span class="ak-ico">📅</span><div><b>${active90} hari</b><small>Aktif 90 hari terakhir</small></div></div>
      <div class="anki-kpi"><span class="ak-ico">⚡</span><div><b>${hist.length} sesi</b><small>Total latihan selesai</small></div></div>
    </div>
    <div class="anki-block">
      <div class="anki-block-head"><b>Heatmap 90 hari terakhir</b><div class="hm-legend"><span>Kurang</span><i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i><span>Banyak</span></div></div>
      <div class="anki-heatmap" role="img" aria-label="Peta aktivitas belajar 90 hari terakhir">${hmCells.join('')}</div>
    </div>
    <div class="anki-two">
      <div class="anki-block">
        <div class="anki-block-head"><b>Tren 14 hari terakhir</b><small>Warna = akurasi harian</small></div>
        <div class="anki-trend">${trendBars}</div>
      </div>
      <div class="anki-block">
        <div class="anki-block-head"><b>Status penguasaan N4</b><small>${allTotal.toLocaleString('id-ID')} item</small></div>
        <div class="anki-mat-bar"><span class="m-good" style="width:${pGood}%"></span><span class="m-weak" style="width:${pWeak}%"></span></div>
        <div class="anki-mat-legend">
          <span><i class="dot good"></i>Dikuasai <b>${allGood}</b></span>
          <span><i class="dot weak"></i>Perlu ulang <b>${allWeak}</b></span>
          <span><i class="dot new"></i>Baru <b>${allNew}</b></span>
        </div>
        <div class="anki-mat-sub">Kanji ${kGood}/${DATA.length} · Kotoba ${vGood}/1.690 · Bunpou ${bGood}/500</div>
      </div>
    </div>
    <div class="anki-block anki-leeches">
      <div class="anki-block-head">
        <div><b>Kartu Kanji perlu diulang (${weakKanji.length})</b><small style="display:block">Diurutkan dari yang paling sering salah.</small></div>
        ${topWeak.length?`<button type="button" class="primary anki-weak-btn" id="trainWeakKanji">🎯 Latih ${topWeak.length} kartu ↗</button>`:''}
      </div>
      ${topWeak.length
        ? `<div class="leech-list">${topWeak.map(x=>`<div class="leech-row"><span class="leech-kanji">${escStat(x.q.kanji)}</span><div class="leech-info"><b>${escStat(x.q.reading)}</b><small>${escStat(x.q.meaning)} · Day ${String(x.q.day).padStart(2,'0')}</small></div><span class="leech-miss">×${x.miss}</span></div>`).join('')}</div>`
        : `<p class="hint" style="margin:6px 0 0">${totalQ?'Mantap! Tidak ada kartu Kanji yang tersisa salah pada percobaan terakhir.':'Selesaikan latihan Kanji untuk melacak kartu yang perlu diulang.'}</p>`}
    </div>`;
  let btn=document.querySelector('#trainWeakKanji');
  if(btn)btn.onclick=()=>{if(window.startWeakKanjiQuiz)window.startWeakKanjiQuiz(topWeak.map(x=>x.q))};
  renderStudentReport();
  if(window.renderAchievements)window.renderAchievements(false);
  if(window.renderPlayerLevel)window.renderPlayerLevel();
}

let stuRepMode='kanji';
function renderStudentReport(){
  const host=document.getElementById('ankiAnalytics');
  if(!host)return;
  let box=document.getElementById('studentReportBlock');
  if(!box){
    box=document.createElement('div');
    box.id='studentReportBlock';
    box.className='anki-block sr-block';
    host.appendChild(box);
  }
  const hist=Array.isArray(stats.history)?stats.history:[];
  const bestMap={kanji:{},vocabulary:{},bunpou:{}};
  for(const h of hist){
    const m=h.mode==='vocabulary'?'vocabulary':h.mode==='bunpou'?'bunpou':'kanji';
    const per=h.perDay||{};
    for(const [dKey,v] of Object.entries(per)){
      const d=Number(dKey),tot=Number(v.total)||0,cor=Number(v.correct)||0;
      if(!d||!tot)continue;
      const pct=Math.round(cor/tot*100);
      if(bestMap[m][d]==null||pct>bestMap[m][d])bestMap[m][d]=pct;
    }
    if(!Object.keys(per).length&&Array.isArray(h.days)&&h.days.length===1&&Number(h.total)>0){
      const d=Number(h.days[0]),pct=Math.round((Number(h.correct)||0)/Number(h.total)*100);
      if(bestMap[m][d]==null||pct>bestMap[m][d])bestMap[m][d]=pct;
    }
  }
  const kDays=typeof days!=='undefined'?days:[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,18,19,20,21,22,23,24,25,26,27,28,29];
  const vDays=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,18,20,21,22,23,24,25,26,27,28,29];
  const bDays=Array.from({length:25},(_,i)=>i+1);
  const list=stuRepMode==='vocabulary'?vDays:stuRepMode==='bunpou'?bDays:kDays;
  const pfx=stuRepMode==='bunpou'?'Bab ':'Day ';
  const cur=bestMap[stuRepMode]||{};
  let goodN=0,midN=0,lowN=0,noneN=0;
  const tiles=list.map(d=>{
    let pct=cur[d];
    if(pct==null&&stuRepMode==='kanji'){
      let dm=dayMastery(d);
      if(dm.seen>0)pct=dm.percent;
    }
    let cls='none',txt='—';
    if(pct!=null){
      txt=pct+'%';
      if(pct>=80){cls='good';goodN++}
      else if(pct>=50){cls='mid';midN++}
      else{cls='low';lowN++}
    }else noneN++;
    return `<button type="button" class="sr-tile ${cls}" data-sr-day="${d}" title="Buka ${pfx}${String(d).padStart(2,'0')} (${txt})"><small>${pfx}${String(d).padStart(2,'0')}</small><b>${txt}</b></button>`;
  }).join('');

  box.innerHTML=`
    <div class="anki-block-head">
      <div><b>Rapor Pribadimu (Nilai Terbaik)</b><small style="display:block">Ketuk materi mana pun untuk langsung latihan.</small></div>
      <div class="sr-tabs" role="tablist">
        <button type="button" class="board-day-chip ${stuRepMode==='kanji'?'active':''}" data-srm="kanji">漢 Kanji</button>
        <button type="button" class="board-day-chip ${stuRepMode==='vocabulary'?'active':''}" data-srm="vocabulary">語 Kotoba</button>
        <button type="button" class="board-day-chip ${stuRepMode==='bunpou'?'active':''}" data-srm="bunpou">文 Bunpou</button>
      </div>
    </div>
    <div class="sr-legend">
      <span class="srl good">● Aman ≥80% (<b>${goodN}</b>)</span>
      <span class="srl mid">● Poles 50–79% (<b>${midN}</b>)</span>
      <span class="srl low">● Ulang &lt;50% (<b>${lowN}</b>)</span>
      <span class="srl none">○ Belum (<b>${noneN}</b>)</span>
    </div>
    <div class="sr-grid">${tiles}</div>`;

  box.querySelectorAll('[data-srm]').forEach(b=>b.onclick=()=>{stuRepMode=b.dataset.srm;renderStudentReport()});
  box.querySelectorAll('[data-sr-day]').forEach(b=>b.onclick=()=>{
    const d=Number(b.dataset.srDay)||1;
    if(stuRepMode==='kanji'&&window.openKanjiSetup)window.openKanjiSetup(d);
    else if(stuRepMode==='vocabulary'&&window.openVocabularyDay)window.openVocabularyDay(d);
    else if(stuRepMode==='bunpou'&&window.openBunpouBab)window.openBunpouBab(d);
  });
}

function renderStats(){
  if(typeof updateGarden==='function')updateGarden();
  renderAnkiAnalytics();
  let grid=document.querySelector('#masteryGrid');
  grid.innerHTML=days.map(d=>{let m=dayMastery(d);return `<div class="mastery-item"><div class="mastery-title"><b>Day ${String(d).padStart(2,'0')}</b><span>${m.percent}%</span></div><div class="mastery-bar"><span style="width:${m.percent}%"></span></div><div class="mastery-detail"><span>${masteryLabel(m)}</span><span>${m.correct}/${m.total} dikuasai</span></div><small>${m.seen}/${m.total} pernah dicoba</small></div>`}).join('');
  (document.querySelector('#sessionCount')||{innerHTML:''}).innerHTML=`${stats.history.length} <span>sesi</span>`;
  let hist=document.querySelector('#history');
  if(!stats.history.length){hist.innerHTML='<div class="history-empty">Belum ada sesi tercatat. Selesaikan kuis pertamamu untuk melihat statistik.</div>';return}
  hist.innerHTML=stats.history.slice().reverse().slice(0,10).map(h=>{
    let prefix=h.mode==='vocabulary'?'Kosakata · ':h.mode==='bunpou'?'Bunpou · ':'';
    let unit=h.mode==='bunpou'?'Bab ':'Day ';
    return `<div class="history-row"><div><b>${new Date(h.date).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short'})}</b><small>${prefix}${(h.days||[]).map(d=>unit+Number(d)).join(' · ')}</small></div><div class="history-score"><b>${Number(h.correct)}/${Number(h.total)} benar</b><small>${Math.round(h.correct/Math.max(1,h.total)*100)}% akurasi</small></div></div>`;
  }).join('');
}
async function recordSession(answers,meta){
  let perDay={},changes={};
  stats.misses=stats.misses||{};
  for(let a of answers){
    let k=entryKey(a.q);
    changes[k]=a.ok;
    if(!a.ok)stats.misses[k]=(stats.misses[k]||0)+1;
    let d=a.q.day;perDay[d]??={total:0,correct:0,timeout:0};perDay[d].total++;if(a.ok)perDay[d].correct++;if(a.timeout)perDay[d].timeout++;
  }
  let correct=answers.filter(x=>x.ok).length;let timeouts=answers.filter(x=>x.timeout).length;
  let h=Object.assign({date:new Date().toISOString(),total:answers.length,correct,timeouts,days:Object.keys(perDay).map(Number).sort((a,b)=>a-b),perDay},meta||{});
  let saved;
  if(window.cloudUser){saved=await cloudRecord({kind:'session',changes,history:h})}
  else{Object.assign(stats.latest,changes);stats.history.push(h);saved=saveStats()}
  try{if(Array.isArray(stats.history))localStorage.setItem('kanji_sessions',String(stats.history.length))}catch(e){}
  renderStats();return{perDay,correct,saved};
}
document.querySelector('#resetStats').onclick=async()=>{if(!confirm('Hapus seluruh statistik mastery dan riwayat sesi? Tindakan ini tidak dapat dibatalkan.'))return;if(window.cloudUser){await cloudReset()}else{stats=emptyStats();if(!saveStats()){if(window.showToast)showToast('Statistik tidak dapat disimpan di browser ini.','bad');else alert('Statistik tidak dapat disimpan di browser ini.')}}renderStats()};renderStats();
