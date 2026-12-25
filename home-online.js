let homeBoardSequence=0;const boardRows=document.querySelector('#homeBoardRows'),myRank=document.querySelector('#homeMyRank'),homeTrophies=document.querySelector('#homeTrophies');
let _hp=document.querySelector('#homePvp');if(_hp)_hp.onclick=()=>openPvp();let _hb=document.querySelector('#homeBoardLink');if(_hb)_hb.onclick=()=>openLeaderboard();
function homeEsc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function homeRow(r){return `<div class="home-board-row"><span class="home-rank rank-${Number(r.rank)}">${Number(r.rank)}</span><span class="home-board-name"><button type="button" class="board-user-btn" data-puser="${homeEsc(r.username)}">${homeEsc(r.username)}</button>${r.is_me?'<small> KAMU</small>':''}</span><b>${Number(r.score).toFixed(2)} <small>poin</small></b></div>`}
function homeBadgeDate(date){return new Date(date+'T00:00:00Z').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})}
function homeBadgeShortDate(date){return new Date(date+'T00:00:00Z').toLocaleDateString('id-ID',{day:'numeric',month:'short',timeZone:'UTC'})}
function renderHomeTrophies(list){
  if(!homeTrophies)return;
  if(!window.cloudUser){homeTrophies.innerHTML='';return}
  if(!Array.isArray(list)||!list.length){
    homeTrophies.innerHTML='<div class="home-trophy-empty"><span>🏆</span><p>Raih <b>3 besar harian</b> sebelum 00.00 WIB untuk mengoleksi trofi pertamamu.</p></div>';
    return;
  }
  let g=list.filter(b=>Number(b.rank)===1).length;
  let s=list.filter(b=>Number(b.rank)===2).length;
  let br=list.filter(b=>Number(b.rank)===3).length;
  let counts=[g?`<span class="ht-count gold">🥇 ×${g}</span>`:'',s?`<span class="ht-count silver">🥈 ×${s}</span>`:'',br?`<span class="ht-count bronze">🥉 ×${br}</span>`:''].filter(Boolean).join('');
  let recent=list.slice(0,3).map(b=>{
    let rk=Number(b.rank),ico=['','🥇','🥈','🥉'][rk]||'🏆';
    return `<span class="ht-chip rank-${rk}">${ico} ${homeEsc(homeBadgeShortDate(b.date))}</span>`;
  }).join('');
  homeTrophies.innerHTML=`<div class="home-trophy-head"><span class="eyebrow muted">KOLEKSI TROFIMU</span><div class="ht-counts">${counts}<button type="button" class="text-btn ht-share" id="homeShareTrophy">📤 Bagikan</button></div></div><div class="ht-chips">${recent}${list.length>3?`<button type="button" class="text-btn ht-more">+${list.length-3} lainnya</button>`:''}</div>`;
  let more=homeTrophies.querySelector('.ht-more');if(more)more.onclick=()=>openLeaderboard();
  let sh=homeTrophies.querySelector('#homeShareTrophy');
  if(sh)sh.onclick=()=>{
    if(window.openShareCard)openShareCard({
      badge:'KOLEKSI TROFI HARIAN',
      title:'Juara Papan Peringkat!',
      hero:list.length+' Trofi',
      heroSub:`🥇 ${g} Emas · 🥈 ${s} Perak · 🥉 ${br} Perunggu`,
      stats:[{label:'EMAS (#1)',value:String(g)},{label:'PERAK (#2)',value:String(s)},{label:'PERUNGGU (#3)',value:String(br)}],
      note:'Konsisten latihan setiap hari menuju N4!',
      filename:'zuttokanji-trofi.png',
      accent:'#8a5a00'
    });
  };
}
window.openPlayerProfile=async function(username){
  const dlg=document.querySelector('#profileDialog');
  const title=document.querySelector('#profileDialogName');
  const body=document.querySelector('#profileDialogBody');
  if(!dlg||!body)return;
  if(title)title.textContent=username||'Profil';
  body.innerHTML='<p class="hint">Memuat koleksi trofi…</p>';
  if(!dlg.open)dlg.showModal();
  if(!window.cloudUser||!client){body.innerHTML='<p class="hint">Masuk terlebih dahulu untuk melihat profil pemain.</p>';return}
  try{
    let {data,error}=await client.rpc('kanji_public_badges',{p_username:username});
    if(error)throw error;
    if(!data||!data.found){body.innerHTML='<p class="hint">Profil ini tidak tersedia atau disembunyikan dari publik.</p>';return}
    if(title&&data.username)title.textContent=data.username;
    let badges=Array.isArray(data.badges)?data.badges:[];
    if(!badges.length){
      body.innerHTML='<div class="home-trophy-empty"><span>🏆</span><p>Pemain ini belum memiliki trofi juara harian.</p></div>';
      return;
    }
    let summary=[
      data.gold?`<span class="ht-count gold">🥇 Emas ×${Number(data.gold)}</span>`:'',
      data.silver?`<span class="ht-count silver">🥈 Perak ×${Number(data.silver)}</span>`:'',
      data.bronze?`<span class="ht-count bronze">🥉 Perunggu ×${Number(data.bronze)}</span>`:''
    ].filter(Boolean).join('');
    let grid=badges.map(b=>{
      let rk=Number(b.rank),ico=['','🥇','🥈','🥉'][rk]||'🏆';
      let lbl=({1:'Peringkat 1',2:'Peringkat 2',3:'Peringkat 3'})[rk]||'Trofi';
      return `<span class="ht-chip rank-${rk}"><b>${ico} ${lbl}</b> · ${homeEsc(homeBadgeDate(b.date))}</span>`;
    }).join('');
    body.innerHTML=`<div class="ht-counts" style="margin-bottom:12px">${summary}</div><div class="ht-chips">${grid}</div><p class="hint" style="margin-top:12px">Total ${Number(data.total)} trofi diraih dari peringkat 3 besar harian (reset 00.00 WIB).</p>`;
  }catch(e){
    body.innerHTML=`<p class="pvp-error">Gagal memuat profil: ${homeEsc(e.message)}</p>`;
  }
};
let _pClose=document.querySelector('#profileDialogClose');
if(_pClose)_pClose.onclick=()=>document.querySelector('#profileDialog')?.close();
document.addEventListener('click',e=>{
  let btn=e.target.closest&&e.target.closest('[data-puser]');
  if(btn&&window.openPlayerProfile)window.openPlayerProfile(btn.dataset.puser);
});
function renderHomeAssignments(list){
  const box=document.querySelector('#homeAssignments');
  if(!box)return;
  if(!window.cloudUser||!Array.isArray(list)||!list.length){
    box.classList.add('hidden');
    box.innerHTML='';
    return;
  }
  box.classList.remove('hidden');
  let pending=list.filter(x=>x.mode!=='announcement'&&!x.completed).length;
  let badgeTxt=pending>0?`${pending} belum selesai`:'Semua selesai ✓';
  box.innerHTML=`<div class="home-asg-head"><div><div class="eyebrow muted">TUGAS &amp; PENGUMUMAN KELAS</div><h3>Dari gurumu <span>📌</span></h3></div><span class="home-asg-badge ${pending>0?'pending':'done'}">${badgeTxt}</span></div><div class="home-asg-list">${list.slice(0,5).map(it=>{
    let isAnn=it.mode==='announcement';
    let mLbl=it.mode==='kanji'?'Kanji':it.mode==='vocabulary'?'Kotoba':it.mode==='bunpou'?'Bunpou':'Info';
    let mCls=it.mode==='vocabulary'?'vocab':it.mode==='bunpou'?'bunpou':isAnn?'ann':'kanji';
    let statusHtml=isAnn?'':(it.completed
      ?`<span class="home-asg-state done">✅ Selesai${it.best_accuracy!=null?' · '+Number(it.best_accuracy)+'%':''}</span>`
      :'<span class="home-asg-state todo">⏳ Belum dikerjakan</span>');
    let dueHtml=it.due_date?`<small class="home-asg-due">Tenggat ${homeEsc(homeBadgeShortDate(it.due_date))}</small>`:'';
    let cta=!isAnn&&it.target_day
      ?`<button type="button" class="${it.completed?'secondary':'primary'} home-asg-go" data-asg-mode="${homeEsc(it.mode)}" data-asg-day="${Number(it.target_day)}">${it.completed?'Ulangi':'Kerjakan'} <span>↗</span></button>`
      :'';
    return `<div class="home-asg-row ${it.completed?'is-done':''}">
      <div class="home-asg-copy">
        <div class="home-asg-meta"><span class="mode-pill ${mCls}">${mLbl}</span><span class="home-asg-grp">${homeEsc(it.group_name)}</span>${statusHtml}</div>
        <strong>${homeEsc(it.title)}</strong>
        ${it.note?`<p>${homeEsc(it.note)}</p>`:''}
        ${dueHtml}
      </div>
      ${cta}
    </div>`;
  }).join('')}</div>`;
  box.querySelectorAll('.home-asg-go').forEach(btn=>btn.onclick=()=>{
    let m=btn.dataset.asgMode,d=Number(btn.dataset.asgDay)||1;
    if(m==='kanji'&&window.openKanjiSetup)window.openKanjiSetup(d);
    else if(m==='vocabulary'&&window.openVocabularyDay)window.openVocabularyDay(d);
    else if(m==='bunpou'&&window.openBunpouBab)window.openBunpouBab(d);
  });
}

