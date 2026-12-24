// Modul Spot Promo & Iklan ZuttoKanji (CLS-safe, non-intrusif, siap AdSense / Promo Fitur).
// Mode tersedia:
// - 'sponsor' : tampilkan kartu promo fitur internal (saat ini: Fitur Listening / Choukai).
// - 'adsense' : injeksi Google AdSense otomatis (isi publisherId & slots di bawah).
// - 'off'     : sembunyikan seluruh spot.
(function(){
  window.ZUTTO_ADS={
    mode: 'sponsor',
    hideForStaffInAdsense: true,
    publisherId: '', // contoh: 'ca-pub-1234567890123456'
    slots: {
      home: '',      // ID slot AdSense untuk Beranda
      result: '',    // ID slot AdSense untuk Layar Hasil
      library: ''    // ID slot AdSense untuk Pustaka Kanji
    },
    sponsor: {
      badge: '🎧 FITUR LISTENING · CHOUKAI',
      title: 'Sudah coba latihan Listening hari ini?',
      desc: 'Latih pendengaranmu dengan kumpulan soal choukai JFT & JLPT N5 dari Zutto Nihongo.',
      cta: 'Buka Listening ↗',
      action: 'listening'
    }
  };

  let staffHidden=false,adsenseLoaded=false;

  function ensureAdsenseScript(pubId){
    if(adsenseLoaded||!pubId)return;
    adsenseLoaded=true;
    const s=document.createElement('script');
    s.async=true;
    s.crossOrigin='anonymous';
    s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+encodeURIComponent(pubId);
    document.head.appendChild(s);
  }

  function triggerListening(){
    let btn=document.getElementById('navListening')||document.getElementById('mobileListening');
    if(btn){btn.click();return}
    if(typeof show==='function')show('listening');
    if(typeof activateNav==='function')activateNav('listening');
  }

  function renderAdSlot(el,key){
    if(!el)return;
    const cfg=window.ZUTTO_ADS||{};
    if(cfg.mode==='off'||(cfg.mode==='adsense'&&cfg.hideForStaffInAdsense&&staffHidden)){
      el.classList.add('hidden');
      el.innerHTML='';
      return;
    }
    el.classList.remove('hidden');
    if(cfg.mode==='sponsor'&&cfg.sponsor){
      const sp=cfg.sponsor;
      if(sp.action==='listening'){
        el.innerHTML=`<button type="button" class="ad-box is-sponsor ad-listening-btn" aria-label="Buka fitur Listening">
          <div class="ad-sp-ico" aria-hidden="true">♫</div>
          <div class="ad-sp-copy"><span class="ad-tag">${sp.badge||'FITUR'}</span><b>${sp.title}</b><small>${sp.desc}</small></div>
          <span class="ad-sp-cta">${sp.cta||'Buka ↗'}</span>
        </button>`;
        let b=el.querySelector('.ad-listening-btn');
        if(b)b.onclick=triggerListening;
      }else{
        el.innerHTML=`<a class="ad-box is-sponsor" href="${sp.url||'#'}" target="_blank" rel="noopener noreferrer">
          <div class="ad-sp-copy"><span class="ad-tag">${sp.badge||'SPONSOR'}</span><b>${sp.title}</b><small>${sp.desc}</small></div>
          <span class="ad-sp-cta">${sp.cta||'Lihat ↗'}</span>
        </a>`;
      }
      return;
    }
    if(cfg.mode==='adsense'&&cfg.publisherId&&cfg.slots&&cfg.slots[key]){
      ensureAdsenseScript(cfg.publisherId);
      el.innerHTML=`<div class="ad-box is-adsense" role="complementary" aria-label="Iklan">
        <span class="ad-tag">IKLAN</span>
        <ins class="adsbygoogle" style="display:block;width:100%;min-height:90px" data-ad-client="${cfg.publisherId}" data-ad-slot="${cfg.slots[key]}" data-ad-format="auto" data-full-width-responsive="true"></ins>
      </div>`;
      try{(window.adsbygoogle=window.adsbygoogle||[]).push({})}catch(e){}
      return;
    }
    el.classList.add('hidden');
  }

  function mountAllAdSlots(){
    document.querySelectorAll('[data-ad-slot]').forEach(el=>renderAdSlot(el,el.dataset.adSlot));
  }

  function setAdStaffStatus(isStaff){
    staffHidden=!!isStaff;
    if(window.ZUTTO_ADS&&window.ZUTTO_ADS.mode==='adsense')mountAllAdSlots();
  }

  window.renderAdSlot=renderAdSlot;
  window.mountAllAdSlots=mountAllAdSlots;
  window.setAdStaffStatus=setAdStaffStatus;

  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mountAllAdSlots);
  else mountAllAdSlots();
})();
