const CONFIG = window.APP_CONFIG || {};
const GUESTS = [{"no":1,"id":"guest-01","name":"น.ส. จรรยา โคยามา","team":"SP Trade MT"},{"no":2,"id":"guest-02","name":"น.ส. ธีรดา เกียรติสุข","team":"SP Trade MT"},{"no":3,"id":"guest-03","name":"น.ส. ปวันรัตน์ เลิศเจริญ","team":"SP Trade MT"},{"no":4,"id":"guest-04","name":"น.ส. ภัทรนันท์ ศรีอุดร","team":"SP Trade MT"},{"no":5,"id":"guest-05","name":"น.ส. รวิษฎา อินทนกูล","team":"SP Trade MT"},{"no":6,"id":"guest-06","name":"น.ส. วรกมล วูวงศ์","team":"SP Trade MT"},{"no":7,"id":"guest-07","name":"น.ส. วิไลภรณ์ สุนไชยา","team":"SP Trade MT"},{"no":8,"id":"guest-08","name":"น.ส. วีรวัลย์ ทิพาระดี","team":"SP Trade MT"},{"no":9,"id":"guest-09","name":"น.ส. ศุภาวรรณ สุทธิพิสิทธิ์ชัย","team":"SP Trade MT"},{"no":10,"id":"guest-10","name":"น.ส. สุวรรณา เพ็ชรรัตน์","team":"SP Trade MT"},{"no":11,"id":"guest-11","name":"นาย พิทวัส ศรีสอาดรักษ์","team":"SP Trade MT"},{"no":12,"id":"guest-12","name":"นาย ศักดา เบ้าตุ่น","team":"SP Trade MT"},{"no":13,"id":"guest-13","name":"น.ส. เกศรินทร์ ดวงแก้ว","team":"SP Trade TT"},{"no":14,"id":"guest-14","name":"น.ส. ชนันปภา พรหมปัทมะ","team":"SP Trade TT"},{"no":15,"id":"guest-15","name":"น.ส. ทิพย์วิมล ไพสิฐศรีสวัสดิ์","team":"SP Trade TT"},{"no":16,"id":"guest-16","name":"น.ส. ธัญญ์นภัส เสถียรเรืองโชติ","team":"SP Trade TT"},{"no":17,"id":"guest-17","name":"น.ส. วัชราภรณ์ พาลี","team":"SP Trade TT"},{"no":18,"id":"guest-18","name":"น.ส. สุญาณี เกษมสวัสดิ์","team":"SP Trade TT"},{"no":19,"id":"guest-20","name":"นาย ชลนิธิ โกมลหิรัญ","team":"SP Trade TT"},{"no":20,"id":"guest-21","name":"นาย นครินทร์ วีรรัตน์","team":"SP Trade TT"},{"no":21,"id":"guest-22","name":"น.ส. สมนึก พาลี","team":"SP Trade CRM"},{"no":22,"id":"guest-23","name":"น.ส. อภิญญา คำประกอบ","team":"SP Trade CRM"},{"no":23,"id":"guest-24","name":"นาง ปนัดดา อุณหะวณิชย์","team":"SP Trade CRM"},{"no":24,"id":"guest-25","name":"นาง ปลัดดา จันทวัฒน์","team":"SP Trade CRM"},{"no":25,"id":"guest-26","name":"นาย กำพล บุญนอก","team":"SP Trade CRM"},{"no":26,"id":"guest-27","name":"นาย จิรวัฒน์ ศรีวิเชียร","team":"SP Trade CRM"},{"no":27,"id":"guest-28","name":"นาย วรรณศักดิ์ พอใจ","team":"SP Trade CRM"},{"no":28,"id":"guest-29","name":"น.ส. กิ่งแก้ว อยู่เย็น","team":"SP Supply"},{"no":29,"id":"guest-30","name":"น.ส. สุปรียา ลาภะ","team":"SP Supply"},{"no":30,"id":"guest-31","name":"นาย นิสิต หวังเมธีกุล","team":"SP Supply"},{"no":31,"id":"guest-32","name":"นาย อดิเทพ เทพส่องแสง","team":"SP Supply"}];
const GUEST_BY_ID = Object.fromEntries(GUESTS.map((guest) => [guest.id, guest]));
const TEAMS = ['SP Trade MT', 'SP Trade TT', 'SP Trade CRM', 'SP Supply'];
const TEAM_TOTALS = { 'SP Trade MT': 12, 'SP Trade TT': 8, 'SP Trade CRM': 7, 'SP Supply': 4 };
const el = (id) => document.getElementById(id);
let responses = {};
let currentFilter = 'all';
let teamFilter = 'all';
let searchTerm = '';
let selectedGuest = null;
let pendingAction = null;
let lastServerUpdate = null;

