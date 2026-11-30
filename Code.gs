/**
 * Google Apps Script backend for the retirement party RSVP form.
 * Paste this file into Extensions > Apps Script in the destination Google Sheet.
 */
const RESPONSES_SHEET = 'Responses';
const SUMMARY_SHEET = 'Summary';
const EVENT = {
  name: 'งานเลี้ยงเกษียณพี่สุนีย์',
  date: '18 ธันวาคม 2569',
  time: '18.30 น.',
  venue: 'ร้านรื่นรส จตุจักร พระราม 3'
};
const GUESTS = {
  'guest-01': ['น.ส. จรรยา โคยามา', 'SP Trade MT'],
  'guest-02': ['น.ส. ธีรดา เกียรติสุข', 'SP Trade MT'],
  'guest-03': ['น.ส. ปวันรัตน์ เลิศเจริญ', 'SP Trade MT'],
  'guest-04': ['น.ส. ภัทรนันท์ ศรีอุดร', 'SP Trade MT'],
  'guest-05': ['น.ส. รวิษฎา อินทนกูล', 'SP Trade MT'],
  'guest-06': ['น.ส. วรกมล วูวงศ์', 'SP Trade MT'],
  'guest-07': ['น.ส. วิไลภรณ์ สุนไชยา', 'SP Trade MT'],
  'guest-08': ['น.ส. วีรวัลย์ ทิพาระดี', 'SP Trade MT'],
  'guest-09': ['น.ส. ศุภาวรรณ สุทธิพิสิทธิ์ชัย', 'SP Trade MT'],
  'guest-10': ['น.ส. สุวรรณา เพ็ชรรัตน์', 'SP Trade MT'],
  'guest-11': ['นาย พิทวัส ศรีสอาดรักษ์', 'SP Trade MT'],
  'guest-12': ['นาย ศักดา เบ้าตุ่น', 'SP Trade MT'],
  'guest-13': ['น.ส. เกศรินทร์ ดวงแก้ว', 'SP Trade TT'],
  'guest-14': ['น.ส. ชนันปภา พรหมปัทมะ', 'SP Trade TT'],
  'guest-15': ['น.ส. ทิพย์วิมล ไพสิฐศรีสวัสดิ์', 'SP Trade TT'],
  'guest-16': ['น.ส. ธัญญ์นภัส เสถียรเรืองโชติ', 'SP Trade TT'],
  'guest-17': ['น.ส. วัชราภรณ์ พาลี', 'SP Trade TT'],
  'guest-18': ['น.ส. สุญาณี เกษมสวัสดิ์', 'SP Trade TT'],
  'guest-20': ['นาย ชลนิธิ โกมลหิรัญ', 'SP Trade TT'],
  'guest-21': ['นาย นครินทร์ วีรรัตน์', 'SP Trade TT'],
  'guest-22': ['น.ส. สมนึก พาลี', 'SP Trade CRM'],
  'guest-23': ['น.ส. อภิญญา คำประกอบ', 'SP Trade CRM'],
  'guest-24': ['นาง ปนัดดา อุณหะวณิชย์', 'SP Trade CRM'],
  'guest-25': ['นาง ปลัดดา จันทวัฒน์', 'SP Trade CRM'],
  'guest-26': ['นาย กำพล บุญนอก', 'SP Trade CRM'],
  'guest-27': ['นาย จิรวัฒน์ ศรีวิเชียร', 'SP Trade CRM'],
  'guest-28': ['นาย วรรณศักดิ์ พอใจ', 'SP Trade CRM'],
  'guest-29': ['น.ส. กิ่งแก้ว อยู่เย็น', 'SP Supply'],
  'guest-30': ['น.ส. สุปรียา ลาภะ', 'SP Supply'],
  'guest-31': ['นาย นิสิต หวังเมธีกุล', 'SP Supply'],
  'guest-32': ['นาย อดิเทพ เทพส่องแสง', 'SP Supply']
};
const RESPONSE_HEADERS = [
  'ลำดับ', 'Guest ID', 'ชื่อ-นามสกุล', 'ทีม', 'คำตอบ',
  'ส่งครั้งแรก', 'อัปเดตล่าสุด', 'เวลาจากอุปกรณ์', 'Request ID', 'Source', 'User Agent'
];

/** Run once from the Apps Script editor before deployment. */
function setup() {
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (!active) throw new Error('กรุณาเปิด Apps Script จาก Google Sheet ที่ต้องการเก็บผล');
  PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', active.getId());
  ensureSheets_(active);
  SpreadsheetApp.getUi().alert('ตั้งค่าชีต Responses และ Summary เรียบร้อยแล้ว');
}

