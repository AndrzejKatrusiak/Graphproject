const svg = document.querySelector("#editorSvg");
const drawingLayer = document.querySelector("#drawingLayer");
const gridPattern = document.querySelector("#gridPattern");
const gridRect = document.querySelector("#gridRect");
const viewport = document.querySelector("#canvasViewport");
const contextMenu = document.querySelector("#contextMenu");
const statusLine = document.querySelector("#statusLine");
const selectionLabel = document.querySelector("#selectionLabel");
const zoomLabel = document.querySelector("#zoomLabel");

const state = {
  tool: "select",
  selected: null,
  drag: null,
  scale: 1,
  nextId: 1,
  style: {
    fill: "#d8e8ff",
    stroke: "#24405f",
    strokeWidth: 2
  }
};

const els = {
  fill: document.querySelector("#fillInput"),
  stroke: document.querySelector("#strokeInput"),
  strokeWidth: document.querySelector("#strokeWidthInput"),
  gridSize: document.querySelector("#gridSizeInput"),
  snap: document.querySelector("#snapToggle"),
  script: document.querySelector("#scriptInput")
};

function setStatus(message) {
  statusLine.textContent = message;
}

function snap(value) {
  if (!els.snap.checked) return value;
  const grid = Number(els.gridSize.value) || 20;
  return Math.round(value / grid) * grid;
}

function svgPoint(evt) {
  const point = svg.createSVGPoint();
  point.x = evt.clientX;
  point.y = evt.clientY;
  return point.matrixTransform(svg.getScreenCTM().inverse());
}

function newId(prefix) {
  const id = `${prefix}-${state.nextId}`;
  state.nextId += 1;
  return id;
}

function applyBaseAttributes(el, attrs = {}) {
  el.dataset.editorObject = "true";
  el.id = attrs.id || newId(el.tagName.toLowerCase());
  el.setAttribute("fill", attrs.fill ?? state.style.fill);
  el.setAttribute("stroke", attrs.stroke ?? state.style.stroke);
  el.setAttribute("stroke-width", attrs.strokeWidth ?? state.style.strokeWidth);
  el.setAttribute("vector-effect", "non-scaling-stroke");
  return el;
}

function addRect(x, y, width = 140, height = 90, attrs = {}) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  applyBaseAttributes(el, attrs);
  el.setAttribute("x", x);
  el.setAttribute("y", y);
  el.setAttribute("width", width);
  el.setAttribute("height", height);
  el.setAttribute("rx", attrs.rx ?? 8);
  drawingLayer.appendChild(el);
  selectElement(el);
  return el;
}

function addEllipse(cx, cy, rx = 70, ry = 45, attrs = {}) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", "ellipse");
  applyBaseAttributes(el, attrs);
  el.setAttribute("cx", cx);
  el.setAttribute("cy", cy);
  el.setAttribute("rx", rx);
  el.setAttribute("ry", ry);
  drawingLayer.appendChild(el);
  selectElement(el);
  return el;
}

function addLine(x1, y1, x2, y2, attrs = {}) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", "line");
  applyBaseAttributes(el, { ...attrs, fill: "none" });
  el.setAttribute("x1", x1);
  el.setAttribute("y1", y1);
  el.setAttribute("x2", x2);
  el.setAttribute("y2", y2);
  drawingLayer.appendChild(el);
  selectElement(el);
  return el;
}

function addArrow(x1, y1, x2, y2, attrs = {}) {
  const el = addLine(x1, y1, x2, y2, attrs);
  el.setAttribute("marker-end", "url(#arrowMarker)");
  return el;
}

function addText(x, y, value = "Text", attrs = {}) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", "text");
  el.dataset.editorObject = "true";
  el.id = attrs.id || newId("text");
  el.textContent = value;
  el.setAttribute("x", x);
  el.setAttribute("y", y);
  el.setAttribute("fill", attrs.fill ?? state.style.stroke);
  el.setAttribute("font-size", attrs.fontSize ?? 28);
  el.setAttribute("font-family", "Inter, Segoe UI, Arial, sans-serif");
  drawingLayer.appendChild(el);
  selectElement(el);
  return el;
}

function selectElement(el) {
  if (state.selected) state.selected.classList.remove("is-selected");
  state.selected = el;
  if (el) {
    el.classList.add("is-selected");
    selectionLabel.textContent = `${el.tagName.toLowerCase()} #${el.id}`;
    syncInputsFromElement(el);
  } else {
    selectionLabel.textContent = "No selection";
  }
}

function syncInputsFromElement(el) {
  const fill = el.getAttribute("fill");
  const stroke = el.getAttribute("stroke");
  const strokeWidth = el.getAttribute("stroke-width");
  if (fill && fill !== "none" && fill.startsWith("#")) els.fill.value = fill;
  if (stroke && stroke.startsWith("#")) els.stroke.value = stroke;
  if (strokeWidth) els.strokeWidth.value = parseFloat(strokeWidth);
}

