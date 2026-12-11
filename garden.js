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
const themeButton=document.querySelector('#themeToggle');
function setTheme(dark){document.documentElement.dataset.theme=dark?'dark':'light';themeButton.setAttribute('aria-pressed',String(dark));themeButton.setAttribute('aria-label',dark?'Aktifkan tema terang':'Aktifkan tema gelap');themeButton.innerHTML=dark?'☀ <span>Terang</span>':'☾ <span>Gelap</span>';try{localStorage.setItem('kanji_theme',dark?'dark':'light')}catch(e){}}
let initialTheme='light';try{initialTheme=localStorage.getItem('kanji_theme')||'light'}catch(e){}setTheme(initialTheme==='dark');themeButton.onclick=()=>setTheme(document.documentElement.dataset.theme!=='dark');
(document.querySelector('#quickStart')||{set onclick(v){}}).onclick=()=>{const count=selectedPool().length;if(!count){alert('Pilih setidaknya satu hari atau kategori terlebih dahulu.');return}const start=document.querySelector('#start');if(!start||start.disabled)return;let limit=$('#limit');if(!limit)return;limit.value=Math.min(5,count);start.click()};

const motionButton=document.querySelector('#motionToggle');
function setMotion(reduce){document.documentElement.classList.toggle('reduce-motion',reduce);motionButton.setAttribute('aria-pressed',String(reduce));motionButton.setAttribute('aria-label',reduce?'Aktifkan animasi':'Kurangi animasi');motionButton.innerHTML=reduce?'✧ <span>Gerak mati</span>':'✧ <span>Animasi</span>';try{localStorage.setItem('kanji_reduce_motion',String(reduce))}catch(e){}}
let motion=false;try{motion=localStorage.getItem('kanji_reduce_motion')==='true'}catch(e){}setMotion(motion);motionButton.onclick=()=>setMotion(!document.documentElement.classList.contains('reduce-motion'));

document.querySelector('#heroStart').onclick=()=>{let target=document.querySelector('.days-card');target.scrollIntoView({behavior:document.documentElement.classList.contains('reduce-motion')?'auto':'smooth',block:'start'});target.querySelector('button[data-day]:not(:disabled)')?.focus({preventScroll:true})};
document.querySelector('#mobileHome').onclick=()=>document.querySelector('#navHome').click();

// Toggle mode ringan: mematikan seluruh animasi dan kura-kura.
(function(){
  let saved=localStorage.getItem('kanji_no_anim')==='1';
  let apply=on=>{document.body.classList.toggle('no-anim',on);let b=document.getElementById('animToggle');if(b){b.setAttribute('aria-pressed',on?'true':'false');b.classList.toggle('active',on)}try{localStorage.setItem('kanji_no_anim',on?'1':'0')}catch(e){}};
  apply(saved);
  document.addEventListener('click',e=>{let b=e.target.closest('#animToggle');if(!b)return;let on=localStorage.getItem('kanji_no_anim')!=='1';apply(on);let view=document.querySelector('#turtleView');if(view)view.style.display=(on?'none':'');});
})();
