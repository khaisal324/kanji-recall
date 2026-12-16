// Tampilan taman memakai statistik yang sudah ada; tidak membuat sistem streak baru.
function updateGarden(){
  const count=stats.history.filter(h=>h.mode!=='vocabulary').length;
  const step=count<1?0:count<5?1:count<15?2:3;
  const labels=['Langkah pertama','Tunas kecil','Mulai bertumbuh','Taman berkembang'];
  const messages=['Selesaikan sesi kanji pertamamu, dan mulai perjalananmu.','Langkah kecilmu sudah membuat taman ini bertumbuh.','Kebiasaan baik tumbuh dari latihan yang kamu selesaikan.','Perjalananmu terus tumbuh, satu kanji demi satu kanji.'];
  const next=count<5?5:count<15?15:count<30?30:count;
  document.querySelector('.garden-card').dataset.stage=String(step);
  document.querySelector('#gardenLevel').textContent=labels[step];
  document.querySelector('#gardenCount').textContent=`${count} sesi kanji selesai`;
  document.querySelector('#gardenMessage').textContent=messages[step];
  document.querySelector('#gardenBar').style.width=(next?Math.min(100,count/next*100):0)+'%';
}
updateGarden();
// X pada banner taman: hilang sampai besok (tanggal lokal), lalu muncul lagi.
function gardenClosedToday(){try{const v=Number(localStorage.getItem('kanji_garden_closed')||0);if(!v)return false;return new Date(v).toDateString()===new Date().toDateString()}catch(e){return false}}
function paintGarden(){const c=document.querySelector('.garden-card');if(c)c.classList.toggle('is-closed',gardenClosedToday());}
paintGarden();
const themeButton=document.querySelector('#themeToggle');
function setTheme(dark){document.documentElement.dataset.theme=dark?'dark':'light';themeButton.setAttribute('aria-pressed',String(dark));themeButton.setAttribute('aria-label',dark?'Aktifkan tema terang':'Aktifkan tema gelap');themeButton.innerHTML=dark?'☀ <span>Terang</span>':'☾ <span>Gelap</span>';try{localStorage.setItem('kanji_theme',dark?'dark':'light')}catch(e){}}
let initialTheme='light';try{initialTheme=localStorage.getItem('kanji_theme')||'light'}catch(e){}setTheme(initialTheme==='dark');themeButton.onclick=()=>setTheme(document.documentElement.dataset.theme!=='dark');
(document.querySelector('#quickStart')||{set onclick(v){}}).onclick=()=>{const count=selectedPool().length;if(!count){alert('Pilih setidaknya satu hari atau kategori terlebih dahulu.');return}const start=document.querySelector('#start');if(!start||start.disabled)return;let limit=$('#limit');if(!limit)return;limit.value=Math.min(5,count);start.click()};

// Satu tombol "Ringan" mengatur animasi sekaligus mode hemat.
const motionButton=document.querySelector('#animToggle');
const motionQuery=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
function lightState(){try{return localStorage.getItem('kanji_light')==='1'}catch(e){return false}}
function applyLight(on,persist=true){
  let active=on||motionQuery.matches;
  document.documentElement.classList.toggle('reduce-motion',on);
  document.body.classList.toggle('no-anim',active);
  if(motionButton){motionButton.setAttribute('aria-pressed',String(active));motionButton.classList.toggle('active',active);motionButton.setAttribute('aria-label',active?'Mode ringan aktif: animasi dan kura-kura dimatikan. Klik untuk menyalakan kembali.':'Aktifkan mode ringan: matikan animasi dan kura-kura.');motionButton.innerHTML=active?'⚡ <span>Ringan aktif</span>':'⚡ <span>Mode ringan</span>'}
  if(persist){try{localStorage.setItem('kanji_light',on?'1':'0');localStorage.setItem('kanji_reduce_motion',String(on));localStorage.setItem('kanji_no_anim',active?'1':'0')}catch(e){}}
  let view=document.querySelector('#turtleView');if(view)view.style.display=active?'none':'';
}
applyLight(lightState());
if(motionButton)motionButton.onclick=()=>applyLight(!lightState());
if(motionQuery.addEventListener)motionQuery.addEventListener('change',()=>applyLight(lightState(),false));

document.querySelector('#heroStart').onclick=()=>{let target=document.querySelector('.days-card');target.scrollIntoView({behavior:document.documentElement.classList.contains('reduce-motion')?'auto':'smooth',block:'start'});target.querySelector('button[data-day]:not(:disabled)')?.focus({preventScroll:true})};
document.querySelector('#mobileHome').onclick=()=>document.querySelector('#navHome').click();


