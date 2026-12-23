// DOM에 의존하지 않는 접근성 추천 및 디자인 색상 알고리즘
(function (CC) {
  "use strict";
  const { normalizeHex, getWcagResults, getContrastRatio, hexToHsl, hslToHex } = CC.color;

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
  function targetName(threshold) {
    return threshold === 7 ? "AAA (높은 기준)" : "AA (기본 기준)";
  }

  function achievedName(ratio) {
    return ratio >= 7 ? "AAA (높은 기준) 충족" : ratio >= 4.5 ? "AA (기본 기준) 충족" : "AA (기본 기준) 미달";
  }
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
  function purposeOf(theme) { return theme.purpose || "web"; }
  function designConfig(theme) { return designPurposes[purposeOf(theme)]; }

  // 주요/비교 계열은 그래프에서 글자와 별개의 요소로 3:1 대비를 확보합니다.
  function buildTheme(base, mode, purpose="presentation", threshold=4.5) {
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
  function graphicsForTheme(theme) {
    if(purposeOf(theme)!=="presentation")return [];
    return [["주요 계열 막대 / 그래프 배경","button"],["비교 계열 막대 / 그래프 배경","graphSecondary"]].map(([label,key])=>{
      const background=theme.roles.card, foreground=theme.roles[key];
      const ratio=getContrastRatio(background,foreground);
      return {label,background,foreground,ratio,passed:ratio>=3};
    });
  }

  CC.engine = Object.freeze({ getRecommendedColors, targetName, achievedName, createPalette, adjustBackground, bestPair, accessibleInk, designPurposes, purposeOf, designConfig, buildTheme, themeCSS, roleList, graphicsForTheme });
})(globalThis.ColorCheck);
