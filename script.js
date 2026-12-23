
const $ = (id) => document.getElementById(id);

const bgColor = $("bgColor");
const textColor = $("textColor");
const bgHex = $("bgHex");
const textHex = $("textHex");

let currentImageUrl = null;

let currentPalettes = {
  analogous: [],
  complementary: [],
  triadic: []
};

// ------------------------------------
// 1. 색상 변환 및 계산
// ------------------------------------

function normalizeHex(value) {
  if (!value) return null;

  let hex = value.trim();

  if (!hex.startsWith("#")) {
    hex = "#" + hex;
  }

  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) {
    return null;
  }

  return hex.toUpperCase();
}

function hexToRgb(hex) {
  const normalized = normalizeHex(hex);

  if (!normalized) return null;

  return {
    r: parseInt(normalized.slice(1, 3), 16),
    g: parseInt(normalized.slice(3, 5), 16),
    b: parseInt(normalized.slice(5, 7), 16)
  };
}

function rgbToHex(r, g, b) {
  return "#" + [r, g, b]
    .map(value =>
      Math.max(0, Math.min(255, Math.round(value)))
        .toString(16)
        .padStart(2, "0")
    )
    .join("")
    .toUpperCase();
}

function getLuminance(hex) {
  const rgb = hexToRgb(hex);

  if (!rgb) return 0;

  const channels = [rgb.r, rgb.g, rgb.b].map(value => {
    const s = value / 255;

    return s <= 0.04045
      ? s / 12.92
      : Math.pow((s + 0.055) / 1.055, 2.4);
  });

  return (
    0.2126 * channels[0] +
    0.7152 * channels[1] +
    0.0722 * channels[2]
  );
}

function getContrastRatio(background, foreground) {
  const l1 = getLuminance(background);
  const l2 = getLuminance(foreground);

  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);

  return (lighter + 0.05) / (darker + 0.05);
}

function meetsContrast(ratio, threshold) {
  return ratio >= threshold;
}

function hexToHsl(hex) {
  const { r, g, b } = hexToRgb(hex);

  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;

  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);

  let h = 0;
  let s = 0;

  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;

    s = l > 0.5
      ? d / (2 - max - min)
      : d / (max + min);

    switch (max) {
      case red:
        h = (green - blue) / d + (green < blue ? 6 : 0);
        break;

      case green:
        h = (blue - red) / d + 2;
        break;

      case blue:
        h = (red - green) / d + 4;
        break;
    }

    h /= 6;
  }

  return {
    h: h * 360,
    s: s * 100,
    l: l * 100
  };
}

function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s /= 100;
  l /= 100;

  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs((h / 60) % 2 - 1));
  const m = l - c / 2;

  let r = 0;
  let g = 0;
  let b = 0;

  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  return rgbToHex(
    (r + m) * 255,
    (g + m) * 255,
    (b + m) * 255
  );
}

// ------------------------------------
// 2. 접근성 검사
// ------------------------------------

function getWcagResults(background, foreground) {
  const ratio = getContrastRatio(background, foreground);

  return {
    ratio,
    aa: meetsContrast(ratio, 4.5),
    aaLarge: meetsContrast(ratio, 3),
    aaa: meetsContrast(ratio, 7),
    aaaLarge: meetsContrast(ratio, 4.5)
  };
}

function formatRatio(ratio) {
  // 반올림으로 미달 수치가 통과 기준처럼 보이지 않도록 처리
  return (Math.floor(ratio * 100) / 100).toFixed(2);
}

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

  updateReport();
}

// ------------------------------------
// 3. 색상 입력 동기화
// ------------------------------------

function updateColorsFromPicker() {
  bgHex.value = bgColor.value.toUpperCase();
  textHex.value = textColor.value.toUpperCase();

  updateContrast();
  updateRecommendations();
  updateVisionSimulation();
  generatePalettes();
}

function updateColorsFromHex() {
  const background = normalizeHex(bgHex.value);
  const foreground = normalizeHex(textHex.value);

  if (!background || !foreground) {
    alert("올바른 HEX 색상 코드를 입력해 주세요. 예: #7657E8");
    bgHex.value = bgColor.value.toUpperCase();
    textHex.value = textColor.value.toUpperCase();
    return;
  }

  bgHex.value = background;
  textHex.value = foreground;

  bgColor.value = background;
  textColor.value = foreground;

  updateContrast();
  updateRecommendations();
  updateVisionSimulation();
  generatePalettes();
}

