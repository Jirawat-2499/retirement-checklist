/**
 * Google Apps Script backend for the retirement party RSVP form — v3.1.0
 * Supports: status feed, create/update response, cancel response, summary, and activity log.
 */
const RESPONSES_SHEET = 'Responses';
const SUMMARY_SHEET = 'Summary';
const LOG_SHEET = 'Activity Log';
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
const RESPONSE_HEADERS = ['ลำดับ','Guest ID','ชื่อ-นามสกุล','ทีม','คำตอบ','ส่งครั้งแรก','อัปเดตล่าสุด','เวลาจากอุปกรณ์','Request ID','Source','User Agent'];
const LOG_HEADERS = ['เวลาเซิร์ฟเวอร์','การดำเนินการ','Guest ID','ชื่อ-นามสกุล','ทีม','สถานะก่อนหน้า','สถานะใหม่','Request ID','เวลาจากอุปกรณ์','Source'];

/** Run once from the Apps Script editor before deployment. */
function setup() {
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (!active) throw new Error('กรุณาเปิด Apps Script จาก Google Sheet ที่ต้องการเก็บผล');
  PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', active.getId());
  ensureSheets_(active);
  SpreadsheetApp.getUi().alert('ตั้งค่า Responses, Summary และ Activity Log เรียบร้อยแล้ว');
}

/** Public JSON/JSONP endpoint used by GitHub Pages to display current status. */
function doGet(e) {
  try {
    const action = e && e.parameter && e.parameter.action || 'health';
    if (action === 'status') return output_(getStatusPayload_(), e && e.parameter && e.parameter.callback);
    return output_({ ok:true, service:'Retirement RSVP', version:'3.1.0', event:EVENT, respondents:Object.keys(GUESTS).length }, e && e.parameter && e.parameter.callback);
  } catch (error) {
    return output_({ ok:false, message:error.message }, e && e.parameter && e.parameter.callback);
  }
}

/** POST action=save updates/inserts; action=cancel deletes the response row. */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const data = e && e.parameter ? e.parameter : {};
    if (data.website) return json_({ ok:true });
    const guest = GUESTS[data.guestId];
    if (!guest) throw new Error('ไม่พบรายชื่อผู้ตอบรับ');
    const action = data.action || 'save';
    if (!['save','cancel'].includes(action)) throw new Error('การดำเนินการไม่ถูกต้อง');

    const ss = getSpreadsheet_();
    ensureSheets_(ss);
    const sheet = ss.getSheetByName(RESPONSES_SHEET);
    const rowNumber = findResponseRow_(sheet, data.guestId);
    const previousStatus = rowNumber ? String(sheet.getRange(rowNumber, 5).getDisplayValue()) : '';
    const now = new Date();

    if (action === 'cancel') {
      if (rowNumber) sheet.deleteRow(rowNumber);
      appendLog_(ss, now, 'CANCEL', data, guest, previousStatus, 'ยังไม่ตอบรับ');
      SpreadsheetApp.flush();
      return json_({ ok:true, action:'cancel', removed:Boolean(rowNumber), guestId:data.guestId });
    }

    if (!['attending','declined'].includes(data.status)) throw new Error('คำตอบไม่ถูกต้อง');
    const displayResponse = data.status === 'attending' ? 'เข้าร่วม' : 'ไม่เข้าร่วม';
    const firstSubmitted = rowNumber ? sheet.getRange(rowNumber, 6).getValue() : now;
    const row = [getGuestSequence_(data.guestId),data.guestId,guest[0],guest[1],displayResponse,firstSubmitted,now,data.submittedAt||'',data.requestId||'',data.source||'github-pages',data.userAgent||''];
    if (rowNumber) sheet.getRange(rowNumber,1,1,row.length).setValues([row]);
    else sheet.appendRow(row);
    if (sheet.getLastRow() > 1) sheet.getRange(2,6,sheet.getLastRow()-1,2).setNumberFormat('dd/MM/yyyy HH:mm:ss');
    appendLog_(ss, now, rowNumber ? 'UPDATE' : 'CREATE', data, guest, previousStatus, displayResponse);
    SpreadsheetApp.flush();
    return json_({ ok:true, action:'save', updated:Boolean(rowNumber), guestId:data.guestId });
  } catch (error) {
    console.error(error);
    return json_({ ok:false, message:error.message });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

function getStatusPayload_() {
  const ss = getSpreadsheet_();
  const sheet = ss.getSheetByName(RESPONSES_SHEET);
  const responses = [];
  if (sheet && sheet.getLastRow() > 1) {
    const rows = sheet.getRange(2,1,sheet.getLastRow()-1,11).getValues();
    rows.forEach(function(row) {
      const guestId = String(row[1] || '');
      if (!GUESTS[guestId]) return;
      const label = String(row[4] || '');
      const status = label === 'เข้าร่วม' ? 'attending' : label === 'ไม่เข้าร่วม' ? 'declined' : '';
      if (status) responses.push({ guestId:guestId, status:status, updatedAt:toIso_(row[6]) });
    });
  }
  return { ok:true, event:EVENT, total:Object.keys(GUESTS).length, responses:responses, generatedAt:new Date().toISOString() };
}

function getSpreadsheet_() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('ยังไม่ได้รันฟังก์ชัน setup()');
  return SpreadsheetApp.openById(id);
}

