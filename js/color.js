// 순수 색상 계산 및 WCAG 대비율
(function (CC) {
  "use strict";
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

  CC.color = Object.freeze({ normalizeHex, hexToRgb, rgbToHex, getLuminance, getContrastRatio, meetsContrast, hexToHsl, hslToHex, getWcagResults, formatRatio });
})(globalThis.ColorCheck);