bgColor.addEventListener("input", updateColorsFromPicker);
textColor.addEventListener("input", updateColorsFromPicker);

bgHex.addEventListener("change", updateColorsFromHex);
textHex.addEventListener("change", updateColorsFromHex);

$("swapColors").addEventListener("click", () => {
  const previousBackground = bgHex.value;

  bgHex.value = textHex.value;
  textHex.value = previousBackground;

  updateColorsFromHex();
});

// ------------------------------------
// 4. 접근성 색상 추천
// ------------------------------------

function getRecommendedColors(background, threshold) {
  const candidates = [];

  const blackRatio = getContrastRatio(background, "#000000");
  const whiteRatio = getContrastRatio(background, "#FFFFFF");

  if (blackRatio >= threshold) {
    candidates.push({
      hex: "#000000",
      ratio: blackRatio
    });
  }

  if (whiteRatio >= threshold) {
    candidates.push({
      hex: "#FFFFFF",
      ratio: whiteRatio
    });
  }

  return candidates.sort((a,b)=>b.ratio-a.ratio);
}

function recommendationTarget() {
  return $("recommendationTarget").value === "7" ? 7 : 4.5;
}

function targetName(threshold) {
  return threshold === 7 ? "AAA (높은 기준)" : "AA (기본 기준)";
}

function achievedName(ratio) {
  return ratio >= 7 ? "AAA (높은 기준) 충족" : ratio >= 4.5 ? "AA (기본 기준) 충족" : "AA (기본 기준) 미달";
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
      updateColorsFromHex();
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
      updateColorsFromHex();
    });

    container.appendChild(chip);
  });
}

function updateRecommendations() {
  renderRecommendations();
}

// ------------------------------------
// 5. 컬러 팔레트 생성기
// ------------------------------------

function createPalette(baseColor, threshold=4.5) {
  const hsl = hexToHsl(baseColor);

  const groups = {
    analogous: [
      hslToHex(hsl.h - 30, hsl.s, hsl.l),
      baseColor,
      hslToHex(hsl.h + 30, hsl.s, hsl.l)
    ],

    complementary: [
      baseColor,
      hslToHex(hsl.h + 180, hsl.s, hsl.l),
      hslToHex(
        hsl.h + 180,
        hsl.s,
        Math.max(10, Math.min(90, hsl.l + 20))
      )
    ],

    triadic: [
      baseColor,
      hslToHex(hsl.h + 120, hsl.s, hsl.l),
      hslToHex(hsl.h + 240, hsl.s, hsl.l)
    ]
  };
  return Object.fromEntries(Object.entries(groups).map(([key,colors])=>[key,colors.map(color=>adjustBackground(color,threshold))]));
}

// 기준을 충족할 수 없는 배경색만 색상과 채도를 유지하며 명도 조정.
function adjustBackground(background, threshold) {
  if (bestPair(background).ratio >= threshold) return background;
  return accessibleInk(background,[],threshold,color=>bestPair(color).ratio>=threshold);
}