async function refreshHomeBoard(){let sequence=++homeBoardSequence;if(!window.cloudUser){boardRows.innerHTML='<div class="home-board-empty">Masuk untuk melihat peringkat hari ini.</div>';myRank.textContent='Posisimu · Masuk terlebih dahulu';renderHomeTrophies([]);renderHomeAssignments([]);return}boardRows.innerHTML='<div class="home-board-empty">Memuat peringkat…</div>';myRank.textContent='';try{let [lbRes,bgRes,asgRes]=await Promise.all([client.rpc('kanji_leaderboard'),Promise.resolve(client.rpc('kanji_my_badges')).catch(()=>({data:[]})),Promise.resolve(client.rpc('kanji_my_assignments')).catch(()=>({data:[]}))]);if(lbRes.error)throw lbRes.error;if(sequence!==homeBoardSequence)return;let data=lbRes.data||[],top=data.filter(r=>r.rank<=3),me=data.find(r=>r.is_me);boardRows.innerHTML=top.length?top.map(homeRow).join(''):'<div class="home-board-empty">Belum ada hasil hari ini. Jadilah yang pertama!</div>';myRank.innerHTML=me?`<span>POSISIMU HARI INI</span><strong>#${Number(me.rank)}</strong><b>${Number(me.score).toFixed(2)} poin</b>`:'<span>POSISIMU</span><small>Belum masuk peringkat · aktifkan profil &amp; selesaikan latihan</small>';renderHomeTrophies(bgRes&&!bgRes.error?bgRes.data:[]);renderHomeAssignments(asgRes&&!asgRes.error?asgRes.data:[])}catch(e){if(sequence===homeBoardSequence){boardRows.textContent='Peringkat belum bisa dimuat.';myRank.textContent='Coba buka leaderboard untuk memperbarui.'}}}
window.addEventListener('kanji:board-refresh',refreshHomeBoard);refreshHomeBoard();

