
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

const backgroundColor = $("#backgroundColor");
const textColor = $("#textColor");
const backgroundHex = $("#backgroundHex");
const textHex = $("#textHex");
const previewCard = $("#previewCard");

const STORAGE_KEY = "colorcheck-saved-palettes";
const THEME_KEY = "colorcheck-theme";

let currentPalettes = {
  analogous: [],
  complementary: [],
  triadic: []
};

let currentVision = "normal";
let extractedColors = [];
let currentImageUrl = null;

// -------------------------------------
// HEX / RGB 변환
// -------------------------------------

function isValidHex(hex) {
  return typeof hex === "string" && /^#[0-9a-fA-F]{6}$/.test(hex);
}

function hexToRgb(hex) {
  if (!isValidHex(hex)) return null;

  return {
    r: parseInt(hex.slice(1, 3), 16),
    g: parseInt(hex.slice(3, 5), 16),
    b: parseInt(hex.slice(5, 7), 16)
  };
}

function rgbToHex({ r, g, b }) {
  const toHex = value =>
    Math.round(Math.max(0, Math.min(255, value)))
      .toString(16).padStart(2, "0");

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function normalizeHex(hex) {
  const value = hex.trim();
  if (/^[0-9a-fA-F]{6}$/.test(value)) return `#${value}`;
  return value.toUpperCase();
}

// -------------------------------------
// 대비율 계산
// -------------------------------------

function getLuminance(hex) {
  const rgb = hexToRgb(hex);

  const channels = [rgb.r, rgb.g, rgb.b].map(value => {
    const c = value / 255;
    return c <= 0.04045
      ? c / 12.92
      : Math.pow((c + 0.055) / 1.055, 2.4);
  });

  return 0.2126 * channels[0] +
    0.7152 * channels[1] +
    0.0722 * channels[2];
}

function calculateContrast(bg, fg) {
  const l1 = getLuminance(bg);
  const l2 = getLuminance(fg);

  return (Math.max(l1, l2) + 0.05) /
    (Math.min(l1, l2) + 0.05);
}

function showResult() {
  const bg = backgroundColor.value;
  const fg = textColor.value;
  const ratio = calculateContrast(bg, fg);

  $("#contrastRatio").textContent = `${ratio.toFixed(2)}:1`;

  const results = [
    ["AA 일반 텍스트", ratio >= 4.5],
    ["AA 큰 텍스트", ratio >= 3],
    ["AAA 일반 텍스트", ratio >= 7],
    ["AAA 큰 텍스트", ratio >= 4.5]
  ];

  $("#wcagResults").replaceChildren();

  results.forEach(([label, passed]) => {
    const item = document.createElement("div");
    item.className = "wcag-item";

    const name = document.createElement("span");
    name.textContent = label;

    const status = document.createElement("strong");
    status.className = passed ? "pass" : "fail";
    status.textContent = passed ? "PASS ✓" : "FAIL ✕";

    item.append(name, status);
    $("#wcagResults").appendChild(item);
  });

  $("#contrastMessage").textContent =
    ratio >= 4.5
      ? "일반 텍스트에 대한 WCAG AA 기준을 충족합니다."
      : "가독성을 높이려면 대비율을 개선해 보세요.";

  previewCard.style.backgroundColor = bg;
  previewCard.style.color = fg;

  $("#previewBackground").textContent = bg;
  $("#previewText").textContent = fg;

  updateSimulation();
}

// -------------------------------------
// 색상 입력
// -------------------------------------

function updateColor(source) {
  if (source === "backgroundHex") {
    const value = normalizeHex(backgroundHex.value);
    if (!isValidHex(value)) {
      $("#contrastMessage").textContent = "올바른 HEX 색상 코드를 입력해 주세요.";
      return;
    }
    backgroundColor.value = value;
  }

  if (source === "textHex") {
    const value = normalizeHex(textHex.value);
    if (!isValidHex(value)) {
      $("#contrastMessage").textContent = "올바른 HEX 색상 코드를 입력해 주세요.";
      return;
    }
    textColor.value = value;
  }

  backgroundHex.value = backgroundColor.value.toUpperCase();
  textHex.value = textColor.value.toUpperCase();

  showResult();
}

backgroundColor.addEventListener("input", () => updateColor());
textColor.addEventListener("input", () => updateColor());
backgroundHex.addEventListener("change", () => updateColor("backgroundHex"));
textHex.addEventListener("change", () => updateColor("textHex"));

$("#swapButton").addEventListener("click", () => {
  const temp = backgroundColor.value;
  backgroundColor.value = textColor.value;
  textColor.value = temp;
  updateColor();
});

// -------------------------------------
// 접근성 색상 추천
// -------------------------------------

function findClosestPassingColor(bg, original, target) {
  const endpoints = ["#000000", "#FFFFFF"];
  const originalRgb = hexToRgb(original);
  const candidates = [];

  endpoints.forEach(endpoint => {
    if (calculateContrast(bg, endpoint) < target) return;

    const endRgb = hexToRgb(endpoint);
    let low = 0;
    let high = 1;
    let best = endpoint;

    for (let i = 0; i < 24; i++) {
      const mid = (low + high) / 2;

      const candidate = rgbToHex({
        r: originalRgb.r + (endRgb.r - originalRgb.r) * mid,
        g: originalRgb.g + (endRgb.g - originalRgb.g) * mid,
        b: originalRgb.b + (endRgb.b - originalRgb.b) * mid
      });

      if (calculateContrast(bg, candidate) >= target) {
        best = candidate;
        high = mid;
      } else {
        low = mid;
      }
    }

    candidates.push({
      color: best,
      distance: Math.abs(originalRgb.r - endRgb.r) +
        Math.abs(originalRgb.g - endRgb.g) +
        Math.abs(originalRgb.b - endRgb.b)
    });
  });

  candidates.sort((a, b) => a.distance - b.distance);
  return candidates[0]?.color || null;
}

function renderRecommendations(level) {
  const target = level === "aaa" ? 7 : 4.5;
  const recommended = findClosestPassingColor(
    backgroundColor.value,
    textColor.value,
    target
  );

  const container = $("#recommendations");
  container.replaceChildren();

  if (!recommended) {
    $("#recommendationMessage").textContent =
      "현재 배경색에서는 이 기준을 만족하는 검정 또는 흰색 계열을 찾을 수 없습니다.";
    return;
  }

  $("#recommendationMessage").textContent =
    `${level.toUpperCase()} 기준 ${target}:1 이상을 충족하는 색상입니다.`;

  const item = document.createElement("div");
  item.className = "recommendation-item";

  const info = document.createElement("div");
  info.className = "recommendation-color";

  const swatch = document.createElement("div");
  swatch.className = "recommendation-swatch";
  swatch.style.backgroundColor = recommended;

  const label = document.createElement("span");
  label.textContent = recommended;

  info.append(swatch, label);

  const apply = document.createElement("button");
  apply.textContent = "적용하기";
  apply.addEventListener("click", () => {
    textColor.value = recommended;
    updateColor();
  });

  item.append(info, apply);
  container.appendChild(item);
}

$$(".recommendation-button").forEach(button => {
  button.addEventListener("click", () => {
    renderRecommendations(button.dataset.level);
  });
});

// -------------------------------------
// HSL 및 팔레트 생성
// -------------------------------------

function hexToHsl(hex) {
  const { r, g, b } = hexToRgb(hex);
  const red = r / 255, green = g / 255, blue = b / 255;

  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);

  let h = 0, s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > .5 ? d / (2 - max - min) : d / (max + min);

    switch (max) {
      case red: h = (green - blue) / d + (green < blue ? 6 : 0); break;
      case green: h = (blue - red) / d + 2; break;
      case blue: h = (red - green) / d + 4; break;
    }
    h *= 60;
  }

  return { h, s: s * 100, l: l * 100 };
}