function moveElement(el, dx, dy) {
  const tag = el.tagName.toLowerCase();
  if (tag === "rect") {
    el.setAttribute("x", snap(Number(el.getAttribute("x")) + dx));
    el.setAttribute("y", snap(Number(el.getAttribute("y")) + dy));
  } else if (tag === "ellipse") {
    el.setAttribute("cx", snap(Number(el.getAttribute("cx")) + dx));
    el.setAttribute("cy", snap(Number(el.getAttribute("cy")) + dy));
  } else if (tag === "line") {
    el.setAttribute("x1", snap(Number(el.getAttribute("x1")) + dx));
    el.setAttribute("y1", snap(Number(el.getAttribute("y1")) + dy));
    el.setAttribute("x2", snap(Number(el.getAttribute("x2")) + dx));
    el.setAttribute("y2", snap(Number(el.getAttribute("y2")) + dy));
  } else if (tag === "text") {
    el.setAttribute("x", snap(Number(el.getAttribute("x")) + dx));
    el.setAttribute("y", snap(Number(el.getAttribute("y")) + dy));
  }
}

function createFromTool(point) {
  const x = snap(point.x);
  const y = snap(point.y);
  if (state.tool === "rect") addRect(x, y);
  if (state.tool === "ellipse") addEllipse(x + 70, y + 45);
  if (state.tool === "line") addLine(x, y, x + 160, y);
  if (state.tool === "arrow") addArrow(x, y, x + 170, y);
  if (state.tool === "text") addText(x, y, "Label");
}

function updateScale(nextScale) {
  state.scale = Math.min(2.4, Math.max(0.35, nextScale));
  svg.style.transform = `scale(${state.scale})`;
  zoomLabel.textContent = `${Math.round(state.scale * 100)}%`;
}

function updateGrid() {
  const size = Number(els.gridSize.value) || 20;
  gridPattern.setAttribute("width", size);
  gridPattern.setAttribute("height", size);
  gridPattern.querySelector("path").setAttribute("d", `M ${size} 0 L 0 0 0 ${size}`);
}

function download(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function serializeProject() {
  return JSON.stringify({
    version: 1,
    nextId: state.nextId,
    drawing: drawingLayer.innerHTML
  }, null, 2);
}

function loadProject(text, name = "file") {
  if (name.endsWith(".json")) {
    const data = JSON.parse(text);
    drawingLayer.innerHTML = data.drawing || "";
    state.nextId = data.nextId || 1;
  } else {
    const parser = new DOMParser();
    const doc = parser.parseFromString(text, "image/svg+xml");
    const imported = doc.querySelector("#drawingLayer");
    drawingLayer.innerHTML = imported ? imported.innerHTML : doc.documentElement.innerHTML;
  }
  selectElement(null);
  setStatus(`Loaded ${name}`);
}

function saveSvg() {
  const clone = svg.cloneNode(true);
  clone.querySelectorAll(".is-selected").forEach((el) => el.classList.remove("is-selected"));
  const xml = new XMLSerializer().serializeToString(clone);
  download("graphproject.svg", xml, "image/svg+xml");
}

function duplicateSelected() {
  if (!state.selected) return;
  const clone = state.selected.cloneNode(true);
  clone.id = newId(clone.tagName.toLowerCase());
  clone.classList.remove("is-selected");
  drawingLayer.appendChild(clone);
  moveElement(clone, 30, 30);
  selectElement(clone);
}

function runLibrary(name) {
  if (name === "commutative") {
    addRect(160, 120, 120, 70);
    addRect(480, 120, 120, 70);
    addRect(160, 360, 120, 70);
    addRect(480, 360, 120, 70);
    addText(198, 164, "A");
    addText(518, 164, "B");
    addText(198, 404, "C");
    addText(518, 404, "D");
    addArrow(280, 155, 480, 155);
    addArrow(220, 190, 220, 360);
    addArrow(540, 190, 540, 360);
    addArrow(280, 395, 480, 395);
  }
  if (name === "bar") {
    [120, 190, 260, 330].forEach((x, i) => addRect(x, 430 - i * 45, 44, 90 + i * 45, { fill: ["#2f6fed", "#2aa876", "#f2b84b", "#d95d6a"][i] }));
    addLine(95, 520, 410, 520, { strokeWidth: 3 });
    addLine(95, 520, 95, 220, { strokeWidth: 3 });
  }
  if (name === "pie") {
    addEllipse(330, 300, 110, 110, { fill: "#ffe1c2" });
    addLine(330, 300, 330, 190, { strokeWidth: 3 });
    addLine(330, 300, 432, 340, { strokeWidth: 3 });
    addText(276, 306, "Pie");
  }
  if (name === "crystal") {
    addRect(230, 160, 220, 220, { fill: "none" });
    [[230, 160], [450, 160], [230, 380], [450, 380], [340, 270]].forEach(([x, y]) => addEllipse(x, y, 18, 18, { fill: "#d5f2d6" }));
    addLine(230, 160, 450, 380);
    addLine(450, 160, 230, 380);
  }
  if (name === "voids") {
    addRect(210, 170, 260, 170, { fill: "none" });
    [[250, 210], [430, 210], [250, 310], [430, 310]].forEach(([x, y]) => addEllipse(x, y, 28, 28, { fill: "#d8e8ff" }));
    addEllipse(340, 260, 36, 36, { fill: "#f4d2e7", stroke: "#bd2e39" });
    addText(293, 405, "Void space");
  }
  setStatus(`Inserted ${name}`);
}

const api = {
  rect: addRect,
  ellipse: addEllipse,
  line: addLine,
  arrow: addArrow,
  text: addText,
  clear: () => {
    drawingLayer.innerHTML = "";
    selectElement(null);
  }
};

document.querySelectorAll(".tool-button").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".tool-button").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    state.tool = button.dataset.tool;
    setStatus(`Tool: ${state.tool}`);
  });
});

