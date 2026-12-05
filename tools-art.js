(() => {
  "use strict";

  const chrome = [[0, "#e0d8ca"], [0.2, "#9c9a91"], [0.46, "#d1cabb"], [0.52, "#828580"], [0.78, "#4c4e4b"], [1, "#292b29"]];
  const forged = [[0, "#a5a8a0"], [0.23, "#505552"], [0.50, "#747770"], [0.63, "#3a3c39"], [1, "#252723"]];
  const rubber = [[0, "#a3bcc3"], [0.19, "#577683"], [0.43, "#3e535c"], [0.76, "#263941"], [1, "#1c2427"]];
  const oxide = [[0, "#b47f6e"], [0.31, "#814337"], [0.62, "#592e29"], [1, "#361e1b"]];
  const orange = [[0, "#ffe1a6"], [0.15, "#f5a753"], [0.44, "#db7133"], [0.7, "#b44524"], [1, "#592512"]];
  const yellow = [[0, "#fff0a8"], [0.14, "#f3cc63"], [0.39, "#d29d39"], [0.55, "#e9b943"], [0.79, "#ad711f"], [1, "#704213"]];
  const TAU = Math.PI * 2;

  const pliersJaw = new Path2D("M -5 -5 L 3 -10 L 18 -9 Q 25 -12 31 -9 Q 45 -10 49 -2 L 43 4 Q 34 9 25 7 L 16 1 L 8 1 L 7 -1 L 4 -1 L 3 1 L -4 0 Z");
  const pliersTang = new Path2D("M 27 3 Q 37 1 54 -1 Q 68 -1 91 7 L 103 17 L 97 26 L 80 19 Q 53 10 38 12 L 29 11 Z");
  const pliersGrip = new Path2D("M 69 1 Q 94 3 118 13 L 153 28 Q 160 31 161 36 Q 159 43 150 42 Q 139 42 125 37 L 101 27 Q 85 20 71 17 Q 65 16 65 12 L 65 6 Q 66 2 69 1 Z");
  const lockingTop = new Path2D("M -6 -4 L -5 -14 Q 1 -21 10 -20 L 29 -19 Q 38 -18 41 -12 L 52 -10 L 79 -9 L 150 0 Q 158 1 157 7 Q 157 11 150 12 L 66 8 L 46 7 L 34 2 L 29 -5 L 15 -7 L 6 -4 L 5 -1 L 1 -1 L 0 -3 Z");
  const lockingBottom = new Path2D("M -7 7 L 0 5 L 5 8 L 14 8 L 20 4 Q 23 -1 30 0 Q 38 1 42 8 L 40 14 Q 29 22 15 19 L 4 16 Q -4 14 -7 7 Z");
  const lockingHandle = new Path2D("M 24 11 L 37 12 L 57 22 Q 66 24 77 25 L 122 28 Q 130 29 128 35 Q 126 39 118 39 L 71 34 Q 57 34 46 29 L 24 17 Z");
  const lockingWrap = new Path2D("M 92 -8 L 151 -1 Q 157 0 158 6 Q 158 11 150 13 L 91 10 Q 86 9 87 4 L 87 -3 Q 88 -7 92 -8 Z");
  const lockingScrew = new Path2D("M 145 0 L 176 2 L 176 14 L 145 11 Z");
  const pryShaft = new Path2D("M -11 -8 L 0 -10 L 17 -8 Q 27 -9 35 -15 L 56 -23 Q 64 -27 72 -27 L 163 -26 L 166 -13 L 73 -10 Q 65 -9 61 -7 L 34 4 Q 23 10 13 9 L -11 7 L -14 4 L -3 2 L 4 -1 L -2 -4 L -13 -4 Z");
  const pryGrip = new Path2D("M 112 -29 L 169 -30 Q 181 -30 182 -24 L 183 -16 Q 183 -10 175 -9 L 108 -9 Q 104 -10 104 -14 L 105 -25 Q 106 -28 112 -29 Z");
  const jackPlate = new Path2D("M -18 30 L 4 24 L 67 25 L 91 32 L 90 40 L 72 47 L -13 45 L -21 40 Z");
  const jackStand = new Path2D("M 33 -29 L 50 -31 L 61 -24 L 68 29 L 58 36 L 18 36 L 25 26 L 29 -18 Z");
  const jackLift = new Path2D("M -11 -2 L 1 -4 L 26 -2 L 38 -8 L 50 -7 L 52 0 L 29 9 L 6 7 L -12 6 L -14 3 L -5 1 Z");
  const jackHandle = new Path2D("M 31 -6 Q 29 -13 35 -16 Q 42 -19 52 -19 L 150 -24 Q 159 -25 161 -20 L 162 -15 Q 162 -10 154 -9 L 52 -5 Q 42 -5 36 -2 Z");
  const jackCover = new Path2D("M 121 -24 L 157 -26 Q 168 -27 170 -21 L 170 -16 Q 169 -10 162 -8 L 123 -7 Q 117 -7 117 -11 L 117 -21 Q 117 -23 121 -24 Z");

  function fillMaterial(ctx, path, top, bottom, colors, outline = "#211e1a") {
    const gradient = ctx.createLinearGradient(0, top, 0, bottom);
    for (const [position, color] of colors) gradient.addColorStop(position, color);
    ctx.fillStyle = gradient;
    ctx.fill(path);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 0.95;
    ctx.stroke(path);
  }

  function line(ctx, color, width, points) {
    const path = new Path2D();
    path.moveTo(...points[0]);
    for (const point of points.slice(1)) path.lineTo(...point);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke(path);
  }

  function disc(ctx, x, y, radiusX, radiusY, color) {
    const path = new Path2D();
    path.ellipse(x, y, radiusX, radiusY, 0, 0, TAU);
    ctx.fillStyle = color;
    ctx.fill(path);
  }

  function rivet(ctx, x, y, radius) {
    const light = ctx.createLinearGradient(x, y - radius, x, y + radius);
    light.addColorStop(0, "#d5cbba");
    light.addColorStop(0.48, "#928c80");
    light.addColorStop(1, "#353833");
    disc(ctx, x, y + 0.3, radius + 0.9, radius * 0.95 + 0.5, "#292925");
    disc(ctx, x, y, radius, radius * 0.89, light);
    disc(ctx, x + 0.3, y + 0.1, radius * 0.51, radius * 0.48, "#62645a");
    line(ctx, "#302d29db", Math.max(0.75, radius * 0.14), [[x - radius * 0.33, y + 0.7], [x + radius * 0.4, y - 0.8]]);
    line(ctx, "#f4ead499", 0.68, [[x - radius * 0.58, y - radius * 0.45], [x - radius * 0.15, y - radius * 0.67], [x + radius * 0.24, y - radius * 0.68]]);
  }

  function pliersArm(ctx, sign, opening) {
    ctx.save();
    ctx.translate(30, 0);
    ctx.scale(1, sign);
    ctx.rotate(opening);
    ctx.translate(-30, 0);
    fillMaterial(ctx, pliersTang, -3, 22, forged);
    fillMaterial(ctx, pliersJaw, -11, 8, chrome);
    fillMaterial(ctx, pliersGrip, 1, 41, orange, "#4c2b1c");
    line(ctx, "#ffe3aa8a", 1, [[71, 4], [89, 7], [110, 13], [134, 24], [151, 31]]);
    line(ctx, "#ffe4c3c4", 0.8, [[-2, -6], [4, -8], [17, -7.2], [25, -9.1]]);
    line(ctx, "#e0dbd18f", 0.65, [[19, -4.0], [24, -6.4], [32, -6.5], [41, -3.9]]);
    for (let tooth = 3; tooth < 18; tooth += 3.5) {
      line(ctx, "#302a25a6", 0.8, [[tooth - 0.8, -1.4], [tooth + 0.35, -4.2]]);
    }
    for (let rib = 0; rib < 9; rib += 1) {
      const x = 82 + rib * 8.1;
      const y = 8.7 + rib * (rib < 4 ? 2.8 : 3.35);
      line(ctx, "#8f3e27b5", 1.3, [[x + 3.5, y], [x + 1.5, y + 4], [x, y + 7.5]]);
      line(ctx, "#ffce8882", 0.6, [[x + 4.6, y + 0.5], [x + 1.1, y + 7.5]]);
    }
    ctx.restore();
  }

  function pliers(ctx, tension, engaged) {
    const opening = engaged ? 0.10 - tension * 0.075 : 0.24;
    pliersArm(ctx, -1, opening);
    pliersArm(ctx, 1, opening);
    rivet(ctx, 30, -0.4, 10.2);
  }

  function locking(ctx, tension, engaged) {
    ctx.save();
    ctx.translate(31, 2);
    ctx.rotate(engaged ? -0.04 - tension * 0.13 : 0.08);
    ctx.translate(-31, -2);
    fillMaterial(ctx, lockingHandle, 13, 39, forged);
    line(ctx, "#d2cbb397", 1, [[24, 13], [48, 26], [76, 30], [111, 33], [123, 33]]);
    line(ctx, "#b57563", 2.5, [[49, 17], [72, 24], [101, 25]]);
    ctx.restore();

    ctx.save();
    ctx.translate(31, 2);
    ctx.rotate(engaged ? 0.07 + tension * 0.12 : -0.14);
    ctx.translate(-31, -2);
    fillMaterial(ctx, lockingBottom, 0, 20, chrome);
    for (let x = -3; x < 17; x += 4) {
      line(ctx, "#272a28bc", 1, [[x, 8], [x + 2, 12]]);
    }
    rivet(ctx, 37, 17, 4);
    ctx.restore();

    fillMaterial(ctx, lockingScrew, 0, 14, forged);
    for (let x = 153; x < 174; x += 3) {
      line(ctx, "#c0b9a68c", 0.8, [[x + 0.4, 2], [x - 1, 12]]);
    }
    fillMaterial(ctx, lockingTop, -20, 12, chrome);
    fillMaterial(ctx, lockingWrap, -8, 13, oxide, "#442822");
    line(ctx, "#e6b4a38c", 0.75, [[94, -5], [118, -4], [149, 0]]);
    line(ctx, "#fbecdaa9", 1.05, [[-2, -13], [4, -17], [11, -18], [27, -17], [34, -14]]);
    line(ctx, "#e9ded480", 0.8, [[18, -10], [25, -12], [34, -9], [44, -6], [65, -4]]);
    for (let x = -3; x < 16; x += 3.2) {
      line(ctx, "#37302ac9", 0.95, [[x, -4], [x + 0.8, -7]]);
    }
    rivet(ctx, 31, -1, 5.8);
    rivet(ctx, 57, 1, 3.3);
  }

  function pry(ctx) {
    fillMaterial(ctx, pryShaft, -30, 11, forged);
    line(ctx, "#bcc6beda", 1.2, [[-10, -7], [-1, -8], [16, -6.5], [26, -8], [38, -14], [60, -23], [75, -24], [114, -24]]);
    line(ctx, "#171b19bb", 1.4, [[-11, 3], [1, 0.8], [6, -1], [0, -3.5], [-10, -3.5]]);
    line(ctx, "#bdc1b0ac", 1.15, [[-10, 6], [12, 7.1], [24, 5], [34, 1], [57, -8], [72, -12], [111, -13]]);
    line(ctx, "#b7bcb17f", 0.75, [[20, -4], [33, -8.4], [47, -15], [67, -19], [104, -20]]);
    for (let mark = 0; mark < 7; mark += 1) {
      const x = 40 + mark * 8.2;
      line(ctx, "#d3ccbd56", 0.65, [[x, -11.5 - mark * 1.5], [x + 3.8, -12.6 - mark * 1.2]]);
    }
    fillMaterial(ctx, pryGrip, -30, -9, rubber);
    line(ctx, "#bfd5deaa", 0.85, [[111, -26], [142, -27], [172, -27], [178, -24]]);
    for (let x = 113; x <= 171; x += 6.5) {
      line(ctx, "#1f2d36bf", 1.3, [[x, -24], [x - 2.1, -16], [x - 2.3, -12.6]]);
      line(ctx, "#b8cbd45e", 0.66, [[x + 1.5, -23], [x - 0.6, -15], [x - 0.9, -13]]);
    }
  }

  function jack(ctx, tension, engaged, angle) {
    fillMaterial(ctx, jackPlate, 25, 49, forged);
    line(ctx, "#c7bda8b5", 1.25, [[-17, 31], [5, 27], [66, 27], [88, 33]]);
    line(ctx, "#141817ab", 1.8, [[-17, 37], [4, 40], [73, 41], [88, 36]]);
    fillMaterial(ctx, jackStand, -30, 38, chrome);
    line(ctx, "#343735c7", 2, [[49, -24], [53, 5], [55, 21], [56, 29]]);
    line(ctx, "#e0d9c69c", 0.9, [[31, -17], [29, 7], [26, 26], [21, 33]]);
    fillMaterial(ctx, jackLift, -8, 10, forged);
    line(ctx, "#e0dbc5b8", 1.05, [[-10, -1.8], [1, -3], [24, -0.3], [36, -5]]);
    line(ctx, "#201c18cf", 0.95, [[-10, 3], [3, 1.6], [10, 2.9]]);
    rivet(ctx, 8, 2.8, 2.4);
    rivet(ctx, 35, -2, 4.5);
    rivet(ctx, 40, 23, 4);
    rivet(ctx, 8, 34, 3.5);
    rivet(ctx, 67, 35, 3.5);

    ctx.save();
    ctx.translate(42, -25);
    ctx.rotate(angle * 0.75 + (engaged ? 0.06 + tension * 0.20 : -0.26));
    ctx.translate(-42, 10);
    fillMaterial(ctx, jackHandle, -27, -2, yellow, "#4f381d");
    fillMaterial(ctx, jackCover, -27, -7, forged);
    line(ctx, "#fff1abca", 1.1, [[48, -16], [82, -18], [113, -19], [117, -20]]);
    line(ctx, "#6f4c28b0", 0.85, [[62, -8], [97, -9], [115, -10]]);
    for (let x = 123; x < 170; x += 7.5) {
      line(ctx, "#202524ab", 1.4, [[x, -23], [x - 1.3, -16], [x - 3, -12]]);
      line(ctx, "#c2bfb479", 0.63, [[x + 1.7, -22], [x - 0.35, -13]]);
    }
    rivet(ctx, 42, -10, 6.7);
    ctx.restore();
  }

  const tools = new Map([
    ["pliers", { paint: pliers, length: 176, centerY: 0, angle: -0.48 }],
    ["locking", { paint: locking, length: 186, centerY: 6, angle: -0.52 }],
    ["pry", { paint: pry, length: 199, centerY: -12, angle: -0.53 }],
    ["jack", { paint: jack, length: 198, centerY: 5, angle: -0.40 }],
  ]);

  function draw(ctx, { id, x, y, mirror = false, angle = 0, tension = 0, engaged = false, blocked = false, scale = 1 }) {
    const tool = tools.get(id);
    if (!tool || scale <= 0) return;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(mirror ? -scale : scale, scale);
    ctx.rotate(id === "jack" ? angle * 0.23 : angle);
    if (blocked || !engaged) ctx.translate(blocked ? 16 : 9, blocked ? 5 : 4);
    if (!engaged) ctx.globalAlpha *= 0.84;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const shadow = ctx.createLinearGradient(0, 12, 151, 43);
    shadow.addColorStop(0, "#180f0959");
    shadow.addColorStop(0.7, "#19130f72");
    shadow.addColorStop(1, "#19130f00");
    disc(ctx, id === "jack" ? 40 : 67, id === "jack" ? 44 : 21,
      id === "jack" ? 65 : 87, id === "jack" ? 8 : 10, shadow);

    tool.paint(ctx, Math.max(0, Math.min(tension, 1)), engaged && !blocked, angle);
    ctx.restore();
  }

  function icon(canvas, id) {
    const tool = tools.get(id);
    const ctx = canvas.getContext("2d");
    if (!tool || !ctx) return;

    const width = 40;
    const height = 32;
    const ratio = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    const scale = (width - 5) / tool.length;
    const centerX = tool.length / 2 - 8;
    const cosine = Math.cos(tool.angle);
    const sine = Math.sin(tool.angle);
    ctx.translate(
      width / 2 - scale * (centerX * cosine - tool.centerY * sine),
      height / 2 - scale * (centerX * sine + tool.centerY * cosine),
    );
    ctx.rotate(tool.angle);
    ctx.scale(scale, scale);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    tool.paint(ctx, 0, false, 0);
  }

  window.NailToolsArt = { draw, icon };
})();
