// Modul Laporan Kesalahan Soal ZuttoKanji (siswa lapor cepat + panel guru/admin).
(function(){
  const REASONS=[
    {id:'should_be_correct',label:'✓ Jawaban saya seharusnya benar'},
    {id:'wrong_meaning',label:'📖 Arti / terjemahan kurang tepat'},
    {id:'typo',label:'✏️ Typo / kesalahan ketik'},
    {id:'other',label:'💬 Lainnya'}
  ];
  const MODE_LABEL={kanji:'Kanji',vocabulary:'Kotoba',bunpou:'Bunpou',learn:'Mode Belajar'};
  const REASON_LABEL={should_be_correct:'Jawaban seharusnya benar',wrong_meaning:'Arti kurang tepat',typo:'Typo / salah ketik',other:'Lainnya'};
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  let dlg=null,curPayload=null,curReason='should_be_correct',sending=false;

  function ensureDialog(){
    if(dlg&&dlg.isConnected)return dlg;
    dlg=document.createElement('dialog');
    dlg.id='reportDialog';
    dlg.className='report-dialog';
    dlg.innerHTML=`
      <div class="dialog-head">
        <div>
          <div class="eyebrow muted">LAPORAN KESALAHAN SOAL</div>
          <h3 style="font:400 22px/1.2 'DM Serif Display',Georgia,serif;margin:4px 0 0;color:#2f4a32">Bantu perbaiki soal ini</h3>
        </div>
        <button type="button" class="close-button" id="repClose" aria-label="Tutup">×</button>
      </div>
      <div class="report-context" id="repContext"></div>
      <div class="report-label">Apa yang kurang tepat?</div>
      <div class="report-reasons" id="repReasons">
        ${REASONS.map((r,i)=>`<button type="button" class="report-chip ${i===0?'active':''}" data-reason="${r.id}">${r.label}</button>`).join('')}
      </div>
      <textarea id="repNote" class="report-note" rows="2" maxlength="500" placeholder="Catatan tambahan (opsional, misal: harusnya dibaca / artinya...)"></textarea>
      <div class="report-actions">
        <button type="button" class="primary" id="repSend">Kirim laporan</button>
        <button type="button" class="secondary" id="repCancel">Batal</button>
      </div>`;
    document.body.appendChild(dlg);
    dlg.querySelector('#repClose').onclick=()=>dlg.close();
    dlg.querySelector('#repCancel').onclick=()=>dlg.close();
    dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
    dlg.querySelectorAll('.report-chip').forEach(b=>b.onclick=()=>{
      curReason=b.dataset.reason;
      dlg.querySelectorAll('.report-chip').forEach(x=>x.classList.toggle('active',x===b));
    });
    dlg.querySelector('#repSend').onclick=submitReport;
    return dlg;
  }

  function openQuestionReport(info){
    if(!info||!info.question)return;
    curPayload={
      mode:info.mode||'kanji',
      day:info.day!=null&&!isNaN(Number(info.day))?Number(info.day):null,
      question:String(info.question||'').trim(),
      expected:String(info.expected||'').trim(),
      userAnswer:String(info.userAnswer||'').trim()
    };
    curReason=curPayload.userAnswer?'should_be_correct':'wrong_meaning';
    const d=ensureDialog();
    const unit=curPayload.mode==='bunpou'?'Bab':'Day';
    const dayStr=curPayload.day!=null?` · ${unit} ${curPayload.day}`:'';
    d.querySelector('#repContext').innerHTML=`
      <div class="rc-meta">${esc(MODE_LABEL[curPayload.mode]||curPayload.mode)}${esc(dayStr)}</div>
      <div class="rc-row"><span>Soal</span><b>${esc(curPayload.question)}</b></div>
      <div class="rc-row"><span>Kunci</span><b>${esc(curPayload.expected)}</b></div>
      ${curPayload.userAnswer?`<div class="rc-row"><span>Jawabanmu</span><b>${esc(curPayload.userAnswer)}</b></div>`:''}`;
    d.querySelectorAll('.report-chip').forEach(x=>x.classList.toggle('active',x.dataset.reason===curReason));
    const note=d.querySelector('#repNote');if(note)note.value='';
    const sendBtn=d.querySelector('#repSend');if(sendBtn){sendBtn.disabled=false;sendBtn.textContent='Kirim laporan'}
    if(typeof d.showModal==='function')d.showModal();else d.setAttribute('open','');
  }

  async function submitReport(){
    if(sending||!curPayload)return;
    if(typeof client==='undefined'||!client){
      if(window.showToast)showToast('Koneksi server belum siap. Coba lagi sebentar.','warn');
      return;
    }
    sending=true;
    const sendBtn=dlg.querySelector('#repSend');
    if(sendBtn){sendBtn.disabled=true;sendBtn.textContent='Mengirim…'}
    try{
      const note=(dlg.querySelector('#repNote')?.value||'').trim();
      const {data,error}=await client.rpc('kanji_report_question',{
        p_mode:curPayload.mode,
        p_day:curPayload.day,
        p_question:curPayload.question,
        p_expected:curPayload.expected,
        p_user_answer:curPayload.userAnswer,
        p_reason:curReason,
        p_note:note
      });
      if(error)throw error;
      dlg.close();
      if(window.showToast){
        if(data&&data.duplicate)showToast('⚑ Soal ini sudah dilaporkan dengan alasan yang sama dan sedang dalam antrean perbaikan.','good');
        else showToast('⚑ Laporan terkirim! Terima kasih sudah membantu memperbaiki soal.','good');
      }
    }catch(e){
      if(window.showToast)showToast('Gagal mengirim laporan: '+(e.message||e),'bad');
      if(sendBtn){sendBtn.disabled=false;sendBtn.textContent='Kirim laporan'}
    }finally{sending=false}
  }

  async function renderQuestionReportsTab(container,badgeEl){
    if(!container||typeof client==='undefined'||!client)return;
    let filter='open';
    async function load(){
      container.innerHTML='<p class="hint" style="margin:8px 0">Memuat daftar laporan soal…</p>';
      try{
        const {data,error}=await client.rpc('kanji_reports_list',{p_status:filter,p_limit:80});
        if(error)throw error;
        const openN=Number(data?.open_count||0);
        if(badgeEl){
          badgeEl.textContent=openN;
          badgeEl.classList.toggle('hidden',openN<=0);
        }
        const list=Array.isArray(data?.reports)?data.reports:[];
        const bar=`<div class="rep-admin-bar">
          <div class="rep-filters">
            <button type="button" class="board-day-chip ${filter==='open'?'active':''}" data-f="open">Baru (${openN})</button>
            <button type="button" class="board-day-chip ${filter==='resolved'?'active':''}" data-f="resolved">Selesai</button>
            <button type="button" class="board-day-chip ${filter==='all'?'active':''}" data-f="all">Semua (${Number(data?.total_count||0)})</button>
          </div>
          <button type="button" class="text-btn" id="repAdminRefresh">↻ Muat ulang</button>
        </div>`;
        if(!list.length){
          container.innerHTML=bar+'<p class="hint" style="margin:12px 0">Belum ada laporan soal pada filter ini. Mantap!</p>';
        }else{
          container.innerHTML=bar+'<div class="rep-admin-list">'+list.map(r=>{
            const unit=r.mode==='bunpou'?'Bab':'Day';
            const dayTxt=r.day_num!=null?` · ${unit} ${r.day_num}`:'';
            const tStr=new Date(r.created_at).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short'});
            const stCls=r.status==='resolved'?'is-ok':r.status==='dismissed'?'is-muted':'is-open';
            const stLbl=r.status==='resolved'?'Selesai':r.status==='dismissed'?'Diabaikan':'Baru';
            const cntBadge=Number(r.report_count)>1?`<span class="rep-status is-open">×${Number(r.report_count)} pelapor</span>`:'';
            return `<div class="rep-admin-item ${stCls}">
              <div class="rep-item-head">
                <span class="pvp-mode-pill m-${esc(r.mode==='learn'?'kanji':r.mode)}">${esc(MODE_LABEL[r.mode]||r.mode)}${esc(dayTxt)}</span>
                <span class="rep-status ${stCls}">${stLbl}</span>
                ${cntBadge}
                <small>${esc(r.reporter_name||'Siswa')} · ${esc(tStr)}</small>
              </div>
              <div class="rep-item-body">
                <div><span>Soal:</span> <b>${esc(r.question)}</b></div>
                <div><span>Kunci:</span> <b>${esc(r.expected_answer)}</b></div>
                ${r.user_answer?`<div><span>Jawaban siswa:</span> <b>${esc(r.user_answer)}</b></div>`:''}
                <div><span>Alasan:</span> ${esc(REASON_LABEL[r.reason]||r.reason)}</div>
                ${r.note?`<div class="rep-item-note">“${esc(r.note)}”</div>`:''}
              </div>
              <div class="rep-item-acts">
                ${r.status!=='resolved'?`<button type="button" class="secondary rep-act" data-id="${r.id}" data-st="resolved">✓ Tandai selesai</button>`:''}
                ${r.status==='open'?`<button type="button" class="text-btn rep-act" data-id="${r.id}" data-st="dismissed">Abaikan</button>`:''}
                ${r.status!=='open'?`<button type="button" class="text-btn rep-act" data-id="${r.id}" data-st="open">Buka lagi</button>`:''}
              </div>
            </div>`;
          }).join('')+'</div>';
        }
        container.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{filter=b.dataset.f;load()});
        const rf=container.querySelector('#repAdminRefresh');if(rf)rf.onclick=load;
        container.querySelectorAll('.rep-act').forEach(b=>b.onclick=async()=>{
          b.disabled=true;
          try{
            const {error:uErr}=await client.rpc('kanji_report_update_status',{p_id:Number(b.dataset.id),p_status:b.dataset.st});
            if(uErr)throw uErr;
            if(window.showToast)showToast('Status laporan diperbarui.','good');
            load();
          }catch(err){if(window.showToast)showToast(err.message||err,'bad');b.disabled=false}
        });
      }catch(e){
        container.innerHTML=`<p class="pvp-error">Gagal memuat laporan: ${esc(e.message||e)}</p>`;
      }
    }
    load();
  }

  window.openQuestionReport=openQuestionReport;
  window.renderQuestionReportsTab=renderQuestionReportsTab;
})();
