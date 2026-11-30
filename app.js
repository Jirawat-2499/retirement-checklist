// ใช้ Classic Script แทน ES Module เพื่อให้เปิดจากไฟล์โดยตรงและ LINE WebView ได้
const firebaseConfig = window.firebaseConfig || {};

const GUESTS = [
  { no: 1, id: 'guest-01', name: 'น.ส. จรรยา โคยามา', team: 'SP Trade MT' },
  { no: 2, id: 'guest-02', name: 'น.ส. ธีรดา เกียรติสุข', team: 'SP Trade MT' },
  { no: 3, id: 'guest-03', name: 'น.ส. ปวันรัตน์ เลิศเจริญ', team: 'SP Trade MT' },
  { no: 4, id: 'guest-04', name: 'น.ส. ภัทรนันท์ ศรีอุดร', team: 'SP Trade MT' },
  { no: 5, id: 'guest-05', name: 'น.ส. รวิษฎา อินทนกูล', team: 'SP Trade MT' },
  { no: 6, id: 'guest-06', name: 'น.ส. วรกมล วูวงศ์', team: 'SP Trade MT' },
  { no: 7, id: 'guest-07', name: 'น.ส. วิไลภรณ์ สุนไชยา', team: 'SP Trade MT' },
  { no: 8, id: 'guest-08', name: 'น.ส. วีรวัลย์ ทิพาระดี', team: 'SP Trade MT' },
  { no: 9, id: 'guest-09', name: 'น.ส. ศุภาวรรณ สุทธิพิสิทธิ์ชัย', team: 'SP Trade MT' },
  { no: 10, id: 'guest-10', name: 'น.ส. สุวรรณา เพ็ชรรัตน์', team: 'SP Trade MT' },
  { no: 11, id: 'guest-11', name: 'นาย พิทวัส ศรีสอาดรักษ์', team: 'SP Trade MT' },
  { no: 12, id: 'guest-12', name: 'นาย ศักดา เบ้าตุ่น', team: 'SP Trade MT' },
  { no: 13, id: 'guest-13', name: 'น.ส. เกศรินทร์ ดวงแก้ว', team: 'SP Trade TT' },
  { no: 14, id: 'guest-14', name: 'น.ส. ชนันปภา พรหมปัทมะ', team: 'SP Trade TT' },
  { no: 15, id: 'guest-15', name: 'น.ส. ทิพย์วิมล ไพสิฐศรีสวัสดิ์', team: 'SP Trade TT' },
  { no: 16, id: 'guest-16', name: 'น.ส. ธัญญ์นภัส เสถียรเรืองโชติ', team: 'SP Trade TT' },
  { no: 17, id: 'guest-17', name: 'น.ส. วัชราภรณ์ พาลี', team: 'SP Trade TT' },
  { no: 18, id: 'guest-18', name: 'น.ส. สุญาณี เกษมสวัสดิ์', team: 'SP Trade TT' },
  { no: 19, id: 'guest-20', name: 'นาย ชลนิธิ โกมลหิรัญ', team: 'SP Trade TT' },
  { no: 20, id: 'guest-21', name: 'นาย นครินทร์ วีรรัตน์', team: 'SP Trade TT' },
  { no: 21, id: 'guest-22', name: 'น.ส. สมนึก พาลี', team: 'SP Trade CRM' },
  { no: 22, id: 'guest-23', name: 'น.ส. อภิญญา คำประกอบ', team: 'SP Trade CRM' },
  { no: 23, id: 'guest-24', name: 'นาง ปนัดดา อุณหะวณิชย์', team: 'SP Trade CRM' },
  { no: 24, id: 'guest-25', name: 'นาง ปลัดดา จันทวัฒน์', team: 'SP Trade CRM' },
  { no: 25, id: 'guest-26', name: 'นาย กำพล บุญนอก', team: 'SP Trade CRM' },
  { no: 26, id: 'guest-27', name: 'นาย จิรวัฒน์ ศรีวิเชียร', team: 'SP Trade CRM' },
  { no: 27, id: 'guest-28', name: 'นาย วรรณศักดิ์ พอใจ', team: 'SP Trade CRM' },
  { no: 28, id: 'guest-29', name: 'น.ส. กิ่งแก้ว อยู่เย็น', team: 'SP Supply' },
  { no: 29, id: 'guest-30', name: 'น.ส. สุปรียา ลาภะ', team: 'SP Supply' },
  { no: 30, id: 'guest-31', name: 'นาย นิสิต หวังเมธีกุล', team: 'SP Supply' },
  { no: 31, id: 'guest-32', name: 'นาย อดิเทพ เทพส่องแสง', team: 'SP Supply' }
];
const TEAMS = ['SP Trade MT', 'SP Trade TT', 'SP Trade CRM', 'SP Supply'];
const EVENT = { title: 'งานเลี้ยงเกษียณพี่สุนีย์', date: '18 ธันวาคม 2569', time: '18.30 น.', venue: 'ร้านรื่นรส จตุจักร พระราม 3' };
const el = (id) => document.getElementById(id);
let responses = {};
let currentFilter = 'all';
let teamFilter = 'all';
let searchTerm = '';
let selectedGuest = null;
let currentUser = null;
let db = null;
let demoUidCache = null;
const demoMode = !firebaseConfig.apiKey || !firebaseConfig.projectId
  || String(firebaseConfig.apiKey).startsWith('REPLACE_')
  || String(firebaseConfig.projectId).startsWith('REPLACE_');
