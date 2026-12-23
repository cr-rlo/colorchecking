// 팔레트 데이터 유형, 검증 및 대비 조합
(function (CC) {
  "use strict";
  const { normalizeHex } = CC.color;
  const { bestPair, designPurposes, purposeOf, designConfig } = CC.engine;

  const paletteTypes = {
    analogous: "유사색", complementary: "보색", triadic: "삼각 배색",
    contrast: "접근성 검사 조합", custom: "사용자 정의", image: "이미지 추출", theme:"디자인 색상 조합"
  };
  function validColors(colors) {
    return Array.isArray(colors) && colors.length >= 1 && colors.length <= 10 &&
      colors.every(color => typeof color === "string" && normalizeHex(color));
  }

  function validTheme(theme) {
    return theme && typeof theme.base === "string" && normalizeHex(theme.base) &&
      ["light","dark"].includes(theme.mode) && theme.roles &&
      Object.hasOwn(designPurposes,purposeOf(theme)) &&
      (theme.threshold===undefined || [4.5,7].includes(theme.threshold)) &&
      Object.keys(designConfig(theme).roles).every(key => typeof theme.roles[key] === "string" && normalizeHex(theme.roles[key]));
  }
  function pairsFor(type,colors,theme) {
    if (type==="theme") return designConfig(theme).pairs.map(([label,bg,fg]) => ({
      label, background:theme.roles[bg],foreground:theme.roles[fg]
    }));
    if (type==="contrast") return [{background:colors[0],foreground:colors[1]}];
    return colors.map(bestPair);
  }

  CC.model = Object.freeze({ paletteTypes, validColors, validTheme, pairsFor });
})(globalThis.ColorCheck);