// 각 배경에 가장 높은 대비를 내는 검정 또는 흰색을 선택합니다.
function bestPair(background) {
  const black = getContrastRatio(background, "#000000");
  const white = getContrastRatio(background, "#FFFFFF");
  const foreground = black >= white ? "#000000" : "#FFFFFF";
  return {background: normalizeHex(background), foreground,
    ...getWcagResults(background, foreground)};
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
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

// 페이지와 카드 양쪽에서 4.5:1 이상이 되는 가장 가까운 명도 후보.
function accessibleInk(preferred, surfaces, threshold=4.5, extra=()=>true) {
  const passes = color => surfaces.every(bg => getContrastRatio(bg,color) >= threshold) && extra(color);
  if (passes(preferred)) return preferred;
  const {h,s,l} = hexToHsl(preferred);
  let closest = null, distance = Infinity;
  for (let i = 0; i <= 100; i++) {
    const candidate = hslToHex(h,s,i);
    const delta = Math.abs(hexToHsl(candidate).l-l);
    if (delta < distance && passes(candidate)) {
      closest = candidate;
      distance = delta;
    }
  }
  if (closest) return closest;
  if (passes("#000000")) return "#000000";
  if (passes("#FFFFFF")) return "#FFFFFF";
  throw new Error("조건에 맞는 색상 후보가 없습니다.");
}

// 공통 색상을 용도별 역할에 맞게 구성합니다.
const designPurposes = {
  presentation: {
    label:"프레젠테이션 · PPT",
    roles:{page:"슬라이드 배경",card:"그래프 영역 배경",body:"본문 글자",heading:"제목 글자",button:"그래프 주요 계열",buttonText:"주요 계열 수치",accent:"강조 글자",graphSecondary:"그래프 비교 계열",graphSecondaryText:"비교 계열 수치"},
    pairs:[["슬라이드 제목","page","heading"],["슬라이드 본문","page","body"],["그래프 제목","card","heading"],["그래프 항목명","card","body"],["강조 글자","page","accent"],["주요 계열 수치","button","buttonText"],["비교 계열 수치","graphSecondary","graphSecondaryText"]]
  },
  document:{
    label:"보고서 · 문서",
    roles:{page:"문서 배경",card:"요약 영역 배경",body:"본문 글자",heading:"제목 글자",button:"표 머리글 배경",buttonText:"표 머리글 글자",accent:"강조 글자"},
    pairs:[["문서 제목","page","heading"],["문서 본문","page","body"],["요약 제목","card","heading"],["요약 본문","card","body"],["표 머리글","button","buttonText"],["표 본문","card","body"],["강조 글자","page","accent"]]
  },
  web:{
    label:"웹사이트 · 앱",
    roles:{page:"페이지 배경색",card:"카드 배경색",body:"본문 글자색",heading:"제목 글자색",button:"버튼 배경색",buttonText:"버튼 글자색",accent:"강조 글자색"},
    pairs:[["페이지 제목","page","heading"],["페이지 본문","page","body"],["카드 제목","card","heading"],["카드 본문","card","body"],["버튼 글자","button","buttonText"],["카드 강조 글자","card","accent"],["페이지 강조 글자","page","accent"]]
  },
  poster:{
    label:"포스터 · 카드뉴스",
    roles:{page:"포스터 배경",card:"정보 영역 배경",body:"보조 문구",heading:"메인 문구",button:"포인트 배경",buttonText:"포인트 글자",accent:"강조 문구"},
    pairs:[["메인 문구","page","heading"],["보조 문구","page","body"],["정보 영역 제목","card","heading"],["정보 영역 본문","card","body"],["포인트 글자","button","buttonText"],["강조 문구","page","accent"]]
  }
};
let currentThemePalette = null;
let currentPurpose = "presentation";
function purposeOf(theme) { return theme.purpose || "web"; }
function designConfig(theme) { return designPurposes[purposeOf(theme)]; }

// 주요/비교 계열은 그래프에서 글자와 별개의 요소로 3:1 대비를 확보합니다.
function buildTheme(base, mode, purpose=currentPurpose, threshold=4.5) {
  const dark = mode === "dark";
  const {h,s} = hexToHsl(base);
  // 포스터는 기준색 자체를 큰 배경으로 쓰고, 다른 배경은 낮은 채도의 톤을 사용합니다.
  const page = purpose==="poster"
    ? hslToHex(h,Math.min(s,80),dark?18:92)
    : hslToHex(h, Math.min(s,24), dark ? 10 : 97);
  const card = hslToHex(h, Math.min(s,20), dark ? 15 : 100);
  const surfaces = [page,card];
  const button = accessibleInk(base,surfaces,3,color=>bestPair(color).ratio>=threshold);
  const roles = {page, card,
    body: accessibleInk(hslToHex(h, Math.min(s,20), dark?88:20), surfaces,threshold),
    heading: accessibleInk(hslToHex(h, Math.min(s,65), dark?96:12), surfaces,threshold),
    button, buttonText:bestPair(button).foreground,
    accent:accessibleInk(base,surfaces,threshold)
  };
  if (purpose==="presentation") {
    const other=hslToHex(h+145, Math.max(38,Math.min(75,s)),dark?62:40);
    roles.graphSecondary=accessibleInk(other,[card],3,color=>bestPair(color).ratio>=threshold);
    roles.graphSecondaryText=bestPair(roles.graphSecondary).foreground;
  }
  return {base,mode,purpose,threshold,roles};
}

function themeCSS(theme) {
  const names={page:"page-bg",card:"card-bg",body:"body-text",heading:"heading-text",button:"button-bg",buttonText:"button-text",accent:"accent"};
  return ":root {\n" + Object.entries(names).map(([key,name]) =>
    "  --" + name + ": " + theme.roles[key] + ";"
  ).join("\n") + "\n}";
}
function roleList(theme) {
  return Object.entries(designConfig(theme).roles).map(([key,label])=>label+": "+theme.roles[key]).join("\n");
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

function graphicsForTheme(theme) {
  if(purposeOf(theme)!=="presentation")return [];
  return [["주요 계열 막대 / 그래프 배경","button"],["비교 계열 막대 / 그래프 배경","graphSecondary"]].map(([label,key])=>{
    const background=theme.roles.card, foreground=theme.roles[key];
    const ratio=getContrastRatio(background,foreground);
    return {label,background,foreground,ratio,passed:ratio>=3};
  });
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
    text.append(el("span","",label),makeButton(roles[key],()=>copyPaletteText(roles[key])));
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
  openSave("theme",Object.values(theme.roles),theme);
});

// ------------------------------------
// 6. 팔레트 저장 및 불러오기
// ------------------------------------

const COLLECTION_KEY = "colorcheck-collection-v13";
const paletteTypes = {
  analogous: "유사색", complementary: "보색", triadic: "삼각 배색",
  contrast: "접근성 검사 조합", custom: "사용자 정의", image: "이미지 추출", theme:"디자인 색상 조합"
};
let customColors = [bgColor.value.toUpperCase(), textColor.value.toUpperCase()];
let extractedColors = [];
let pendingSave = null;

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

function readCollection(strict=false) {
  try {
    const raw = localStorage.getItem(COLLECTION_KEY);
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
      try { old = JSON.parse(localStorage.getItem(key) || "[]"); } catch (error) { if (strict) throw error; continue; }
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
    localStorage.setItem(COLLECTION_KEY, JSON.stringify(items));
    return true;
  } catch {
    $("saveMessage").textContent = "브라우저 저장 공간을 사용할 수 없습니다.";
    return false;
  }
}

// ------------------------------------
// 6-1. 보관함 JSON 백업 및 복원
// ------------------------------------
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
    renderSavedPalettes();
    backupStatus("가져오기 완료 · "+merged.added+"개 추가 · "+merged.skipped+"개 중복 제외"+(merged.renamed?" · "+merged.renamed+"개 이름 변경":"")+" · 기존 조합 유지");
  } catch(error) {
    backupStatus("가져오지 못했습니다. "+(error instanceof Error?error.message:"파일을 확인해 주세요."),true);
  } finally {
    $("importPalettes").disabled=false;
  }
}

