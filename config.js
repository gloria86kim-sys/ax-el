// Supabase 프로젝트 설정 (Project Settings > API 에서 복사)
// anon key는 브라우저에 공개되는 키이며, 실제 쓰기 권한은 schema.sql의 RLS 정책과 워크숍 입장 코드로 제한됨
window.SAVE_DKU = {
  supabaseUrl: 'https://kiwywkrlgyewtzdpkggn.supabase.co',        // 예: https://abcdefgh.supabase.co
  supabaseAnonKey: 'sb_publishable_hibLNx5kzD-ZKmoaNEkMKA_dRB52KNk',    // anon public key
  aiFunction: 'ai',       // Edge Function 이름
  driveFunction: 'quick-function',  // 드라이브 강의계획서 함수(대시보드 표시 이름은 drive)
  saveUrl: 'https://script.google.com/macros/s/AKfycbyqBpG0_ZW2KrTXQ0KG6lYzJPbZ6BL_LRlEvz3GkQq6TA5IDlkUipBo-u4Z7zTbEs9G/exec'  // 산출물 드라이브 저장용 Apps Script 웹 앱 주소(apps-script/Code.gs)
};
