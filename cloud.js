let client=null;window.cloudUser=null;let syncing=false,cloudReady=true;
// Publishable key is intended for browser use; database access is protected by RLS.
const SUPABASE_URL='https://fgvvlklmqlkplgayvnwr.supabase.co';
const SUPABASE_PUBLISHABLE_KEY='sb_publishable__Eo2GsCZVF2_L4hbPeqd1Q_y5BEf-oV';
const dialog=document.querySelector('#accountDialog'),message=document.querySelector('#accountMessage'),statusText=document.querySelector('#cloudStatus');
const byId=id=>document.getElementById(id);
function msg(text,err=false){message.textContent=text;message.classList.toggle('error',err)}
function cloudStatus(text){statusText.textContent=text}
function setBusy(b){syncing=b;let startBtn=document.querySelector('#start');if(startBtn)startBtn.disabled=b||!selectedPool().length;byId('syncNow').disabled=b;byId('logout').disabled=b}
function pendingKey(){return 'kanji_pending_'+window.cloudUser.id}
function pendingRead(){try{return JSON.parse(localStorage.getItem(pendingKey())||'[]')}catch(e){return []}}
function pendingWrite(rows){localStorage.setItem(pendingKey(),JSON.stringify(rows))}
function newId(){return crypto.randomUUID()}
function updateAccount(){let signed=!!window.cloudUser;byId('signedIn').classList.toggle('hidden',!signed);byId('signedOut').classList.toggle('hidden',signed);byId('accountOpen').textContent=signed?'Akun':'Masuk / Daftar';byId('accountEmail').textContent=signed?window.cloudUser.email:'';window.dispatchEvent(new Event('kanji:board-refresh'));window.dispatchEvent(new Event('kanji:account-changed'));}
function buildClient(){if(!window.supabase){msg('Pustaka Supabase gagal dimuat. Periksa koneksi internet dan muat ulang halaman.',true);return false}try{client=window.supabase.createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY);return true}catch(e){msg('Koneksi Supabase gagal: '+e.message,true);return false}}
function row(id,payload,createdAt){return {id,user_id:window.cloudUser.id,created_at:createdAt||new Date().toISOString(),payload}}
async function insertRows(rows){if(!rows.length)return;let {error}=await client.from('kanji_quiz_events').upsert(rows,{onConflict:'id',ignoreDuplicates:true});if(error)throw error}
function applyRows(rows){let next=emptyStats();let migrations=rows.filter(r=>r.payload?.kind==='migration');let sessions=rows.filter(r=>['session','vocabulary','bunpou'].includes(r.payload?.kind)).sort((a,b)=>a.created_at.localeCompare(b.created_at)||a.id.localeCompare(b.id));for(let r of migrations){let p=r.payload;Object.assign(next.latest,p.latest||{});next.history.push(...(p.history||[]))}for(let r of sessions){let ch=r.payload.changes||{};Object.assign(next.latest,ch);for(let k in ch){if(ch[k]===false)next.misses[k]=(next.misses[k]||0)+1}if(r.payload.history)next.history.push(r.payload.history)}next.history.sort((a,b)=>a.date.localeCompare(b.date));stats=next;renderStats()}
async function cloudSync(){if(!window.cloudUser||syncing)return false;setBusy(true);cloudReady=false;cloudStatus('Menyinkronkan…');try{
 let guest=readGuest();if(Object.keys(guest.latest).length||guest.history.length){let migrationId=localStorage.getItem('kanji_guest_migration_id_'+window.cloudUser.id);if(!migrationId){migrationId=newId();localStorage.setItem('kanji_guest_migration_id_'+window.cloudUser.id,migrationId)}await insertRows([row(migrationId,{kind:'migration',latest:guest.latest,history:guest.history})]);localStorage.removeItem(STATS_KEY);localStorage.removeItem('kanji_guest_migration_id_'+window.cloudUser.id)}
 let pending=pendingRead();await insertRows(pending);pendingWrite([]);
 let all=[],from=0;while(true){let {data,error}=await client.from('kanji_quiz_events').select('id,created_at,payload').eq('user_id',window.cloudUser.id).order('created_at',{ascending:true}).range(from,from+999);if(error)throw error;all.push(...data);if(data.length<1000)break;from+=data.length}
 applyRows(all);cloudReady=true;cloudStatus('Tersimpan di cloud');msg('Sinkronisasi berhasil.');window.dispatchEvent(new Event('kanji:board-refresh'));return true
 }catch(e){console.error(e);cloudStatus('Sinkronisasi gagal');msg('Sinkronisasi gagal: '+(e.message||'periksa koneksi dan tabel Supabase')+'. Data lokal tetap disimpan. Tekan Sinkronkan sekarang untuk mencoba lagi.',true);return false}finally{setBusy(false);if(!cloudReady){let sb=document.querySelector('#start');if(sb)sb.disabled=true}}}
