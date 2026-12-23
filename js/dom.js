globalThis.ColorCheck = {};
// 공통 DOM 접근과 요소 생성
(function (CC) {
  "use strict";
  const $ = (id) => document.getElementById(id);

  const bgColor = $("bgColor");
  const textColor = $("textColor");
  const bgHex = $("bgHex");
  const textHex = $("textHex");
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function makeButton(label, action) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "small-button";
    button.textContent = label;
    button.addEventListener("click", action);
    return button;
  }

  CC.dom = Object.freeze({ $, bgColor, textColor, bgHex, textHex, el, makeButton });
})(globalThis.ColorCheck);
