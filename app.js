const canvas = document.querySelector("#graphCanvas");
const ctx = canvas.getContext("2d");

const controls = {
  type: document.querySelector("#functionType"),
  amplitude: document.querySelector("#amplitude"),
  frequency: document.querySelector("#frequency"),
  phase: document.querySelector("#phase"),
  verticalShift: document.querySelector("#verticalShift"),
  xMin: document.querySelector("#xMin"),
  xMax: document.querySelector("#xMax"),
  derivative: document.querySelector("#showDerivative"),
  integral: document.querySelector("#showIntegral"),
  tangent: document.querySelector("#showTangent"),
  animate: document.querySelector("#animateToggle")
};

const labels = {
  function: document.querySelector("#functionLabel"),
  amplitude: document.querySelector("#amplitudeValue"),
  frequency: document.querySelector("#frequencyValue"),
  phase: document.querySelector("#phaseValue"),
  verticalShift: document.querySelector("#verticalShiftValue"),
  livePoint: document.querySelector("#livePoint"),
  derivativePoint: document.querySelector("#derivativePoint"),
  formula: document.querySelector("#formulaText"),
  derivativeText: document.querySelector("#derivativeText"),
  integralText: document.querySelector("#integralText"),
  period: document.querySelector("#periodMetric"),
  area: document.querySelector("#areaMetric"),
  range: document.querySelector("#rangeMetric")
};

const state = {
  markerX: 0,
  pointerX: null,
  raf: null,
  lastTime: 0
};

function params() {
  return {
    type: controls.type.value,
    a: Number(controls.amplitude.value),
    b: Number(controls.frequency.value),
    c: Number(controls.phase.value),
    d: Number(controls.verticalShift.value),
    xMin: Number(controls.xMin.value),
    xMax: Number(controls.xMax.value)
  };
}

function trigBase(type, value) {
  if (type === "sin") return Math.sin(value);
  if (type === "cos") return Math.cos(value);
  if (type === "tan") return Math.tan(value);
  return 1 / Math.tan(value);
}

function baseDerivative(type, value) {
  if (type === "sin") return Math.cos(value);
  if (type === "cos") return -Math.sin(value);
  if (type === "tan") return 1 / Math.cos(value) ** 2;
  return -1 / Math.sin(value) ** 2;
}

function f(x, p = params()) {
  const value = trigBase(p.type, p.b * x + p.c);
  if (!Number.isFinite(value) || Math.abs(value) > 20) return null;
  return p.a * value + p.d;
}

