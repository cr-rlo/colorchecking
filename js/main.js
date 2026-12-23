// 모든 모듈이 로드된 뒤 초기화합니다.
(function (CC) {
  "use strict";
  CC.contrast.init();
  CC.palette.init();
  CC.collection.init();
  CC.backup.init();
  CC.image.init();
  CC.report.init();
  CC.appearance.init();
  CC.appearance.applyTheme(CC.appearance.getSavedTheme());
  CC.collection.renderSavedPalettes();
  CC.contrast.updateColorsFromHex();
})(globalThis.ColorCheck);
