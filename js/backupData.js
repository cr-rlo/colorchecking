// JSON 백업 스키마, 검증, 중복 병합 (DOM 독립)
(function (CC) {
  "use strict";
  const { normalizeHex, getWcagResults } = CC.color;
  const { purposeOf, designConfig, graphicsForTheme } = CC.engine;
  const { paletteTypes, validColors, validTheme, pairsFor } = CC.model;

  const BACKUP_FORMAT = "ColorCheck.palette-backup";
  const BACKUP_VERSION = 1;
  const BACKUP_MAX_BYTES = 5 * 1024 * 1024;

  function normalizeBackupPalette(p) {
    if (!p || typeof p !== "object" || Array.isArray(p) ||
        typeof p.id !== "string" || !p.id.trim() || p.id.length > 300 ||
        typeof p.name !== "string" || !p.name.trim() || p.name.length > 300 ||
        typeof p.type !== "string" || !Object.hasOwn(paletteTypes,p.type) ||
        !validColors(p.colors) || (p.type==="contrast" && p.colors.length!==2) ||
        (p.threshold!==undefined && ![4.5,7].includes(p.threshold)) ||
        (p.type==="theme" && !validTheme(p.theme))) {
      throw new Error("올바르지 않은 팔레트 정보가 있습니다.");
    }
    const item={id:p.id,name:p.name.trim(),type:p.type,colors:p.colors.map(normalizeHex)};
    if ([4.5,7].includes(p.threshold)) item.threshold=p.threshold;
    if (p.type==="theme") {
      const theme=p.theme;
      const roles=Object.fromEntries(Object.keys(designConfig(theme).roles).map(key=>[key,normalizeHex(theme.roles[key])]));
      item.theme={base:normalizeHex(theme.base),mode:theme.mode,purpose:purposeOf(theme),roles};
      if ([4.5,7].includes(theme.threshold)) item.theme.threshold=theme.threshold;
      if (item.threshold!==undefined && item.threshold!==(item.theme.threshold||4.5)) throw new Error("디자인 추천 기준이 일치하지 않습니다.");
      item.colors=Object.values(roles);
      item.graphics=graphicsForTheme(item.theme);
    }
    // 외부 파일의 검사 결과를 신뢰하지 않고 실제 색상으로 다시 계산합니다.
    item.pairs=pairsFor(item.type,item.colors,item.theme).map(pair=>({
      label:pair.label,background:pair.background,foreground:pair.foreground,
      ...getWcagResults(pair.background,pair.foreground)
    }));
    if (item.type==="contrast") item.results=getWcagResults(...item.colors);
    return item;
  }

  function buildPaletteBackup(items) {
    return {format:BACKUP_FORMAT,version:BACKUP_VERSION,
      exportedAt:new Date().toISOString(),palettes:items.map(normalizeBackupPalette)};
  }

  function parsePaletteBackup(text) {
    let data;
    try { data=JSON.parse(text); } catch { throw new Error("JSON 형식이 올바르지 않습니다."); }
    if (!data || data.format!==BACKUP_FORMAT || data.version!==BACKUP_VERSION || !Array.isArray(data.palettes)) {
      throw new Error("ColorCheck에서 내보낸 지원되는 백업 파일을 선택해 주세요.");
    }
    return data.palettes.map((p,i)=>{
      try { return normalizeBackupPalette(p); }
      catch { throw new Error((i+1)+"번째 팔레트의 정보가 올바르지 않습니다. 기존 보관함은 변경하지 않았어요."); }
    });
  }

  function paletteContentKey(p) {
    return JSON.stringify([p.type,p.colors,p.threshold??null,p.theme??null]);
  }

  function mergePaletteBackup(existing,incoming) {
    // 기존 항목 자체는 수정하지 않습니다. 비교용 데이터만 정규화합니다.
    const result=[...existing];
    const normalized=existing.map(normalizeBackupPalette);
    const ids=new Set(normalized.map(p=>p.id));
    const names=new Set(normalized.map(p=>p.name));
    let added=0,skipped=0,renamed=0;
    for(const p of incoming) {
      const content=paletteContentKey(p);
      const duplicate=normalized.some(old=>paletteContentKey(old)===content &&
        (old.id===p.id || old.name===p.name ||
          (old.name.startsWith(p.name.slice(0,270)+" (가져오기 ") && / \(가져오기 \d+\)$/.test(old.name))));
      if(duplicate) { skipped++; continue; }
      const item={...p};
      if(ids.has(item.id)) {
        do { item.id="import-"+Date.now()+"-"+Math.random().toString(36).slice(2); } while(ids.has(item.id));
      }
      if(names.has(item.name)) {
        let n=2;
        do { item.name=p.name.slice(0,270)+" (가져오기 "+n+")"; n++; } while(names.has(item.name));
        renamed++;
      }
      result.push(item);
      normalized.push(item);
      ids.add(item.id);
      names.add(item.name);
      added++;
    }
    return {items:result,added,skipped,renamed};
  }

  CC.backupData = Object.freeze({ BACKUP_FORMAT, BACKUP_VERSION, BACKUP_MAX_BYTES, normalizeBackupPalette, buildPaletteBackup, parsePaletteBackup, mergePaletteBackup });
})(globalThis.ColorCheck);
