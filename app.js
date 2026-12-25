const $=s=>document.querySelector(s);let selected=new Set([1]),selectedCategories=new Set(),kanjiMood='serious',queue=[],idx=0,answers=[],interval=null,remaining=0,deadline=null,totalDeadline=null,totalInterval=null,activeMode="total",finishing=false,endedByTotal=false,endedEarly=false,revealed=false;const days=[...new Set(DATA.map(x=>x.day))].sort((a,b)=>a-b);let sessions=(()=>{try{let g=JSON.parse(localStorage.getItem('kanji_recall_stats_v1')||'{}');return Array.isArray(g.history)?g.history.length:0}catch(e){return 0}})(),nextTimer=null,sessionStart=0,sessionEnd=0,sessionLimit=0;if($('#sessionCount'))$('#sessionCount').innerHTML=`${sessions} <span>sesi</span>`;if($('#totalWords'))$('#totalWords').textContent=DATA.length;
const categoryLabels={verb:'Kata kerja',i_adjective:'Kata sifat -i',na_adjective:'Kata sifat -na'};
function categoryKey(q){return JSON.stringify([q.kanji.replace(/。+$/,''),q.reading])}
const CATEGORY_SETS=Object.fromEntries(Object.entries(CATEGORY_KEYS).map(([k,values])=>[k,new Set(values)]));

// Toast notifikasi halus (pengganti alert bawaan browser yang kaku)
let _toastTimer=null;
window.showToast=function(text,type='info'){
  try{
    let el=document.getElementById('zkToast');
    if(!el){el=document.createElement('div');el.id='zkToast';el.className='zk-toast';el.setAttribute('role','status');el.setAttribute('aria-live','polite');document.body.appendChild(el)}
    el.textContent=String(text||'');
    el.className='zk-toast show is-'+(type||'info');
    clearTimeout(_toastTimer);
    _toastTimer=setTimeout(()=>el.classList.remove('show'),3200);
  }catch(_){}
};

// Pengaturan Mute/Unmute suara efek & piringan (tersimpan di localStorage)
window.soundMuted=(()=>{try{return localStorage.getItem('kanji_sound_muted')==='1'}catch(_){return false}})();
function paintSoundToggle(){
  let m=!!window.soundMuted;
  let b=document.getElementById('soundToggle');
  if(b){b.textContent=m?'🔇':'🔊';b.setAttribute('aria-pressed',String(m));b.setAttribute('aria-label',m?'Aktifkan suara':'Matikan suara');b.title=m?'Suara dimatikan — klik untuk aktifkan':'Suara aktif — klik untuk matikan'}
  let ms=document.getElementById('mobileMoreSoundState');
  if(ms)ms.textContent=m?'Mati':'Aktif';
}
window.toggleSoundMuted=function(){
  window.soundMuted=!window.soundMuted;
  try{localStorage.setItem('kanji_sound_muted',window.soundMuted?'1':'0')}catch(_){}
  paintSoundToggle();
  if(window.showToast)showToast(window.soundMuted?'Suara efek dimatikan 🔇':'Suara efek diaktifkan 🔊','info');
};
paintSoundToggle();
if(document.getElementById('soundToggle'))document.getElementById('soundToggle').onclick=window.toggleSoundMuted;
if(document.getElementById('mobileMoreSound'))document.getElementById('mobileMoreSound').onclick=window.toggleSoundMuted;

// Kosmetik Toko Koin (skin kura-kura, bingkai, tema aksen) + sinkron saldo koin
window.applyShopCosmetics=function(eq){
  if(!eq)return;
  let root=document.documentElement;
  let t=String(eq.turtle||'turtle_classic').replace(/^turtle_/,'');
  let f=String(eq.frame||'frame_none').replace(/^frame_/,'');
  let a=String(eq.theme||'theme_default').replace(/^theme_/,'');
  if(t&&t!=='classic')root.dataset.turtle=t;else delete root.dataset.turtle;
  if(f&&f!=='none')root.dataset.frame=f;else delete root.dataset.frame;
  if(a&&a!=='default')root.dataset.accent=a;else delete root.dataset.accent;
  try{localStorage.setItem('kanji_shop_cosmetics',JSON.stringify(eq))}catch(_){}
};
window.paintCoinBadge=function(coins){
  let b=document.getElementById('coinBadge');
  if(!b)return;
  if(coins===null||coins===undefined){b.hidden=true;return}
  b.hidden=false;
  b.innerHTML='🪙 <span>'+Number(coins||0).toLocaleString('id-ID')+'</span>';
};
window.syncShopBadge=async function(){
  if(!window.cloudUser||typeof client==='undefined'||!client){window.paintCoinBadge(null);return}
  try{
    let {data,error}=await client.rpc('kanji_shop_state');
    if(!error&&data){window.paintCoinBadge(data.coins);if(data.equipped)window.applyShopCosmetics(data.equipped)}
  }catch(_){}
};
window.claimShopReward=async function(kind,ref,score){
  if(!window.cloudUser||typeof client==='undefined'||!client)return;
  try{
    let {data,error}=await client.rpc('kanji_shop_claim_reward',{p_kind:kind,p_ref:String(ref||''),p_score:Number(score)||0});
    if(!error&&data){
      window.paintCoinBadge(data.coins);
      if(data.awarded>0&&window.showToast)showToast('🪙 +'+data.awarded+' koin! '+(data.reason||''),'good');
    }
  }catch(_){}
};
try{let savedCos=JSON.parse(localStorage.getItem('kanji_shop_cosmetics')||'null');if(savedCos)window.applyShopCosmetics(savedCos)}catch(_){}
window.syncAdminNav=async function(){
  const navT=document.getElementById('navTeacher'),mobT=document.getElementById('mobileTeacher');
  const navA=document.getElementById('navAdmin'),mobA=document.getElementById('mobileAdmin'),bdg=document.getElementById('navAdminBadge');
  if(!window.cloudUser||typeof client==='undefined'||!client){
    if(navT)navT.classList.add('hidden');if(mobT)mobT.classList.add('hidden');
    if(navA)navA.classList.add('hidden');if(mobA)mobA.classList.add('hidden');
    if(bdg)bdg.classList.add('hidden');
    return;
  }
  try{
    const [tRes,aRes]=await Promise.all([
      Promise.resolve(client.rpc('kanji_teacher_groups')).catch(()=>({data:null})),
      Promise.resolve(client.rpc('kanji_board_status')).catch(()=>({data:null}))
    ]);
    const isTeacher=!!(tRes?.data?.is_teacher);
    const isAdmin=!!(aRes?.data?.admin);
    if(navT)navT.classList.toggle('hidden',!isTeacher);
    if(mobT)mobT.classList.toggle('hidden',!isTeacher);
    if(navA)navA.classList.toggle('hidden',!isAdmin);
    if(mobA)mobA.classList.toggle('hidden',!isAdmin);
    if(isTeacher||isAdmin){if(window.setAdStaffStatus)window.setAdStaffStatus(true)}
    if(isAdmin){
      const {data:rd}=await Promise.resolve(client.rpc('kanji_reports_list',{p_status:'open',p_limit:1})).catch(()=>({data:null}));
      const n=Number(rd?.open_count||0);
      if(bdg){bdg.textContent=n;bdg.classList.toggle('hidden',n<=0)}
    }else if(bdg){bdg.classList.add('hidden')}
  }catch(_){}
};
window.addEventListener('kanji:account-changed',()=>{window.syncShopBadge();window.syncAdminNav()});
if(window.cloudUser)window.syncAdminNav();