function isConfigured() {
  return /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec(?:\?.*)?$/.test(String(CONFIG.GOOGLE_SCRIPT_URL || ''));
}
function normalizeSearch(value) {
  let text = String(value || '');
  if (typeof text.normalize === 'function') text = text.normalize('NFC');
  return text.toLocaleLowerCase('th-TH').replace(/[​-‍﻿]/g, '').replace(/^(นางสาว|น\.\s*ส\.|นาย|นาง)\s*/i, '').replace(/[\s.\-_/()]+/g, '');
}
function matchesGuest(guest, query) {
  const q = normalizeSearch(query); if (!q) return true;
  const text = [guest.name, guest.name.replace(/^(นางสาว|น\.\s*ส\.|นาย|นาง)\s*/i,''), guest.team, guest.no, guest.id].map(normalizeSearch).join('|');
  return text.includes(q);
}
function initials(name) { return name.replace(/^(น\.ส\.|นาย|นาง)\s*/, '').trim().split(/\s+/).map((part) => part[0]).slice(0,2).join(''); }
function getStatus(guest) { return responses[guest.id]?.status || 'pending'; }
function statusLabel(status) { return status === 'attending' ? 'เข้าร่วม' : status === 'declined' ? 'ไม่เข้าร่วม' : 'ยังไม่ระบุ'; }
function formatDateTime(value) {
  if (!value) return '';
  const date = new Date(value); if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('th-TH', { dateStyle: 'short', timeStyle: 'short' }).format(date);
}
function showToast(message) {
  const toast = el('toast'); toast.textContent = message; toast.classList.add('show');
  clearTimeout(showToast.timer); showToast.timer = setTimeout(() => toast.classList.remove('show'), 3000);
}
function setConnection(text, state='') { el('connectionBadge').textContent = text; el('connectionBadge').className = `connection ${state}`; }

function render() {
  const filtered = GUESTS.filter((guest) => {
    const status = getStatus(guest);
    return (currentFilter === 'all' || currentFilter === status) && (teamFilter === 'all' || guest.team === teamFilter) && matchesGuest(guest, searchTerm);
  });
  el('guestList').innerHTML = filtered.map((guest) => {
    const response = responses[guest.id]; const status = getStatus(guest); const answered = status !== 'pending';
    const actions = answered ? `<div class="guest-actions">
      <button class="status-button ${status}" type="button" disabled>${statusLabel(status)}<span class="status-time">${formatDateTime(response.updatedAt)}</span></button>
      <button class="edit-link" type="button" data-action="answer" data-id="${guest.id}">แก้คำตอบ</button>
      <button class="cancel-response-button" type="button" data-action="cancel" data-id="${guest.id}">ยกเลิกคำตอบ</button>
    </div>` : `<div class="guest-actions"><button class="answer-button" type="button" data-action="answer" data-id="${guest.id}">แจ้งคำตอบ</button></div>`;
    return `<article class="guest-card ${status}"><div class="avatar">${status === 'attending' ? '✓' : status === 'declined' ? '×' : initials(guest.name)}</div><div class="guest-info"><h3>${guest.name}</h3><p>${guest.team}</p></div>${actions}</article>`;
  }).join('');
  el('emptyState').hidden = filtered.length > 0;
  el('searchResultCount').textContent = `แสดง ${filtered.length} จาก ${GUESTS.length} คน`;
  el('clearSearch').hidden = !searchTerm;
  renderSummary(); renderTeamSummary();
}
function renderSummary() {
  const attending = GUESTS.filter((g) => getStatus(g) === 'attending').length;
  const declined = GUESTS.filter((g) => getStatus(g) === 'declined').length;
  const answered = attending + declined; const pending = GUESTS.length - answered;
  el('attendingCount').textContent = attending; el('declinedCount').textContent = declined; el('pendingCount').textContent = pending;
  el('percentCount').textContent = `${Math.round(attending / GUESTS.length * 100)}%`;
  el('responseProgress').textContent = `${answered} / ${GUESTS.length}`;
  el('progressFill').style.width = `${Math.round(answered / GUESTS.length * 100)}%`;
  el('lastUpdated').textContent = lastServerUpdate ? `อัปเดตล่าสุด ${formatDateTime(lastServerUpdate)}` : 'ยังไม่มีข้อมูลตอบรับ';
}
function renderTeamSummary() {
  el('teamSummary').innerHTML = TEAMS.map((team) => {
    const members = GUESTS.filter((g) => g.team === team); const total = TEAM_TOTALS[team];
    const attending = members.filter((g) => getStatus(g) === 'attending').length; const declined = members.filter((g) => getStatus(g) === 'declined').length; const pending = total-attending-declined;
    return `<article class="team-card"><div class="team-name"><h3>${team}</h3><span>${total} คน</span></div><div class="team-stats"><div class="team-stat yes"><strong>${attending}</strong><small>เข้าร่วม</small></div><div class="team-stat no"><strong>${declined}</strong><small>ไม่เข้าร่วม</small></div><div class="team-stat wait"><strong>${pending}</strong><small>ยังไม่ระบุ</small></div></div><div class="team-bar"><div style="width:${Math.round(attending/total*100)}%"></div></div></article>`;
  }).join('');
}

