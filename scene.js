(() => {
  "use strict";

  const TAU = Math.PI * 2;

  function gradient(ctx, x0, y0, x1, y1, stops) {
    const fill = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(([at, color]) => fill.addColorStop(at, color));
    return fill;
  }

  function ellipse(ctx, x, y, rx, ry, fill, angle = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, TAU);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function stroke(ctx, points, color, width = 1) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    points.slice(1).forEach((point) => ctx.lineTo(...point));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  const NAIL_MODELS = {
    round: { exposed: 24, length: 56, radius: 4.6, bend: 0, cap: [12.5, 6.2, 3], hole: 7.7, seed: 43, color: "#a87c53" },
    bent: { exposed: 24, length: 64, radius: 4.2, bend: 10.5, cap: [11.2, 5.5, 3.2], hole: 8.3, seed: 77, color: "#bc8152" },
    bolt: { exposed: 24, length: 65, radius: 6.2, bend: 0, cap: [12.8, 7, 4.9], hole: 9.3, seed: 52, color: "#8f8272", pitch: 4.5 },
    flush: { exposed: 11, length: 45, radius: 4.6, bend: 0, cap: [15, 6.2, 2.3], hole: 10.3, seed: 89, color: "#a17b55" },
    anchor: { exposed: 24, length: 79, radius: 7.5, bend: 0, cap: [14.3, 7.5, 5.2], hole: 11.8, seed: 36, color: "#a98f6c", pitch: 4.2 },
  };
  const capSprites = new Map();

  function nailHead(nail) {
    const model = NAIL_MODELS[nail.kind] ?? NAIL_MODELS.round;
    return {
      x: nail.x + nail.lean,
      y: nail.y - (nail.exposed ?? model.exposed) * nail.size - nail.lift,
    };
  }

  function polygon(points) {
    const shape = new Path2D();
    shape.moveTo(...points[0]);
    points.slice(1).forEach((point) => shape.lineTo(...point));
    shape.closePath();
    return shape;
  }

  function fillShape(ctx, shape, fill) {
    ctx.fillStyle = fill;
    ctx.fill(shape);
  }

  function randomSequence(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function drawGround(ctx, nail) {
    const { x, y, size, loose, pulled, lift, lean, kind } = nail;
    const model = NAIL_MODELS[kind] ?? NAIL_MODELS.round;
    const spread = model.hole + loose * 1.8 + (pulled ? 1.7 : 0);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);

    if (!pulled) {
      const reach = model.exposed * 0.82 + lift / size * 0.14;
      const cast = ctx.createLinearGradient(0, 0, reach * 1.7, 9);
      cast.addColorStop(0, "#15120ecb");
      cast.addColorStop(0.46, "#211b1565");
      cast.addColorStop(1, "#1b160e00");
      ellipse(ctx, reach * 0.62 + lean * 0.18, 3.2, reach * 0.93, 4.8, cast, 0.24);
      ellipse(ctx, 0, 1.9, spread * 0.75, 2.9, "#160e0a8f");
    }

    ctx.save();
    ctx.scale(1, 0.55);
    const dust = ctx.createRadialGradient(0, 0, spread * 0.3, 0, 0, spread * 2.15);
    dust.addColorStop(0, "#251a13c5");
    dust.addColorStop(0.47, pulled ? "#9a826464" : "#78432657");
    dust.addColorStop(0.74, "#5737242a");
    dust.addColorStop(1, "#30201100");
    ellipse(ctx, 0, 0, spread * 2.15, spread * 2.15, dust);
    ctx.restore();

    ctx.save();
    ctx.scale(spread / 10, spread / 10);
    const rim = polygon([
      [-12, 0], [-10, -3.1], [-6.1, -4.1], [-3.7, -5.9], [0.8, -5],
      [3.6, -5.5], [8.3, -4.2], [10.7, -2.3], [12, 0.3], [8.6, 3.9],
      [6.3, 4], [2.8, 5.9], [-3.1, 5.5], [-5.6, 4], [-9.1, 3.6],
    ]);
    fillShape(ctx, rim, gradient(ctx, -3, -6, 2, 7, [
      [0, "#6e5741"], [0.22, "#a38a6daa"], [0.49, "#4e3525"],
      [0.69, "#64503e"], [0.87, "#aa9074af"], [1, "#5848386b"],
    ]));
    const mouth = polygon([
      [-9, 0], [-6.4, -2.6], [-4.5, -3.5], [-1, -4.15], [4.6, -3.85],
      [7.9, -2], [8.2, 0.75], [5.9, 2.6], [1.7, 3.9], [-2.5, 3.7], [-6.6, 2.1],
    ]);
    fillShape(ctx, mouth, gradient(ctx, -1, -4, 1, 4, [
      [0, "#2f241b"], [0.34, "#0b0907"], [0.66, "#17100b"], [1, "#5f4330"],
    ]));
    stroke(ctx, [[-8.4, 1.2], [-6.6, 2.9], [-2.2, 4.1], [1.8, 4.6], [5.4, 3.4]], "#d2b49499", 0.65);
    stroke(ctx, [[-6.9, -3.6], [-3.6, -4.8], [0.5, -4.3]], "#a58a6b83", 0.72);
    stroke(ctx, [[-7.4, 3.3], [-10.9, 5.1], [-15.9, 7.3], [-20, 6.5]], "#342c2585", 0.9);
    stroke(ctx, [[4.7, 4.4], [9.7, 7.2], [11.1, 10], [15.4, 10.9]], "#382a217d", 0.85);
    stroke(ctx, [[8.5, -2.8], [12, -5.5], [17.5, -6.2]], "#392e2471", 0.7);
    stroke(ctx, [[-7.6, -3.2], [-11.7, -5.4], [-12.6, -7.5]], "#31281f77", 0.75);

    const random = randomSequence(model.seed);
    for (let index = 0; index < 17; index += 1) {
      const angle = random() * TAU;
      const distance = 10.7 + random() * 10.3;
      const chipX = Math.cos(angle) * distance;
      const chipY = Math.sin(angle) * distance * 0.49;
      const chip = 0.37 + random() * 1.45;
      const color = index % 3 === 0 ? "#b09b80b0" : "#46332691";
      ellipse(ctx, chipX + 0.45, chipY + 0.51, chip * 1.07, chip * 0.46, "#110c094e", angle);
      ellipse(ctx, chipX, chipY, chip, chip * 0.47, color, angle);
    }
    ctx.restore();
    ctx.restore();
  }

  function paintPatina(ctx, surface, radii, seed) {
    const [radiusX, radiusY] = radii;
    const random = randomSequence(seed);
    ctx.save();
    ctx.clip(surface);

    for (let index = 0; index < 33; index += 1) {
      const x = (random() * 2 - 1) * (radiusX + 1);
      const y = (random() * 2 - 1) * (radiusY + 0.5);
      const radius = 0.3 + random() ** 2 * 2.1;
      const color = ["#291d188f", "#cf804fa5", "#e5a7645c", "#6b391eb0", "#e2c9aa69"][index % 5];
      ellipse(ctx, x, y, radius, radius * (0.28 + random() * 0.39), color, random() * TAU);
    }
    for (let index = 0; index < 88; index += 1) {
      const x = (random() * 2 - 1) * radiusX;
      const y = (random() * 2 - 1) * radiusY;
      const fleck = 0.1 + random() * 0.39;
      ellipse(ctx, x, y, fleck, fleck * 0.7, index % 3 === 1 ? "#e7d7b567" : "#21151072");
    }

    stroke(ctx, [[-radiusX * 0.57, 0.8], [-radiusX * 0.37, 1.05], [-radiusX * 0.14, 1.3]], "#ede4d673", 0.4);
    stroke(ctx, [[radiusX * 0.29, -2.3], [radiusX * 0.58, -1.7]], "#e2c3a989", 0.44);
    stroke(ctx, [[-radiusX * 0.5, -1.4], [-radiusX * 0.23, -0.9]], "#3327209e", 0.35);
    ctx.restore();
  }

  function drawCap(ctx, kind, model) {
    const [wide, tall, thick] = model.cap;
    const faceFill = gradient(ctx, -wide * 0.65, -tall, wide * 0.62, tall, [
      [0, "#f0d8ae"], [0.24, "#c1a583"], [0.42, model.color],
      [0.69, "#805234"], [1, "#46352b"],
    ]);
    const metalSide = gradient(ctx, -wide, 1, wide, thick + tall, [
      [0, "#917052"], [0.31, "#906047"], [0.58, "#523b2d"], [1, "#2b2422"],
    ]);
    const face = new Path2D();
    const hex = kind === "bolt" || kind === "anchor";

    if (hex) {
      const corners = [
        [-wide, -tall * 0.06], [-wide * 0.56, -tall], [wide * 0.55, -tall],
        [wide, -tall * 0.06], [wide * 0.56, tall * 0.85], [-wide * 0.57, tall * 0.85],
      ];
      const [left, upperLeft, upperRight, right, lowerRight, lowerLeft] = corners;
      const lowered = ([x, y]) => [x, y + thick];
      fillShape(ctx, polygon([left, lowerLeft, lowered(lowerLeft), lowered(left)]), "#976949");
      fillShape(ctx, polygon([lowerLeft, lowerRight, lowered(lowerRight), lowered(lowerLeft)]), metalSide);
      fillShape(ctx, polygon([lowerRight, right, lowered(right), lowered(lowerRight)]), "#40382d");
      face.addPath(polygon(corners));
      fillShape(ctx, face, faceFill);
      stroke(ctx, [lowered(left), lowered(lowerLeft), lowered(lowerRight), lowered(right)], "#241b16", 0.85);
      stroke(ctx, [left, upperLeft, upperRight], "#e5d0b5bf", 1);
      stroke(ctx, [lowerLeft, lowerRight, right], "#af896887", 0.65);
    } else {
      ellipse(ctx, 0, thick - 0.15, wide, tall, "#2b211b");
      ellipse(ctx, 0, thick - 0.7, wide, tall, metalSide);
      face.ellipse(0, 0, wide, tall, 0, 0, TAU);
      fillShape(ctx, face, faceFill);
      ctx.beginPath();
      ctx.ellipse(0, 0, wide - 0.4, tall - 0.35, 0, Math.PI * 1.05, Math.PI * 1.68);
      ctx.strokeStyle = "#eed2aeaa";
      ctx.lineWidth = 0.85;
      ctx.stroke();
    }

    paintPatina(ctx, face, [wide, tall], model.seed);
    if (kind === "flush") {
      stroke(ctx, [[-8.7, 1.65], [6.9, -1.1]], "#c1a17bbb", 2.9);
      stroke(ctx, [[-8.6, 1.06], [6.7, -1.65]], "#3a302978", 2.4);
      stroke(ctx, [[-7.95, 1.05], [6.2, -1.4]], "#211716", 1.25);
      ellipse(ctx, -10.8, -0.3, 1.4, 0.62, "#534031a9", 0.13);
    }
    if (kind === "anchor") {
      ellipse(ctx, 0, 0, 6.8, 3.7, "#3d3025");
      ellipse(ctx, 0, -2.9, 6.05, 4.15, metalSide);
      ellipse(ctx, 0, -4.45, 5.7, 3.65, faceFill);
      ellipse(ctx, 0.1, -4.7, 3.8, 2.2, "#47362d");
      ellipse(ctx, -0.15, -5, 2.5, 1.37, "#1f191a");
      stroke(ctx, [[-5.9, -2.6], [-4.2, -0.95], [-1.3, -0.7], [1.9, -1.13]], "#d5ad818f", 0.72);
    }
  }

  function stampCap(ctx, kind, model) {
    // Cache the fixed microtexture and metal facets at high resolution.
    if (!capSprites.has(kind)) {
      const sprite = document.createElement("canvas");
      sprite.width = 160;
      sprite.height = 104;
      const brush = sprite.getContext("2d");
      brush.setTransform(4, 0, 0, 4, 80, 48);
      drawCap(brush, kind, model);
      capSprites.set(kind, sprite);
    }
    ctx.drawImage(capSprites.get(kind), -20, -12, 40, 26);
  }

  function drawShaft(ctx, kind, model, length, airborne) {
    const radius = model.radius;
    const turn = (row) => -model.bend * Math.sin(Math.PI * row / length) ** 2;
    const point = airborne && kind !== "bolt" && kind !== "anchor" ? 9 : 1.3;
    const shaft = new Path2D();
    shaft.moveTo(-radius, -1);
    shaft.bezierCurveTo(-radius - model.bend * 1.37, length * 0.31,
      -radius - model.bend * 1.37, length * 0.69, -radius * 0.78, length - point);
    shaft.lineTo(0.1, length);
    shaft.lineTo(radius * 0.77, length - point);
    shaft.bezierCurveTo(radius - model.bend * 1.37, length * 0.69,
      radius - model.bend * 1.37, length * 0.31, radius, -1);
    shaft.closePath();

    const rim = gradient(ctx, -radius - model.bend * 0.6, 0, radius, 0, [
      [0, "#2f2520"], [0.13, "#7b5037"], [0.24, "#c18c59"],
      [0.41, model.color], [0.57, "#9a6c4a"], [0.72, "#68452f"], [1, "#362a25"],
    ]);
    fillShape(ctx, shaft, rim);
    ctx.save();
    ctx.clip(shaft);
    for (let row = 0; row < length; row += 1.8) {
      const center = turn(row);
      const offset = Math.sin(row * 5.6 + model.seed) * (radius - 0.25);
      ellipse(ctx, center + offset, row, 0.4 + (row % 3.7) / 3, 0.61,
        row % 5 > 2.2 ? "#231915a0" : "#dd97548f", 0.38);
    }
    if (model.pitch) {
      const thread = new Path2D();
      thread.moveTo(-radius - 1, 0.45);
      thread.quadraticCurveTo(-radius * 0.16, 2.8, radius + 1, -1.55);
      ctx.save();
      ctx.translate(0, 5);
      for (let row = 5; row < length; row += model.pitch) {
        ctx.strokeStyle = "#372820";
        ctx.lineWidth = 1.6;
        ctx.stroke(thread);
        ctx.translate(0, 0.95);
        ctx.strokeStyle = "#d2a477bc";
        ctx.lineWidth = 0.65;
        ctx.stroke(thread);
        ctx.translate(0, model.pitch - 0.95);
      }
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.moveTo(-radius * 0.59, 4);
      ctx.bezierCurveTo(-radius * 0.66 - model.bend * 1.36, length * 0.31,
        -radius * 0.66 - model.bend * 1.36, length * 0.69, -radius * 0.42, length - 2);
      ctx.strokeStyle = "#f7ce9984";
      ctx.lineWidth = 0.72;
      ctx.stroke();
    }

    if (!airborne) {
      ctx.fillStyle = gradient(ctx, 0, length - 7, 0, length, [[0, "#160e0a00"], [1, "#18110dcf"]]);
      ctx.fillRect(-model.bend - radius - 1, length - 7, model.bend + radius * 2 + 2, 8);
    }
    ctx.restore();

    if (kind === "anchor") {
      const collar = gradient(ctx, -13, 0, 13, 0, [
        [0, "#37291f"], [0.17, "#a57953"], [0.34, "#c7a786"],
        [0.52, "#9c7956"], [0.72, "#5f4d3d"], [1, "#29231c"],
      ]);
      ellipse(ctx, 0, 13.3, 11.9, 4.15, "#2f251e");
      ellipse(ctx, 0, 11, 12.2, 4.05, collar);
      ellipse(ctx, 0, 9.4, 11.95, 3.38, "#8e7458");
      ellipse(ctx, 0, 9.75, 7.9, 2.3, "#5b4637");
      stroke(ctx, [[-10.1, 11.25], [-7, 12.15], [-3.7, 12.52]], "#e0c6a884", 0.8);
      if (length > 31) {
        const sleeveEnd = Math.min(length - 2, 54);
        fillShape(ctx, polygon([[-8.5, 27], [7.8, 27], [9.45, sleeveEnd - 2.8],
          [6.1, sleeveEnd], [-5.7, sleeveEnd], [-9.1, sleeveEnd - 3.6]]), collar);
        stroke(ctx, [[2.5, 30], [3.55, sleeveEnd - 1.9]], "#2f221bd2", 1.65);
        stroke(ctx, [[-5.8, 28], [-5.4, sleeveEnd - 3.1]], "#dec4a264", 0.8);
        ellipse(ctx, -0.2, 27, 8, 2.65, "#9c7858");
        ellipse(ctx, -0.1, 26.4, 6.1, 1.91, "#533d2e");
      }
    }
  }

  function drawNail(ctx, nail) {
    const head = nailHead(nail);
    const { lean, lift, size, airborne, alpha = 1 } = nail;
    const kind = Object.hasOwn(NAIL_MODELS, nail.kind) ? nail.kind : "round";
    const model = NAIL_MODELS[kind];
    const baseX = airborne ? 0 : -lean / size;
    const baseY = airborne ? model.length : model.exposed + lift / size;
    const bank = Math.atan2(-baseX, baseY);

    ctx.save();
    ctx.translate(head.x, head.y);
    ctx.scale(size, size);
    if (airborne) {
      ctx.rotate(0.37 + lift * 0.004);
      ctx.globalAlpha = Math.min(1, Math.max(0, alpha));
    }
    ctx.save();
    ctx.rotate(bank);
    drawShaft(ctx, kind, model, Math.hypot(baseX, baseY), airborne);
    ctx.restore();
    const capTilt = kind === "bent" ? -0.32 : -0.12;
    ctx.rotate(capTilt + bank * 0.49);
    stampCap(ctx, kind, model);
    ctx.restore();
  }

  function drawTool(ctx, nail, grip, tool, width, height) {
    const position = nailHead(nail);
    const scale = Math.min(1.24, Math.max(.65, width / 580));
    const tilt = position.y > height * .72 ? -.22 : .34;
    window.NailToolsArt.draw(ctx, {
      id: tool.id, x: position.x, y: position.y, mirror: position.x > width / 2,
      angle: tilt + (grip?.angle ?? 0), tension: grip?.tension ?? 0,
      engaged: Boolean(grip && !grip.fault), blocked: tool.blocked || Boolean(grip?.fault), scale,
    });
  }

  function drawParticles(ctx, particles) {
    particles.forEach(({ x, y, size, alpha, rotation }, index) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.globalAlpha = Math.min(1, Math.max(0, alpha));
      ctx.beginPath();
      ctx.moveTo(-size, size * 0.2);
      ctx.lineTo(-size * 0.25, -size * 0.85);
      ctx.lineTo(size, -size * 0.25);
      ctx.lineTo(size * 0.5, size * 0.7);
      ctx.closePath();
      ctx.fillStyle = ["#99704d", "#d8ae7a", "#be8856", "#784729"][index % 4];
      ctx.fill();
      ctx.restore();
    });
  }

  class NailScene {
    constructor(canvas) {
      this.canvas = canvas;
      this.context = canvas.getContext("2d");
    }

    draw({ nails, selected, grip, tool, particles }) {
      const { canvas, context: ctx } = this;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 3);
      const pixelWidth = Math.round(width * ratio);
      const pixelHeight = Math.round(height * ratio);
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }
      ctx.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
      ctx.clearRect(0, 0, width, height);

      nails.forEach((nail) => {
        if (!nail.airborne) drawGround(ctx, nail);
      });
      nails.forEach((nail) => {
        if (!nail.pulled || nail.airborne) drawNail(ctx, nail);
      });

      const active = nails[selected];
      if (active && !active.pulled) drawTool(ctx, active, grip, tool, width, height);
      drawParticles(ctx, particles);
    }
  }

  window.NailScene = NailScene;
})();