$("exportPalettes").addEventListener("click",exportPaletteBackup);
$("importPalettes").addEventListener("click",()=>$("paletteBackupFile").click());
$("paletteBackupFile").addEventListener("change",async event=>{
  const file=event.target.files[0];
  try { await importPaletteBackup(file); }
  finally { event.target.value=""; }
});
window.addEventListener("storage",event=>{
  if(event.key===COLLECTION_KEY || event.key===null) renderSavedPalettes();
});

function makeButton(label, action) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "small-button";
  button.textContent = label;
  button.addEventListener("click", action);
  return button;
}

function renderSwatches(container, colors, copy = false) {
  container.replaceChildren();
  colors.forEach(color => {
    const item = document.createElement(copy ? "button" : "div");
    item.className = "collection-swatch";
    if (copy) {
      item.type = "button";
      item.title = color + " 복사";
      item.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(color);
          $("saveMessage").textContent = color + " 복사 완료";
        } catch { $("saveMessage").textContent = "복사할 색상 코드: " + color; }
      });
    }
    const swatch = document.createElement("span");
    swatch.style.backgroundColor = color;
    const code = document.createElement("small");
    code.textContent = color;
    item.append(swatch, code);
    container.appendChild(item);
  });
}

function renderCustomColors() {
  const container = $("customColors");
  container.replaceChildren();
  customColors.forEach((color, index) => {
    const item = document.createElement("div");
    item.className = "custom-color";
    const picker = document.createElement("input");
    picker.type = "color";
    picker.value = color;
    picker.setAttribute("aria-label", (index + 1) + "번 색상");
    const hex = document.createElement("input");
    hex.type = "text";
    hex.maxLength = 7;
    hex.value = color;
    hex.setAttribute("aria-label", (index + 1) + "번 HEX 코드");
    picker.addEventListener("input", () => {
      customColors[index] = picker.value.toUpperCase();
      hex.value = customColors[index];
      renderCustomPairSummary();
    });
    hex.addEventListener("change", () => {
      const value = normalizeHex(hex.value);
      if (!value) {
        hex.value = customColors[index];
        $("saveMessage").textContent = "올바른 HEX 색상 코드를 입력해 주세요.";
        return;
      }
      customColors[index] = value;
      picker.value = hex.value = value;
      renderCustomPairSummary();
    });
    const remove = makeButton("삭제", () => {
      customColors.splice(index, 1);
      renderCustomColors();
    });
    remove.disabled = customColors.length === 1;
    item.append(picker, hex, remove);
    container.appendChild(item);
  });
  $("addCustomColor").disabled = customColors.length >= 10;
  renderCustomPairSummary();
}

