// Modul Toko Koin & Kosmetik ZuttoKanji (lazy-loaded).
let shopState=null,shopCat='turtle',shopBusy=false;
const shopEl=document.querySelector('#shop');
const shopEsc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SHOP_PREVIEW_ITEMS=[
  {id:'turtle_classic',category:'turtle',name:'Kura-kura Matcha',description:'Tampilan klasik hijau alami ZuttoKanji.',price:0,icon:'🐢'},
  {id:'turtle_sakura',category:'turtle',name:'Kura-kura Sakura',description:'Cangkang merah muda lembut musim semi.',price:300,icon:'🌸'},
  {id:'turtle_ocean',category:'turtle',name:'Kura-kura Ombak',description:'Cangkang biru laut ala Ukiyo-e.',price:450,icon:'🌊'},
  {id:'turtle_ninja',category:'turtle',name:'Kura-kura Ninja',description:'Cangkang gelap dengan aksen merah berani.',price:600,icon:'🥷'},
  {id:'turtle_gold',category:'turtle',name:'Kura-kura Emas',description:'Cangkang keemasan untuk pejuang N4 sejati.',price:750,icon:'👑'},
  {id:'frame_none',category:'frame',name:'Polos',description:'Gaya bersih tanpa bingkai profil.',price:0,icon:'○'},
  {id:'frame_sakura',category:'frame',name:'Bingkai Sakura',description:'Bingkai merah muda dengan lencana bunga.',price:400,icon:'🌸'},
  {id:'frame_jade',category:'frame',name:'Bingkai Giok',description:'Bingkai hijau zamrud elegan.',price:500,icon:'🎋'},
  {id:'frame_gold',category:'frame',name:'Bingkai Shogun',description:'Bingkai emas berkilau penuh wibawa.',price:900,icon:'⚔️'},
  {id:'theme_default',category:'theme',name:'Matcha Asli',description:'Palet hijau tenang bawaan ZuttoKanji.',price:0,icon:'🍃'},
  {id:'theme_sakura',category:'theme',name:'Sakura Lembut',description:'Aksen merah muda sakura yang hangat.',price:500,icon:'🌸'},
  {id:'theme_indigo',category:'theme',name:'Aizome Indigo',description:'Aksen biru nila tradisional Jepang.',price:600,icon:'🌊'},
  {id:'theme_amber',category:'theme',name:'Senja Kyoto',description:'Aksen hangat cokelat keemasan sore hari.',price:500,icon:'🌅'},
  {id:'streak_freeze',category:'boost',name:'Streak Freeze',description:'Melindungi streak belajarmu selama 1 hari jika lupa latihan. Maksimal simpan 3.',price:200,icon:'🧊'}
];
function shopWibToday(){return new Date(Date.now()+7*3600000).toISOString().slice(0,10)}
function shopLocalMissions(){
  let today=shopWibToday(),done=new Set();
  try{
    let raw=JSON.parse(localStorage.getItem('kanji_missions_'+today)||'[]');
    if(Array.isArray(raw))raw.forEach(x=>done.add(x));
  }catch(_){}
  // Auto-deteksi latihan selesai hari ini (WIB) dari stats.history
  try{
    if(typeof stats!=='undefined'&&Array.isArray(stats.history)){
      let hasToday=stats.history.some(h=>h&&h.date&&new Date(Date.parse(h.date)+7*3600000).toISOString().slice(0,10)===today);
      if(hasToday)done.add('practice_1');
    }
  }catch(_){}
  return done;
}

async function openShop(){
  if(window.pvpActive){if(window.showToast)showToast('Selesaikan atau tinggalkan pertandingan terlebih dahulu.','warn');return}
  if(!document.querySelector('#quiz').classList.contains('hidden')){if(!confirm('Akhiri sesi latihan kanji? Progres sesi tidak akan disimpan.'))return;stop()}
  if(window.vocabActive){if(!confirm('Akhiri sesi kosakata? Progres sesi ini tidak disimpan.'))return;if(typeof vStop==='function')vStop()}
  if(window.bunpouActive){if(!confirm('Akhiri sesi bunpou? Progres sesi ini tidak disimpan.'))return;if(typeof bStop==='function')bStop()}
  show('shop');
  let ms=document.getElementById('mobileMoreSheet'),mb=document.getElementById('mobileMoreBackdrop'),mbtn=document.getElementById('mobileMore');
  if(ms)ms.classList.add('hidden');if(mb)mb.classList.add('hidden');if(mbtn)mbtn.setAttribute('aria-expanded','false');
  if(typeof activateNav==='function')activateNav('shop');
  renderShopLoading();
  await loadShopState();
}