function derivative(x, p = params()) {
  const value = baseDerivative(p.type, p.b * x + p.c);
  if (!Number.isFinite(value) || Math.abs(value) > 20) return null;
  return p.a * p.b * value;
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(rect.width * ratio);
  canvas.height = Math.round(rect.height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function yBounds(p) {
  if (p.type === "tan" || p.type === "cot") return { min: -6, max: 6 };
  const low = Math.min(p.d - Math.abs(p.a) - 1, -2);
  const high = Math.max(p.d + Math.abs(p.a) + 1, 2);
  return { min: low, max: high };
}

function geometry(p) {
  const rect = canvas.getBoundingClientRect();
  const pad = rect.width < 600 ? 42 : 58;
  const bounds = yBounds(p);
  const xSpan = Math.max(0.1, p.xMax - p.xMin);
  const ySpan = Math.max(0.1, bounds.max - bounds.min);
  return {
    width: rect.width,
    height: rect.height,
    pad,
    yMin: bounds.min,
    yMax: bounds.max,
    xToPx: (x) => pad + ((x - p.xMin) / xSpan) * (rect.width - pad * 2),
    yToPx: (y) => rect.height - pad - ((y - bounds.min) / ySpan) * (rect.height - pad * 2),
    pxToX: (px) => p.xMin + ((px - pad) / (rect.width - pad * 2)) * xSpan
  };
}

function drawGrid(g, p) {
  ctx.clearRect(0, 0, g.width, g.height);
  ctx.fillStyle = "#fbfcff";
  ctx.fillRect(0, 0, g.width, g.height);

  ctx.strokeStyle = "#e1e7f0";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = Math.ceil(p.xMin); x <= p.xMax; x += 1) {
    const px = g.xToPx(x);
    ctx.moveTo(px, g.pad);
    ctx.lineTo(px, g.height - g.pad);
  }
  for (let y = Math.ceil(g.yMin); y <= g.yMax; y += 1) {
    const py = g.yToPx(y);
    ctx.moveTo(g.pad, py);
    ctx.lineTo(g.width - g.pad, py);
  }
  ctx.stroke();

  ctx.strokeStyle = "#607084";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(g.xToPx(p.xMin), g.yToPx(0));
  ctx.lineTo(g.xToPx(p.xMax), g.yToPx(0));
  ctx.moveTo(g.xToPx(0), g.yToPx(g.yMin));
  ctx.lineTo(g.xToPx(0), g.yToPx(g.yMax));
  ctx.stroke();

  ctx.fillStyle = "#657285";
  ctx.font = "12px Segoe UI, Arial";
  ctx.fillText("x", g.width - g.pad + 16, g.yToPx(0) + 4);
  ctx.fillText("y", g.xToPx(0) + 6, g.pad - 16);
}

function drawCurve(g, p, sampler, color, width = 3) {
  const steps = Math.max(300, Math.floor(g.width * 1.2));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  let open = false;
  for (let i = 0; i <= steps; i += 1) {
    const x = p.xMin + ((p.xMax - p.xMin) * i) / steps;
    const y = sampler(x, p);
    if (y === null || y < g.yMin * 1.5 || y > g.yMax * 1.5) {
      open = false;
      continue;
    }
    const px = g.xToPx(x);
    const py = g.yToPx(y);
    if (!open) {
      ctx.moveTo(px, py);
      open = true;
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.stroke();
}

function drawIntegral(g, p, fromX, toX) {
  if (!controls.integral.checked) return 0;
  const start = Math.min(fromX, toX);
  const end = Math.max(fromX, toX);
  const steps = 220;
  let area = 0;

  ctx.beginPath();
  ctx.moveTo(g.xToPx(start), g.yToPx(0));
  for (let i = 0; i <= steps; i += 1) {
    const x = start + ((end - start) * i) / steps;
    const y = f(x, p) ?? 0;
    ctx.lineTo(g.xToPx(x), g.yToPx(y));
    if (i > 0) {
      const prevX = start + ((end - start) * (i - 1)) / steps;
      const prevY = f(prevX, p) ?? 0;
      area += ((prevY + y) / 2) * ((end - start) / steps);
    }
  }
  ctx.lineTo(g.xToPx(end), g.yToPx(0));
  ctx.closePath();
  ctx.fillStyle = "rgba(20, 100, 210, 0.16)";
  ctx.fill();
  return area;
}

function drawMarker(g, p, x) {
  const y = f(x, p);
  const dy = derivative(x, p);
  if (y === null) return;
  const px = g.xToPx(x);
  const py = g.yToPx(y);

  if (controls.tangent.checked && dy !== null) {
    const span = (p.xMax - p.xMin) * 0.08;
    const x1 = x - span;
    const x2 = x + span;
    ctx.strokeStyle = "#bd7418";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(g.xToPx(x1), g.yToPx(y + dy * (x1 - x)));
    ctx.lineTo(g.xToPx(x2), g.yToPx(y + dy * (x2 - x)));
    ctx.stroke();
  }

  ctx.strokeStyle = "rgba(200, 63, 88, 0.32)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(px, g.pad);
  ctx.lineTo(px, g.height - g.pad);
  ctx.stroke();

  ctx.fillStyle = "#c83f58";
  ctx.beginPath();
  ctx.arc(px, py, 6, 0, Math.PI * 2);
  ctx.fill();

  labels.livePoint.textContent = `x = ${x.toFixed(2)}, f(x) = ${y.toFixed(3)}`;
  labels.derivativePoint.textContent = `f'(x) = ${dy === null ? "nieokreślona" : dy.toFixed(3)}`;
}

function draw() {
  const p = params();
  if (p.xMax <= p.xMin) {
    controls.xMax.value = (p.xMin + 1).toFixed(2);
    p.xMax = Number(controls.xMax.value);
  }
  const g = geometry(p);
  const markerX = state.pointerX ?? state.markerX;

  drawGrid(g, p);
  const area = drawIntegral(g, p, p.xMin, markerX);
  drawCurve(g, p, f, "#1464d2", 3);
  if (controls.derivative.checked) drawCurve(g, p, derivative, "#178a55", 2.2);
  drawMarker(g, p, markerX);
  updateText(p, area);
}

function updateText(p, area) {
  const names = { sin: "sin", cos: "cos", tan: "tg", cot: "ctg" };
  const derivativeNames = {
    sin: "cos",
    cos: "-sin",
    tan: "sec²",
    cot: "-csc²"
  };
  labels.amplitude.textContent = p.a.toFixed(1);
  labels.frequency.textContent = p.b.toFixed(2);
  labels.phase.textContent = p.c.toFixed(2);
  labels.verticalShift.textContent = p.d.toFixed(1);
  labels.function.textContent = `f(x) = ${p.a.toFixed(1)} · ${names[p.type]}(${p.b.toFixed(2)}x ${formatSigned(p.c)}) ${formatSigned(p.d)}`;
  labels.formula.textContent = `f(x) = A · ${names[p.type]}(Bx + C) + D`;
  labels.derivativeText.textContent = `f'(x) = A · B · ${derivativeNames[p.type]}(Bx + C)`;
  labels.integralText.textContent = controls.integral.checked
    ? "Niebieskie pole pokazuje całkę oznaczoną od lewej krawędzi przedziału do aktywnego punktu."
    : "Włącz warstwę pola, aby zobaczyć interpretację całki oznaczonej.";
  labels.period.textContent = p.type === "tan" || p.type === "cot"
    ? `${(Math.PI / p.b).toFixed(3)}`
    : `${((Math.PI * 2) / p.b).toFixed(3)}`;
  labels.area.textContent = area.toFixed(3);
  labels.range.textContent = p.type === "tan" || p.type === "cot"
    ? "asymptoty"
    : `[${(p.d - Math.abs(p.a)).toFixed(2)}, ${(p.d + Math.abs(p.a)).toFixed(2)}]`;
}

function formatSigned(value) {
  return value >= 0 ? `+ ${value.toFixed(2)}` : `- ${Math.abs(value).toFixed(2)}`;
}

function animate(time) {
  const p = params();
  if (!state.lastTime) state.lastTime = time;
  const delta = Math.min(80, time - state.lastTime);
  state.lastTime = time;
  if (controls.animate.checked && state.pointerX === null) {
    const span = p.xMax - p.xMin;
    state.markerX += (span * delta) / 9000;
    if (state.markerX > p.xMax) state.markerX = p.xMin;
  }
  draw();
  state.raf = requestAnimationFrame(animate);
}

function applyPreset(name) {
  if (name === "sin") {
    controls.type.value = "sin";
    controls.amplitude.value = "1";
    controls.frequency.value = "1";
    controls.phase.value = "0";
    controls.verticalShift.value = "0";
  }
  if (name === "cos") {
    controls.type.value = "cos";
    controls.amplitude.value = "1.4";
    controls.frequency.value = "1";
    controls.phase.value = "0";
    controls.verticalShift.value = "0";
  }
  if (name === "wave") {
    controls.type.value = "sin";
    controls.amplitude.value = "2";
    controls.frequency.value = "1.75";
    controls.phase.value = "0.8";
    controls.verticalShift.value = "0.3";
  }
  if (name === "tan") {
    controls.type.value = "tan";
    controls.amplitude.value = "0.7";
    controls.frequency.value = "1";
    controls.phase.value = "0";
    controls.verticalShift.value = "0";
  }
  state.markerX = params().xMin;
  draw();
}

Object.values(controls).forEach((control) => {
  control.addEventListener("input", () => {
    state.markerX = Math.max(params().xMin, Math.min(params().xMax, state.markerX));
    draw();
  });
});

document.querySelectorAll("[data-preset]").forEach((button) => {
  button.addEventListener("click", () => applyPreset(button.dataset.preset));
});

document.querySelector("#resetView").addEventListener("click", () => {
  controls.xMin.value = "-6.28";
  controls.xMax.value = "6.28";
  state.markerX = 0;
  state.pointerX = null;
  draw();
});

canvas.addEventListener("pointermove", (event) => {
  const p = params();
  const g = geometry(p);
  const rect = canvas.getBoundingClientRect();
  state.pointerX = Math.max(p.xMin, Math.min(p.xMax, g.pxToX(event.clientX - rect.left)));
});

canvas.addEventListener("pointerleave", () => {
  state.pointerX = null;
});

window.addEventListener("resize", () => {
  resizeCanvas();
  draw();
});

resizeCanvas();
state.markerX = params().xMin;
draw();
state.raf = requestAnimationFrame(animate);