function renderCustomPairSummary() {
  renderPairDetails($("customPairSummary"),customColors.map(bestPair),true);
}

function renderPairDetails(container, pairs, recommended=false) {
  container.replaceChildren();
  pairs.forEach(pair => {
    const row=el("div","saved-pair-row");
    const sample=el("span","saved-pair-sample","Aa");
    sample.style.backgroundColor=pair.background;
    sample.style.color=pair.foreground;
    const result=getWcagResults(pair.background,pair.foreground);
    const info=el("div","saved-pair-info", (pair.label ? pair.label+" · " : "")+
      pair.background+" / "+pair.foreground+" · "+formatRatio(result.ratio)+":1 · "+(recommended?achievedName(result.ratio):
      "AA "+(result.aa?"통과":"미달")+" · AAA "+(result.aaa?"통과":"미달")));
    row.append(sample,info);
    container.appendChild(row);
  });
}

function pairsFor(type,colors,theme) {
  if (type==="theme") return designConfig(theme).pairs.map(([label,bg,fg]) => ({
    label, background:theme.roles[bg],foreground:theme.roles[fg]
  }));
  if (type==="contrast") return [{background:colors[0],foreground:colors[1]}];
  return colors.map(bestPair);
}

function loadEditor(colors) {
  customColors = [...colors];
  renderCustomColors();
  $("customEditor").scrollIntoView({block:"center", behavior:"smooth"});
}

function openSave(type, colors, theme=null) {
  if (!validColors(colors)) return;
  pendingSave = {type, colors: colors.map(normalizeHex)};
  if (["analogous","complementary","triadic","theme"].includes(type)) pendingSave.threshold=theme?.threshold||recommendationTarget();
  if (theme) {
    pendingSave.theme = JSON.parse(JSON.stringify(theme));
    pendingSave.graphics = graphicsForTheme(theme);
  }
  pendingSave.pairs = pairsFor(type,pendingSave.colors,pendingSave.theme).map(pair=>({
    ...pair,...getWcagResults(pair.background,pair.foreground)
  }));
  $("saveType").textContent = (type==="theme" ? designConfig(theme).label : paletteTypes[type]) + " · " + colors.length + "개 색상" + (pendingSave.threshold ? " · "+targetName(pendingSave.threshold) : "");
  renderSwatches($("savePreview"), pendingSave.colors);
  const preview=$("savePairPreview");
  preview.replaceChildren();
  pendingSave.pairs.forEach(pair => preview.appendChild(el("p","muted",
    (pair.label?pair.label+" · ":"")+pair.background+" / "+pair.foreground+" · "+formatRatio(pair.ratio)+":1 · "+(type==="contrast"?"AA "+(pair.aa?"통과":"미달"):achievedName(pair.ratio)))));
  (pendingSave.graphics||[]).forEach(item=>preview.appendChild(el("p","muted",item.label+" · "+formatRatio(item.ratio)+":1 · 3:1 기준 "+(item.passed?"통과":"미달"))));
  $("saveName").value = "";
  $("saveError").textContent = "";
  $("saveDialog").showModal();
  $("saveName").focus();
}