// PWA Install prompt (Add to Home Screen)
(function(){
  let deferredPrompt=null;
  const sideBtn=document.getElementById('pwaInstallSide');
  const mobBtn=document.getElementById('mobilePwaInstall');
  function showInstallBtns(show){
    if(sideBtn)sideBtn.classList.toggle('hidden',!show);
    if(mobBtn)mobBtn.classList.toggle('hidden',!show);
  }
  window.addEventListener('beforeinstallprompt',e=>{
    e.preventDefault();
    deferredPrompt=e;
    showInstallBtns(true);
  });
  window.addEventListener('appinstalled',()=>{
    deferredPrompt=null;
    showInstallBtns(false);
    if(window.showToast)showToast('📲 ZuttoKanji berhasil dipasang di perangkatmu!','good');
  });
  async function triggerInstall(){
    if(!deferredPrompt){
      if(window.showToast)showToast('Di iPhone/Safari: ketuk tombol Share → "Add to Home Screen".','info');
      return;
    }
    deferredPrompt.prompt();
    try{await deferredPrompt.userChoice}catch(_){}
    deferredPrompt=null;
    showInstallBtns(false);
  }
  if(sideBtn)sideBtn.onclick=triggerInstall;
  if(mobBtn)mobBtn.onclick=triggerInstall;
  // Di iOS Safari yang belum standalone, tampilkan tombol bantuan pasang aplikasi.
  const isIos=/iphone|ipad|ipod/i.test(navigator.userAgent||'');
  const isStandalone=window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true;
  if(isIos&&!isStandalone)showInstallBtns(true);
})();
