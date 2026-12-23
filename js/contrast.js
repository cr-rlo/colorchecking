// 대비 검사 UI, 색상 입력과 교체
(function (CC) {
  "use strict";
  const { $, bgColor, textColor, bgHex, textHex } = CC.dom;
  const { normalizeHex, getWcagResults, formatRatio } = CC.color;

  function setResult(id, passed, ratio, threshold, basicThreshold, large) {
    const element = $(id);
    element.textContent = passed ? "통과" : "미달";
    element.className = passed ? "pass" : "fail";
    const description = $(id + "Description");
    const size = large ? "큰 글자" : "일반 글자";
    const advanced = threshold > basicThreshold;
    const current = formatRatio(ratio);
    if (passed) {
      description.textContent = `${threshold}:1 이상의 대비율을 충족했어요. ${size}에 적용되는 ${advanced ? "높은" : "기본"} 대비 기준을 만족합니다.`;
    } else if (advanced && ratio >= basicThreshold) {
      description.textContent = `기본 기준은 충족했어요. 더 높은 기준까지 통과하려면 ${threshold}:1 이상의 대비율이 필요해요.`;
    } else {
      description.textContent = `현재 ${current}:1입니다. ${size}의 ${advanced ? "높은" : "기본"} 기준을 통과하려면 ${threshold}:1 이상이 필요해요. 글자색과 배경색의 차이를 더 크게 조정해 보세요.`;
    }
  }

  function updateContrast() {
    const background = normalizeHex(bgHex.value);
    const foreground = normalizeHex(textHex.value);

    if (!background || !foreground) return;

    const results = getWcagResults(background, foreground);

    $("contrastRatio").textContent = formatRatio(results.ratio);

    setResult("aaResult", results.aa, results.ratio, 4.5, 4.5, false);
    setResult("aaLargeResult", results.aaLarge, results.ratio, 3, 3, true);
    setResult("aaaResult", results.aaa, results.ratio, 7, 4.5, false);
    setResult("aaaLargeResult", results.aaaLarge, results.ratio, 4.5, 3, true);

    $("previewBox").style.backgroundColor = background;
    $("previewBox").style.color = foreground;

    CC.report.updateReport();
  }

  // ------------------------------------
  function clearHexMessage() {
    bgHex.setAttribute("aria-invalid","false");
    textHex.setAttribute("aria-invalid","false");
    $("hexMessage").textContent="";
  }

  function updateColorsFromPicker() {
    clearHexMessage();
    bgHex.value = bgColor.value.toUpperCase();
    textHex.value = textColor.value.toUpperCase();

    updateContrast();
    CC.palette.updateRecommendations();
    CC.vision.updateVisionSimulation();
    CC.palette.generatePalettes();
  }

  function updateColorsFromHex() {
    const background = normalizeHex(bgHex.value);
    const foreground = normalizeHex(textHex.value);

    if (!background || !foreground) {
      clearHexMessage();
      bgHex.value=bgColor.value.toUpperCase();
      textHex.value=textColor.value.toUpperCase();
      $("hexMessage").textContent="HEX 코드는 예: #7657E8처럼 입력하세요. 잘못된 입력은 마지막 유효한 색상으로 되돌렸어요.";
      return;
    }

    clearHexMessage();
    bgHex.value = background;
    textHex.value = foreground;

    bgColor.value = background;
    textColor.value = foreground;

    updateContrast();
    CC.palette.updateRecommendations();
    CC.vision.updateVisionSimulation();
    CC.palette.generatePalettes();
  }
  function init() {
    bgColor.addEventListener("input", updateColorsFromPicker);
    textColor.addEventListener("input", updateColorsFromPicker);

    bgHex.addEventListener("change", updateColorsFromHex);
    textHex.addEventListener("change", updateColorsFromHex);
    [bgHex,textHex].forEach(input=>input.addEventListener("keydown",event=>{
      if(event.key==="Enter") { event.preventDefault(); updateColorsFromHex(); }
    }));

    $("swapColors").addEventListener("click", () => {
      const previousBackground = bgHex.value;

      bgHex.value = textHex.value;
      textHex.value = previousBackground;

      updateColorsFromHex();
    });
  }

  CC.contrast = Object.freeze({ init, updateContrast, updateColorsFromHex, updateColorsFromPicker });
})(globalThis.ColorCheck);