function renderShopLoading(){
  if(!shopEl)return;
  shopEl.innerHTML=`<button class="back" id="shopBack" type="button">← Kembali ke beranda</button>
    <div class="eyebrow"><span></span> TOKO KOIN &amp; KOSMETIK <i>✦</i></div>
    <h1>Apresiasi usahamu,<br><em>kumpulkan koin belajar.</em></h1>
    <div class="card"><p class="hint" style="margin:0">Memuat katalog Toko Koin…</p></div>`;
  document.querySelector('#shopBack').onclick=()=>{show('setup');if(typeof activateNav==='function')activateNav('home')};
}

async function loadShopState(){
  if(!window.cloudUser||!client){
    shopState={guest:true,coins:0,total_earned:0,checked_in_today:false,equipped:{turtle:'turtle_classic',frame:'frame_none',theme:'theme_default'},owned:[],items:SHOP_PREVIEW_ITEMS,recent:[]};
    renderShop();
    return;
  }
  try{
    let {data,error}=await client.rpc('kanji_shop_state');
    if(error)throw error;
    shopState=data;
    try{localStorage.setItem('kanji_freeze_cache',JSON.stringify({freezes:Number(data.streak_freezes||0),days:Array.isArray(data.frozen_days)?data.frozen_days:[]}))}catch(_){}
    if(window.applyShopCosmetics&&data.equipped)window.applyShopCosmetics(data.equipped);
    if(window.paintCoinBadge)window.paintCoinBadge(data.coins);
    renderShop();
  }catch(e){
    if(shopEl)shopEl.innerHTML=`<button class="back" id="shopBack" type="button">← Kembali ke beranda</button><div class="card"><p class="pvp-error">Gagal memuat Toko Koin: ${shopEsc(e.message)}</p></div>`;
    let b=document.querySelector('#shopBack');if(b)b.onclick=()=>{show('setup');if(typeof activateNav==='function')activateNav('home')};
  }
}

