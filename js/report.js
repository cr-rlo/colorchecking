// 대비 검사 리포트와 인쇄
(function (CC) {
  "use strict";
  const { $, bgHex, textHex } = CC.dom;
  const { normalizeHex, getWcagResults, formatRatio } = CC.color;
  const { visionTypes, simulateColorVision } = CC.vision;

  function updateReport() {
    const background = normalizeHex(bgHex.value);
    const foreground = normalizeHex(textHex.value);

    if (!background || !foreground) return;

    const results = getWcagResults(background, foreground);

    $("reportRatio").textContent =
      formatRatio(results.ratio) + ":1";

    $("reportAA").textContent =
      results.aa ? "통과" : "미달";

    $("reportAAA").textContent =
      results.aaa ? "통과" : "미달";

    $("reportBgHex").textContent = background;
    $("reportTextHex").textContent = foreground;

    $("reportBgSwatch").style.backgroundColor = background;
    $("reportTextSwatch").style.backgroundColor = foreground;

    const status = $("reportStatus");

    if (results.aa) {
      status.textContent = "WCAG AA 대비 기준 통과";
      status.className = "report-status status-pass";
    } else {
      status.textContent = "색상 조정 필요";
      status.className = "report-status status-fail";
    }

    const advice = $("reportAdvice");

    advice.innerHTML = "";

    const messages = [
      ["WCAG AA (기본 기준 · 일반 글자)", "aaResult"],
      ["WCAG AA (기본 기준 · 큰 글자)", "aaLargeResult"],
      ["WCAG AAA (높은 기준 · 일반 글자)", "aaaResult"],
      ["WCAG AAA (높은 기준 · 큰 글자)", "aaaLargeResult"]
    ].map(([label, id]) => `${label}: ${$(id).textContent}. ${$(id + "Description").textContent}`);

    messages.push("이 검사는 글자와 배경색의 대비만 평가하며, 웹사이트 전체의 WCAG 준수 여부를 판정하지 않습니다.");

    messages.push(
      "색상만으로 정보를 구분하지 말고 텍스트, 아이콘, 테두리 등의 보조 표현을 함께 사용하세요."
    );

    messages.forEach(message => {
      const li = document.createElement("li");

      li.textContent = message;

      advice.appendChild(li);
    });
  }

  function updateReportVision() {
    const background = normalizeHex(bgHex.value);
    const foreground = normalizeHex(textHex.value);

    if (!background || !foreground) return;

    const container = $("reportVisionGrid");

    if (!container) return;

    container.innerHTML = "";

    visionTypes.forEach(item => {
      const simulatedBg = simulateColorVision(
        background,
        item.type
      );

      const simulatedText = simulateColorVision(
        foreground,
        item.type
      );

      const card = document.createElement("div");

      card.className = "report-vision-item";

      const swatch = document.createElement("div");

      swatch.className = "report-vision-swatch";
      swatch.style.backgroundColor = simulatedBg;
      swatch.style.color = simulatedText;

      const sample = document.createElement("span");

      sample.textContent = "가나다 ABC";

      swatch.appendChild(sample);

      const label = document.createElement("span");

      label.textContent = item.label;

      card.append(swatch, label);

      container.appendChild(card);
    });
  }
  function init() {
    $("printReport").addEventListener("click", () => {
      CC.contrast.updateContrast();
      CC.vision.updateVisionSimulation();

      window.print();
    });
  }

  CC.report = Object.freeze({ init, updateReport, updateReportVision });
})(globalThis.ColorCheck);