// Web Audio suara mekanik "tretetetet" + getar haptic terasa di HP (throttled 40ms, 18ms pulse)
let _dialAudioCtx=null,_lastDialVib=0;
function playDialTick(){
  if(window.soundMuted||document.body.classList.contains('no-anim'))return;
  let now=performance.now();
  if(navigator.vibrate&&now-_lastDialVib>=40){
    _lastDialVib=now;
    try{navigator.vibrate(18)}catch(_){}
  }
  try{
    let Ctx=window.AudioContext||window.webkitAudioContext;
    if(!Ctx)return;
    if(!_dialAudioCtx)_dialAudioCtx=new Ctx();
    if(_dialAudioCtx.state==='suspended')_dialAudioCtx.resume().catch(()=>{});
    let t=_dialAudioCtx.currentTime;
    let osc=_dialAudioCtx.createOscillator();
    let gain=_dialAudioCtx.createGain();
    osc.type='triangle';
    osc.frequency.setValueAtTime(1350,t);
    osc.frequency.exponentialRampToValueAtTime(380,t+0.016);
    gain.gain.setValueAtTime(0.085,t);
    gain.gain.exponentialRampToValueAtTime(0.001,t+0.018);
    osc.connect(gain);gain.connect(_dialAudioCtx.destination);
    osc.start(t);osc.stop(t+0.02);
  }catch(_){}
}
window.playAnswerSound=function(ok){
  if(window.soundMuted||document.body.classList.contains('no-anim'))return;
  try{
    let Ctx=window.AudioContext||window.webkitAudioContext;
    if(!Ctx)return;
    if(!_dialAudioCtx)_dialAudioCtx=new Ctx();
    if(_dialAudioCtx.state==='suspended')_dialAudioCtx.resume().catch(()=>{});
    let t=_dialAudioCtx.currentTime;
    if(ok){
      [587.33,880].forEach((freq,i)=>{
        let osc=_dialAudioCtx.createOscillator(),g=_dialAudioCtx.createGain();
        osc.type='sine';
        osc.frequency.setValueAtTime(freq,t+i*0.075);
        g.gain.setValueAtTime(0.001,t+i*0.075);
        g.gain.linearRampToValueAtTime(0.075,t+i*0.075+0.015);
        g.gain.exponentialRampToValueAtTime(0.001,t+i*0.075+0.18);
        osc.connect(g);g.connect(_dialAudioCtx.destination);
        osc.start(t+i*0.075);osc.stop(t+i*0.075+0.19);
      });
      if(navigator.vibrate)try{navigator.vibrate(15)}catch(_){}
    }else{
      let osc=_dialAudioCtx.createOscillator(),g=_dialAudioCtx.createGain();
      osc.type='triangle';
      osc.frequency.setValueAtTime(240,t);
      osc.frequency.exponentialRampToValueAtTime(150,t+0.16);
      g.gain.setValueAtTime(0.07,t);
      g.gain.exponentialRampToValueAtTime(0.001,t+0.18);
      osc.connect(g);g.connect(_dialAudioCtx.destination);
      osc.start(t);osc.stop(t+0.19);
      if(navigator.vibrate)try{navigator.vibrate([25,40,25])}catch(_){}
    }
  }catch(_){}
};
window.mountDayWheel=function(container,items,selectedVal,onSelect){
  if(!container||!items.length)return null;
  const N=items.length;
  const PITCH=98; // 90px item + 8px gap
  const loopItems=[...items,...items,...items]; // 3 salinan untuk loop mulus 360°
  container.innerHTML=`<div class="dial-shell">
    <button type="button" class="dial-arrow" data-step="-1" aria-label="Hari sebelumnya">‹</button>
    <div class="dial-box" role="listbox" aria-label="Putar untuk memilih hari">
      <div class="dial-pointer" aria-hidden="true"></div>
      <div class="dial-fade left" aria-hidden="true"></div>
      <div class="dial-fade right" aria-hidden="true"></div>
      <div class="dial-track">
        ${loopItems.map((it,i)=>`<button type="button" class="dial-item" role="option" data-idx="${i}" data-real="${i%N}" data-val="${it.value}" aria-selected="false"><b>${it.title}</b><small>${it.sub}</small></button>`).join('')}
      </div>
    </div>
    <button type="button" class="dial-arrow" data-step="1" aria-label="Hari berikutnya">›</button>
  </div>`;
  const track=container.querySelector('.dial-track');
  const btns=[...track.querySelectorAll('.dial-item')];
  let baseIdx=Math.max(0,items.findIndex(x=>String(x.value)===String(selectedVal)));
  let curSlot=N+baseIdx;
  let lastTickSlot=curSlot,silent=true,rafId=0,vel=0,dragging=false,touching=false,startX=0,startScroll=0,lastX=0,lastT=0,moved=false,wrapping=false,snapTimer=null;

  function copySpan(){
    if(btns.length>N)return btns[N].offsetLeft-btns[0].offsetLeft;
    return N*PITCH;
  }
  function slotCenterLeft(i){
    let el=btns[i];
    if(!el)return 0;
    return el.offsetLeft-(track.clientWidth/2)+(el.offsetWidth/2);
  }
  function maybeWrap(){
    if(wrapping||N<2)return;
    let span=copySpan();
    if(!span)return;
    let minEdge=slotCenterLeft(Math.floor(N*0.5));
    let maxEdge=slotCenterLeft(Math.floor(N*2.5));
    if(track.scrollLeft<minEdge){
      wrapping=true;
      track.scrollLeft+=span;
      startScroll+=span;
      lastTickSlot+=N;
      curSlot+=N;
      wrapping=false;
    }else if(track.scrollLeft>maxEdge){
      wrapping=true;
      track.scrollLeft-=span;
      startScroll-=span;
      lastTickSlot-=N;
      curSlot-=N;
      wrapping=false;
    }
  }
  function paintCurve(){
    if(wrapping)return;
    maybeWrap();
    let mid=track.scrollLeft+track.clientWidth/2;
    let bestI=curSlot,bestD=1e9;
    for(let i=0;i<btns.length;i++){
      let el=btns[i];
      let c=el.offsetLeft+el.offsetWidth/2;
      let d=Math.abs(c-mid);
      if(d<bestD){bestD=d;bestI=i}
      if(d<PITCH*3.5){
        let norm=Math.min(1,d/(PITCH*2.2));
        let sc=1.05-norm*0.18;
        let op=1-norm*0.58;
        el.style.transform=`scale(${sc.toFixed(3)})`;
        el.style.opacity=op.toFixed(2);
      }else{
        el.style.transform='scale(0.87)';
        el.style.opacity='0.42';
      }
      el.classList.remove('is-center');
      el.setAttribute('aria-selected','false');
    }
    if(btns[bestI]){
      btns[bestI].classList.add('is-center');
      btns[bestI].setAttribute('aria-selected','true');
    }
    if(bestI!==lastTickSlot){
      lastTickSlot=bestI;
      if(!silent)playDialTick();
    }
    let prevReal=curSlot%N;
    let nextReal=bestI%N;
    curSlot=bestI;
    if(nextReal!==prevReal&&!silent&&onSelect)onSelect(items[nextReal].value,nextReal);
  }
  function scrollToSlot(i,smooth=true){
    i=Math.max(0,Math.min(btns.length-1,i));
    let target=slotCenterLeft(i);
    if(!smooth){silent=true;track.scrollLeft=target;paintCurve();silent=false;return}
    track.scrollTo({left:target,behavior:'smooth'});
  }
  function stopCoast(){if(rafId){cancelAnimationFrame(rafId);rafId=0}clearTimeout(snapTimer)}
  function scheduleSnap(){
    clearTimeout(snapTimer);
    if(dragging||touching||rafId)return;
    snapTimer=setTimeout(()=>{
      if(dragging||touching||rafId)return;
      let target=slotCenterLeft(curSlot);
      if(Math.abs(track.scrollLeft-target)>1)scrollToSlot(curSlot,true);
    },110);
  }
  function coast(){
    if(Math.abs(vel)<0.28){rafId=0;scrollToSlot(curSlot,true);return}
    track.scrollLeft-=vel;
    vel*=0.962;
    rafId=requestAnimationFrame(coast);
  }

  track.addEventListener('scroll',()=>{paintCurve();scheduleSnap()},{passive:true});
  track.addEventListener('touchstart',()=>{touching=true;stopCoast()},{passive:true});
  track.addEventListener('touchend',()=>{touching=false;scheduleSnap()},{passive:true});
  track.addEventListener('touchcancel',()=>{touching=false;scheduleSnap()},{passive:true});
  track.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch')return;
    stopCoast();
    dragging=true;moved=false;vel=0;
    startX=lastX=e.clientX;startScroll=track.scrollLeft;lastT=performance.now();
    track.classList.add('dragging');
    try{track.setPointerCapture(e.pointerId)}catch(_){}
  });
  track.addEventListener('pointermove',e=>{
    if(!dragging)return;
    let dx=e.clientX-startX;
    if(Math.abs(dx)>5)moved=true;
    track.scrollLeft=startScroll-dx;
    let now=performance.now(),dt=Math.max(6,now-lastT);
    let inst=((e.clientX-lastX)/dt)*18;
    vel=Math.max(-65,Math.min(65,vel*0.35+inst*0.65));
    lastX=e.clientX;lastT=now;
  });
  function endDrag(){
    if(!dragging)return;
    dragging=false;
    track.classList.remove('dragging');
    if(Math.abs(vel)>0.8)rafId=requestAnimationFrame(coast);
    else scrollToSlot(curSlot,true);
  }
  track.addEventListener('pointerup',endDrag);
  track.addEventListener('pointercancel',endDrag);
  track.addEventListener('wheel',e=>{
    if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){
      e.preventDefault();
      clearTimeout(snapTimer);
      vel=Math.max(-55,Math.min(55,vel-e.deltaY*0.24));
      if(!rafId)rafId=requestAnimationFrame(coast);
    }
  },{passive:false});
  btns.forEach((b,i)=>{
    b.addEventListener('click',()=>{if(moved){moved=false;return}stopCoast();scrollToSlot(i,true)});
  });
  container.querySelectorAll('.dial-arrow').forEach(a=>{
    a.onclick=()=>{stopCoast();scrollToSlot(curSlot+Number(a.dataset.step),true)};
  });
  requestAnimationFrame(()=>{scrollToSlot(N+baseIdx,false)});
  return {
    setValue(val,smooth=false){
      let idxFound=items.findIndex(x=>String(x.value)===String(val));
      if(idxFound>=0){curSlot=N+idxFound;lastTickSlot=N+idxFound;scrollToSlot(N+idxFound,smooth)}
    }
  };
};