let ready = demoMode;

function safeStorageGet(key, fallback = null) {
  try { const value = window.localStorage.getItem(key); return value === null ? fallback : value; }
  catch (_) { return fallback; }
}
function safeStorageSet(key, value) {
  try { window.localStorage.setItem(key, value); return true; }
  catch (_) { return false; }
}
function makeUid() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
  return `fallback-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
function normalizeSearch(value) {
  let text = String(value || '');
  if (typeof text.normalize === 'function') text = text.normalize('NFC');
  return text
    .toLocaleLowerCase('th-TH')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/^(นางสาว|น\.\s*ส\.|นาย|นาง)\s*/i, '')
    .replace(/[\s.\-_/()]+/g, '');
}
function matchesGuest(guest, query) {
  const normalizedQuery = normalizeSearch(query);
  if (!normalizedQuery) return true;
  const withoutTitle = guest.name.replace(/^(นางสาว|น\.\s*ส\.|นาย|นาง)\s*/i, '');
  const searchable = [guest.name, withoutTitle, guest.team, guest.no, guest.id]
    .map(normalizeSearch).join('|');
  return searchable.includes(normalizedQuery);
}

function initials(name) {
  return name.replace(/^(น\.ส\.|นาย|นาง)\s*/, '').trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join('');
}
function toDate(value) {
  if (!value) return null;
  if (typeof value.toDate === 'function') return value.toDate();
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
function formatDateTime(value) {
  const date = toDate(value);
  return date ? new Intl.DateTimeFormat('th-TH', { dateStyle: 'short', timeStyle: 'short' }).format(date) : '';
}
function getStatus(guest) { return responses[guest.id]?.status || 'pending'; }
function statusLabel(status) { return status === 'attending' ? 'เข้าร่วม' : status === 'declined' ? 'ไม่เข้าร่วม' : 'แจ้งคำตอบ'; }
function isOwner(response) {
  if (!response) return false;
  return demoMode ? response.ownerUid === getDemoUid() : currentUser && response.ownerUid === currentUser.uid;
}
function getDemoUid() {
  if (demoUidCache) return demoUidCache;
  demoUidCache = safeStorageGet('partyDemoUid');
  if (!demoUidCache) {
    demoUidCache = `demo-${makeUid()}`;
    safeStorageSet('partyDemoUid', demoUidCache);
  }
  return demoUidCache;
}

function render() {
  const filtered = GUESTS.filter((guest) => {
    const status = getStatus(guest);
    return (currentFilter === 'all' || currentFilter === status)
      && (teamFilter === 'all' || guest.team === teamFilter)
      && matchesGuest(guest, searchTerm);
  });
  el('guestList').innerHTML = filtered.map((guest) => {
    const response = responses[guest.id];
    const status = getStatus(guest);
    const owner = isOwner(response);
    const answered = status !== 'pending';
    return `<article class="guest-card ${status}">
      <div class="avatar">${status === 'attending' ? '✓' : status === 'declined' ? '×' : initials(guest.name)}</div>
      <div class="guest-info"><h3>${guest.name}</h3><p>${guest.team}</p></div>
      <button class="status-button ${status} ${owner ? 'editable' : ''}" data-id="${guest.id}" ${!ready || (answered && !owner) ? 'disabled' : ''}>
        ${statusLabel(status)}${answered ? `<span class="status-time">${owner ? 'แตะเพื่อแก้ไข' : formatDateTime(response.updatedAt || response.createdAt)}</span>` : ''}
      </button>
    </article>`;
  }).join('');
  el('emptyState').hidden = filtered.length > 0;
  el('searchResultCount').textContent = `แสดง ${filtered.length} จาก ${GUESTS.length} คน`;
  el('clearSearch').hidden = searchTerm.length === 0;
  renderSummary();
  renderTeamSummary();
}

function renderSummary() {
  const attending = GUESTS.filter((g) => getStatus(g) === 'attending').length;
  const declined = GUESTS.filter((g) => getStatus(g) === 'declined').length;
  const answered = attending + declined;
  const pending = GUESTS.length - answered;
  const attendancePercent = GUESTS.length ? Math.round(attending / GUESTS.length * 100) : 0;
  const responsePercent = Math.round(answered / GUESTS.length * 100);
  el('attendingCount').textContent = attending;
  el('declinedCount').textContent = declined;
  el('pendingCount').textContent = pending;
  el('percentCount').textContent = `${attendancePercent}%`;
  el('responseProgress').textContent = `${answered} / ${GUESTS.length}`;
  el('progressFill').style.width = `${responsePercent}%`;
  el('progressBar').setAttribute('aria-valuenow', responsePercent);
  const latest = Object.values(responses).map((r) => toDate(r.updatedAt || r.createdAt)).filter(Boolean).sort((a,b) => b-a)[0];
  el('lastUpdated').textContent = latest ? `อัปเดตล่าสุด ${formatDateTime(latest)}` : 'ยังไม่มีผู้ตอบกลับ';
}

function renderTeamSummary() {
  el('teamSummary').innerHTML = TEAMS.map((team) => {
    const members = GUESTS.filter((g) => g.team === team);
    const attending = members.filter((g) => getStatus(g) === 'attending').length;
    const declined = members.filter((g) => getStatus(g) === 'declined').length;
    const pending = members.length - attending - declined;
    const percent = Math.round(attending / members.length * 100);
    return `<article class="team-card">
      <div class="team-name"><h3>${team}</h3><span>${members.length} คน</span></div>
      <div class="team-stats">
        <div class="team-stat yes"><strong>${attending}</strong><small>เข้าร่วม</small></div>
        <div class="team-stat no"><strong>${declined}</strong><small>ไม่เข้าร่วม</small></div>
        <div class="team-stat wait"><strong>${pending}</strong><small>ยังไม่ระบุ</small></div>
      </div>
      <div class="team-bar"><div style="width:${percent}%"></div></div>
    </article>`;
  }).join('');
}

function openDialog(id) {
  selectedGuest = GUESTS.find((guest) => guest.id === id);
  if (!selectedGuest) return;
  const response = responses[id];
  if (response && !isOwner(response)) return;
  el('dialogName').textContent = selectedGuest.name;
  el('dialogTeam').textContent = selectedGuest.team;
  el('dialogError').textContent = '';
  document.querySelectorAll('input[name="attendance"]').forEach((radio) => { radio.checked = response?.status === radio.value; });
  el('responseDialog').showModal();
}
function closeDialog() { el('responseDialog').close(); }
function showToast(message) {
  const toast = el('toast'); toast.textContent = message; toast.classList.add('show');
  clearTimeout(showToast.timer); showToast.timer = setTimeout(() => toast.classList.remove('show'), 2800);
}

async function saveResponse(guest, status) {
  const now = new Date().toISOString();
  if (demoMode) {
    const existing = responses[guest.id];
    if (existing && existing.ownerUid !== getDemoUid()) throw new Error('NOT_OWNER');
    responses[guest.id] = { status, ownerUid: getDemoUid(), createdAt: existing?.createdAt || now, updatedAt: now, source: 'line-web' };
    safeStorageSet('retirementPartyResponses', JSON.stringify(responses));
    render();
    return;
  }
  const ref = db.collection('attendance').doc(guest.id);
  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref);
    if (snapshot.exists && snapshot.data().ownerUid !== currentUser.uid) throw new Error('NOT_OWNER');
    const serverTimestamp = firebase.firestore.FieldValue.serverTimestamp();
    const base = { guestId: guest.id, status, ownerUid: currentUser.uid, updatedAt: serverTimestamp, source: 'line-web' };
    if (snapshot.exists) transaction.update(ref, base);
    else transaction.set(ref, { ...base, createdAt: serverTimestamp });
  });
}

async function submitResponse(event) {
  event.preventDefault();
  const status = new FormData(event.currentTarget).get('attendance');
  if (!status) { el('dialogError').textContent = 'กรุณาเลือก เข้าร่วม หรือ ไม่เข้าร่วม'; return; }
  const button = el('confirmButton'); button.disabled = true; button.textContent = 'กำลังบันทึก…';
  try {
    await saveResponse(selectedGuest, status);
    closeDialog();
    showToast(`บันทึกคำตอบของ ${selectedGuest.name} เรียบร้อยแล้ว`);
  } catch (error) {
    el('dialogError').textContent = error.message === 'NOT_OWNER' ? 'รายชื่อนี้ตอบแล้วจากอุปกรณ์อื่น' : 'บันทึกไม่สำเร็จ กรุณาลองใหม่';
  } finally { button.disabled = false; button.textContent = 'บันทึกคำตอบ'; }
}

function populateSuggestions() {
  const datalist = el('guestSuggestions');
  datalist.innerHTML = '';
  GUESTS.forEach((guest) => {
    const option = document.createElement('option');
    option.value = guest.name;
    option.label = guest.team;
    datalist.appendChild(option);
  });
}

function resetFiltersForSearch() {
  currentFilter = 'all';
  teamFilter = 'all';
  el('teamFilter').value = 'all';
  document.querySelectorAll('.filter').forEach((item) => item.classList.toggle('active', item.dataset.filter === 'all'));
}
function handleSearchInput(event) {
  searchTerm = event.target.value.trim();
  if (searchTerm) resetFiltersForSearch();
  render();
}

function exportExcel() {
  if (!window.XLSX) { showToast('โหลดเครื่องมือ Excel ไม่สำเร็จ'); return; }
  const details = GUESTS.map((guest) => {
    const response = responses[guest.id];
    const status = getStatus(guest);
    return {
      'ลำดับ': guest.no,
      'ชื่อ-นามสกุล': guest.name,
      'ทีม': guest.team,
      'สถานะ': status === 'attending' ? 'เข้าร่วม' : status === 'declined' ? 'ไม่เข้าร่วม' : 'ยังไม่ระบุ',
      'วันที่-เวลาตอบ': response ? formatDateTime(response.updatedAt || response.createdAt) : ''
    };
  });
  const teamRows = TEAMS.map((team) => {
    const rows = details.filter((r) => r['ทีม'] === team);
    const attending = rows.filter((r) => r['สถานะ'] === 'เข้าร่วม').length;
    const declined = rows.filter((r) => r['สถานะ'] === 'ไม่เข้าร่วม').length;
    return { 'ทีม': team, 'จำนวนทั้งหมด': rows.length, 'เข้าร่วม': attending, 'ไม่เข้าร่วม': declined, 'ยังไม่ระบุ': rows.length - attending - declined, '% เข้าร่วม': `${Math.round(attending / rows.length * 100)}%` };
  });
  const attendingTotal = details.filter((r) => r['สถานะ'] === 'เข้าร่วม').length;
  const declinedTotal = details.filter((r) => r['สถานะ'] === 'ไม่เข้าร่วม').length;
  teamRows.push({ 'ทีม': 'รวม', 'จำนวนทั้งหมด': GUESTS.length, 'เข้าร่วม': attendingTotal, 'ไม่เข้าร่วม': declinedTotal, 'ยังไม่ระบุ': GUESTS.length-attendingTotal-declinedTotal, '% เข้าร่วม': `${Math.round(attendingTotal/GUESTS.length*100)}%` });
  const eventRows = [
    { 'รายการ': 'ชื่องาน', 'รายละเอียด': EVENT.title }, { 'รายการ': 'วันที่', 'รายละเอียด': EVENT.date },
    { 'รายการ': 'เวลา', 'รายละเอียด': EVENT.time }, { 'รายการ': 'สถานที่', 'รายละเอียด': EVENT.venue },
    { 'รายการ': 'ดาวน์โหลดเมื่อ', 'รายละเอียด': formatDateTime(new Date()) }
  ];
  const workbook = XLSX.utils.book_new();
  const detailSheet = XLSX.utils.json_to_sheet(details); detailSheet['!cols'] = [8, 32, 18, 15, 22].map((wch) => ({wch}));
  const teamSheet = XLSX.utils.json_to_sheet(teamRows); teamSheet['!cols'] = [18, 14, 12, 14, 14, 14].map((wch) => ({wch}));
  const eventSheet = XLSX.utils.json_to_sheet(eventRows); eventSheet['!cols'] = [{wch:18},{wch:48}];
  XLSX.utils.book_append_sheet(workbook, detailSheet, 'รายชื่อผู้ได้รับเชิญ');
  XLSX.utils.book_append_sheet(workbook, teamSheet, 'สรุปแยกทีม');
  XLSX.utils.book_append_sheet(workbook, eventSheet, 'รายละเอียดงาน');
  XLSX.writeFile(workbook, `ตอบรับงานเลี้ยงเกษียณพี่สุนีย์-${new Date().toISOString().slice(0,10)}.xlsx`);
  showToast('ดาวน์โหลด Excel เรียบร้อยแล้ว');
}

function loadExternalScript(src) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      if (existing.dataset.loaded === 'true') resolve();
      else { existing.addEventListener('load', resolve, { once: true }); existing.addEventListener('error', reject, { once: true }); }
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = false;
    script.addEventListener('load', () => { script.dataset.loaded = 'true'; resolve(); }, { once: true });
    script.addEventListener('error', reject, { once: true });
    document.head.appendChild(script);
  });
}
async function loadFirebaseCompat() {
  if (window.firebase) return;
  const base = 'https://www.gstatic.com/firebasejs/10.14.1/';
  await loadExternalScript(`${base}firebase-app-compat.js`);
  await loadExternalScript(`${base}firebase-auth-compat.js`);
  await loadExternalScript(`${base}firebase-firestore-compat.js`);
}

async function init() {
  populateSuggestions();
  if (demoMode) {
    try { responses = JSON.parse(safeStorageGet('retirementPartyResponses', '{}')) || {}; }
    catch (_) { responses = {}; }
    el('connectionBadge').textContent = 'โหมดทดลอง'; el('connectionBadge').className = 'connection demo'; render(); return;
  }
  try {
    await loadFirebaseCompat();
    if (!window.firebase) throw new Error('FIREBASE_NOT_LOADED');
    if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
    await firebase.auth().signInAnonymously();
    currentUser = firebase.auth().currentUser;
    db = firebase.firestore();
    db.collection('attendance').onSnapshot((snapshot) => {
      responses = {}; snapshot.forEach((item) => { responses[item.id] = item.data(); });
      ready = true;
      el('connectionBadge').textContent = 'เรียลไทม์'; el('connectionBadge').className = 'connection online'; render();
    }, () => { el('connectionBadge').textContent = 'การเชื่อมต่อมีปัญหา'; el('connectionBadge').className = 'connection demo'; });
  } catch (error) {
    ready = false;
    el('connectionBadge').textContent = 'เชื่อมต่อไม่สำเร็จ'; el('connectionBadge').className = 'connection demo';
    showToast('กรุณาตรวจสอบ Firebase Config และเปิด Anonymous Authentication');
    render();
  }
}

el('guestList').addEventListener('click', (event) => { const button = event.target.closest('.status-button:not([disabled])'); if (button) openDialog(button.dataset.id); });
el('responseForm').addEventListener('submit', submitResponse);
el('dialogClose').addEventListener('click', closeDialog); el('cancelButton').addEventListener('click', closeDialog);
el('searchInput').addEventListener('input', handleSearchInput);
el('searchInput').addEventListener('search', handleSearchInput);
el('searchInput').addEventListener('compositionend', handleSearchInput);
el('clearSearch').addEventListener('click', () => {
  el('searchInput').value = '';
  searchTerm = '';
  el('searchInput').focus();
  render();
});
el('teamFilter').addEventListener('change', (event) => { teamFilter = event.target.value; render(); });
document.querySelectorAll('.filter').forEach((button) => button.addEventListener('click', () => {
  document.querySelectorAll('.filter').forEach((item) => item.classList.remove('active')); button.classList.add('active'); currentFilter = button.dataset.filter; render();
}));
el('exportButton').addEventListener('click', exportExcel);
window.addEventListener('storage', (event) => {
  if (demoMode && event.key === 'retirementPartyResponses') {
    try { responses = JSON.parse(event.newValue || '{}') || {}; } catch (_) { responses = {}; }
    render();
  }
});
render();
init();
