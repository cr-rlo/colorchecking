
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

function setResult(id, passed) {
  const element = $(id);

  element.textContent = passed ? "통과" : "미달";
  element.className = passed ? "pass" : "fail";
}

function updateContrast() {
  const background = normalizeHex(bgHex.value);
  const foreground = normalizeHex(textHex.value);

  if (!background || !foreground) return;

  const results = getWcagResults(background, foreground);

  $("contrastRatio").textContent = results.ratio.toFixed(2);

  setResult("aaResult", results.aa);
  setResult("aaLargeResult", results.aaLarge);
  setResult("aaaResult", results.aaa);
  setResult("aaaLargeResult", results.aaaLarge);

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
}

function updateColorsFromHex() {
  const background = normalizeHex(bgHex.value);
  const foreground = normalizeHex(textHex.value);

  if (!background || !foreground) {
    alert("올바른 HEX 색상 코드를 입력해 주세요. 예: #7657E8");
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

  return candidates;
}

function renderRecommendations() {
  const background = normalizeHex(bgHex.value);
  const container = $("recommendations");

  container.innerHTML = "";

  if (!background) return;

  const recommendations = getRecommendedColors(background, 4.5);

  if (recommendations.length === 0) {
    const message = document.createElement("p");
    message.className = "muted";
    message.textContent =
      "현재 배경색에서는 검정과 흰색 모두 기본 기준을 충족하지 못합니다. 배경색을 조정해 보세요.";

    container.appendChild(message);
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
    code.textContent = `${item.hex} · ${item.ratio.toFixed(2)}:1`;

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

function createPalette(baseColor) {
  const hsl = hexToHsl(baseColor);

  return {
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
}

function renderPalette(containerId, colors) {
  const container = $(containerId);

  container.innerHTML = "";

  colors.forEach(color => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "palette-color";

    const swatch = document.createElement("div");
    swatch.className = "palette-color-swatch";
    swatch.style.backgroundColor = color;

    const code = document.createElement("span");
    code.textContent = color;

    item.append(swatch, code);

    item.addEventListener("click", () => {
      if (!navigator.clipboard) {
        alert("클립보드 기능을 사용할 수 없는 환경입니다.");
        return;
      }

      navigator.clipboard.writeText(color)
        .then(() => alert(`${color} 복사 완료`))
        .catch(() => alert("클립보드 복사에 실패했습니다."));
    });

    container.appendChild(item);
  });
}

function generatePalettes() {
  const baseColor = normalizeHex(bgHex.value);

  if (!baseColor) return;

  currentPalettes = createPalette(baseColor);

  renderPalette("analogousPalette", currentPalettes.analogous);
  renderPalette("complementaryPalette", currentPalettes.complementary);
  renderPalette("triadicPalette", currentPalettes.triadic);
}

$("generatePalette").addEventListener("click", generatePalettes);

// ------------------------------------
// 6. 팔레트 저장 및 불러오기
// ------------------------------------

function getSavedPalettes() {
  try {
    const saved = JSON.parse(
      localStorage.getItem("colorcheck-palettes") || "[]"
    );

    if (!Array.isArray(saved)) return [];

    return saved.filter(item =>
      item &&
      typeof item.name === "string" &&
      ["analogous", "complementary", "triadic"].every(key =>
        Array.isArray(item[key]) &&
        item[key].length === 3 &&
        item[key].every(color => normalizeHex(color) !== null)
      )
    );
  } catch {
    return [];
  }
}

function savePalettesToStorage(palettes) {
  localStorage.setItem(
    "colorcheck-palettes",
    JSON.stringify(palettes)
  );
}

function renderSavedPalettes() {
  const container = $("savedPalettes");
  const palettes = getSavedPalettes();

  container.innerHTML = "";

  if (palettes.length === 0) {
    const empty = document.createElement("p");
    empty.className = "muted";
    empty.textContent = "저장된 팔레트가 없습니다.";
    container.appendChild(empty);
    return;
  }

  palettes.forEach((palette, index) => {
    const item = document.createElement("div");
    item.className = "saved-palette";

    const info = document.createElement("div");
    info.className = "saved-palette-info";

    const name = document.createElement("strong");
    name.textContent = palette.name;

    const swatches = document.createElement("div");
    swatches.className = "saved-swatches";

    palette.analogous.forEach(color => {
      const swatch = document.createElement("span");
      swatch.style.backgroundColor = color;
      swatches.appendChild(swatch);
    });

    info.append(name, swatches);

    const actions = document.createElement("div");
    actions.className = "saved-actions";

    const loadButton = document.createElement("button");
    loadButton.type = "button";
    loadButton.className = "small-button";
    loadButton.textContent = "불러오기";

    loadButton.addEventListener("click", () => {
      const colors = palette.analogous;

      bgHex.value = colors[0];
      textHex.value = colors[1];

      updateColorsFromHex();
      alert("팔레트를 불러왔습니다.");
    });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "small-button";
    deleteButton.textContent = "삭제";

    deleteButton.addEventListener("click", () => {
      const updated = getSavedPalettes();

      updated.splice(index, 1);

      savePalettesToStorage(updated);
      renderSavedPalettes();
    });

    actions.append(loadButton, deleteButton);
    item.append(info, actions);

    container.appendChild(item);
  });
}

$("savePalette").addEventListener("click", () => {
  const name = $("paletteName").value.trim();

  if (!name) {
    alert("팔레트 이름을 입력해 주세요.");
    return;
  }

  if (!currentPalettes.analogous.length) {
    generatePalettes();
  }

  const palettes = getSavedPalettes();

  if (palettes.some(item => item.name === name)) {
    alert("이미 사용 중인 이름입니다.");
    return;
  }

  palettes.push({
    name,
    ...currentPalettes
  });

  savePalettesToStorage(palettes);

  $("paletteName").value = "";

  renderSavedPalettes();

  alert("팔레트가 저장되었습니다.");
});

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

  if (colors.length >= 2) {
    currentPalettes = createPalette(colors[0]);

    renderPalette(
      "analogousPalette",
      currentPalettes.analogous
    );

    renderPalette(
      "complementaryPalette",
      currentPalettes.complementary
    );

    renderPalette(
      "triadicPalette",
      currentPalettes.triadic
    );
  }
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
    results.ratio.toFixed(2) + ":1";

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
    status.textContent = "기본 기준 통과";
    status.className = "report-status status-pass";
  } else {
    status.textContent = "색상 조정 필요";
    status.className = "report-status status-fail";
  }

  const advice = $("reportAdvice");

  advice.innerHTML = "";

  const messages = [];

  if (results.aa) {
    messages.push(
      `현재 대비율은 ${results.ratio.toFixed(2)}:1입니다. 일반 글자 기본 기준인 4.5:1을 충족합니다.`
    );
  } else {
    const difference = (4.5 - results.ratio).toFixed(2);

    messages.push(
      `현재 대비율은 ${results.ratio.toFixed(2)}:1입니다. 일반 글자 기본 기준인 4.5:1보다 ${difference}만큼 부족합니다.`
    );

    messages.push(
      "글자색을 더 밝거나 어둡게 조정하거나 배경색을 변경하면 글자가 더 잘 보일 수 있습니다."
    );
  }

  if (results.aaa) {
    messages.push(
      "높은 기준인 7:1도 충족합니다. 일반 글자에 대해 더 엄격한 대비 기준을 만족합니다."
    );
  } else {
    const difference = (7 - results.ratio).toFixed(2);

    messages.push(
      `높은 기준인 7:1은 아직 충족하지 못했습니다. 현재 기준보다 ${difference}만큼 더 높은 대비가 필요합니다.`
    );
  }

  if (results.aaLarge) {
    messages.push(
      "큰 글자에 적용되는 기본 기준 3:1을 충족합니다."
    );
  } else {
    messages.push(
      "큰 글자에 적용되는 기본 기준 3:1도 충족하지 못했습니다."
    );
  }

  if (results.aaaLarge) {
    messages.push(
      "큰 글자에 적용되는 높은 기준 4.5:1도 충족합니다."
    );
  } else {
    messages.push(
      "큰 글자에 적용되는 높은 기준 4.5:1은 충족하지 못했습니다."
    );
  }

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

$("refreshReport").addEventListener("click", () => {
  updateContrast();
  updateVisionSimulation();

  alert("검사 리포트를 갱신했습니다.");
});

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

