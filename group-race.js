// Lapisan visual mode tanding grup: balapan kura-kura lucu dengan kamera mengikuti pemain.
let raceTurtles=new Map(),raceDots=new Map(),raceMemo={rank:null,leader:null,scores:{}},raceCam={x:0,follow:true},raceGeo={built:false,warmed:false,viewW:0,worldW:2600,scale:1,pad:34,maxPts:100};
const raceMedal=['','🥇','🥈','🥉'];
const raceCheers=['Ayo ayo! 🐢','Semangat aku!','Pelan-pelan asal sampai~','Maju terus!','Salad di depan mata 🥬','Wuuush… versi kura-kura','Aku pasti bisa!','Dikit lagi nyampe!','Kura-kura gesit!'];
const racePass=['Duluan ya~ 😝','Permisi lewat~','Maaf nyalip!','Kura-kuraku gesit nih','Ikutin aku yuk~'];
function raceReset(){raceTurtles=new Map();raceDots=new Map();raceMemo={rank:null,leader:null,scores:{}};raceCam={x:0,follow:true};raceGeo={built:false,warmed:false,viewW:0,worldW:2600,scale:1,pad:34,maxPts:100}}
function raceHue(name){let h=0;for(const c of String(name))h=(h*31+c.charCodeAt(0))%360;return h}
function raceShell(){return '<section class="card race-card turtle-card" aria-label="Balapan kura-kura">'+
'<div class="race-toast-wrap" id="raceToast"></div>'+
'<div class="race-head"><div class="race-status" id="raceStatus">Menyiapkan padang rumput…</div><div class="race-round" id="raceRound"></div></div>'+
'<div class="turtle-view" id="turtleView">'+
'<div class="turtle-sky"><i class="sun"></i><i class="cloud c1"></i><i class="cloud c2"></i><i class="cloud c3"></i></div>'+
'<div class="turtle-world" id="turtleWorld"><div class="turtle-ground"></div><div class="turtle-deco" id="turtleDeco"></div><div class="turtle-start">START 🏁</div><div class="turtle-finish"><span>🥬</span><b>FINIS</b><i></i></div></div>'+
'<div class="turtle-hud"><span class="turtle-dist" id="turtleDist"></span><button class="turtle-follow" id="turtleFollow" type="button">📷 Kura-kuraku</button></div>'+
'</div>'+
'<div class="turtle-mini" id="turtleMini" title="Peta lintasan — ketuk untuk melihat sekitar"><i class="mini-flag">🥬</i><div class="mini-view" id="miniView"></div></div>'+
'<p class="turtle-hint">Kura-kuramu melangkah tiap jawaban benar. Kamera mengikuti kura-kuramu — ketuk peta untuk mengintip lawan.</p>'+
'</section>'}
function turtleSvg(){return '<svg viewBox="0 0 128 88" aria-hidden="true">'+
'<g class="t-tail"><path d="M31 61q-10 1-12 9 8 2 13-4z"/></g>'+
'<g class="t-legs t-legs-far"><rect x="50" y="60" width="10" height="16" rx="5"/><rect x="84" y="60" width="10" height="16" rx="5"/></g>'+
'<ellipse class="t-belly" cx="66" cy="59" rx="38" ry="9"/>'+
'<path class="t-shell" d="M28 59q-4-31 38-35t38 35z"/>'+
'<g class="t-scutes" fill="none" stroke-linecap="round"><path d="M44 51q9-11 22-11t22 11"/><path d="M39 59q5-9 11-12M93 59q-5-9-11-12"/><path d="M66 40v-9"/></g>'+
'<g class="t-legs t-legs-near"><rect x="41" y="62" width="11" height="17" rx="5.5"/><rect x="79" y="62" width="11" height="17" rx="5.5"/></g>'+
'<g class="t-head"><path class="t-neck" d="M95 51q15-3 17-14"/><circle class="t-face" cx="112" cy="36" r="12"/><circle class="t-eye" cx="116" cy="33" r="3.7"/><circle class="t-pupil" cx="117.3" cy="33" r="1.8"/><path class="t-smile" d="M109 42q4.5 3.6 9 .4"/><circle class="t-blush" cx="105.5" cy="41" r="2.6"/></g>'+
'</svg>'}
function raceToast(text,type){let box=document.querySelector('#raceToast');if(!box)return;let t=document.createElement('div');t.className='race-toast '+(type||'');t.textContent=text;box.replaceChildren(t);setTimeout(()=>t.remove(),3400)}
function raceCheer(t,list){let c=t&&t.querySelector('.t-cheer');if(!c)return;c.textContent=list[raceHue(list.length+Date.now()+t.dataset.name)%list.length];c.classList.remove('show');void c.offsetWidth;c.classList.add('show');clearTimeout(c._t);c._t=setTimeout(()=>c.classList.remove('show'),2500)}
function raceDeco(world){
  let box=world.querySelector('#turtleDeco');if(!box)return;box.innerHTML='';
  const items=['🌱','🌼','🌷','🍄','🪨','🌿','🌻','☘️'];
  let w=raceGeo.worldW,x=96,i=0;
  while(x<w-170){
    let s=document.createElement('span');s.className='deco';s.textContent=items[raceHue('item'+i)%items.length];
    s.style.left=x+'px';s.style.bottom=(4+raceHue('btm'+i)%18)+'px';s.style.fontSize=(11+raceHue('sz'+i)%9)+'px';s.style.opacity=(.7+raceHue('op'+i)%28/100).toFixed(2);
    box.append(s);
    if(i%6===3){let b=document.createElement('span');b.className='deco fly';b.textContent='🦋';b.style.left=(x+26)+'px';b.style.bottom=(64+raceHue('fly'+i)%50)+'px';box.append(b)}
    x+=92+raceHue('gap'+i)%64;i++;
  }
}
function raceUpdate(d){
  let view=document.querySelector('#turtleView'),world=document.querySelector('#turtleWorld');if(!view||!world)return;
  let players=d.members.filter(m=>m.role==='player'&&!m.forfeited),n=players.length,total=d.total||1;
  if(!n)return;
  let leader=Math.max(0,...players.map(p=>p.score||0));
  let me=players.find(p=>p.me);
  let focus=me||players.find(p=>p.rank===1&&p.score>0)||players.find(p=>p.rank===1)||players[0];
  // geometri lintasan (stabil selama total soal sama)
  let viewW=view.clientWidth||880;
  let maxPts=Math.max(total*100,100);
  if(!raceGeo.built||Math.abs(viewW-raceGeo.viewW)>60||maxPts!==raceGeo.maxPts){
    raceGeo.built=true;raceGeo.viewW=viewW;raceGeo.maxPts=maxPts;
    raceGeo.worldW=Math.max(viewW+1900,2500);
    raceGeo.pad=34;
    raceGeo.scale=(raceGeo.worldW-raceGeo.pad-150)/maxPts;
    world.style.width=raceGeo.worldW+'px';
    raceDeco(world);
    let fin=world.querySelector('.turtle-finish');if(fin)fin.style.left=(raceGeo.worldW-104)+'px';
  }
  const X=s=>raceGeo.pad+Math.max(0,s)*raceGeo.scale;
  view.classList.toggle('is-waiting',d.status==='waiting');
  view.classList.toggle('is-done',d.status==='finished');
  // kura-kura pemain
  let seen=new Set(),prev=raceMemo.scores||{},myPrev=me?(prev[me.name]??(me.score||0)):0;
  players.forEach(p=>{
    seen.add(p.name);
    let t=raceTurtles.get(p.name);
    if(!t){
      t=document.createElement('div');
      let h=raceHue(p.name),depth=h%3;
      t.className='turtle depth'+depth;t.dataset.name=p.name;
      t.style.setProperty('--h',h);t.style.setProperty('--blink',((h%43)/10).toFixed(1)+'s');
      t.innerHTML='<div class="t-tag"><b></b><span class="t-score">0</span></div><div class="t-crown">👑</div><div class="t-body">'+turtleSvg()+'<span class="t-cheer"></span><span class="t-hearts"></span></div><i class="t-shadow"></i>';
      t.style.left=X(p.score||0)+'px';
      t.dataset.score=String(p.score||0);
      world.append(t);raceTurtles.set(p.name,t);
    }
    let score=p.score||0,old=+t.dataset.score;
    t.style.left=X(score)+'px';
    t.style.zIndex=String(22-depthVal(t)+(p.me?10:0));
    t.classList.toggle('me',!!p.me);
    t.classList.toggle('crowned',p.rank===1&&leader>0);
    t.classList.toggle('ready',d.status==='waiting');
    let tag=t.querySelector('.t-tag b');if(tag.textContent!==(p.me?'Kamu':p.name))tag.textContent=p.me?'Kamu':p.name;
    let sc=t.querySelector('.t-score');
    if(sc.textContent!==String(score)){
      if(score>old){sc.classList.remove('bump');void sc.offsetWidth;sc.classList.add('bump')}
      sc.textContent=score;
    }
    if(score>old&&d.status!=='waiting'){
      t.classList.add('walking');clearTimeout(t._w);t._w=setTimeout(()=>t.classList.remove('walking'),2900);
      t.classList.remove('happy');void t.offsetWidth;t.classList.add('happy');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('happy'),950);
      let pop=document.createElement('span');pop.className='race-pop';pop.textContent='+'+(score-old);
      t.querySelector('.t-body').append(pop);setTimeout(()=>pop.remove(),1700);
      if(p.me){
        raceCheer(t,raceCheers);
        let hh=t.querySelector('.t-hearts');if(hh){hh.innerHTML='<i>💛</i><i>⭐</i><i>💚</i>';setTimeout(()=>{if(hh.isConnected)hh.innerHTML=''},1900)}
      }else if(me&&old<myPrev&&score>=me.score){
        raceCheer(t,racePass);
      }
    }
    t.dataset.score=String(score);
    // dot di peta lintasan
    let mini=document.querySelector('#turtleMini');
    if(mini){
      let dot=raceDots.get(p.name);
      if(!dot){dot=document.createElement('b');dot.className='mini-dot';dot.style.setProperty('--h',raceHue(p.name));mini.append(dot);raceDots.set(p.name,dot)}
      dot.classList.toggle('me',!!p.me);
      dot.style.left=(X(score)/raceGeo.worldW*100).toFixed(2)+'%';
    }
  });
  for(const [k,el] of raceTurtles)if(!seen.has(k)){el.remove();raceTurtles.delete(k)}
  for(const [k,el] of raceDots)if(!seen.has(k)){el.remove();raceDots.delete(k)}
  // kamera: tengah pada kura-kura sendiri (atau pemimpin bagi penonton)
  let camX;
  if(raceCam.follow){
    camX=Math.max(0,Math.min(X(focus.score||0)+40-viewW/2,raceGeo.worldW-viewW));
  }else camX=raceCam.x;
  raceCam.x=camX;
  if(!raceGeo.warmed){world.style.transition='none';requestAnimationFrame(()=>requestAnimationFrame(()=>{world.style.transition=''}));raceGeo.warmed=true}
  world.style.transform='translateX('+(-camX)+'px)';
  view.style.setProperty('--cam',camX.toFixed(1));
  let win=document.querySelector('#miniView');
  if(win){win.style.left=(camX/raceGeo.worldW*100).toFixed(2)+'%';win.style.width=(Math.min(1,viewW/raceGeo.worldW)*100).toFixed(2)+'%'}
  let btn=document.querySelector('#turtleFollow');
  if(btn){btn.classList.toggle('away',!raceCam.follow);btn.textContent=raceCam.follow?(me?'📷 Mengikuti kura-kuramu':'📷 Mengikuti pemimpin'):'📷 Kembali ke kura-kuraku'}
  if(!view._wired){
    view._wired=true;
    let mini=document.querySelector('#turtleMini');
    if(mini)mini.addEventListener('pointerdown',e=>{
      if(!raceGeo.built)return;
      let r=mini.getBoundingClientRect(),vw=view.clientWidth||880;
      let ratio=r.width?(e.clientX-r.left)/r.width:.5;
      raceCam.follow=false;
      raceCam.x=Math.max(0,Math.min(ratio*raceGeo.worldW-vw/2,raceGeo.worldW-vw));
      world.style.transition='transform .55s ease';world.style.transform='translateX('+(-raceCam.x)+'px)';
      view.style.setProperty('--cam',raceCam.x.toFixed(1));
      let w2=document.querySelector('#miniView');if(w2){w2.style.left=(raceCam.x/raceGeo.worldW*100)+'%';w2.style.width=(Math.min(1,vw/raceGeo.worldW)*100)+'%'}
      let b=document.querySelector('#turtleFollow');if(b)b.classList.add('away');
      setTimeout(()=>{world.style.transition=''},650);
    });
    if(btn)btn.onclick=()=>{raceCam.follow=true};
    window.addEventListener('resize',()=>{if(document.querySelector('#turtleView'))raceGeo.built=false});
  }
  // chip jarak di dalam view
  let dist=document.querySelector('#turtleDist'),dtxt='';
  if(d.status==='playing'||d.status==='finished'){
    if(!me)dtxt=leader>0?'👀 Mengikuti kura-kura pemimpin':'👀 Menunggu pertandingan mulai';
    else if(leader===0)dtxt='🥬 Semua kura-kura masih di garis start';
    else if(me.rank===1)dtxt=players.filter(p=>p.rank===1).length>1?'🤝 Berdampingan di posisi terdepan':'👑 Kura-kuramu paling depan!';
    else dtxt='🐢 Pemimpin '+(leader-(me.score||0))+' poin di depan →';
  }
  if(dist&&dist.textContent!==dtxt)dist.textContent=dtxt;
  // chip status & ronde
  let status=document.querySelector('#raceStatus'),round=document.querySelector('#raceRound'),text='',cls='race-status';
  if(round)round.textContent=d.status==='finished'?'BALAPAN SELESAI':d.status==='playing'?`SOAL ${Math.min(d.round+1,total)} / ${total}`:`${total} SOAL · ${n} PEMAIN`;
  let toast='',toastType='';
  if(d.status==='waiting'){text=`🐢 ${n} kura-kura siap di garis start`;cls+=' wait'}
  else if(d.status==='finished'){
    text=me?`🏆 Finis di peringkat #${me.rank} · ${me.score} poin`:'🏁 Balapan selesai';cls+=me&&me.rank<=3?' lead':' chase'}
  else if(!me){let top=players.filter(p=>p.rank===1);text=leader>0?`👀 Terdepan: ${top.slice(0,2).map(p=>p.name).join(', ')}${top.length>2?' +'+(top.length-2):''} · ${leader} poin`:'👀 Belum ada yang melangkah';cls+=' chase'}
  else if(leader===0){text='🥬 Jawab benar supaya kura-kuramu mulai jalan!';cls+=' wait'}
  else{
    let tied=players.filter(p=>p.rank===me.rank).length>1;
    if(me.rank===1){
      let second=players.filter(p=>p.score<me.score).map(p=>p.score);
      let gap=second.length?me.score-Math.max(...second):0;
      text=tied?`🤝 Berdampingan di depan dengan ${players.filter(p=>p.rank===1).length-1} kura-kura lain`:`👑 Kura-kuramu memimpin!${gap?' Unggul '+gap+' poin':''}`;cls+=' lead'}
    else{
      let higher=players.filter(p=>p.score>me.score).map(p=>p.score);
      let need=Math.min(...higher)-me.score;
      text=`🐢 Posisi #${me.rank} dari ${n} · pemimpin ${leader-me.score} poin di depan${need!==leader-me.score?' · +'+need+' untuk menyalip':''}`;cls+=' chase'}
    if(raceMemo.rank!==null&&d.status==='playing'){
      if(me.rank<raceMemo.rank){toast=me.rank===1?'👑 Kura-kuramu merebut posisi terdepan!':`💨 Naik ke posisi #${me.rank}!`;toastType='up'}
      else if(me.rank>raceMemo.rank){toast=`🐢💦 Disalip! Sekarang posisi #${me.rank}`;toastType='down'}
    }
    raceMemo.rank=me.rank;
  }
  if(status){status.className=cls;if(status.textContent!==text)status.textContent=text}
  if(toast)raceToast(toast,toastType);
  else if(!me&&d.status==='playing'){let top=players.find(p=>p.rank===1);if(top&&leader>0&&raceMemo.leader!==null&&raceMemo.leader!==top.name)raceToast(`👑 Kura-kura ${top.name} mengambil alih pimpinan`,'up')}
  let lt=players.find(p=>p.rank===1);raceMemo.leader=lt&&leader>0?lt.name:raceMemo.leader;
  raceMemo.scores={};players.forEach(p=>{raceMemo.scores[p.name]=p.score||0});
}
function depthVal(t){return t.classList.contains('depth0')?0:t.classList.contains('depth1')?1:2}
function racePodium(d){
  let pl=d.members.filter(m=>m.role==='player'&&!m.forfeited);
  let cols=[2,1,3].map(r=>({r,ms:pl.filter(m=>m.rank===r)})).filter(c=>c.ms.length);
  return `<div class="podium">${cols.map(c=>`<div class="pod pod-${c.r}"><div class="pod-names">${c.ms.slice(0,4).map(m=>`<span class="${m.me?'me':''}">🐢 ${escapeText(m.name)}${m.me?' (kamu)':''}</span>`).join('')}${c.ms.length>4?`<span>+${c.ms.length-4} lainnya</span>`:''}</div><b>${c.ms[0].score}<small> poin</small></b><div class="pod-block"><span>${raceMedal[c.r]}</span>#${c.r}</div></div>`).join('')}</div>`;
}
function raceConfetti(){
  let card=document.querySelector('.race-card');if(!card||card.querySelector('.confetti'))return;
  let box=document.createElement('div');box.className='confetti';
  const colors=['#f2c94c','#e07a5f','#81b29a','#7aa6d6','#c9a0dc','#fff'];
  for(let i=0;i<46;i++){let p=document.createElement('i');p.style.cssText=`left:${Math.random()*100}%;background:${colors[i%colors.length]};animation-delay:${(Math.random()*1.4).toFixed(2)}s;animation-duration:${(2.4+Math.random()*2).toFixed(2)}s;transform:rotate(${Math.floor(Math.random()*360)}deg)`;box.append(p)}
  card.append(box);setTimeout(()=>box.remove(),6500);
}