function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s /= 100;
  l /= 100;

  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs((h / 60) % 2 - 1));
  const m = l - c / 2;

  let r = 0, g = 0, b = 0;

  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  return rgbToHex({
    r: (r + m) * 255,
    g: (g + m) * 255,
    b: (b + m) * 255
  });
}

function buildPalettes(baseColor) {
  const { h, s, l } = hexToHsl(baseColor);

  return {
    analogous: [
      hslToHex(h - 30, s, l),
      hslToHex(h, s, l),
      hslToHex(h + 30, s, l)
    ],
    complementary: [
      hslToHex(h, s, l),
      hslToHex(h + 180, s, l),
      hslToHex(h, s, Math.max(0, l - 15))
    ],
    triadic: [
      hslToHex(h, s, l),
      hslToHex(h + 120, s, l),
      hslToHex(h + 240, s, l)
    ]
  };
}

function renderPalette(type, colors) {
  const container = $(`#${type}Palette`);
  container.replaceChildren();

  colors.forEach(color => {
    const swatch = document.createElement("button");
    swatch.type = "button";
    swatch.className = "palette-color";
    swatch.style.backgroundColor = color;
    swatch.title = `${color} 복사`;
    swatch.setAttribute("aria-label", `${color} 복사`);

    swatch.addEventListener("click", () => copyColor(color));
    container.appendChild(swatch);
  });
}