function renderShop(){
  if(!shopEl||!shopState)return;
  let s=shopState,owned=new Set(s.owned||[]),eq=s.equipped||{};
  let freezes=Number(s.streak_freezes||0);
  let claimedMissions=new Set(Array.isArray(s.claimed_missions)?s.claimed_missions:[]);
  let doneMissions=shopLocalMissions();
  let missions=[
    {id:'practice_1',ico:'🎯',title:'Selesaikan 1 latihan hari ini',desc:'Kanji, Kotoba, atau Bunpou',goLabel:'Mulai latihan →',go:()=>window.openKanjiSetup&&window.openKanjiSetup()},
    {id:'choukai_1',ico:'♫',title:'Tonton 1 episode Choukai',desc:'Tandai selesai di menu Listening',goLabel:'Buka Listening →',go:()=>{show('listening');if(typeof activateNav==='function')activateNav('listening');if(window.renderListeningHub)window.renderListeningHub()}},
    {id:'pvp_1',ico:'⚔',title:'Main 1 pertandingan PvP',desc:'Cari lawan otomatis atau tanding grup',goLabel:'Buka PvP →',go:()=>window.openPvp&&window.openPvp()}
  ];
  let cats=[
    {id:'turtle',label:'🐢 Kura-kura',desc:'Skin kura-kura di Beranda & perjalanan N4'},
    {id:'frame',label:'🖼️ Bingkai',desc:'Bingkai lencana akun & profil'},
    {id:'theme',label:'🎨 Tema',desc:'Nuansa aksen warna seluruh aplikasi'},
    {id:'boost',label:'🧊 Pelindung',desc:`Pelindung streak belajar · Dimiliki: ${freezes}/3`}
  ];
  let curCat=cats.find(c=>c.id===shopCat)||cats[0];
  let list=(s.items||[]).filter(x=>x.category===curCat.id);
  let cardsHtml=list.map(it=>{
    if(it.id==='streak_freeze'){
      let full=freezes>=3;
      let canAfford=!s.guest&&!full&&s.coins>=it.price;
      let act=s.guest
        ?`<button type="button" class="shop-btn" data-login="1">🪙 ${it.price}</button>`
        :full
          ?`<button type="button" class="shop-btn is-equipped" disabled>Penuh (3/3)</button>`
          :`<button type="button" class="shop-btn is-buy ${canAfford?'':'is-locked'}" data-buy="${shopEsc(it.id)}" ${canAfford?'':'disabled'}>🪙 ${it.price}</button>`;
      return `<div class="shop-item ${freezes>0?'equipped':''}"><div class="shop-item-ico sw-freeze">${it.icon}</div><div class="shop-item-body"><b>${shopEsc(it.name)} <small style="font-weight:700;color:#2e6e35">(${freezes}/3)</small></b><small>${shopEsc(it.description)}</small></div>${act}</div>`;
    }
    let isOwned=it.price===0||owned.has(it.id);
    let isEquipped=eq[it.category]===it.id;
    let canAfford=!s.guest&&s.coins>=it.price;
    let actionHtml=isEquipped
      ?`<button type="button" class="shop-btn is-equipped" disabled>✓ Dipakai</button>`
      :isOwned
        ?`<button type="button" class="shop-btn is-owned" data-equip="${shopEsc(it.id)}">Pakai</button>`
        :s.guest
          ?`<button type="button" class="shop-btn" data-login="1">🪙 ${it.price}</button>`
          :`<button type="button" class="shop-btn is-buy ${canAfford?'':'is-locked'}" data-buy="${shopEsc(it.id)}" ${canAfford?'':'disabled'}>🪙 ${it.price}</button>`;
    return `<div class="shop-item ${isEquipped?'equipped':''}"><div class="shop-item-ico sw-${shopEsc(it.id)}">${it.icon}</div><div class="shop-item-body"><b>${shopEsc(it.name)}</b><small>${shopEsc(it.description)}</small></div>${actionHtml}</div>`;
  }).join('');

  let missionsHtml=missions.map(m=>{
    let isClaimed=claimedMissions.has(m.id);
    let isDone=isClaimed||doneMissions.has(m.id);
    let btnHtml=s.guest
      ?`<button type="button" class="shop-btn" data-login="1">Masuk</button>`
      :isClaimed
        ?`<button type="button" class="shop-btn is-equipped" disabled>✅ +15 🪙</button>`
        :isDone
          ?`<button type="button" class="shop-btn is-buy" data-mission="${m.id}">Klaim +15 🪙</button>`
          :`<button type="button" class="text-btn" data-mgo="${m.id}">${m.goLabel}</button>`;
    return `<div class="mission-row ${isClaimed?'is-claimed':isDone?'is-ready':''}"><span class="mission-ico">${m.ico}</span><div class="mission-copy"><b>${m.title}</b><small>${m.desc}</small></div>${btnHtml}</div>`;
  }).join('');

  let recentHtml=(s.recent&&s.recent.length)
    ?s.recent.map(r=>`<div class="history-row"><div><b>${shopEsc(r.reason)}</b><small>${new Date(r.created_at).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short'})}</small></div><div class="history-score"><b style="color:${r.amount>=0?'#2e6e35':'#b5463c'}">${r.amount>=0?'+':''}${r.amount} 🪙</b></div></div>`).join('')
    :'<p class="hint" style="margin:6px 0 0">Belum ada riwayat koin. Selesaikan latihan atau klaim absen harian!</p>';

  shopEl.innerHTML=`
    <button class="back" id="shopBack" type="button">← Kembali ke beranda</button>
    <div class="eyebrow"><span></span> TOKO KOIN &amp; KOSMETIK <i>✦</i></div>
    <h1>Apresiasi usahamu,<br><em>kumpulkan koin belajar.</em></h1>
    <p class="subtitle">Dapatkan koin gratis setiap selesai latihan (+10 s/d +30), menang PvP (+25), dan absen harian (+10).</p>
    <div class="shop-hero">
      <div class="shop-balance">
        <span class="shop-coin-big">🪙</span>
        <div>
          <small>SALDO KOINMU</small>
          <strong>${s.coins.toLocaleString('id-ID')} <small style="font-size:13px;font-weight:600;opacity:.85">koin</small></strong>
          <span class="shop-earned">Total terkumpul: ${s.total_earned.toLocaleString('id-ID')} koin</span>
        </div>
      </div>
      <div class="shop-hero-act">
        ${s.guest
          ?'<button type="button" class="primary" id="shopLoginBtn">Masuk untuk mulai ↗</button>'
          :s.checked_in_today
            ?'<button type="button" class="shop-checkin done" disabled>✅ Sudah klaim hari ini</button>'
            :'<button type="button" class="primary shop-checkin" id="shopCheckin">🎁 Klaim +10 koin harian</button>'}
      </div>
    </div>
    <section class="card shop-missions">
      <div class="shop-missions-head">
        <div><div class="eyebrow muted">MISI HARIAN · RESET 00.00 WIB</div><h2 style="margin:4px 0 0;font-size:1.12rem">Bonus koin harian <span>✦</span></h2></div>
        <span class="shop-freeze-pill" title="Pelindung streak tersimpan">🧊 ${freezes}/3 Freeze</span>
      </div>
      <div class="mission-list">${missionsHtml}</div>
    </section>
    <section class="card shop-catalog">
      <div class="shop-tabs" role="tablist">
        ${cats.map(c=>`<button type="button" class="shop-tab ${c.id===shopCat?'active':''}" data-cat="${c.id}" role="tab" aria-selected="${c.id===shopCat}">${c.label}</button>`).join('')}
      </div>
      <p class="hint" style="margin:8px 0 14px">${curCat.desc}</p>
      <div class="shop-grid">${cardsHtml}</div>
    </section>
    ${!s.guest?`<details class="mastery-details" style="margin-top:14px"><summary class="mastery-summary"><div class="section-heading"><div><div class="eyebrow muted">MUTASI KOIN</div><h2 style="margin:4px 0 0;font-size:20px">Riwayat koin terakhir</h2></div><span class="mastery-toggle" aria-hidden="true"><span class="m-open">Lihat ▾</span><span class="m-close">Tutup ▴</span></span></div></summary><div class="card mastery-card">${recentHtml}</div></details>`:''}
  `;
  document.querySelector('#shopBack').onclick=()=>{show('setup');if(typeof activateNav==='function')activateNav('home')};
  let lg=document.querySelector('#shopLoginBtn');if(lg)lg.onclick=()=>document.querySelector('#accountOpen').click();
  let ck=document.querySelector('#shopCheckin');
  if(ck)ck.onclick=async()=>{
    if(shopBusy)return;shopBusy=true;ck.disabled=true;
    try{
      let {data,error}=await client.rpc('kanji_shop_claim_reward',{p_kind:'daily_checkin',p_ref:'daily',p_score:0});
      if(error)throw error;
      if(data.awarded>0&&window.showToast)showToast('🪙 +'+data.awarded+' koin absen harian!','good');
      await loadShopState();
    }catch(e){if(window.showToast)showToast(e.message,'bad');ck.disabled=false}
    finally{shopBusy=false}
  };
  shopEl.querySelectorAll('.shop-tab').forEach(b=>b.onclick=()=>{shopCat=b.dataset.cat;renderShop()});
  shopEl.querySelectorAll('[data-login]').forEach(b=>b.onclick=()=>document.querySelector('#accountOpen').click());
  shopEl.querySelectorAll('[data-mgo]').forEach(b=>b.onclick=()=>{let m=missions.find(x=>x.id===b.dataset.mgo);if(m&&m.go)m.go()});
  shopEl.querySelectorAll('[data-mission]').forEach(b=>b.onclick=async()=>{
    if(shopBusy)return;shopBusy=true;b.disabled=true;
    try{
      let {data,error}=await client.rpc('kanji_shop_claim_reward',{p_kind:'mission',p_ref:b.dataset.mission,p_score:0});
      if(error)throw error;
      if(data.awarded>0&&window.showToast)showToast('🪙 +'+data.awarded+' koin! '+(data.reason||'Misi selesai'),'good');
      await loadShopState();
    }catch(e){if(window.showToast)showToast(e.message,'bad');b.disabled=false}
    finally{shopBusy=false}
  });
  shopEl.querySelectorAll('[data-buy]').forEach(b=>b.onclick=async()=>{
    if(shopBusy)return;shopBusy=true;b.disabled=true;
    try{
      let {data,error}=await client.rpc('kanji_shop_buy',{p_item_id:b.dataset.buy});
      if(error)throw error;
      shopState=data;
      if(window.applyShopCosmetics&&data.equipped)window.applyShopCosmetics(data.equipped);
      if(window.paintCoinBadge)window.paintCoinBadge(data.coins);
      if(window.showToast)showToast('🎉 Item berhasil dibeli & langsung dipakai!','good');
      renderShop();
    }catch(e){if(window.showToast)showToast(e.message,'bad');b.disabled=false}
    finally{shopBusy=false}
  });
  shopEl.querySelectorAll('[data-equip]').forEach(b=>b.onclick=async()=>{
    if(shopBusy)return;shopBusy=true;b.disabled=true;
    try{
      let {data,error}=await client.rpc('kanji_shop_equip',{p_item_id:b.dataset.equip});
      if(error)throw error;
      shopState=data;
      if(window.applyShopCosmetics&&data.equipped)window.applyShopCosmetics(data.equipped);
      if(window.showToast)showToast('✨ Kosmetik diterapkan!','good');
      renderShop();
    }catch(e){if(window.showToast)showToast(e.message,'bad');b.disabled=false}
    finally{shopBusy=false}
  });
}
window.openShop=openShop;
window.__ready_shop_js=true;