$("saveForm").addEventListener("submit", event => {
  event.preventDefault();
  if (!pendingSave) return;
  const name = $("saveName").value.trim();
  if (!name) { $("saveError").textContent = "이름을 입력해 주세요."; return; }
  const items = readCollection();
  if (items.some(p => p.name === name)) {
    $("saveError").textContent = "같은 이름이 있어요. 다른 이름을 입력해 주세요.";
    return;
  }
  const item = {id: Date.now() + "-" + Math.random().toString(36).slice(2),
    name, ...pendingSave};
  if (item.type === "contrast") item.results = getWcagResults(...item.colors);
  if (!writeCollection([item, ...items])) {
    $("saveError").textContent = "저장하지 못했습니다. 브라우저 설정을 확인해 주세요.";
    return;
  }
  $("saveDialog").close();
  $("saveMessage").textContent = '"' + name + '" 저장 완료';
  renderSavedPalettes();
});
$("cancelSave").addEventListener("click", () => $("saveDialog").close());
$("saveDialog").addEventListener("close", () => { pendingSave = null; });
$("saveContrast").addEventListener("click", () => openSave("contrast", [bgColor.value, textColor.value]));
document.querySelectorAll(".save-generated").forEach(button =>
  button.addEventListener("click", () => openSave(button.dataset.palette, currentPalettes[button.dataset.palette]))
);
$("addCustomColor").addEventListener("click", () => {
  if (customColors.length < 10) { customColors.push("#FFFFFF"); renderCustomColors(); }
});
$("useCurrentColors").addEventListener("click", () => {
  customColors = [bgColor.value.toUpperCase(), textColor.value.toUpperCase()];
  renderCustomColors();
});
$("saveCustomPalette").addEventListener("click", () => openSave("custom", customColors));
$("saveImagePalette").addEventListener("click", () => openSave("image", extractedColors));
$("editImagePalette").addEventListener("click", () => loadEditor(extractedColors));

function renderSavedPalettes() {
  const container = $("savedPalettes");
  const palettes = readCollection();
  container.replaceChildren();
  $("savedCount").textContent = palettes.length + "개 저장됨";
  if (!palettes.length) {
    const empty = document.createElement("p");
    empty.className = "muted";
    empty.textContent = "아직 저장한 색상 조합이 없습니다.";
    container.appendChild(empty);
    return;
  }
  palettes.forEach(palette => {
    const item = document.createElement("article");
    item.className = "saved-palette";
    const info = document.createElement("div");
    info.className = "saved-palette-info";
    const name = document.createElement("strong");
    name.textContent = palette.name;
    const detail = document.createElement("p");
    detail.className = "muted saved-detail";
    detail.textContent = (palette.type==="theme" ? designConfig(palette.theme).label : paletteTypes[palette.type]) + " · " + palette.colors.length + "개 색상" + ([4.5,7].includes(palette.threshold) ? " · "+targetName(palette.threshold) : "");
    if (palette.type === "contrast") {
      const result = getWcagResults(...palette.colors);
      detail.textContent += " · 대비율 " + formatRatio(result.ratio) + ":1 · AA 일반 글자 " + (result.aa ? "통과" : "미달");
    }
    const swatches = document.createElement("div");
    swatches.className = "saved-swatches";
    renderSwatches(swatches, palette.colors, true);
    info.append(name, detail, swatches);
    const more=el("details","saved-pair-details");
    more.appendChild(el("summary","",palette.type==="contrast"?"저장한 색상 대비 결과":"색상 조합 및 충족 기준"));
    const lines=el("div","saved-pair-lines");
    // 저장 시 사용한 실제 조합을 다시 평가합니다. 이전 버전은 배경별 추천을 계산합니다.
    const validPairs=Array.isArray(palette.pairs) && palette.pairs.length>0 && palette.pairs.every(pair=>
      pair && typeof pair.background==="string" && typeof pair.foreground==="string" &&
      normalizeHex(pair.background) && normalizeHex(pair.foreground));
    renderPairDetails(lines, validPairs?palette.pairs:pairsFor(palette.type,palette.colors,palette.theme),palette.type!=="contrast");
    if(palette.type==="theme") graphicsForTheme(palette.theme).forEach(item=>
      lines.appendChild(el("p","muted",item.label+" · "+formatRatio(item.ratio)+":1 · 3:1 기준 "+(item.passed?"통과":"미달"))));
    more.appendChild(lines);
    info.appendChild(more);
    const actions = document.createElement("div");
    actions.className = "saved-actions";
    actions.append(
      makeButton(palette.type === "contrast" ? "색상 설정 복원" : palette.type==="theme" ? "디자인 복원" : "편집기에 불러오기", () => {
        if (palette.type === "contrast") {
          bgHex.value = palette.colors[0]; textHex.value = palette.colors[1];
          updateColorsFromHex();
          bgColor.scrollIntoView({block:"center", behavior:"smooth"});
        } else if (palette.type==="theme") {
          $("paletteSync").checked=false;
          $("paletteBase").value=palette.theme.base;
          $("themeMode").value=palette.theme.mode;
          currentPurpose=purposeOf(palette.theme);
          $("recommendationTarget").value=String(palette.theme.threshold||4.5);
          updateRecommendations();
          generatePalettes();
          renderTheme(palette.theme);
          $("themeBuilder").scrollIntoView({block:"start",behavior:"smooth"});
        } else { loadEditor(palette.colors); }
      }),
      makeButton("삭제", () => {
        if (!confirm("이 조합을 삭제할까요?")) return;
        if (writeCollection(readCollection().filter(p => p.id !== palette.id))) {
          renderSavedPalettes();
          $("saveMessage").textContent = "삭제했습니다.";
        }
      })
    );
    item.append(info, actions);
    container.appendChild(item);
  });
}