async function copyColor(color) {
  try {
    await navigator.clipboard.writeText(color);
    $("#paletteMessage").textContent = `${color} 복사 완료`;
  } catch {
    $("#paletteMessage").textContent = `HEX 코드: ${color}`;
  }
}

function updatePalettes() {
  const base = $("#paletteBaseColor").value.toUpperCase();
  $("#paletteBaseHex").textContent = base;

  currentPalettes = buildPalettes(base);

  Object.entries(currentPalettes).forEach(([type, colors]) => {
    renderPalette(type, colors);
  });
}

$("#paletteBaseColor").addEventListener("input", updatePalettes);

$("#useBackgroundButton").addEventListener("click", () => {
  $("#paletteBaseColor").value = backgroundColor.value;
  updatePalettes();
});

$$(".apply-palette-button").forEach(button => {
  button.addEventListener("click", () => {
    const colors = currentPalettes[button.dataset.palette];
    if (!colors) return;

    backgroundColor.value = colors[0];
    textColor.value = colors[1];
    updateColor();

    $("#paletteMessage").textContent = "팔레트를 미리보기에 적용했습니다.";
  });
});

// -------------------------------------
// 팔레트 저장 및 관리
// -------------------------------------

function getSavedPalettes() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(data)) return [];

    return data.filter(item =>
      item &&
      typeof item.id === "string" &&
      typeof item.name === "string" &&
      item.colors &&
      ["analogous", "complementary", "triadic"].every(type =>
        Array.isArray(item.colors[type]) &&
        item.colors[type].length === 3 &&
        item.colors[type].every(isValidHex)
      )
    );
  } catch {
    return [];
  }
}

function savePalettes(palettes) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(palettes));
    return true;
  } catch {
    $("#savedMessage").textContent = "브라우저 저장 공간을 확인해 주세요.";
    return false;
  }
}

function renderSavedPalettes() {
  const container = $("#savedPalettes");
  const palettes = getSavedPalettes();
  container.replaceChildren();

  if (!palettes.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "아직 저장한 팔레트가 없습니다.";
    container.appendChild(empty);
    return;
  }

  palettes.forEach(palette => {
    const card = document.createElement("article");
    card.className = "saved-palette-card";

    const header = document.createElement("div");
    header.className = "saved-palette-header";

    const title = document.createElement("strong");
    title.textContent = palette.name;

    const date = document.createElement("p");
    date.className = "saved-palette-date";
    date.textContent = new Date(palette.createdAt).toLocaleDateString("ko-KR");

    header.append(title, date);

    const colors = document.createElement("div");
    colors.className = "saved-palette-colors";

    palette.colors.analogous.forEach(color => {
      const swatch = document.createElement("div");
      swatch.className = "saved-color";
      swatch.style.backgroundColor = color;
      colors.appendChild(swatch);
    });

    const actions = document.createElement("div");
    actions.className = "saved-palette-actions";

    const apply = document.createElement("button");
    apply.textContent = "불러오기";
    apply.addEventListener("click", () => applySavedPalette(palette));

    const remove = document.createElement("button");
    remove.className = "delete-saved-button";
    remove.textContent = "삭제";
    remove.addEventListener("click", () => deleteSavedPalette(palette.id));

    actions.append(apply, remove);
    card.append(header, colors, actions);
    container.appendChild(card);
  });
}

function saveCurrentPalette() {
  const name = $("#paletteName").value.trim();

  if (!name) {
    $("#savedMessage").textContent = "팔레트 이름을 입력해 주세요.";
    $("#paletteName").focus();
    return;
  }

  const palettes = getSavedPalettes();
  const colors = Object.fromEntries(
    Object.entries(currentPalettes).map(([type, values]) => [type, [...values]])
  );

  const existingIndex = palettes.findIndex(
    item => item.name.toLowerCase() === name.toLowerCase()
  );

  if (existingIndex !== -1) {
    if (!confirm("같은 이름의 팔레트가 있습니다. 덮어쓸까요?")) return;
    palettes[existingIndex].colors = colors;
    palettes[existingIndex].createdAt = new Date().toISOString();
  } else {
    palettes.unshift({
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      name,
      colors,
      createdAt: new Date().toISOString()
    });
  }

  if (!savePalettes(palettes)) return;

  $("#paletteName").value = "";
  $("#savedMessage").textContent = `"${name}" 팔레트를 저장했습니다.`;
  renderSavedPalettes();
}

