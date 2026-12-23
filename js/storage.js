// 브라우저 저장소와 이전 버전 마이그레이션
(function (CC) {
  "use strict";
  const { normalizeHex } = CC.color;
  const { paletteTypes, validColors, validTheme } = CC.model;

  const COLLECTION_KEY = "colorcheck-collection-v13";

  function createLocalRepository(getStorage = () => globalThis.localStorage) {
    function readCollection(strict=false) {
      try {
        const raw = getStorage().getItem(COLLECTION_KEY);
        if (raw !== null) {
          const data = JSON.parse(raw);
          if (!Array.isArray(data)) {
            if (strict) throw new Error("기존 보관함 형식이 올바르지 않습니다.");
            return [];
          }
          const valid = data.filter(p => p && typeof p.id === "string" &&
            typeof p.name === "string" && Object.hasOwn(paletteTypes, p.type) &&
            validColors(p.colors) && (p.type !== "contrast" || p.colors.length === 2) &&
            (p.type !== "theme" || validTheme(p.theme)));
          if (strict && valid.length !== data.length) throw new Error("기존 보관함에 읽을 수 없는 조합이 있습니다.");
          return valid;
        }
        // V12 및 이전 구조는 각 배색을 별도 항목으로 보존합니다.
        const migrated = [];
        for (const key of ["colorcheck-palettes", "colorcheck-saved-palettes"]) {
          let old;
          try { old = JSON.parse(getStorage().getItem(key) || "[]"); } catch (error) { if (strict) throw error; continue; }
          if (!Array.isArray(old)) { if (strict) throw new Error("이전 보관함 형식이 올바르지 않습니다."); continue; }
          old.forEach((p, i) => {
            if (!p || typeof p.name !== "string") return;
            const groups = p.colors || p;
            for (const type of ["analogous", "complementary", "triadic"]) {
              if (!validColors(groups[type])) continue;
              migrated.push({id: key + "-" + i + "-" + type,
                name: p.name + " · " + paletteTypes[type], type,
                colors: groups[type].map(normalizeHex)});
            }
          });
        }
        return migrated;
      } catch (error) {
        if (strict) throw error;
        return [];
      }
    }

    function writeCollection(items) {
      try {
        getStorage().setItem(COLLECTION_KEY, JSON.stringify(items));
        return true;
      } catch {
        return false;
      }
    }

    return Object.freeze({ readCollection, writeCollection });
  }
  const repository = createLocalRepository();

  CC.storage = Object.freeze({ COLLECTION_KEY, createLocalRepository, repository });
})(globalThis.ColorCheck);
