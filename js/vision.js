// 색각 이상 시뮬레이션
(function (CC) {
  "use strict";
  const { $, bgHex, textHex } = CC.dom;
  const { normalizeHex, rgbToHex, hexToRgb } = CC.color;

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

    CC.report.updateReportVision();
  }

  CC.vision = Object.freeze({ simulateColorVision, visionTypes, updateVisionSimulation });
})(globalThis.ColorCheck);