function doGet() {
  return ContentService.createTextOutput(JSON.stringify({
    ok: true, service: 'Retirement RSVP', event: EVENT.name, respondents: Object.keys(GUESTS).length
  })).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const data = e && e.parameter ? e.parameter : {};
    if (data.website) return json_({ ok: true }); // honeypot: silently ignore bots
    const guest = GUESTS[data.guestId];
    if (!guest) throw new Error('ไม่พบรายชื่อผู้ตอบรับ');
    if (!['attending', 'declined'].includes(data.status)) throw new Error('คำตอบไม่ถูกต้อง');

    const ss = getSpreadsheet_();
    ensureSheets_(ss);
    const sheet = ss.getSheetByName(RESPONSES_SHEET);
    const now = new Date();
    const displayResponse = data.status === 'attending' ? 'เข้าร่วม' : 'ไม่เข้าร่วม';
    const rowNumber = findResponseRow_(sheet, data.guestId);
    const firstSubmitted = rowNumber ? sheet.getRange(rowNumber, 6).getValue() : now;
    const sequence = getGuestSequence_(data.guestId);
    const row = [
      sequence, data.guestId, guest[0], guest[1], displayResponse,
      firstSubmitted, now, data.submittedAt || '', data.requestId || '',
      data.source || 'github-pages', data.userAgent || ''
    ];
    if (rowNumber) sheet.getRange(rowNumber, 1, 1, row.length).setValues([row]);
    else sheet.appendRow(row);
    sheet.getRange(2, 6, Math.max(sheet.getLastRow() - 1, 1), 2).setNumberFormat('dd/MM/yyyy HH:mm:ss');
    SpreadsheetApp.flush();
    return json_({ ok: true, updated: Boolean(rowNumber), guestId: data.guestId });
  } catch (error) {
    console.error(error);
    return json_({ ok: false, message: error.message });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

function getSpreadsheet_() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('ยังไม่ได้รันฟังก์ชัน setup()');
  return SpreadsheetApp.openById(id);
}

function ensureSheets_(ss) {
  let responses = ss.getSheetByName(RESPONSES_SHEET);
  if (!responses) responses = ss.insertSheet(RESPONSES_SHEET);
  responses.getRange(1, 1, 1, RESPONSE_HEADERS.length).setValues([RESPONSE_HEADERS]);
  responses.setFrozenRows(1);
  responses.getRange(1, 1, 1, RESPONSE_HEADERS.length)
    .setBackground('#7c2d12').setFontColor('#ffffff').setFontWeight('bold');
  responses.setColumnWidths(1, RESPONSE_HEADERS.length, 120);
  responses.setColumnWidth(3, 220);
  responses.setColumnWidth(4, 130);
  responses.setColumnWidth(11, 240);

  let summary = ss.getSheetByName(SUMMARY_SHEET);
  if (!summary) summary = ss.insertSheet(SUMMARY_SHEET);
  buildSummary_(summary);
}

function buildSummary_(sheet) {
  sheet.clear();
  sheet.getRange('A1:F1').merge().setValue(EVENT.name + ' — ' + EVENT.date + ' เวลา ' + EVENT.time)
    .setBackground('#7c2d12').setFontColor('#ffffff').setFontWeight('bold').setFontSize(14)
    .setHorizontalAlignment('center');
  sheet.getRange('A2:F2').merge().setValue(EVENT.venue).setHorizontalAlignment('center');
  sheet.getRange('A4:B8').setValues([
    ['รายการ', 'จำนวน'],
    ['ผู้ตอบรับทั้งหมด', Object.keys(GUESTS).length],
    ['เข้าร่วม', '=COUNTIF(Responses!E:E,"เข้าร่วม")'],
    ['ไม่เข้าร่วม', '=COUNTIF(Responses!E:E,"ไม่เข้าร่วม")'],
    ['ยังไม่ตอบ', '=B5-B6-B7']
  ]);
  sheet.getRange('A4:B4').setBackground('#9a3412').setFontColor('#ffffff').setFontWeight('bold');
  sheet.getRange('D4:H9').setValues([
    ['ทีม', 'ทั้งหมด', 'เข้าร่วม', 'ไม่เข้าร่วม', 'ยังไม่ตอบ'],
    ['SP Trade MT', 12, '=COUNTIFS(Responses!D:D,D5,Responses!E:E,"เข้าร่วม")', '=COUNTIFS(Responses!D:D,D5,Responses!E:E,"ไม่เข้าร่วม")', '=E5-F5-G5'],
    ['SP Trade TT', 8, '=COUNTIFS(Responses!D:D,D6,Responses!E:E,"เข้าร่วม")', '=COUNTIFS(Responses!D:D,D6,Responses!E:E,"ไม่เข้าร่วม")', '=E6-F6-G6'],
    ['SP Trade CRM', 7, '=COUNTIFS(Responses!D:D,D7,Responses!E:E,"เข้าร่วม")', '=COUNTIFS(Responses!D:D,D7,Responses!E:E,"ไม่เข้าร่วม")', '=E7-F7-G7'],
    ['SP Supply', 4, '=COUNTIFS(Responses!D:D,D8,Responses!E:E,"เข้าร่วม")', '=COUNTIFS(Responses!D:D,D8,Responses!E:E,"ไม่เข้าร่วม")', '=E8-F8-G8'],
    ['รวม', 31, '=SUM(F5:F8)', '=SUM(G5:G8)', '=SUM(H5:H8)']
  ]);
  sheet.getRange('D4:H4').setBackground('#9a3412').setFontColor('#ffffff').setFontWeight('bold');
  sheet.getRange('A4:B8').setBorder(true,true,true,true,true,true);
  sheet.getRange('D4:H9').setBorder(true,true,true,true,true,true);
  sheet.setColumnWidths(1, 8, 125);
  sheet.setColumnWidth(4, 150);
  sheet.setFrozenRows(2);
}

function findResponseRow_(sheet, guestId) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return 0;
  const ids = sheet.getRange(2, 2, lastRow - 1, 1).getDisplayValues().flat();
  const index = ids.indexOf(guestId);
  return index === -1 ? 0 : index + 2;
}

function getGuestSequence_(guestId) {
  return Object.keys(GUESTS).indexOf(guestId) + 1;
}

function json_(object) {
  return ContentService.createTextOutput(JSON.stringify(object)).setMimeType(ContentService.MimeType.JSON);
}