function loadStatuses() {
  return new Promise((resolve, reject) => {
    if (!isConfigured()) { setConnection('ยังไม่ได้ตั้งค่า Apps Script','error'); render(); resolve(false); return; }
    setConnection('กำลังอัปเดต…');
    const callbackName = `rsvpStatus_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const script = document.createElement('script');
    const timer = setTimeout(() => finish(new Error('TIMEOUT')), 15000);
    function finish(error, data) {
      clearTimeout(timer); try { delete window[callbackName]; } catch (_) { window[callbackName] = undefined; } script.remove();
      if (error) { setConnection('โหลดสถานะไม่สำเร็จ','error'); reject(error); return; }
      responses = {};
      (data.responses || []).forEach((item) => { if (GUEST_BY_ID[item.guestId] && ['attending','declined'].includes(item.status)) responses[item.guestId] = item; });
      lastServerUpdate = data.generatedAt || new Date().toISOString(); setConnection('ข้อมูลล่าสุด','online'); render(); resolve(true);
    }
    window[callbackName] = (data) => finish(null, data);
    script.onerror = () => finish(new Error('LOAD_FAILED'));
    const separator = CONFIG.GOOGLE_SCRIPT_URL.includes('?') ? '&' : '?';
    script.src = `${CONFIG.GOOGLE_SCRIPT_URL}${separator}action=status&callback=${encodeURIComponent(callbackName)}&_=${Date.now()}`;
    document.head.appendChild(script);
  });
}

function openResponse(guestId) {
  selectedGuest = GUEST_BY_ID[guestId]; if (!selectedGuest) return;
  el('responseTitle').textContent = selectedGuest.name; el('responseTeam').textContent = selectedGuest.team; el('responseError').textContent = '';
  const current = getStatus(selectedGuest);
  document.querySelectorAll('input[name="attendance"]').forEach((radio) => { radio.checked = radio.value === current; });
  el('responseModal').hidden = false; document.body.style.overflow = 'hidden';
}
function closeModal(id) { el(id).hidden = true; if (el('responseModal').hidden && el('confirmModal').hidden) document.body.style.overflow = ''; }
function reviewResponse() {
  const status = document.querySelector('input[name="attendance"]:checked')?.value;
  if (!status) { el('responseError').textContent = 'กรุณาเลือก เข้าร่วม หรือ ไม่เข้าร่วม'; return; }
  closeModal('responseModal');
  openConfirmation({ action:'save', guest:selectedGuest, status });
}
function openCancel(guestId) { const guest = GUEST_BY_ID[guestId]; if (!guest || getStatus(guest)==='pending') return; openConfirmation({action:'cancel',guest,status:getStatus(guest)}); }
function openConfirmation(action) {
  pendingAction = action; const cancel = action.action === 'cancel';
  el('confirmName').textContent = action.guest.name; el('confirmTeam').textContent = action.guest.team;
  el('confirmAction').textContent = cancel ? 'ยกเลิกคำตอบ → ยังไม่ตอบรับ' : `บันทึกคำตอบ: ${statusLabel(action.status)}`;
  el('confirmAction').style.color = cancel ? '#b91c1c' : action.status === 'attending' ? '#15803d' : '#b91c1c';
  el('confirmIcon').textContent = cancel ? '!' : '?'; el('confirmIcon').className = `modal-icon ${cancel?'danger':''}`;
  el('confirmTitle').textContent = cancel ? 'ยืนยันการยกเลิกคำตอบ' : 'ตรวจสอบก่อนบันทึก';
  el('confirmQuestion').textContent = cancel ? 'เมื่อยืนยัน รายชื่อนี้จะกลับเป็น “ยังไม่ตอบรับ” และยอดสรุปจะลดลงตามจริง' : 'ยืนยันว่าข้อมูลข้างต้นถูกต้องหรือไม่?';
  el('confirmSubmitButton').textContent = cancel ? 'ยืนยันยกเลิกคำตอบ' : 'ยืนยันและส่งคำตอบ';
  el('confirmSubmitButton').className = `primary-button ${cancel?'danger':''}`; el('submitError').textContent = '';
  el('confirmModal').hidden = false; document.body.style.overflow = 'hidden';
}
async function postAction() {
  if (!pendingAction || !isConfigured()) { el('submitError').textContent='ยังไม่ได้ตั้งค่า Google Apps Script URL'; return; }
  const button=el('confirmSubmitButton'); const action=pendingAction; button.disabled=true; button.textContent=action.action==='cancel'?'กำลังยกเลิก…':'กำลังบันทึก…';
  const payload={ action:action.action, guestId:action.guest.id, status:action.status||'', submittedAt:new Date().toISOString(), requestId:`req-${Date.now()}-${Math.random().toString(36).slice(2)}`, source:'github-pages', userAgent:navigator.userAgent };
  try {
    await fetch(CONFIG.GOOGLE_SCRIPT_URL, {method:'POST',mode:'no-cors',cache:'no-store',redirect:'follow',body:new URLSearchParams(payload)});
    closeModal('confirmModal'); showToast(action.action==='cancel'?'ยกเลิกคำตอบแล้ว':'บันทึกคำตอบแล้ว'); pendingAction=null;
    await new Promise((r)=>setTimeout(r,1000)); await loadStatuses().catch(()=>{});
  } catch (_) { el('submitError').textContent='ดำเนินการไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองอีกครั้ง'; }
  finally { button.disabled=false; }
}

function exportExcel() {
  if (!window.XLSX) { showToast('กำลังโหลดเครื่องมือ Excel กรุณาลองอีกครั้ง'); return; }
  const details=GUESTS.map((g)=>({'ลำดับ':g.no,'ชื่อ-นามสกุล':g.name,'ทีม':g.team,'สถานะ':statusLabel(getStatus(g)),'อัปเดตล่าสุด':formatDateTime(responses[g.id]?.updatedAt)}));
  const summary=TEAMS.map((team)=>{const rows=GUESTS.filter((g)=>g.team===team);const yes=rows.filter((g)=>getStatus(g)==='attending').length;const no=rows.filter((g)=>getStatus(g)==='declined').length;return {'ทีม':team,'ทั้งหมด':TEAM_TOTALS[team],'เข้าร่วม':yes,'ไม่เข้าร่วม':no,'ยังไม่ระบุ':TEAM_TOTALS[team]-yes-no};});
  const wb=XLSX.utils.book_new(), ws=XLSX.utils.json_to_sheet(details), ss=XLSX.utils.json_to_sheet(summary); ws['!cols']=[8,32,18,15,22].map((wch)=>({wch})); ss['!cols']=[18,12,12,14,14].map((wch)=>({wch})); XLSX.utils.book_append_sheet(wb,ws,'รายชื่อ');XLSX.utils.book_append_sheet(wb,ss,'สรุปแยกทีม');XLSX.writeFile(wb,'ผลตอบรับงานเลี้ยงเกษียณพี่สุนีย์.xlsx');
}

el('guestList').addEventListener('click',(event)=>{const b=event.target.closest('button[data-action]');if(!b)return;b.dataset.action==='cancel'?openCancel(b.dataset.id):openResponse(b.dataset.id);});
el('reviewResponseButton').addEventListener('click',reviewResponse); el('confirmSubmitButton').addEventListener('click',postAction);
document.querySelectorAll('[data-close]').forEach((b)=>b.addEventListener('click',()=>closeModal(b.dataset.close==='response'?'responseModal':'confirmModal')));
el('searchInput').addEventListener('input',(e)=>{searchTerm=e.target.value.trim();render();}); el('clearSearch').addEventListener('click',()=>{el('searchInput').value='';searchTerm='';render();});
el('teamFilter').addEventListener('change',(e)=>{teamFilter=e.target.value;render();}); document.querySelectorAll('.filter').forEach((b)=>b.addEventListener('click',()=>{document.querySelectorAll('.filter').forEach((x)=>x.classList.remove('active'));b.classList.add('active');currentFilter=b.dataset.filter;render();}));
el('refreshButton').addEventListener('click',()=>loadStatuses().catch(()=>showToast('โหลดข้อมูลไม่สำเร็จ'))); el('exportButton').addEventListener('click',exportExcel);
document.addEventListener('keydown',(e)=>{if(e.key==='Escape'){closeModal('responseModal');closeModal('confirmModal');}}); document.addEventListener('visibilitychange',()=>{if(!document.hidden)loadStatuses().catch(()=>{});});
render(); loadStatuses().catch(()=>{}); setInterval(()=>loadStatuses().catch(()=>{}),30000);