function applySavedPalette(palette) {
  const colors = palette.colors.analogous;

  $("#paletteBaseColor").value = colors[1];
  backgroundColor.value = colors[0];
  textColor.value = colors[1];

  updateColor();
  updatePalettes();

  $("#savedMessage").textContent = `"${palette.name}" 팔레트를 적용했습니다.`;
}

function deleteSavedPalette(id) {
  if (!confirm("이 팔레트를 삭제할까요?")) return;

  const updated = getSavedPalettes().filter(item => item.id !== id);
  if (!savePalettes(updated)) return;

  $("#savedMessage").textContent = "팔레트를 삭제했습니다.";
  renderSavedPalettes();
}

$("#savePaletteButton").addEventListener("click", saveCurrentPalette);

$("#paletteName").addEventListener("keydown", event => {
  if (event.key === "Enter") saveCurrentPalette();
});

// -------------------------------------
// 라이트 / 다크 모드
// -------------------------------------

function applyTheme(theme) {
  document.body.classList.toggle("dark", theme === "dark");
  $("#themeToggle").textContent = theme === "dark" ? "☀" : "☾";
}

$("#themeToggle").addEventListener("click", () => {
  const next = document.body.classList.contains("dark") ? "light" : "dark";
  localStorage.setItem(THEME_KEY, next);
  applyTheme(next);
});

// -------------------------------------
// 색각 이상 시뮬레이션
// -------------------------------------

const visionMatrices = {
  normal: [
    [1, 0, 0], [0, 1, 0], [0, 0, 1]
  ],
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998]
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.011820, 0.042940, 0.968881]
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.303900]
  ]
};

const visionDescriptions = {
  normal: "일반 시야 기준으로 색상을 표시하고 있습니다.",
  protanopia: "적색 계열 구분이 어려운 시야를 근사합니다.",
  deuteranopia: "녹색 계열 구분이 어려운 시야를 근사합니다.",
  tritanopia: "청색과 황색 계열 구분이 어려운 시야를 근사합니다."
};

function linearize(value) {
  const c = value / 255;
  return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4);
}

function delinearize(value) {
  const c = Math.max(0, Math.min(1, value));
  return 255 * (c <= .0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - .055);
}

function simulateColor(hex, vision) {
  if (vision === "normal") return hex;

  const rgb = hexToRgb(hex);
  const matrix = visionMatrices[vision];
  const linear = [linearize(rgb.r), linearize(rgb.g), linearize(rgb.b)];

  const simulated = matrix.map(row =>
    row.reduce((sum, value, index) => sum + value * linear[index], 0)
  );

  return rgbToHex({
    r: delinearize(simulated[0]),
    g: delinearize(simulated[1]),
    b: delinearize(simulated[2])
  });
}

function updateSimulation() {
  const bg = simulateColor(backgroundColor.value, currentVision);
  const fg = simulateColor(textColor.value, currentVision);

  $("#simulationPreview").style.backgroundColor = bg;
  $("#simulationPreview").style.color = fg;
  $("#simBackgroundHex").textContent = bg;
  $("#simTextHex").textContent = fg;
  $("#simulationDescription").textContent = visionDescriptions[currentVision];
}

$$(".simulation-tab").forEach(button => {
  button.addEventListener("click", () => {
    currentVision = button.dataset.vision;

    $$(".simulation-tab").forEach(tab =>
      tab.classList.toggle("active", tab === button)
    );

    updateSimulation();
  });
});

// -------------------------------------
// 이미지 업로드 및 색상 추출
// -------------------------------------

const imageUpload = $("#imageUpload");
const uploadArea = $("#uploadArea");

function showImageMessage(message) {
  $("#imageMessage").textContent = message;
}

