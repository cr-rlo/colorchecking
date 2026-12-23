// 추천 글자색, 접근성 팔레트, 용도별 미리보기 및 복원
(function (CC) {
  "use strict";
  const { $, bgColor, textColor, bgHex, textHex, el, makeButton } = CC.dom;
  const { normalizeHex, getWcagResults, formatRatio } = CC.color;
  const { createPalette, bestPair, adjustBackground, getRecommendedColors, targetName, achievedName, purposeOf, designConfig, buildTheme, graphicsForTheme, themeCSS, roleList } = CC.engine;

  let currentPalettes = {
    analogous: [],
    complementary: [],
    triadic: []
  };
  let currentThemePalette = null;
  let currentPurpose = "presentation";
  function recommendationTarget() {
    return $("recommendationTarget").value === "7" ? 7 : 4.5;
  }
  function renderRecommendations() {
    const background = normalizeHex(bgHex.value);
    const container = $("recommendations");

    container.innerHTML = "";

    if (!background) return;

    const threshold = recommendationTarget();
    const recommendations = getRecommendedColors(background, threshold);

    if (recommendations.length === 0) {
      const message = document.createElement("p");
      message.className = "muted";
      message.textContent =
        "현재 배경색에서는 선택한 높은 기준을 충족하는 글자색이 없습니다. 배경 밝기를 조정하면 충족할 수 있어요.";
      const adjusted = bestPair(adjustBackground(background,threshold));
      container.append(message, makeButton("조정된 배경 "+adjusted.background+" / 글자 "+adjusted.foreground+" 적용", ()=>{
        bgHex.value=adjusted.background;
        textHex.value=adjusted.foreground;
        CC.contrast.updateColorsFromHex();
      }));
      return;
    }

    recommendations.forEach(item => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "color-chip";

      const swatch = document.createElement("div");
      swatch.className = "color-chip-swatch";
      swatch.style.backgroundColor = item.hex;

      const code = document.createElement("span");
      code.className = "color-chip-code";
      code.textContent = `${item.hex} · ${formatRatio(item.ratio)}:1 · ${achievedName(item.ratio)}`;

      chip.append(swatch, code);

      chip.addEventListener("click", () => {
        textHex.value = item.hex;
        textColor.value = item.hex;
        CC.contrast.updateColorsFromHex();
      });

      container.appendChild(chip);
    });
  }

  function updateRecommendations() {
    renderRecommendations();
  }
  async function copyPaletteText(value) {
    try {
      await navigator.clipboard.writeText(value);
      $("paletteStatus").textContent = "복사했습니다.";
      $("themeCopyStatus").textContent = value.startsWith(":root") ? "CSS 변수를 복사했어요." : "색상 코드를 복사했어요.";
    } catch {
      $("paletteStatus").textContent = "자동 복사를 사용할 수 없습니다.";
      $("themeCopyStatus").textContent = "직접 복사 창을 열었어요.";
      window.prompt("직접 복사해 주세요.", value);
    }
  }

  function statusLabel(label, passed) {
    return el("span", "pair-status " + (passed ? "pass" : "fail"), label + " " + (passed ? "통과" : "미달"));
  }

  function renderPalette(containerId, colors) {
    const container = $(containerId);
    container.replaceChildren();
    colors.forEach(color => {
      const pair = bestPair(color);
      const card = el("article", "pair-card");
      const sample = el("div", "pair-sample", "가독성 미리보기 Aa");
      sample.style.backgroundColor = pair.background;
      sample.style.color = pair.foreground;
      const body = el("div", "pair-body");
      for (const [label, hex] of [["배경색", pair.background], ["추천 글자색", pair.foreground]]) {
        const row = el("div", "pair-line");
        const code = makeButton(hex, () => copyPaletteText(hex));
        code.className = "hex-copy";
        code.title = label + " 복사";
        code.setAttribute("aria-label",label+" "+hex+" 복사");
        row.append(el("span", "", label), code);
        body.appendChild(row);
      }
      const ratio = el("div", "pair-ratio");
      ratio.append(el("span", "", "색상 대비율"), el("strong", "", formatRatio(pair.ratio) + ":1"));
      const status = el("div", "pair-status-row");
      status.append(statusLabel(achievedName(pair.ratio).replace(/ 충족$| 미달$/,""), pair.ratio>=recommendationTarget()));
      body.append(ratio, status);
      body.append(el("p", "pair-note", pair.aaa ? "일반 글자의 높은 기준까지 충족해요." : "일반 글자에 사용할 수 있는 기본 기준을 충족해요."));
      card.append(sample, body);
      container.appendChild(card);
    });
  }
  function renderDesignExample(example, theme) {
    const purpose=purposeOf(theme);
    example.replaceChildren();
    example.dataset.purpose=purpose;
    const top=el("div","theme-example-top");
    top.append(el("strong","",designConfig(theme).label),el("span","","사용 예시"));
    const body=el("div","theme-example-body");
    if (purpose==="presentation") {
      body.append(el("p","design-kicker","프로젝트 성과 발표"),
        el("h4","","성과 분석 및 향후 계획"),
        el("p","","주요 지표의 변화를 한눈에 확인합니다."));
      const chart=el("div","theme-example-card");
      chart.appendChild(el("h5","","주요 성과 비교"));
      const columns=el("div","design-chart");
      [["1분기",40,"secondary"],["2분기",60,"primary"],["3분기",55,"secondary"],["4분기",85,"primary"]].forEach(([name,value,kind])=>{
        const col=el("div","design-bar-col");
        const track=el("div","design-bar-track");
        const bar=el("div","design-bar "+kind,String(value));
        bar.style.height=value+"%";
        track.appendChild(bar);
        col.append(track,el("span","design-bar-label",name));
        columns.appendChild(col);
      });
      chart.appendChild(columns);
      body.appendChild(chart);
    } else if (purpose==="document") {
      body.append(el("h4","","프로젝트 결과 보고서"),
        el("p","design-kicker","1. 프로젝트 개요"),
        el("p","","프로젝트의 목적, 진행 과정 및 주요 결과를 정리합니다."));
      const summary=el("div","theme-example-card");
      summary.append(el("h5","","핵심 요약"),el("p","","주요 목표 달성 여부와 개선 사항을 확인합니다."));
      const table=el("table","design-doc-table");
      const head=el("thead"), header=el("tr");
      ["구분","결과"].forEach(v=>header.appendChild(el("th","",v)));
      head.appendChild(header);
      const rows=el("tbody");
      [["문서 검토","완료"],["결과 정리","진행 중"]].forEach(values=>{
        const row=el("tr");values.forEach(v=>row.appendChild(el("td","",v)));rows.appendChild(row);
      });
      table.append(head,rows);
      body.append(summary,table);
    } else if (purpose==="poster") {
      body.append(el("p","design-kicker","디자인 워크숍"),
        el("h4","","색상이 만드는 변화"),
        el("p","","보기 좋은 색상과 읽기 좋은 색상을 함께 찾아보세요."),
        el("span","theme-example-button","포인트 문구"));
      const info=el("div","theme-example-card poster-info");
      info.append(el("h5","","누구나 참여할 수 있어요"),el("p","","색상 조합과 가독성의 기본 원리를 함께 알아봅니다."));
      body.appendChild(info);
    } else {
      body.append(el("h4","","읽기 좋은 디자인을 시작하세요."),el("p","","페이지의 배경색, 글자색, 버튼 색상이 함께 사용되는 예시입니다."));
      const card=el("div","theme-example-card");
      card.append(el("h5","","콘텐츠 카드"),el("p","","내용을 읽기 쉽게 만드는 색상 조합입니다."),
        el("span","theme-example-link","강조 글자 예시"),
        el("span","theme-example-button","버튼 색상 예시"));
      body.appendChild(card);
    }
    example.append(top,body);
  }
  function renderTheme(theme) {
    currentThemePalette = theme;
    currentPurpose = purposeOf(theme);
    const config=designConfig(theme);
    const {roles} = theme;
    document.querySelectorAll("button[data-purpose]").forEach(button=>{
      button.setAttribute("aria-pressed",String(button.dataset.purpose===currentPurpose));
    });
    $("copyThemeCss").hidden=currentPurpose!=="web";
    $("themeCopyStatus").textContent="";
    const example = $("themeExample");
    Object.entries(roles).forEach(([key,value]) => example.style.setProperty("--preview-"+key,value));
    renderDesignExample(example,theme);
    const roleContainer = $("themeRoles");
    roleContainer.replaceChildren();
    Object.entries(config.roles).forEach(([key,label]) => {
      const card=el("div","theme-role");
      const swatch=el("span","theme-role-swatch");
      swatch.style.backgroundColor = roles[key];
      const text=el("div","theme-role-text");
      const copyButton=makeButton(roles[key],()=>copyPaletteText(roles[key]));
      copyButton.setAttribute("aria-label",label+" "+roles[key]+" 복사");
      text.append(el("span","",label),copyButton);
      card.append(swatch,text);
      roleContainer.appendChild(card);
    });
    const checks=$("themeChecks");
    checks.replaceChildren();
    config.pairs.forEach(([label,bg,fg]) => {
      const result=getWcagResults(roles[bg],roles[fg]);
      const row=el("div","theme-check");
      const left=el("div","theme-check-info");
      left.append(el("strong","",label),el("small","",roles[bg]+" / "+roles[fg]));
      const right=el("div","theme-check-result");
      right.append(el("strong","",formatRatio(result.ratio)+":1"),
        statusLabel(result.ratio >= (theme.threshold||4.5) ? achievedName(result.ratio).replace(/ 충족$/,"") : targetName(theme.threshold||4.5),result.ratio >= (theme.threshold||4.5)));
      row.append(left,right);
      checks.appendChild(row);
    });
    graphicsForTheme(theme).forEach(({label,background,foreground,ratio})=>{
      const row=el("div","theme-check");
      const left=el("div","theme-check-info");
      left.append(el("strong","",label),el("small","",background+" / "+foreground+" · 그래픽 대비 참고 기준 3:1"));
      const right=el("div","theme-check-result");
      right.append(el("strong","",formatRatio(ratio)+":1"),statusLabel("3:1 기준",ratio>=3));
      row.append(left,right);checks.appendChild(row);
    });
    $("themeNotice").textContent = currentPurpose==="web"
      ?"선택한 일반 글자 대비 기준을 적용합니다. 웹 접근성 전체를 보장하지는 않습니다."
      :"WCAG는 웹 접근성 기준이며 이 결과는 "+config.label+"의 색상 가독성을 위한 참고 지표입니다. 실제 화면·인쇄·투사 환경은 별도로 확인하세요.";
  }

  function generatePalettes() {
    const picker=$("paletteBase");
    picker.disabled=$("paletteSync").checked;
    if ($("paletteSync").checked) picker.value=bgColor.value;
    const baseColor=normalizeHex(picker.value);
    if (!baseColor) return;
    $("paletteBaseHex").textContent=baseColor;
    const threshold=recommendationTarget();
    currentPalettes=createPalette(baseColor,threshold);
    const original=createPalette(baseColor,4.5);
    const adjusted=Object.keys(original).some(key=>original[key].some((color,i)=>color!==currentPalettes[key][i]));
    $("paletteTargetNotice").textContent=targetName(threshold)+" · "+threshold+":1 이상"+(adjusted?" · 기준 충족을 위해 일부 배경색의 밝기를 조정했어요.":" · 모든 배경색을 그대로 유지했어요.");
    renderPalette("analogousPalette",currentPalettes.analogous);
    renderPalette("complementaryPalette",currentPalettes.complementary);
    renderPalette("triadicPalette",currentPalettes.triadic);
    renderTheme(buildTheme(baseColor,$("themeMode").value,currentPurpose,threshold));
  }
  function init() {
    $("recommendationTarget").addEventListener("change",()=>{updateRecommendations();generatePalettes();});
    $("paletteBase").addEventListener("input",generatePalettes);
    $("paletteSync").addEventListener("change",generatePalettes);
    $("themeMode").addEventListener("change",generatePalettes);
    document.querySelectorAll("button[data-purpose]").forEach(button=>button.addEventListener("click",()=>{
      currentPurpose=button.dataset.purpose;
      generatePalettes();
    }));
    $("copyThemeColors").addEventListener("click",()=>copyPaletteText(roleList(currentThemePalette)));
    $("copyThemeCss").addEventListener("click",()=>{
      if(currentPurpose==="web")copyPaletteText(themeCSS(currentThemePalette));
    });
    $("saveThemePalette").addEventListener("click",()=>{
      const theme=currentThemePalette;
      CC.collection.openSave("theme",Object.values(theme.roles),theme);
    });
  }

  function getPalette(type) { return [...(currentPalettes[type] || [])]; }
  function restoreTheme(theme) {
    $("paletteSync").checked=false;
    $("paletteBase").value=theme.base;
    $("themeMode").value=theme.mode;
    currentPurpose=purposeOf(theme);
    $("recommendationTarget").value=String(theme.threshold||4.5);
    updateRecommendations();
    generatePalettes();
    renderTheme(theme);
    $("themeBuilder").scrollIntoView({block:"start",behavior:"smooth"});
  }

  CC.palette = Object.freeze({ init, recommendationTarget, updateRecommendations, generatePalettes, renderTheme, restoreTheme, getPalette });
})(globalThis.ColorCheck);
