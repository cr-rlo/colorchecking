// 백업 파일 다운로드 및 가져오기 UI
(function (CC) {
  "use strict";
  const { $ } = CC.dom;
  const { BACKUP_MAX_BYTES, buildPaletteBackup, parsePaletteBackup, mergePaletteBackup } = CC.backupData;
  const {readCollection,writeCollection}=CC.storage.repository;

  function backupStatus(message,error=false) {
    const status=$("backupStatus");
    status.textContent=message;
    status.classList.toggle("fail",error);
  }

  function exportPaletteBackup() {
    try {
      const backup=buildPaletteBackup(readCollection(true));
      if(!backup.palettes.length) { backupStatus("백업할 팔레트가 아직 없어요."); return; }
      const blob=new Blob([JSON.stringify(backup,null,2)],{type:"application/json"});
      if(blob.size>BACKUP_MAX_BYTES) { backupStatus("백업 데이터가 5MB를 초과하여 내보낼 수 없습니다.",true); return; }
      const url=URL.createObjectURL(blob);
      const link=document.createElement("a");
      link.href=url;
      const date=new Date();
      const stamp=[date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-");
      link.download="ColorCheck-palettes-"+stamp+".json";
      document.body.appendChild(link);
      try { link.click(); } finally { link.remove(); setTimeout(()=>URL.revokeObjectURL(url),1000); }
      backupStatus(backup.palettes.length+"개 팔레트 백업 파일을 만들었어요. 다운로드 폴더에서 확인해 주세요.");
    } catch { backupStatus("보관함을 읽거나 백업 파일을 만들 수 없습니다. 기존 데이터는 변경하지 않았어요.",true); }
  }

  async function importPaletteBackup(file) {
    if(!file) return;
    if(file.size>BACKUP_MAX_BYTES) { backupStatus("5MB 이하의 JSON 백업 파일을 선택해 주세요.",true); return; }
    $("importPalettes").disabled=true;
    try {
      const incoming=parsePaletteBackup(await file.text());
      const merged=mergePaletteBackup(readCollection(true),incoming);
      if(merged.added && !writeCollection(merged.items)) {
        backupStatus("저장 공간 문제로 가져오지 못했어요. 기존 보관함은 그대로입니다.",true);
        return;
      }
      CC.collection.renderSavedPalettes();
      backupStatus("가져오기 완료 · "+merged.added+"개 추가 · "+merged.skipped+"개 중복 제외"+(merged.renamed?" · "+merged.renamed+"개 이름 변경":"")+" · 기존 조합 유지");
    } catch(error) {
      backupStatus("가져오지 못했습니다. "+(error instanceof Error?error.message:"파일을 확인해 주세요."),true);
    } finally {
      $("importPalettes").disabled=false;
    }
  }
  function init() {
    $("exportPalettes").addEventListener("click",exportPaletteBackup);
    $("importPalettes").addEventListener("click",()=>$("paletteBackupFile").click());
    $("paletteBackupFile").addEventListener("change",async event=>{
      const file=event.target.files[0];
      try { await importPaletteBackup(file); }
      finally { event.target.value=""; }
    });
  }

  CC.backup = Object.freeze({ init, exportPaletteBackup, importPaletteBackup });
})(globalThis.ColorCheck);