svg.addEventListener("pointerdown", (evt) => {
  contextMenu.classList.remove("open");
  const object = evt.target.closest("[data-editor-object='true']");
  if (object && state.tool === "select") {
    selectElement(object);
    const point = svgPoint(evt);
    state.drag = { last: point };
    svg.setPointerCapture(evt.pointerId);
    return;
  }
  if (evt.target === gridRect || evt.target === svg) {
    selectElement(null);
    if (state.tool !== "select") createFromTool(svgPoint(evt));
  }
});

svg.addEventListener("pointermove", (evt) => {
  if (!state.drag || !state.selected) return;
  const point = svgPoint(evt);
  const dx = point.x - state.drag.last.x;
  const dy = point.y - state.drag.last.y;
  moveElement(state.selected, dx, dy);
  state.drag.last = point;
});

svg.addEventListener("pointerup", () => {
  state.drag = null;
});

svg.addEventListener("contextmenu", (evt) => {
  const object = evt.target.closest("[data-editor-object='true']");
  if (!object) return;
  evt.preventDefault();
  selectElement(object);
  contextMenu.style.left = `${evt.clientX}px`;
  contextMenu.style.top = `${evt.clientY}px`;
  contextMenu.classList.add("open");
});

contextMenu.addEventListener("click", (evt) => {
  const action = evt.target.dataset.action;
  if (!action || !state.selected) return;
  if (action === "duplicate") duplicateSelected();
  if (action === "front") drawingLayer.appendChild(state.selected);
  if (action === "back") drawingLayer.insertBefore(state.selected, drawingLayer.firstChild);
  if (action === "delete") {
    state.selected.remove();
    selectElement(null);
  }
  contextMenu.classList.remove("open");
});

document.addEventListener("click", (evt) => {
  if (!contextMenu.contains(evt.target)) contextMenu.classList.remove("open");
});

[els.fill, els.stroke, els.strokeWidth].forEach((input) => {
  input.addEventListener("input", () => {
    state.style.fill = els.fill.value;
    state.style.stroke = els.stroke.value;
    state.style.strokeWidth = Number(els.strokeWidth.value);
    if (!state.selected) return;
    if (state.selected.tagName.toLowerCase() !== "line") state.selected.setAttribute("fill", state.style.fill);
    state.selected.setAttribute("stroke", state.style.stroke);
    state.selected.setAttribute("stroke-width", state.style.strokeWidth);
  });
});

els.gridSize.addEventListener("input", updateGrid);

viewport.addEventListener("wheel", (evt) => {
  if (!evt.ctrlKey && !evt.metaKey) return;
  evt.preventDefault();
  updateScale(state.scale + (evt.deltaY > 0 ? -0.08 : 0.08));
}, { passive: false });

document.querySelector("#zoomOutBtn").addEventListener("click", () => updateScale(state.scale - 0.1));
document.querySelector("#zoomInBtn").addEventListener("click", () => updateScale(state.scale + 0.1));
document.querySelector("#fitBtn").addEventListener("click", () => updateScale(0.65));
document.querySelector("#deleteBtn").addEventListener("click", () => {
  if (!state.selected) return;
  state.selected.remove();
  selectElement(null);
});

document.querySelector("#newProjectBtn").addEventListener("click", () => {
  drawingLayer.innerHTML = "";
  selectElement(null);
  setStatus("New project");
});

document.querySelector("#saveSvgBtn").addEventListener("click", saveSvg);
document.querySelector("#saveProjectBtn").addEventListener("click", () => download("graphproject.json", serializeProject(), "application/json"));
document.querySelector("#openFileInput").addEventListener("change", async (evt) => {
  const file = evt.target.files[0];
  if (!file) return;
  loadProject(await file.text(), file.name);
  evt.target.value = "";
});

document.querySelectorAll("[data-library]").forEach((button) => {
  button.addEventListener("click", () => runLibrary(button.dataset.library));
});

document.querySelectorAll("[data-fill]").forEach((button) => {
  button.addEventListener("click", () => {
    els.fill.value = button.dataset.fill;
    els.fill.dispatchEvent(new Event("input"));
  });
});

document.querySelector("#runScriptBtn").addEventListener("click", () => {
  try {
    Function("api", `"use strict";\n${els.script.value}`)(api);
    setStatus("Script executed");
  } catch (error) {
    setStatus(`Script error: ${error.message}`);
  }
});

updateGrid();
updateScale(1);
addRect(120, 120, 220, 120);
addText(160, 190, "Start");
addArrow(340, 180, 520, 180);
selectElement(null);