function loadImageFile(file) {
  if (!file) return;

  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

  if (!allowedTypes.includes(file.type)) {
    showImageMessage("JPG, PNG, WEBP 이미지 파일만 사용할 수 있습니다.");
    return;
  }

  if (file.size > 10 * 1024 * 1024) {
    showImageMessage("이미지 크기는 10MB 이하여야 합니다.");
    return;
  }

  if (currentImageUrl) URL.revokeObjectURL(currentImageUrl);

  currentImageUrl = URL.createObjectURL(file);

  const image = new Image();

  image.onload = () => {
    $("#uploadedImage").src = currentImageUrl;
    $("#imageWorkspace").classList.remove("hidden");

    try {
      extractedColors = extractDominantColors(image, 6);
      renderExtractedColors();
      showImageMessage(`${extractedColors.length}개의 주요 색상을 추출했습니다.`);
    } catch (error) {
      console.error(error);
      showImageMessage("이미지 분석에 실패했습니다. 다른 이미지를 사용해 주세요.");
    }
  };

  image.onerror = () => {
    showImageMessage("이미지를 읽을 수 없습니다.");
  };

  image.src = currentImageUrl;
}

function extractDominantColors(image, limit = 6) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { willReadFrequently: true });

  // 처리 속도를 위해 이미지를 최대 120 x 120 크기로 축소
  const maxSize = 120;
  const scale = Math.min(1, maxSize / Math.max(image.width, image.height));

  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));

  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  const pixels = context.getImageData(
    0, 0, canvas.width, canvas.height
  ).data;

  const colorCounts = new Map();

  for (let i = 0; i < pixels.length; i += 4) {
    const alpha = pixels[i + 3];

    // 투명도가 낮은 픽셀은 제외
    if (alpha < 128) continue;

    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];

    // RGB를 5비트 단위로 묶어 비슷한 색상을 그룹화
    const qr = r >> 3;
    const qg = g >> 3;
    const qb = b >> 3;

    const key = `${qr},${qg},${qb}`;

    if (!colorCounts.has(key)) {
      colorCounts.set(key, {
        count: 0,
        r: 0,
        g: 0,
        b: 0
      });
    }

    const entry = colorCounts.get(key);
    entry.count++;
    entry.r += r;
    entry.g += g;
    entry.b += b;
  }

  const sorted = [...colorCounts.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);

  return sorted.map(item =>
    rgbToHex({
      r: item.r / item.count,
      g: item.g / item.count,
      b: item.b / item.count
    })
  );
}

function renderExtractedColors() {
  const container = $("#extractedColors");
  container.replaceChildren();

  extractedColors.forEach((color, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "extracted-color";
    button.setAttribute("aria-label", `${color} 복사`);

    const swatch = document.createElement("span");
    swatch.className = "extracted-swatch";
    swatch.style.backgroundColor = color;

    const hex = document.createElement("span");
    hex.className = "extracted-hex";
    hex.textContent = color;

    button.append(swatch, hex);

    button.addEventListener("click", async () => {
      await copyColor(color);
      showImageMessage(`${color} 색상 코드를 복사했습니다.`);
    });

    container.appendChild(button);
  });
}

imageUpload.addEventListener("change", event => {
  loadImageFile(event.target.files[0]);
});

// 드래그 앤 드롭
uploadArea.addEventListener("dragover", event => {
  event.preventDefault();
  uploadArea.classList.add("drag-over");
});

uploadArea.addEventListener("dragleave", () => {
  uploadArea.classList.remove("drag-over");
});

uploadArea.addEventListener("drop", event => {
  event.preventDefault();
  uploadArea.classList.remove("drag-over");

  const file = event.dataTransfer.files[0];
  loadImageFile(file);
});

$("#applyExtractedBackground").addEventListener("click", () => {
  if (!extractedColors.length) return;

  backgroundColor.value = extractedColors[0];
  updateColor();
  showImageMessage("첫 번째 추출 색상을 배경색에 적용했습니다.");
});

$("#applyExtractedText").addEventListener("click", () => {
  if (extractedColors.length < 2) return;

  textColor.value = extractedColors[1];
  updateColor();
  showImageMessage("두 번째 추출 색상을 글자색에 적용했습니다.");
});

$("#useExtractedPalette").addEventListener("click", () => {
  if (!extractedColors.length) return;

  $("#paletteBaseColor").value = extractedColors[0];
  updatePalettes();

  $("#paletteMessage").textContent =
    "이미지에서 추출한 첫 번째 색상을 기준으로 팔레트를 만들었습니다.";

  $("#paletteBaseColor").scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
});

// -------------------------------------
// 초기 실행
// -------------------------------------

function initialize() {
  const savedTheme = localStorage.getItem(THEME_KEY) || "light";

  applyTheme(savedTheme);

  backgroundHex.value = backgroundColor.value.toUpperCase();
  textHex.value = textColor.value.toUpperCase();

  updateColor();
  updatePalettes();
  renderSavedPalettes();
  updateSimulation();
}

initialize();