renderCustomColors();

// ------------------------------------
// 7. 색각 이상 시뮬레이션
// ------------------------------------

const visionMatrices = {
  protan: [
    [0.567, 0.433, 0],
    [0.558, 0.442, 0],
    [0, 0.242, 0.758]
  ],

  deutan: [
    [0.625, 0.375, 0],
    [0.7, 0.3, 0],
    [0, 0.3, 0.7]
  ],

  tritan: [
    [0.95, 0.05, 0],
    [0, 0.433, 0.567],
    [0, 0.475, 0.525]
  ]
};

function simulateColorVision(hex, type) {
  const rgb = hexToRgb(hex);

  if (!rgb) return hex;

  if (type === "normal") return hex;

  const matrix = visionMatrices[type];

  const result = [
    matrix[0][0] * rgb.r +
      matrix[0][1] * rgb.g +
      matrix[0][2] * rgb.b,

    matrix[1][0] * rgb.r +
      matrix[1][1] * rgb.g +
      matrix[1][2] * rgb.b,

    matrix[2][0] * rgb.r +
      matrix[2][1] * rgb.g +
      matrix[2][2] * rgb.b
  ];

  return rgbToHex(...result);
}

const visionTypes = [
  { id: "normal", label: "일반 시야", type: "normal" },
  { id: "protan", label: "적색맹", type: "protan" },
  { id: "deutan", label: "녹색맹", type: "deutan" },
  { id: "tritan", label: "청황색맹", type: "tritan" }
];

function updateVisionSimulation() {
  const background = normalizeHex(bgHex.value);
  const foreground = normalizeHex(textHex.value);

  if (!background || !foreground) return;

  visionTypes.forEach(item => {
    const simulatedBg = simulateColorVision(background, item.type);
    const simulatedText = simulateColorVision(foreground, item.type);

    const box = $(
      "vision" +
      item.id.charAt(0).toUpperCase() +
      item.id.slice(1)
    );

    box.style.backgroundColor = simulatedBg;
    box.style.color = simulatedText;
    box.textContent = "가나다 ABC 123";
  });

  updateReportVision();
}

// ------------------------------------
// 8. 이미지 색상 추출
// ------------------------------------

const imageUpload = $("imageUpload");
const uploadArea = $("uploadArea");

function processUploadedImage(file) {
  $("imageError").textContent = "";

  if (!file) return;

  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    $("imageError").textContent =
      "PNG, JPG, WEBP 형식만 지원합니다.";
    return;
  }

  if (file.size > 10 * 1024 * 1024) {
    $("imageError").textContent =
      "이미지는 10MB 이하만 업로드할 수 있습니다.";
    return;
  }

  renderExtractedColors([]);
  if (currentImageUrl) {
    URL.revokeObjectURL(currentImageUrl);
  }

  currentImageUrl = URL.createObjectURL(file);

  const image = $("uploadedImage");

  image.src = currentImageUrl;
  image.style.display = "block";

  image.onload = () => {
    extractImageColors(image);
  };

  image.onerror = () => {
    $("imageError").textContent =
      "이미지를 불러오지 못했습니다.";
  };
}