function ensureSheets_(ss) {
  let responses = ss.getSheetByName(RESPONSES_SHEET);
  if (!responses) responses = ss.insertSheet(RESPONSES_SHEET);
  responses.getRange(1,1,1,RESPONSE_HEADERS.length).setValues([RESPONSE_HEADERS]);
  responses.setFrozenRows(1);
  responses.getRange(1,1,1,RESPONSE_HEADERS.length).setBackground('#7c2d12').setFontColor('#ffffff').setFontWeight('bold');
  responses.setColumnWidths(1,RESPONSE_HEADERS.length,120); responses.setColumnWidth(3,220); responses.setColumnWidth(4,130); responses.setColumnWidth(11,240);

  let log = ss.getSheetByName(LOG_SHEET);
  if (!log) log = ss.insertSheet(LOG_SHEET);
  log.getRange(1,1,1,LOG_HEADERS.length).setValues([LOG_HEADERS]); log.setFrozenRows(1);
  log.getRange(1,1,1,LOG_HEADERS.length).setBackground('#57534e').setFontColor('#ffffff').setFontWeight('bold');

  let summary = ss.getSheetByName(SUMMARY_SHEET);
  if (!summary) summary = ss.insertSheet(SUMMARY_SHEET);
  buildSummary_(summary);
}

function buildSummary_(sheet) {
  sheet.clear();
  sheet.getRange('A1:H1').merge().setValue(EVENT.name+' — '+EVENT.date+' เวลา '+EVENT.time).setBackground('#7c2d12').setFontColor('#ffffff').setFontWeight('bold').setFontSize(14).setHorizontalAlignment('center');
  sheet.getRange('A2:H2').merge().setValue(EVENT.venue).setHorizontalAlignment('center');
  sheet.getRange('A4:B8').setValues([
    ['รายการ','จำนวน'],['ผู้ตอบรับทั้งหมด',Object.keys(GUESTS).length],['เข้าร่วม','=COUNTIF(Responses!E:E,"เข้าร่วม")'],['ไม่เข้าร่วม','=COUNTIF(Responses!E:E,"ไม่เข้าร่วม")'],['ยังไม่ตอบ','=B5-B6-B7']
  ]);
  sheet.getRange('D4:H9').setValues([
    ['ทีม','ทั้งหมด','เข้าร่วม','ไม่เข้าร่วม','ยังไม่ตอบ'],
    ['SP Trade MT',12,'=COUNTIFS(Responses!D:D,D5,Responses!E:E,"เข้าร่วม")','=COUNTIFS(Responses!D:D,D5,Responses!E:E,"ไม่เข้าร่วม")','=E5-F5-G5'],
    ['SP Trade TT',8,'=COUNTIFS(Responses!D:D,D6,Responses!E:E,"เข้าร่วม")','=COUNTIFS(Responses!D:D,D6,Responses!E:E,"ไม่เข้าร่วม")','=E6-F6-G6'],
    ['SP Trade CRM',7,'=COUNTIFS(Responses!D:D,D7,Responses!E:E,"เข้าร่วม")','=COUNTIFS(Responses!D:D,D7,Responses!E:E,"ไม่เข้าร่วม")','=E7-F7-G7'],
    ['SP Supply',4,'=COUNTIFS(Responses!D:D,D8,Responses!E:E,"เข้าร่วม")','=COUNTIFS(Responses!D:D,D8,Responses!E:E,"ไม่เข้าร่วม")','=E8-F8-G8'],
    ['รวม',31,'=SUM(F5:F8)','=SUM(G5:G8)','=SUM(H5:H8)']
  ]);
  sheet.getRange('A4:B4').setBackground('#9a3412').setFontColor('#ffffff').setFontWeight('bold');
  sheet.getRange('D4:H4').setBackground('#9a3412').setFontColor('#ffffff').setFontWeight('bold');
  sheet.getRange('A4:B8').setBorder(true,true,true,true,true,true); sheet.getRange('D4:H9').setBorder(true,true,true,true,true,true);
  sheet.setColumnWidths(1,8,125); sheet.setColumnWidth(4,150); sheet.setFrozenRows(2);
}

function appendLog_(ss, now, action, data, guest, previousStatus, newStatus) {
  const log = ss.getSheetByName(LOG_SHEET);
  log.appendRow([now,action,data.guestId,guest[0],guest[1],previousStatus,newStatus,data.requestId||'',data.submittedAt||'',data.source||'github-pages']);
  if (log.getLastRow() > 1) log.getRange(2,1,log.getLastRow()-1,1).setNumberFormat('dd/MM/yyyy HH:mm:ss');
}

function findResponseRow_(sheet, guestId) {
  const lastRow = sheet.getLastRow(); if (lastRow < 2) return 0;
  const ids = sheet.getRange(2,2,lastRow-1,1).getDisplayValues().flat();
  const index = ids.indexOf(guestId); return index === -1 ? 0 : index+2;
}
function getGuestSequence_(guestId) { return Object.keys(GUESTS).indexOf(guestId)+1; }
function toIso_(value) { return value instanceof Date ? value.toISOString() : String(value || ''); }
function json_(object) { return ContentService.createTextOutput(JSON.stringify(object)).setMimeType(ContentService.MimeType.JSON); }
function output_(object, callback) {
  const json = JSON.stringify(object);
  if (callback && /^[A-Za-z_$][0-9A-Za-z_$\.]*$/.test(callback)) return ContentService.createTextOutput(callback+'('+json+');').setMimeType(ContentService.MimeType.JAVASCRIPT);
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}