let kanjiDial=null;
function selectedPool(){let pool=DATA.filter(x=>selected.has(x.day));if(!selectedCategories.size)return pool;let seen=new Set(pool.map(categoryKey));for(let x of DATA){let k=categoryKey(x);if(!seen.has(k)&&[...selectedCategories].some(c=>CATEGORY_SETS[c].has(k))){pool.push(x);seen.add(k)}}return pool}
function calcMoodCount(poolLen,mood){if(!poolLen)return 0;return mood==='casual'?Math.max(1,Math.ceil(poolLen*0.5)):poolLen}
function updateKanjiMeta(){
  let n=selectedPool().length;
  let c=calcMoodCount(n,kanjiMood);
  let activeDay=[...selected][0];
  let activeCat=[...selectedCategories][0];
  $('#selectedCount').textContent=activeCat?categoryLabels[activeCat]:('Day '+String(activeDay||1).padStart(2,'0')+' dipilih');
  $('#wordCount').textContent=n+' kosakata';
  $('#limit').value=c||1;
  let badge=$('#moodCountBadge');if(badge)badge.textContent=(kanjiMood==='casual'?'50% · ':'100% · ')+c+' SOAL';
  $('#limitHint').textContent=kanjiMood==='casual'
    ?`Mode Santai: ${c} dari ${n} soal (50%) untuk pemanasan & cicil materi. Tidak menggantikan nilai Serius di rapor.`
    :`Mode Serius: seluruh ${c} soal (100%) keluar & resmi masuk nilai rapor guru.`;
  let mc=$('#moodCasual'),ms=$('#moodSerious');
  if(mc){mc.classList.toggle('active',kanjiMood==='casual');mc.setAttribute('aria-checked',String(kanjiMood==='casual'))}
  if(ms){ms.classList.toggle('active',kanjiMood==='serious');ms.setAttribute('aria-checked',String(kanjiMood==='serious'))}
  $('#start').disabled=!n || (window.cloudUser && (!cloudReady||syncing));
  document.querySelectorAll('#kanjiCats button').forEach(b=>b.classList.toggle('active',selectedCategories.has(b.dataset.category)));
}
function renderDays(){
  let items=days.map(d=>({value:d,title:'Day '+String(d).padStart(2,'0'),sub:DATA.filter(x=>x.day===d).length+' kata'}));
  let curDay=[...selected][0]||days[0]||1;
  kanjiDial=window.mountDayWheel($('#days'),items,curDay,val=>{
    selectedCategories.clear();
    selected=new Set([Number(val)]);
    updateKanjiMeta();
  });
  let catBox=$('#kanjiCats');
  if(catBox){
    catBox.innerHTML='<span class="dial-cats-lbl">Atau kategori:</span>'+Object.entries(categoryLabels).map(([key,label])=>`<button type="button" class="dial-cat-chip ${selectedCategories.has(key)?'active':''}" data-category="${key}">${label} <small>(${CATEGORY_SETS[key].size})</small></button>`).join('');
    catBox.onclick=e=>{
      let b=e.target.closest('[data-category]');if(!b)return;
      let c=b.dataset.category;
      if(selectedCategories.has(c)){selectedCategories.clear();if(!selected.size)selected=new Set([curDay])}
      else{selected.clear();selectedCategories.clear();selectedCategories.add(c)}
      updateKanjiMeta();
    };
  }
  updateKanjiMeta();
}
function updateSelection(){
  let curDay=[...selected][0];
  if(kanjiDial&&curDay)kanjiDial.setValue(curDay,false);
  updateKanjiMeta();
}
let _mc=$('#moodCasual');if(_mc)_mc.onclick=()=>{kanjiMood='casual';updateKanjiMeta()};
let _ms=$('#moodSerious');if(_ms)_ms.onclick=()=>{kanjiMood='serious';updateKanjiMeta()};
function show(id){if(id!=="quiz"&&window.kanjiQuizActive&&typeof stop==='function')stop();if(id!=="vocab"&&window.vocabActive&&typeof vStop==='function')vStop();if(id!=="bunpou"&&window.bunpouActive&&typeof bStop==='function')bStop();if(id!=="pvp"){if(window.pvpAutoQueueStop)window.pvpAutoQueueStop();if(window.pvpBotActive&&window.pvpBotStop)window.pvpBotStop()}if(!["quiz","vocab","bunpou","learn","pvp"].includes(id)&&window.comboReset)window.comboReset(id==="results");document.querySelector("#accountOpen").disabled=id==="quiz";["setup","kanji","quiz","results","library","pvp","leaderboard","vocab","bunpou","studyGroup","exam","learn","listening","shop","teacherDash","adminDash"].forEach(x=>{let node=document.getElementById(x);if(node)node.classList.toggle("hidden",x!==id)});window.scrollTo(0,0);if(id==="setup"){window.dispatchEvent(new Event("kanji:board-refresh"));if(typeof updateGarden==='function')try{updateGarden()}catch(_){}}}
window.openKanjiSetup=function(dayNum){
  if(window.pvpActive){showToast('Selesaikan atau tinggalkan pertandingan terlebih dahulu.','warn');return}
  if(!document.querySelector('#quiz').classList.contains('hidden')){if(!confirm('Akhiri sesi latihan kanji? Progres sesi tidak akan disimpan.'))return;stop()}
  if(window.vocabActive){if(!confirm('Akhiri sesi kosakata? Progres sesi ini tidak disimpan.'))return;if(typeof vStop==='function')vStop()}
  if(window.bunpouActive){if(!confirm('Akhiri sesi bunpou? Progres sesi ini tidak disimpan.'))return;if(typeof bStop==='function')bStop()}
  if(dayNum&&days.includes(Number(dayNum))){selectedCategories.clear();selected=new Set([Number(dayNum)])}
  show('kanji');if(typeof activateNav==='function')activateNav('kanji');
  requestAnimationFrame(()=>updateSelection());
};
function shuffle(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
$("#start").onclick=()=>{if(window.cloudUser&&(!cloudReady||syncing))return;let pool=selectedPool();if(!pool.length)return;let count=calcMoodCount(pool.length,kanjiMood);$("#limit").value=count;queue=shuffle(pool).slice(0,count);sessionStart=Date.now();sessionEnd=0;sessionLimit=count;idx=0;answers=[];finishing=false;endedByTotal=false;endedEarly=false;window.kanjiQuizActive=true;if(window.KanjiTrack)KanjiTrack('quiz_start',{count:count,mode:activeMode,mood:kanjiMood,cats:selectedCategories.size});activeMode=$("#timeMode").value;totalDeadline=activeMode==="total"?performance.now()+(+$("#totalTimer").value)*1000:null;show("quiz");renderQuiz();if(totalDeadline!==null){updateTotalClock();totalInterval=setInterval(updateTotalClock,200)}};
window.startWeakKanjiQuiz=function(items){
  if(window.pvpActive){showToast('Selesaikan atau tinggalkan pertandingan terlebih dahulu.','warn');return}
  if(window.cloudUser&&(!cloudReady||syncing)){showToast('Tunggu sinkronisasi selesai…','info');return}
  if(!items||!items.length){showToast('Belum ada kartu lemah untuk dilatih!','good');return}
  queue=shuffle([...items]);sessionStart=Date.now();sessionEnd=0;sessionLimit=queue.length;idx=0;answers=[];finishing=false;endedByTotal=false;endedEarly=false;window.kanjiQuizActive=true;
  activeMode='none';totalDeadline=null;
  if(window.KanjiTrack)KanjiTrack('quiz_start',{count:queue.length,mode:'weak_review',mood:'casual',cats:0});
  show('quiz');renderQuiz();
};
// Convert common Hepburn and keyboard-style romaji to hiragana for answer checking.
const kanaMap={a:'あ',i:'い',u:'う',e:'え',o:'お',ka:'か',ki:'き',ku:'く',ke:'け',ko:'こ',sa:'さ',shi:'し',si:'し',su:'す',se:'せ',so:'そ',ta:'た',chi:'ち',ti:'ち',tsu:'つ',tu:'つ',te:'て',to:'と',na:'な',ni:'に',nu:'ぬ',ne:'ね',no:'の',ha:'は',hi:'ひ',fu:'ふ',hu:'ふ',he:'へ',ho:'ほ',ma:'ま',mi:'み',mu:'む',me:'め',mo:'も',ya:'や',yu:'ゆ',yo:'よ',ra:'ら',ri:'り',ru:'る',re:'れ',ro:'ろ',wa:'わ',wo:'を',ga:'が',gi:'ぎ',gu:'ぐ',ge:'げ',go:'ご',za:'ざ',ji:'じ',zi:'じ',zu:'ず',ze:'ぜ',zo:'ぞ',da:'だ',di:'ぢ',du:'づ',de:'で',do:'ど',ba:'ば',bi:'び',bu:'ぶ',be:'べ',bo:'ぼ',pa:'ぱ',pi:'ぴ',pu:'ぷ',pe:'ぺ',po:'ぽ',kya:'きゃ',kyu:'きゅ',kyo:'きょ',sha:'しゃ',shu:'しゅ',sho:'しょ',sya:'しゃ',syu:'しゅ',syo:'しょ',cha:'ちゃ',chu:'ちゅ',cho:'ちょ',tya:'ちゃ',tyu:'ちゅ',tyo:'ちょ',nya:'にゃ',nyu:'にゅ',nyo:'にょ',hya:'ひゃ',hyu:'ひゅ',hyo:'ひょ',mya:'みゃ',myu:'みゅ',myo:'みょ',rya:'りゃ',ryu:'りゅ',ryo:'りょ',gya:'ぎゃ',gyu:'ぎゅ',gyo:'ぎょ',ja:'じゃ',ju:'じゅ',jo:'じょ',jya:'じゃ',jyu:'じゅ',jyo:'じょ',bya:'びゃ',byu:'びゅ',byo:'びょ',pya:'ぴゃ',pyu:'ぴゅ',pyo:'ぴょ'};
function normalize(s){s=s.normalize('NFKC').toLowerCase().replace(/[\s～〜~'’\-.]/g,'').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));let out='';for(let i=0;i<s.length;){let c=s[i];if(!/[a-z]/.test(c)){out+=c;i++;continue}if(c==='n'&&(i===s.length-1||s[i+1]==="'"||(!/[aiueoyn]/.test(s[i+1])))){out+='ん';i+=s[i+1]==="'"?2:1;continue}if(c==='n'&&s[i+1]==='n'){out+='ん';i+=/[aiueoy]/.test(s[i+2]||'')?1:2;continue}if(c===s[i+1]&&/[bcdfghjklmpqrstvwxyz]/.test(c)){out+='っ';i++;continue}let match=false;for(let n=3;n>=1;n--){let part=s.slice(i,i+n);if(kanaMap[part]){out+=kanaMap[part];i+=n;match=true;break}}if(!match){out+=c;i++}}return out}

function normalizeLoose(input){return normalize(input)}
// Romaji signature: きんようび -> kinyoubi, げんいん -> genin, ほんや -> honya.
const romajiTable={};
(function(){
  const pairs=[['あ','a'],['い','i'],['う','u'],['え','e'],['お','o'],['か','ka'],['き','ki'],['く','ku'],['け','ke'],['こ','ko'],['さ','sa'],['し','shi'],['す','su'],['せ','se'],['そ','so'],['た','ta'],['ち','chi'],['つ','tsu'],['て','te'],['と','to'],['な','na'],['に','ni'],['ぬ','nu'],['ね','ne'],['の','no'],['は','ha'],['ひ','hi'],['ふ','fu'],['へ','he'],['ほ','ho'],['ま','ma'],['み','mi'],['む','mu'],['め','me'],['も','mo'],['や','ya'],['ゆ','yu'],['よ','yo'],['ら','ra'],['り','ri'],['る','ru'],['れ','re'],['ろ','ro'],['わ','wa'],['を','wo'],['ん','n'],['が','ga'],['ぎ','gi'],['ぐ','gu'],['げ','ge'],['ご','go'],['ざ','za'],['じ','ji'],['ず','zu'],['ぜ','ze'],['ぞ','zo'],['だ','da'],['ぢ','ji'],['づ','zu'],['で','de'],['ど','do'],['ば','ba'],['び','bi'],['ぶ','bu'],['べ','be'],['ぼ','bo'],['ぱ','pa'],['ぴ','pi'],['ぷ','pu'],['ぺ','pe'],['ぽ','po'],['きゃ','kya'],['きゅ','kyu'],['きょ','kyo'],['しゃ','sha'],['しゅ','shu'],['しょ','sho'],['ちゃ','cha'],['ちゅ','chu'],['ちょ','cho'],['にゃ','nya'],['にゅ','nyu'],['にょ','nyo'],['ひゃ','hya'],['ひゅ','hyu'],['ひょ','hyo'],['みゃ','mya'],['みゅ','myu'],['みょ','myo'],['りゃ','rya'],['りゅ','ryu'],['りょ','ryo'],['ぎゃ','gya'],['ぎゅ','gyu'],['ぎょ','gyo'],['じゃ','ja'],['じゅ','ju'],['じょ','jo'],['びゃ','bya'],['びゅ','byu'],['びょ','byo'],['ぴゃ','pya'],['ぴゅ','pyu'],['ぴょ','pyo'],['ぁ','a'],['ぃ','i'],['ぅ','u'],['ぇ','e'],['ぉ','o'],['ゔ','vu']];
  for(const [k,v] of pairs){romajiTable[k]=v;const kata=[...k].map(c=>c.charCodeAt(0)+96).map(c=>String.fromCharCode(c)).join('');romajiTable[kata]=v}
})();
function kanaToRomaji(reading){
  let s=String(reading||'').normalize('NFKC').toLowerCase().replace(/[\s～〜~・、／/'’.\-]/g,'');
  let out='';let chars=[...s];
  for(let i=0;i<chars.length;i++){
    let c=chars[i];
    if(romajiTable[c]){out+=romajiTable[c];continue}
    if(c==='っ'||c==='ッ'){let next=romajiTable[chars[i+1]]||'';out+=next?next[0]:'';continue}
    if(c==='ー'){continue}
    if(/[a-z0-9]/.test(c)){out+=c;continue}
    out+='';
  }
  return out;
}
function answerMatches(typed,reading){
  let t=String(typed||'').normalize('NFKC').toLowerCase().replace(/[\s'’\-.・、／/]/g,'');
  if(!t)return false;
  return String(reading||'').split(/[、,／/]/).some(alt=>{
    let sig=readingToRomaji(alt);
    if(!sig)return false;
    return t===sig||t.replace(/nn/g,'n')===sig.replace(/nn/g,'n');
  });
}
window.readingToRomaji=kanaToRomaji;
// Jawaban kirim: kalau yang diketik romaji untuk kanji ini, ubah ke kana resmi
// supaya server (yang hanya mengenal kana) juga menilainya benar.
function answerForSubmit(raw,reading){
  let typed=String(raw||'').trim();
  if(!typed||!reading)return typed;
  let valid=String(reading).split(/[、,／/]/).map(normalize);
  if(valid.includes(normalize(typed)))return typed;
  if(answerMatches(typed,reading))return reading.split(/[、,／/]/)[0];
  return typed;
}
window.answerForSubmit=answerForSubmit;
function wireTimeChips(groupSel,inputSel,onChange){
  let g=document.querySelector(groupSel),inp=document.querySelector(inputSel);
  if(!g||!inp)return;
  g.onclick=e=>{
    let b=e.target.closest('button[data-val],button[data-tm]');if(!b)return;
    let val=b.dataset.tm||b.dataset.val;
    inp.value=val;
    g.querySelectorAll('button').forEach(x=>{let on=x===b;x.classList.toggle('active',on);x.setAttribute('aria-checked',String(on))});
    if(onChange)onChange(val);
  };
}
wireTimeChips('#timeModeGroup','#timeMode',val=>{
  $('#totalSettings').classList.toggle('hidden',val!=='total');
  $('#questionSettings').classList.toggle('hidden',val!=='question');
});
wireTimeChips('#totalTimerGroup','#totalTimer');
wireTimeChips('#timerGroup','#timer');
function stopQuestion(){clearInterval(interval);interval=null}
function recordKanjiAbandoned(){if(!window.kanjiQuizActive||finishing)return;window.kanjiQuizActive=false;if(window.cloudRecordAbandoned){window.cloudRecordAbandoned({mode:'kanji',date:new Date().toISOString(),started_at:sessionStart?new Date(sessionStart).toISOString():null,duration_s:sessionStart?Math.max(0,Math.round((Date.now()-sessionStart)/1000)):null,days:[...new Set((queue||[]).map(q=>q.day))].sort((a,b)=>a-b),categories:[...selectedCategories],answered:answers.length,total:queue.length})}}
function stop(skipAbandon){if(!skipAbandon)recordKanjiAbandoned();window.kanjiQuizActive=false;stopQuestion();clearTimeout(nextTimer);nextTimer=null;clearTimeout(window.__autoCheck);clearInterval(totalInterval);totalInterval=null;totalDeadline=null}
window.addEventListener('beforeunload',e=>{if(window.kanjiQuizActive||window.vocabActive||window.bunpouActive){e.preventDefault();e.returnValue=''}});
function goNext(){clearTimeout(nextTimer);nextTimer=null;if(totalExpired()){endTotal();return}idx++;if(idx===queue.length)finish();else{renderQuiz();schedulePin()}}
function totalExpired(){return totalDeadline!==null&&performance.now()>=totalDeadline}
function endTotal(){if(finishing)return;endedByTotal=true;stop(true);for(let i=answers.length;i<queue.length;i++)answers.push({q:queue[i],ok:false,timeout:true,typed:'',unanswered:true});finish()}
function endEarly(){if(finishing)return;endedEarly=true;stop(true);for(let i=answers.length;i<queue.length;i++)answers.push({q:queue[i],ok:false,timeout:false,typed:'',unanswered:true});finish()}
function updateTotalClock(){if(totalExpired()){endTotal();return}let left=Math.max(0,Math.ceil((totalDeadline-performance.now())/1000)),m=Math.floor(left/60),s=String(left%60).padStart(2,'0');let clock=$('#clock');if(clock)clock.textContent=`◷ Sisa waktu total ${m}:${s}`}
function fitQuizKanji(){document.querySelectorAll('#quiz .kanji,#pvpKanji').forEach(el=>{let text=(el.textContent||'').replace(/[\s（）()]/g,'');let len=[...text].length||1;let host=el.closest('.quiz-card');let avail=Math.min(host&&host.clientWidth?host.clientWidth-32:340,680);let maxPx=window.innerWidth<650?54:66;let size=Math.max(24,Math.min(maxPx,avail/(len+0.35)*0.95));el.style.fontSize=Math.round(size)+'px'})}
function schedulePin(){if(window.innerWidth>750)return;let tries=0;let tick=()=>{try{pinQuizTop()}catch(_){}if(++tries<2)setTimeout(tick,160)};setTimeout(tick,30)}
function pinQuizTop(){if(window.innerWidth>750)return;let card=document.querySelector('#quiz .quiz-card')||document.querySelector('#pvp .quiz-card');if(!card)return;let top=card.getBoundingClientRect().top+window.scrollY-10;if(Math.abs(top-window.scrollY)>4)window.scrollTo({top,behavior:'smooth'})}
function autoCheckAnswer(){if(revealed||finishing)return;let field=document.querySelector('#typedAnswer');if(!field)return;let typed=field.value.trim();if(!typed||idx>=queue.length){clearTimeout(window.__autoCheck);return}if(totalExpired()){endTotal();return}clearTimeout(window.__autoCheck);window.__autoCheck=setTimeout(()=>{if(revealed||finishing)return;let now=document.querySelector('#typedAnswer');if(!now||now.readOnly)return;let value=now.value.trim();if(!value)return;let valid=queue[idx].reading.split(/[、,／/]/).map(normalize);if(valid.includes(normalize(value))||answerMatches(value,queue[idx].reading))reveal(false);
      else if(answerMatches(value,queue[idx].reading.replace(/[、,／/].*$/,'')))reveal(false)},180)}
window.addEventListener('resize',fitQuizKanji);window.addEventListener('orientationchange',()=>setTimeout(fitQuizKanji,250));
function renderQuiz(){stopQuestion();if(totalDeadline!==null && !totalInterval)totalInterval=setInterval(updateTotalClock,200);if(totalExpired()){endTotal();return}revealed=false;remaining=activeMode==='question'?+$('#timer').value:0;deadline=remaining?performance.now()+remaining*1000:null;let q=queue[idx];$('#quiz').innerHTML=`<div class="quiz-head"><button class="back" id="quit">← Kembali ke pengaturan</button><span class="eyebrow muted">FAST RECALL</span></div><div class="progress"><span style="width:${idx/queue.length*100}%"></span></div><div class="card quiz-card"><div class="quiz-meta"><span>SOAL ${idx+1} / ${queue.length}</span><span>DAY ${String(q.day).padStart(2,'0')}</span></div><div class="kanji"></div><div class="quiz-prompt">Ketik cara baca kanji dalam hiragana atau romaji.</div><div class="timer" id="clock"></div><form class="quiz-actions answer-dock" id="answerForm" autocomplete="off"><input class="answer-input" id="typedAnswer" autocomplete="off" autocorrect="off" data-form-type="other" name="practice-${Math.random().toString(36).slice(2)}" autocapitalize="off" spellcheck="false" inputmode="text" enterkeyhint="done" placeholder="Contoh: かんじ atau kanji" aria-label="Ketik cara baca" aria-describedby="autoHint" required><div class="answer-tools"><span id="autoHint">Benar terdeteksi otomatis · lewati jika tidak tahu</span><button type="button" id="skipAnswer">Lewati soal</button></div></form><div id="answer"></div></div>`;$('#quiz .kanji').textContent=q.kanji;fitQuizKanji();$('#quit').onclick=()=>{if(confirm('Akhiri sesi sekarang? Timer dimatikan, soal tersisa dihitung salah, dan hasil langsung ditampilkan.')){endEarly()}else if(totalExpired())endTotal()};$('#answerForm').onsubmit=e=>{e.preventDefault();autoCheckAnswer();if(!revealed){let hint=$('#autoHint');if(hint)hint.textContent='Belum cocok — periksa ejaan atau lewati soal.'}};$('#skipAnswer').onclick=()=>{if(!revealed)reveal(false)};let answerField=$('#typedAnswer');answerField.addEventListener('input',autoCheckAnswer);answerField.addEventListener('compositionend',autoCheckAnswer);answerField.addEventListener('focus',()=>{clearTimeout(window.__kanjiPinTimer);window.__kanjiPinTimer=setTimeout(()=>{pinQuizTop();if(window.innerWidth<=750){let top=document.querySelector('#quiz .quiz-card');if(top)window.scrollTo({top:top.getBoundingClientRect().top+window.scrollY-8,behavior:'auto'})}},320)});try{answerField.focus({preventScroll:true})}catch(_){answerField.focus()}$('#clock').textContent=remaining?`◷ ${remaining} detik`:'◷ Tanpa batas waktu';if(totalDeadline!==null)updateTotalClock();$('#typedAnswer').focus();if(deadline!==null)interval=setInterval(()=>{remaining=Math.max(0,Math.ceil((deadline-performance.now())/1000));$('#clock').textContent=`◷ ${remaining} detik`;if(performance.now()>=deadline)reveal(true)},100)}
function reveal(timeout){if(revealed||finishing)return;if(totalExpired()){endTotal();return}timeout=timeout||(deadline!==null && performance.now()>=deadline);revealed=true;stopQuestion();let q=queue[idx],typed=$('#typedAnswer').value.trim();let valid=q.reading.split(/[、,／/]/).map(normalize);let ok=!timeout&&(valid.includes(normalize(typed))||answerMatches(typed,q.reading));answers.push({q,ok,timeout,typed});let qCard=document.querySelector('#quiz .quiz-card');if(qCard){qCard.classList.remove('card-correct','card-wrong');void qCard.offsetWidth;qCard.classList.add(ok?'card-correct':'card-wrong')}if(window.playAnswerSound)window.playAnswerSound(ok);let field=$('#typedAnswer'),tools=$('.answer-tools');if(field){field.readOnly=true;field.classList.add(ok?'auto-right':'auto-miss')}if(tools)tools.innerHTML=`<span id="autoHint">${ok?'Terdeteksi benar otomatis ✨':'Jawaban dibuka'}</span>`;$('#answerForm')?.classList.add('answered');if(activeMode!=='total')$('#clock').textContent=timeout?'Waktu habis':ok?'Jawaban benar':'Belum tepat';let box=document.createElement('div');box.className='answer '+(ok?'answer-correct':'answer-wrong');box.setAttribute('role','status');let badge=document.createElement('div');badge.className='feedback-icon';badge.textContent=ok?'✓':'×';badge.setAttribute('aria-hidden','true');let strong=document.createElement('strong');strong.textContent=q.reading;let p=document.createElement('p');p.textContent=q.meaning;let info=document.createElement('div');info.className='answer-feedback';info.textContent=timeout?'Waktu habis — belum tepat':ok?'Benar! Hebat ✨':'Belum tepat — coba lagi di sesi berikutnya';let typedLine=document.createElement('p');typedLine.className='your-answer';typedLine.textContent=!ok&&!timeout?'Jawabanmu: '+typed:'';box.append(badge,info,strong,p,typedLine);if(ok){let sparkles=document.createElement('div');sparkles.className='celebration';sparkles.setAttribute('aria-hidden','true');for(let i=0;i<12;i++){let piece=document.createElement('i');piece.style.setProperty('--i',i);sparkles.append(piece)}box.append(sparkles)}$('#answer').append(box);let nav=document.createElement('div');nav.className='next-actions';let nextBtn=document.createElement('button');nextBtn.type='button';nextBtn.className='primary';nextBtn.id='next';nextBtn.innerHTML=`${idx+1===queue.length?'Lihat hasil':'Soal berikutnya'} <span>→</span>`;nav.append(nextBtn);$('#answer').append(nav);$('#next').onclick=()=>goNext();try{$('#next').focus({preventScroll:true})}catch(_){$('#next').focus()}if(ok){let note=document.createElement('p');note.className='auto-next';note.textContent=idx+1===queue.length?'Menyiapkan hasil…':'Lanjut otomatis ke soal berikutnya…';box.append(note);nextTimer=setTimeout(()=>{if(revealed&&!finishing&&$('#next'))goNext()},900)}}
function fmtDuration(ms){let sec=Math.max(0,Math.round(ms/1000));let m=Math.floor(sec/60),s=sec%60;return m?m+' menit '+String(s).padStart(2,'0')+' detik':s+' detik'}
function fmtClock(d){return d.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit',second:'2-digit'})}
function sessionSettingsLabel(){let mode=activeMode==='question'?'Per soal '+$('#timer').value+' detik':'Waktu total '+$('#totalTimer').value+' detik';let cats=selectedCategories.size?[...selectedCategories].map(c=>categoryLabels[c]).join(', '):'Kanji hari terpilih';return mode+' · '+cats}
function sessionInfoBlock(){let start=new Date(sessionStart||Date.now());let end=new Date(sessionEnd||Date.now());let ms=Math.max(0,(sessionEnd||Date.now())-(sessionStart||Date.now()));let daysLabel=[...selected].sort((x,y)=>x-y).join(', ');return `<div class="session-info"><div class="session-info-title">Informasi sesi</div><div class="session-info-grid"><div><span>Mulai</span><b>${fmtClock(start)}</b></div><div><span>Selesai</span><b>${fmtClock(end)}</b></div><div><span>Waktu ditempuh</span><b>${fmtDuration(ms)}</b></div><div><span>Jumlah soal</span><b>${sessionLimit||answers.length}</b></div><div><span>Pengaturan waktu</span><b>${activeMode==='question'?'Per soal '+$('#timer').value+' detik':'Total '+$('#totalTimer').value+' detik'}</b></div><div><span>Materi</span><b>${selectedCategories.size?[...selectedCategories].map(c=>categoryLabels[c]).join(', '):'Day '+daysLabel}</b></div></div></div>`}
async function finish(){if(finishing)return;finishing=true;stop(true);sessionEnd=sessionEnd||Date.now();let sMeta={mood:kanjiMood,started_at:new Date(sessionStart||sessionEnd).toISOString(),duration_s:Math.max(0,Math.round((sessionEnd-(sessionStart||sessionEnd))/1000)),timer_mode:activeMode||'none',timer_val:activeMode==='question'?(+$('#timer').value||0):activeMode==='total'?(+$('#totalTimer').value||0):0,categories:[...selectedCategories],ended_by_total:!!endedByTotal};let report=await recordSession(answers,sMeta);let good=report.correct;if(window.KanjiTrack)KanjiTrack('quiz_end',{total:answers.length,correct:good,endedByTotal:!!endedByTotal});$('#results').innerHTML=`<button class="back" id="resultBack">← Kembali ke pengaturan</button><div class="card quiz-card"><div class="eyebrow" style="justify-content:center">✦ &nbsp; SESI SELESAI</div><h2 style="font: 32px Georgia,serif; font-weight:400">${endedByTotal?"Waktu sesi habis":endedEarly?"Sesi diakhiri":"Kerja bagus!"}</h2><p class="quiz-prompt">${endedByTotal||endedEarly?"Soal yang belum dijawab dihitung salah.":['Setiap latihan adalah langkah maju.','Sedikit demi sedikit, kamu terus berkembang.','Bagus! Satu sesi lagi untuk perjalananmu.','Terus melangkah, satu kanji demi satu kanji.'][Math.floor(Math.random()*4)]}</p><div class="result-number">${good} / ${answers.length}</div>${(window.comboMax&&window.comboMax()>=3)?`<div class="combo-res-pill">🔥 Rekor Combo: <b>${window.comboMax()}×</b></div>`:''}<p class="quiz-prompt">jawaban benar · ${answers.length-good} perlu diulang</p><div class="session-summary" id="sessionSummary"></div>${sessionInfoBlock()}<div class="review-list" id="review"></div><div class="result-actions"><button class="primary" id="again">Latihan lagi ↗</button><button class="secondary" id="kShare" type="button">📤 Bagikan hasil</button><button class="secondary" id="home">Ubah pengaturan</button></div><div class="ad-slot hidden" data-ad-slot="result"></div></div>`;let summary=$('#sessionSummary');let rows=Object.entries(report.perDay).sort((a,b)=>+a[0]-+b[0]).map(([day,v])=>{let m=dayMastery(+day);return `<div class="session-day"><b>Day ${day}</b><span>${v.correct}/${v.total} benar · mastery ${m.percent}%</span></div>`}).join('');summary.innerHTML=`<div class="session-stat-grid"><div><b>${Math.round(good/answers.length*100)}%</b><small>AKURASI SESI</small></div><div><b>${answers.filter(x=>x.timeout).length}</b><small>WAKTU HABIS</small></div><div><b>${Object.keys(report.perDay).length}</b><small>HARI DILATIH</small></div></div><div class="session-breakdown"><h3>Hasil per materi</h3>${rows}<p>Mastery dihitung dari jawaban terakhir untuk setiap kata di seluruh sesi selesai.</p>${report.saved?'':'<p class="save-warning">Statistik belum tersinkron. Buka menu akun untuk mencoba lagi.</p>'}</div>`;let list=$('#review');if(answers.some(x=>!x.ok)){let title=document.createElement('h3');title.textContent='Kata untuk diulang';list.append(title)}answers.filter(x=>!x.ok).forEach(({q,timeout,typed,unanswered})=>{let row=document.createElement('div');row.className='review-row';let info=document.createElement('div');info.className='review-row-info';let a=document.createElement('b');a.textContent=q.kanji+' · '+q.reading;let b=document.createElement('span');b.textContent=q.meaning+(unanswered?(timeout?' · belum dijawab (waktu habis)':' · belum dijawab'):timeout?' · waktu habis':typed?' · jawaban: '+typed:'');info.append(a,b);let rep=document.createElement('button');rep.type='button';rep.className='report-btn';rep.title='Laporkan kesalahan soal ini';rep.textContent='⚑';rep.onclick=()=>{if(window.openQuestionReport)openQuestionReport({mode:'kanji',day:q.day,question:q.kanji+(q.meaning?' ('+q.meaning+')':''),expected:q.reading,userAnswer:typed||''})};row.append(info,rep);list.append(row)});$('#resultBack').onclick=$('#home').onclick=()=>{show('kanji');if(typeof activateNav==='function')activateNav('kanji')};$('#again').onclick=()=>$('#start').click();if($('#kShare'))$('#kShare').onclick=()=>{let acc=answers.length?Math.round(good/answers.length*100):0;let dList=Object.keys(report.perDay).sort((a,b)=>+a-+b);let mTxt=dList.length===1?'Day '+String(dList[0]).padStart(2,'0'):dList.length+' Hari';let durS=sMeta.duration_s||0;let dTxt=durS<60?durS+' dtk':Math.floor(durS/60)+'m '+(durS%60)+'d';let cMax=window.comboMax?window.comboMax():0;if(window.openShareCard)openShareCard({badge:'LATIHAN KANJI',title:acc>=90?'Luar Biasa!':acc>=70?'Kerja Bagus!':'Terus Semangat!',hero:acc+'%',heroSub:good+' / '+answers.length+' jawaban benar',stats:[{label:'MATERI',value:mTxt},{label:cMax>=2?'MAX COMBO':'MOOD',value:cMax>=2?('🔥 '+cMax+'×'):(kanjiMood==='casual'?'Santai':'Serius')},{label:'DURASI',value:dTxt}],note:'Sedikit demi sedikit, satu kanji demi satu kanji.',filename:'zuttokanji-kanji-'+acc+'.png'})};if(window.mountAllAdSlots)window.mountAllAdSlots();show('results');if(window.animateResultScore)window.animateResultScore(document.querySelector('#results'),good,answers.length)}renderDays();