function extractImageColors(image) {
  const canvas = document.createElement("canvas");

  const context = canvas.getContext("2d", {
    willReadFrequently: true
  });

  const scale = Math.min(
    120 / image.width,
    120 / image.height,
    1
  );

  canvas.width = Math.max(
    1,
    Math.floor(image.width * scale)
  );

  canvas.height = Math.max(
    1,
    Math.floor(image.height * scale)
  );

  context.drawImage(
    image,
    0,
    0,
    canvas.width,
    canvas.height
  );

  const pixels = context.getImageData(
    0,
    0,
    canvas.width,
    canvas.height
  ).data;

  const colorCounts = new Map();

  for (let i = 0; i < pixels.length; i += 4) {
    const alpha = pixels[i + 3];

    if (alpha < 128) continue;

    const r = Math.round(pixels[i] / 8) * 8;
    const g = Math.round(pixels[i + 1] / 8) * 8;
    const b = Math.round(pixels[i + 2] / 8) * 8;

    const hex = rgbToHex(r, g, b);

    colorCounts.set(
      hex,
      (colorCounts.get(hex) || 0) + 1
    );
  }

  const sortedColors = [...colorCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(item => item[0]);

  renderExtractedColors(sortedColors);
}

function renderExtractedColors(colors) {
  extractedColors = [...colors];
  $("imagePaletteActions").hidden = !colors.length;
  const container = $("extractedColors");

  container.innerHTML = "";

  if (colors.length === 0) {
    container.textContent = "추출할 색상이 없습니다.";
    return;
  }

  colors.forEach((color, index) => {
    const chip = document.createElement("button");

    chip.type = "button";
    chip.className = "color-chip";

    const swatch = document.createElement("div");

    swatch.className = "color-chip-swatch";
    swatch.style.backgroundColor = color;

    const code = document.createElement("span");

    code.className = "color-chip-code";
    code.textContent = color;

    chip.append(swatch, code);

    chip.addEventListener("click", () => {
      if (index === 0) {
        bgHex.value = color;
        bgColor.value = color;
      } else {
        textHex.value = color;
        textColor.value = color;
      }

      updateColorsFromHex();
    });

    container.appendChild(chip);
  });

}

imageUpload.addEventListener("change", event => {
  processUploadedImage(event.target.files[0]);
});

["dragenter", "dragover"].forEach(eventName => {
  uploadArea.addEventListener(eventName, event => {
    event.preventDefault();
    uploadArea.classList.add("dragging");
  });
});

["dragleave", "drop"].forEach(eventName => {
  uploadArea.addEventListener(eventName, event => {
    event.preventDefault();
    uploadArea.classList.remove("dragging");
  });
});

uploadArea.addEventListener("drop", event => {
  const file = event.dataTransfer.files[0];

  processUploadedImage(file);
});

// ------------------------------------
// 9. 접근성 검사 리포트
// ------------------------------------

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



$("printReport").addEventListener("click", () => {
  updateContrast();
  updateVisionSimulation();

  window.print();
});

// ------------------------------------
// 10. 라이트 / 다크 모드
// ------------------------------------

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;

  $("themeToggle").textContent =
    theme === "dark" ? "🌙" : "☀️";

  localStorage.setItem("colorcheck-theme", theme);
}

$("themeToggle").addEventListener("click", () => {
  const currentTheme =
    document.documentElement.dataset.theme || "light";

  applyTheme(
    currentTheme === "light" ? "dark" : "light"
  );
});

// ------------------------------------
// 11. 초기 실행
// ------------------------------------

function initializeApp() {
  const savedTheme =
    localStorage.getItem("colorcheck-theme") || "light";

  applyTheme(savedTheme);

  renderSavedPalettes();
  generatePalettes();
  updateColorsFromHex();
  updateVisionSimulation();
  updateReport();
}

initializeApp();

window.addEventListener("beforeunload", () => {
  if (currentImageUrl) {
    URL.revokeObjectURL(currentImageUrl);
  }
});

