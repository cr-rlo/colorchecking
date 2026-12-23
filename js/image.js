// 이미지 업로드 및 대표 색상 추출
(function (CC) {
  "use strict";
  const { $, bgColor, textColor, bgHex, textHex } = CC.dom;
  const { rgbToHex } = CC.color;

  let currentImageUrl = null;
  let extractedColors = [];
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

    image.style.display = "block";

    image.onload = () => {
      extractImageColors(image);
    };

    image.onerror = () => {
      $("imageError").textContent =
        "이미지를 불러오지 못했습니다.";
      image.style.display="none";
    };
    image.src = currentImageUrl;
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
      chip.setAttribute("aria-label",color+(index===0?" 배경색으로 적용":" 글자색으로 적용"));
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

        CC.contrast.updateColorsFromHex();
      });

      container.appendChild(chip);
    });

  }
  function init() {
    imageUpload.addEventListener("change", event => {
      processUploadedImage(event.target.files[0]);
      event.target.value="";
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
    window.addEventListener("beforeunload", () => {
      if (currentImageUrl) {
        URL.revokeObjectURL(currentImageUrl);
      }
    });
  }

  function getColors() { return [...extractedColors]; }

  CC.image = Object.freeze({ init, processUploadedImage, extractImageColors, renderExtractedColors, getColors });
})(globalThis.ColorCheck);
