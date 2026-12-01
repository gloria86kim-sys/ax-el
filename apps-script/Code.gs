/**
 * AX-EL 워크숍 산출물을 내 드라이브에 저장하는 웹 앱
 * 1) script.google.com 새 프로젝트에 이 코드를 붙여 넣기
 * 2) 프로젝트 설정 > 스크립트 속성에 WORKSHOP_CODE(입장 코드) 추가
 *    (선택) ROOT_FOLDER_ID: 저장할 상위 폴더 ID. 없으면 내 드라이브에 "AX-EL 워크숍 산출물" 폴더를 만듦
 * 3) 배포 > 새 배포 > 웹 앱, 실행: 나, 액세스: 모든 사용자 > 배포 > 권한 승인
 * 4) 웹 앱 URL을 사이트 config.js의 saveUrl에 넣기
 */
const ROOT_NAME = 'AX-EL 워크숍 산출물';

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function rootFolder() {
  const id = PropertiesService.getScriptProperties().getProperty('ROOT_FOLDER_ID');
  if (id) return DriveApp.getFolderById(id);
  const it = DriveApp.getRootFolder().getFoldersByName(ROOT_NAME);
  return it.hasNext() ? it.next() : DriveApp.getRootFolder().createFolder(ROOT_NAME);
}

function sub(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

function put(folder, name, blob) {
  const old = folder.getFilesByName(name);
  while (old.hasNext()) old.next().setTrashed(true);
  return folder.createFile(blob.setName(name));
}

function clean(s) {
  return String(s || '').replace(/[\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) || '산출물';
}

function doPost(e) {
  try {
    const req = JSON.parse(e.postData.contents);
    const code = PropertiesService.getScriptProperties().getProperty('WORKSHOP_CODE');
    if (!code || req.code !== code) return out({ ok: false, error: '입장 코드가 맞지 않아요' });
    const items = Array.isArray(req.items) ? req.items : [req];
    const res = [];
    items.slice(0, 40).forEach(function (it) {
      let f = rootFolder();
      (it.folder || []).forEach(function (n) { f = sub(f, clean(n)); });
      const base = clean(it.name);
      const html = Utilities.newBlob(String(it.html || ''), 'text/html', base + '.html');
      const hf = put(f, base + '.html', html);
      let pf = null;
      if (it.pdf) pf = put(f, base + '.pdf', html.getAs('application/pdf'));
      res.push({ name: base, html: hf.getUrl(), pdf: pf ? pf.getUrl() : '' });
    });
    return out({ ok: true, files: res, folder: rootFolder().getUrl() });
  } catch (err) {
    return out({ ok: false, error: String(err && err.message || err) });
  }
}

function doGet() {
  return out({ ok: true, msg: 'AX-EL 저장 웹 앱이 동작 중이에요' });
}
