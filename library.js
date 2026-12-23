// Kelompok bentuk adalah perbandingan visual terkurasi, bukan daftar lengkap atau klasifikasi etimologi.
const SIMILAR_GROUPS=[
 ['土 dan 士','土士','Perhatikan panjang garis mendatar: 土 lebih panjang di bawah, 士 lebih panjang di atas.'],
 ['未 dan 末','未末','Pada 未 garis tengah lebih panjang; pada 末 garis atas lebih panjang.'],
 ['日 dan 目','日目','日 memiliki satu garis di dalam kotak; 目 memiliki dua.'],
 ['人 dan 入','人入','Perhatikan arah dan titik pertemuan dua goresannya.'],
 ['大 dan 太','大太','太 memiliki satu titik tambahan di bawah.'],
 ['大 dan 犬','大犬','犬 memiliki satu titik tambahan di kanan atas.'],
 ['天 dan 夫','天夫','Pada 夫 garis vertikal melewati garis atas; pada 天 tidak.'],
 ['牛 dan 午','牛午','Pada 牛 garis vertikal melewati garis atas; pada 午 tidak.'],
 ['千 dan 干','千干','Perhatikan goresan teratas: 千 miring, 干 mendatar.'],
 ['王 dan 玉','王玉','玉 memiliki satu titik tambahan.'],
 ['木 dan 本','木本','本 memiliki garis pendek tambahan di bagian bawah.'],
 ['林 dan 森','林森','林 terdiri dari dua 木; 森 terdiri dari tiga.'],
 ['日 dan 白','日白','白 memiliki satu goresan pendek tambahan di atas.'],
 ['白 dan 百','白百','百 memiliki garis mendatar tambahan di atas 白.'],
 ['目 dan 自','目自','自 memiliki satu goresan pendek tambahan di atas 目.'],
 ['口 dan 日','口日','日 memiliki garis di tengah; 口 tidak.'],
 ['口 dan 回','口回','回 memiliki kotak di dalam kotak.'],
 ['山 dan 出','山出','出 memiliki tambahan bentuk 山 di bagian atas.'],
 ['田 dan 由','田由','Garis vertikal 由 menonjol ke atas, sedangkan 田 tidak.'],
 ['田 dan 申','田申','Garis vertikal 申 menonjol ke atas dan ke bawah.'],
 ['由 dan 甲','由甲','Garis vertikal 由 menonjol ke atas; pada 甲 menonjol ke bawah.'],
 ['工 dan 土','工土','Pada 土 garis tegak menonjol ke atas; pada 工 tidak.'],
 ['刀 dan 力','刀力','Perhatikan arah dan bentuk goresan di sebelah kiri.'],
 ['六 dan 文','六文','Perhatikan bentuk dan posisi goresan di bawah garis mendatar.'],
 ['方 dan 万','方万','方 memiliki titik dan garis mendatar tambahan di bagian atas.'],
 ['口 dan 囗','口囗','Keduanya berbentuk kotak; 囗 merupakan bentuk radikal pembatas yang lebih besar.'],
 ['雨 dan 雪','雨雪','雪 memiliki bagian tambahan di bawah 雨.'],
 ['止 dan 正','止正','正 memiliki garis mendatar tambahan di atas.'],
 ['人 dan 大','人大','大 memiliki garis mendatar tambahan.'],
 ['日 dan 田','日田','田 memiliki garis vertikal di dalam kotak; 日 tidak.'],
 ['十 dan 千','十千','千 memiliki goresan miring tambahan di atas 十.'],
 ['木 dan 林','木林','林 terdiri dari dua 木 yang berdampingan.']
];
const kanjiRe=/[\u3400-\u9fff\uf900-\ufaff]/u;
const charIndex=new Map();for(const item of DATA){for(const ch of new Set(Array.from(item.kanji).filter(c=>kanjiRe.test(c)))){if(!charIndex.has(ch))charIndex.set(ch,[]);charIndex.get(ch).push(item)}}
let libraryMode='all';const libDay=document.querySelector('#libraryDay'),libSearch=document.querySelector('#librarySearch');for(const d of days){let o=document.createElement('option');o.value=d;o.textContent='Day '+String(d).padStart(2,'0');libDay.append(o)}
function inScope(){let day=libDay.value,term=libSearch.value.trim().toLowerCase();return [...charIndex.entries()].filter(([ch,items])=>{let list=items.filter(x=>day==='all'||x.day===+day);return list.length&&(!term||ch.includes(term)||list.some(x=>(x.kanji+' '+x.reading+' '+x.meaning).toLowerCase().includes(term)))}).map(([ch])=>ch).sort((a,b)=>a.localeCompare(b,'ja'))}
function card(ch){let b=document.createElement('button');b.type='button';b.className='kanji-tile';b.textContent=ch;b.setAttribute('aria-label','Lihat contoh kanji '+ch);b.onclick=()=>detail(ch);return b}
function exampleCard(ch){let tile=document.createElement('button');tile.type='button';tile.className='kanji-example';tile.setAttribute('aria-label','Lihat contoh lain untuk kanji '+ch);let items=charIndex.get(ch).filter(x=>libDay.value==='all'||x.day===+libDay.value);let term=libSearch.value.trim().toLowerCase();let example=items.find(x=>term&&(x.kanji+' '+x.reading+' '+x.meaning).toLowerCase().includes(term))||items[0];let character=document.createElement('span');character.className='example-kanji';character.textContent=ch;let body=document.createElement('span');body.className='example-body';let word=document.createElement('b');word.textContent=example.kanji;let reading=document.createElement('span');reading.className='example-reading';reading.textContent=example.reading;let meaning=document.createElement('span');meaning.className='example-meaning';meaning.textContent=example.meaning;let day=document.createElement('small');day.textContent='DAY '+String(example.day).padStart(2,'0')+' · LIHAT CONTOH LAIN ↗';body.append(word,reading,meaning,day);tile.append(character,body);tile.onclick=()=>detail(ch);return tile}
function group(title,desc,chars,examples=false){let section=document.createElement('section');section.className='kanji-group';let head=document.createElement('div');head.className='group-header';let h=document.createElement('h3');h.textContent=title;let p=document.createElement('span');p.textContent=desc;head.append(h,p);let tiles=document.createElement('div');tiles.className=examples?'kanji-example-grid':'kanji-grid';chars.forEach(c=>tiles.append(examples?exampleCard(c):card(c)));section.append(head,tiles);return section}
function renderLibrary(){let chars=inScope(),target=document.querySelector('#libraryGroups');target.replaceChildren();document.querySelector('#libraryCount').textContent=`${chars.length} karakter unik · klik untuk melihat contoh kosakata`;document.querySelectorAll('.library-tabs button').forEach(b=>{let active=b.dataset.mode===libraryMode;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',active)});let hint=document.querySelector('#libraryHint');if(!chars.length){hint.textContent='Tidak ada kanji yang cocok dengan pencarian atau filter ini.';return}if(libraryMode==='all'){hint.textContent='Setiap karakter ditampilkan satu kali, meskipun muncul di beberapa kosakata.';target.append(group('Semua kanji',chars.length+' karakter',chars));return}if(libraryMode==='radical'){hint.textContent='Dikelompokkan menurut bushu utama versi Unicode (Unihan). Bentuk bushu dalam kanji dapat berbeda dari simbol yang ditampilkan.';let groups=new Map();for(let c of chars){let r=RADICALS[c],key=r?r.number:999;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(c)}for(let [num,list] of [...groups].sort((a,b)=>a[0]-b[0])){let radical=RADICALS[list[0]];target.append(group(radical?'Bushu '+radical.symbol:'Bushu belum tersedia',radical?'No. '+num+' · '+list.length+' kanji':list.length+' kanji',list))}return}hint.textContent='Bandingkan bentuk dan contoh kosakatanya. Klik kartu untuk melihat contoh lain. Ini adalah kelompok visual terkurasi, bukan klasifikasi bushu; kanji lainnya tetap bisa dijelajahi di bawah.';let included=new Set(),count=0;for(let [label,raw,note] of SIMILAR_GROUPS){let list=Array.from(raw).filter(c=>chars.includes(c));if(list.length<2)continue;list.forEach(c=>included.add(c));let g=group(label,list.length+' kanji',list,true);let tip=document.createElement('p');tip.className='comparison-tip';tip.textContent=note;g.querySelector('.group-header').after(tip);target.append(g);count++}let rest=chars.filter(c=>!included.has(c));if(rest.length)target.append(group('Kanji lainnya',rest.length+' kanji',rest));if(!count&&!rest.length)hint.textContent='Tidak ada kelompok yang cocok.'}
function detail(ch){let items=charIndex.get(ch);let selectedDay=libDay.value;if(selectedDay!=='all')items=items.filter(x=>x.day===+selectedDay);document.querySelector('#detailChar').textContent=ch;let r=RADICALS[ch];document.querySelector('#detailRadical').textContent=r?`Bushu utama: ${r.symbol} · No. ${r.number}`:'Bushu utama belum tersedia';let dest=document.querySelector('#detailWords');dest.replaceChildren();for(let x of items){let row=document.createElement('div');row.className='detail-row';let left=document.createElement('div');let word=document.createElement('b');word.textContent=x.kanji;let reading=document.createElement('span');reading.textContent=x.reading;left.append(word,reading);let right=document.createElement('div');right.className='detail-meaning';right.textContent=x.meaning;let day=document.createElement('small');day.textContent='Day '+String(x.day).padStart(2,'0');right.append(day);row.append(left,right);dest.append(row)}document.querySelector('#kanjiDialog').showModal()}
document.querySelector('#detailClose').onclick=()=>document.querySelector('#kanjiDialog').close();document.querySelector('#libraryBack').onclick=()=>{show('setup');activateNav('home')};function activateNav(mode){const crumbNames={home:'BERANDA',kanji:'LATIHAN KANJI',vocab:'KOSAKATA',bunpou:'BUNPOU',library:'PUSTAKA KANJI',study:'GRUP BELAJAR',pvp:'ADU KANJI',listening:'LISTENING',leaderboard:'PERINGKAT'};let cr=document.getElementById('crumbPage');if(cr&&crumbNames[mode])cr.textContent=crumbNames[mode];for(const [id,key] of [['navHome','home'],['navKanji','kanji'],['navVocab','vocab'],['navBunpou','bunpou'],['navLibrary','library'],['navStudy','study'],['navPvp','pvp'],['navLeaderboard','leaderboard'],['navListening','listening']]){let el=document.getElementById(id);if(el)el.classList.toggle('active',mode===key)}for(const [id,key] of [['mobileHome','home'],['mobileKanji','kanji'],['mobileVocab','vocab'],['mobileBunpou','bunpou'],['mobileLibrary','library'],['mobileStudy','study'],['mobilePvp','pvp'],['mobileLeaderboard','leaderboard'],['mobileListening','listening']]){let button=document.getElementById(id);if(button){button.classList.toggle('active',mode===key);if(mode===key)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current')}}let rBtn=document.getElementById('mobileRenshuu');if(rBtn)rBtn.classList.toggle('active',['kanji','vocab','bunpou'].includes(mode));let moreBtn=document.getElementById('mobileMore');if(moreBtn)moreBtn.classList.toggle('active',['library','study','listening'].includes(mode))}
function openLibrary(){renderLibrary();show('library');activateNav('library')}
function requestLibrary(){if(window.pvpActive){alert('Selesaikan atau tinggalkan pertandingan terlebih dahulu.');return}if(!document.querySelector('#quiz').classList.contains('hidden')){if(!confirm('Akhiri sesi ini? Progres sesi tidak akan disimpan.'))return;stop()}openLibrary()}document.querySelector('#navLibrary').onclick=requestLibrary;document.querySelector('#mobileLibrary').onclick=requestLibrary;document.querySelector('#navHome').onclick=()=>{if(window.pvpActive){alert('Selesaikan atau tinggalkan pertandingan terlebih dahulu.');return}if(!document.querySelector('#quiz').classList.contains('hidden')&&!confirm('Akhiri sesi ini? Progres sesi tidak akan disimpan.'))return;stop();show('setup');activateNav('home')};document.querySelectorAll('.library-tabs button').forEach(b=>b.onclick=()=>{libraryMode=b.dataset.mode;renderLibrary()});libSearch.addEventListener('input',renderLibrary);libDay.addEventListener('change',renderLibrary);

// Listening membuka tautan ke TikTok, tidak mengunduh atau menanam video.
function openListening(){
  if(window.pvpActive){alert('Selesaikan atau tinggalkan pertandingan terlebih dahulu.');return}
  if(!document.querySelector('#quiz').classList.contains('hidden')){if(!confirm('Akhiri sesi ini? Progres sesi tidak akan disimpan.'))return;stop()}
  const learn=document.querySelector('#learn');
  if(learn&&!learn.classList.contains('hidden')){
    const finished=!!learn.querySelector('#learnCard.is-done');
    if(!finished&&!confirm('Tinggalkan sesi belajar? Progres sesi ini tidak akan disimpan.'))return;
    if(typeof window.learnExit==='function')window.learnExit();
  }
  show('listening');activateNav('listening');
}
document.querySelector('#navListening').onclick=openListening;
document.querySelector('#mobileListening').onclick=openListening;
document.querySelector('#listeningBack').onclick=()=>{show('setup');activateNav('home')};
