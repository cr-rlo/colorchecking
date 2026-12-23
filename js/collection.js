// 보관함 편집, 저장, 삭제, 불러오기
(function (CC) {
  "use strict";
  const { $, bgColor, textColor, bgHex, textHex, el, makeButton } = CC.dom;
  const { normalizeHex, getWcagResults, formatRatio } = CC.color;
  const { bestPair, targetName, achievedName, designConfig, graphicsForTheme } = CC.engine;
  const { paletteTypes, validColors, pairsFor } = CC.model;
  const { COLLECTION_KEY, repository } = CC.storage;
  const {readCollection}=repository;

  let customColors = [bgColor.value.toUpperCase(), textColor.value.toUpperCase()];
  let pendingSave = null;
  function renderSwatches(container, colors, copy = false) {
    container.replaceChildren();
    colors.forEach(color => {
      const item = document.createElement(copy ? "button" : "div");
      item.className = "collection-swatch";
      if (copy) {
        item.type = "button";
        item.title = color + " 복사";
        item.setAttribute("aria-label",color+" 복사");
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
  function loadEditor(colors) {
    customColors = [...colors];
    renderCustomColors();
    $("customEditor").scrollIntoView({block:"center", behavior:"smooth"});
  }

  function openSave(type, colors, theme=null) {
    if (!validColors(colors)) return;
    pendingSave = {type, colors: colors.map(normalizeHex)};
    if (["analogous","complementary","triadic","theme"].includes(type)) pendingSave.threshold=theme?.threshold||CC.palette.recommendationTarget();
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
  function init() {
    $("saveForm").addEventListener("submit", event => {
      event.preventDefault();
      if (!pendingSave) return;
      const name = $("saveName").value.trim();
      if (!name) { $("saveError").textContent = "이름을 입력해 주세요."; return; }
      let items;
      try { items=readCollection(true); }
      catch { $("saveError").textContent="기존 보관함을 읽을 수 없어 저장하지 않았습니다."; return; }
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
      button.addEventListener("click", () => openSave(button.dataset.palette, CC.palette.getPalette(button.dataset.palette)))
    );
    $("addCustomColor").addEventListener("click", () => {
      if (customColors.length < 10) { customColors.push("#FFFFFF"); renderCustomColors(); }
    });
    $("useCurrentColors").addEventListener("click", () => {
      customColors = [bgColor.value.toUpperCase(), textColor.value.toUpperCase()];
      renderCustomColors();
    });
    $("saveCustomPalette").addEventListener("click", () => openSave("custom", customColors));
    $("saveImagePalette").addEventListener("click", () => openSave("image", CC.image.getColors()));
    $("editImagePalette").addEventListener("click", () => loadEditor(CC.image.getColors()));
    renderCustomColors();

    window.addEventListener("storage",event=>{
      if(event.key===COLLECTION_KEY || event.key===null) renderSavedPalettes();
    });
  }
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
            CC.contrast.updateColorsFromHex();
            bgColor.scrollIntoView({block:"center", behavior:"smooth"});
          } else if (palette.type==="theme") {
            CC.palette.restoreTheme(palette.theme);
          } else { loadEditor(palette.colors); }
        }),
        makeButton("삭제", () => {
          if (!confirm("이 조합을 삭제할까요?")) return;
          let items;
          try { items=readCollection(true); }
          catch { $("saveMessage").textContent="기존 보관함을 읽을 수 없어 삭제하지 않았습니다."; return; }
          if (writeCollection(items.filter(p => p.id !== palette.id))) {
            renderSavedPalettes();
            $("saveMessage").textContent = "삭제했습니다.";
          }
        })
      );
      item.append(info, actions);
      container.appendChild(item);
    });
  }

  function writeCollection(items) {
    if (CC.storage.repository.writeCollection(items)) return true;
    $("saveMessage").textContent = "브라우저 저장 공간을 사용할 수 없습니다.";
    return false;
  }

  CC.collection = Object.freeze({ init, openSave, renderSavedPalettes });
})(globalThis.ColorCheck);