async function cloudRecord(payload){let r=row(newId(),payload);try{let pending=pendingRead();pending.push(r);pendingWrite(pending)}catch(e){msg('Penyimpanan lokal gagal. Sesi belum tersimpan.',true);return false}Object.assign(stats.latest,payload.changes);stats.history.push(payload.history);renderStats();let ok=await cloudSync();if(ok&&payload.history&&payload.history.total>0&&window.claimShopReward){let pct=Math.round((Number(payload.history.correct)||0)/Math.max(1,Number(payload.history.total)||1)*100);window.claimShopReward('session',r.id,pct)}return ok}
window.cloudRecordAbandoned=function(info){if(!window.cloudUser||!client)return;try{let r=row(newId(),Object.assign({kind:'abandoned'},info));insertRows([r]).catch(()=>{})}catch(e){}};
async function cloudReset(){if(syncing)return;setBusy(true);try{let {error}=await client.from('kanji_quiz_events').delete().eq('user_id',window.cloudUser.id);if(error)throw error;pendingWrite([]);stats=emptyStats();renderStats();cloudStatus('Tersimpan di cloud');msg('Statistik akun berhasil direset.')}catch(e){if(window.showToast)showToast('Reset gagal: '+e.message,'bad');else alert('Reset gagal: '+e.message)}finally{setBusy(false)}}
byId('accountOpen').onclick=()=>{if(!client)msg('Koneksi Supabase belum tersedia. Periksa internet lalu muat ulang halaman.',true);else msg('');dialog.showModal()};byId('accountClose').onclick=()=>dialog.close();
let signupRole='student';
document.querySelectorAll('#authRoleGroup [data-role]').forEach(b=>b.onclick=()=>{
  signupRole=b.dataset.role==='teacher'?'teacher':'student';
  document.querySelectorAll('#authRoleGroup [data-role]').forEach(x=>{let on=x===b;x.classList.toggle('active',on);x.setAttribute('aria-checked',String(on))});
});
async function applyPendingTeacherRole(user){
  if(!client||!user)return;
  if(user.user_metadata&&user.user_metadata.account_role==='teacher'){
    try{await client.rpc('kanji_register_role',{p_role:'teacher'})}catch(_){}
  }
}
byId('authForm').onsubmit=async e=>{e.preventDefault();if(!client){msg('Koneksi Supabase belum tersedia. Periksa internet lalu muat ulang halaman.',true);return}msg('Sedang masuk…');let {data,error}=await client.auth.signInWithPassword({email:byId('email').value.trim(),password:byId('password').value});if(error){msg(error.message,true);return}window.cloudUser=data.user;await applyPendingTeacherRole(data.user);updateAccount();await cloudSync()};
byId('signup').onclick=async()=>{if(!client){msg('Koneksi Supabase belum tersedia. Periksa internet lalu muat ulang halaman.',true);return}if(!byId('authForm').reportValidity())return;msg(signupRole==='teacher'?'Mendaftarkan akun guru…':'Mendaftarkan akun…');let {data,error}=await client.auth.signUp({email:byId('email').value.trim(),password:byId('password').value,options:{data:{account_role:signupRole}}});if(error){msg(error.message,true);return}if(data.session){window.cloudUser=data.user;if(signupRole==='teacher'){try{await client.rpc('kanji_register_role',{p_role:'teacher'})}catch(_){}}updateAccount();await cloudSync()}else msg('Periksa email untuk konfirmasi, lalu masuk dengan akunmu.');};
byId('syncNow').onclick=cloudSync;byId('logout').onclick=async()=>{if(pendingRead().length&&!confirm('Ada sesi yang belum tersinkron. Data menunggu di browser ini sampai kamu masuk kembali. Tetap keluar?'))return;let {error}=await client.auth.signOut();if(error){msg(error.message,true);return}window.cloudUser=null;cloudReady=true;stats=readGuest();renderStats();updateAccount();cloudStatus('Mode lokal');msg('Kamu sudah keluar.');setBusy(false)};
(async()=>{if(!buildClient())return;setBusy(true);try{let {data,error}=await client.auth.getSession();if(error)throw error;if(data.session){window.cloudUser=data.session.user;updateAccount();setBusy(false);await cloudSync()}else{setBusy(false);cloudStatus('Mode lokal')}}catch(e){setBusy(false);cloudStatus('Koneksi gagal');msg(e.message,true)}})();
