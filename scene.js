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

  function nailHead(nail) {
    return {
      x: nail.x + nail.lean,
      y: nail.y - 24 * nail.size - nail.lift,
    };
  }

  function drawGround(ctx, nail) {
    const { x, y, size, loose, pulled, lift } = nail;
    const spread = 8 + loose * 3 + (pulled ? 2 : 0);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);

    const occlusion = ctx.createRadialGradient(2, 1, 0, 2, 1, spread + 13);
    occlusion.addColorStop(0, "#100b09bb");
    occlusion.addColorStop(0.34, "#21140ec4");
    occlusion.addColorStop(0.68, "#5e351d70");
    occlusion.addColorStop(1, "#51301e00");
    ellipse(ctx, 1.5, 1, spread + 17, spread - 0.5, occlusion, -0.13);

    ctx.fillStyle = gradient(ctx, 0, -6, 0, 7, [
      [0, "#69523d"], [0.38, "#37271e"], [0.65, "#4b3425"], [1, "#896649"],
    ]);
    ctx.beginPath();
    ctx.moveTo(-spread, 0);
    ctx.lineTo(-spread * 0.7, -4.3);
    ctx.lineTo(-2.7, -5.5);
    ctx.lineTo(1.1, -4.2);
    ctx.lineTo(7.2, -4.7);
    ctx.lineTo(spread, -1);
    ctx.lineTo(7.5, 3.1);
    ctx.lineTo(2.3, 5.5);
    ctx.lineTo(-3.6, 4.8);
    ctx.lineTo(-6.5, 2.9);
    ctx.closePath();
    ctx.fill();
    ellipse(ctx, 0, 0.3, pulled ? 7.4 : 5.6, pulled ? 3.2 : 2.6, "#1c150fe9", -0.12);
    ellipse(ctx, -0.7, -0.6, pulled ? 5.7 : 4.4, 1.9, "#0c0b0aeb", -0.13);

    stroke(ctx, [[-6.6, 3.3], [-2.8, 5.4], [2.6, 5.8], [6.7, 3.8]], "#b496716e");
    stroke(ctx, [[-7.5, -1], [-12.2, -2.5], [-14.5, -5.1]], "#39281f9c", 0.9);
    stroke(ctx, [[3, 4.8], [7.8, 7.2], [12.6, 7.8]], "#291c16a0", 0.75);
    stroke(ctx, [[6.7, -3.1], [11.3, -5.3], [15.6, -4.6]], "#3b2b2394", 0.7);
    ellipse(ctx, -12, 4, 1.8, 0.8, "#ac8a5f6e", 0.1);
    ellipse(ctx, 10.8, 1.8, 1.5, 0.6, "#996945a0", -0.2);

    if (!pulled) {
      const cast = ctx.createLinearGradient(0, 2, 28, 13);
      cast.addColorStop(0, "#171009d9");
      cast.addColorStop(0.6, "#241b167f");
      cast.addColorStop(1, "#32251b00");
      ellipse(ctx, 12 + lift * 0.06, 4, 17 + lift * 0.05, 3.3, cast, 0.32);
    }
    ctx.restore();
  }

  function drawNail(ctx, nail) {
    const { x, y } = nailHead(nail);
    const { kind, lean, lift, size, airborne, alpha = 1 } = nail;
    const bolt = kind === "bolt";
    const bent = kind === "bent";
    const shankWidth = bolt ? 5.8 : 3.9;
    const shankLength = airborne ? 55 : 24 + lift / size;
    const baseX = airborne ? -lean * 0.2 : -lean / size;
    const bend = bent ? 7 : 0;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    if (airborne) {
      ctx.rotate(0.37 + lift * 0.004);
      ctx.globalAlpha = Math.min(1, Math.max(0, alpha));
    }

    ctx.beginPath();
    ctx.moveTo(-shankWidth, 1);
    ctx.bezierCurveTo(-shankWidth - bend, 9, baseX - shankWidth, shankLength * 0.66, baseX - shankWidth, shankLength - 4);
    ctx.lineTo(baseX, shankLength + (airborne ? 0 : 1.8));
    ctx.lineTo(baseX + shankWidth, shankLength - 4);
    ctx.bezierCurveTo(baseX + shankWidth, shankLength * 0.66, shankWidth - bend, 9, shankWidth, 1);
    ctx.closePath();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = gradient(ctx, -shankWidth - bend / 3, 0, shankWidth + baseX * 0.3, 0, [
      [0, "#423023"], [0.23, "#845433"], [0.4, "#a16e47"], [0.52, "#76503b"], [0.78, "#3c2e29"], [1, "#241f1d"],
    ]);
    ctx.fillRect(-Math.abs(baseX) - 16, 0, Math.abs(baseX) * 2 + 32, shankLength + 4);

    for (let i = 0; i < Math.min(shankLength, 57); i += 2.1) {
      const along = i / shankLength;
      const center = baseX * along - Math.sin(along * Math.PI) * bend * 0.42;
      const speckX = center + Math.sin(i * 5.19 + size * 29) * shankWidth;
      ellipse(ctx, speckX, i, 0.6 + (i % 4) * 0.2, 0.45, i % 3 > 1.5 ? "#d799576e" : "#251c16aa", 0.36);
    }
    if (bolt) {
      for (let threadY = 5; threadY < Math.min(shankLength, 63); threadY += 4.7) {
        const center = baseX * threadY / shankLength;
        stroke(ctx, [[center - 6.5, threadY + 2], [center + 6.5, threadY - 0.7]], "#241e1cd9", 1.45);
        stroke(ctx, [[center - 6.5, threadY + 2.9], [center + 6.5, threadY + 0.2]], "#c391617d", 0.8);
      }
    }
    ctx.restore();

    ctx.rotate(bent ? -0.28 : -0.12);
    const faceWidth = bolt ? 12.5 : 11;
    const face = gradient(ctx, -5, -6, 7, 4, [
      [0, "#b99468"], [0.24, "#947253"], [0.55, "#76533a"], [0.77, "#69412b"], [1, "#372e29"],
    ]);
    if (bolt) {
      ctx.beginPath();
      ctx.moveTo(-12.5, -2.2);
      ctx.lineTo(-8.4, -6.5);
      ctx.lineTo(5.5, -7.2);
      ctx.lineTo(12, -4);
      ctx.lineTo(12.6, 2.3);
      ctx.lineTo(5.4, 6.1);
      ctx.lineTo(-7.8, 6.4);
      ctx.lineTo(-12.5, 3.1);
      ctx.closePath();
      ctx.fillStyle = "#332723";
      ctx.fill();
      ctx.translate(0, -1.8);
      ctx.beginPath();
      ctx.moveTo(-12.1, -1.2);
      ctx.lineTo(-8, -5.2);
      ctx.lineTo(5.5, -6.1);
      ctx.lineTo(11.7, -3.1);
      ctx.lineTo(10.8, 1.4);
      ctx.lineTo(4.2, 4.7);
      ctx.lineTo(-7.8, 4.6);
      ctx.closePath();
      ctx.fillStyle = face;
      ctx.fill();
    } else {
      ellipse(ctx, 0, 1.5, faceWidth, 4.6, "#382923");
      ellipse(ctx, 0, -1.2, faceWidth, 4.9, face);
    }
    stroke(ctx, [[-faceWidth * 0.78, -2.5], [-faceWidth * 0.44, -4.2], [-1.4, -4.8], [faceWidth * 0.47, -5]], "#d4ac797d", 1);
    stroke(ctx, [[-7.5, 2.1], [-3.8, 3.1], [3.5, 3.2], [7.9, 1.5]], "#392b2480", 0.75);

    for (let i = 1; i <= 21; i += 1) {
      const sx = Math.sin(i * 8.1) * (faceWidth - 2) * (0.5 + (i % 3) / 6);
      const sy = Math.sin(i * 18.6) * (3.1 - Math.abs(sx) * 0.14);
      ellipse(ctx, sx, sy - 1, 0.45 + (i % 3) * 0.24, 0.34, i % 2 ? "#322620ac" : "#c5834f83", 0.25);
    }
    ctx.restore();
  }

  function drawToolArm(ctx, spread, mirrored) {
    ctx.save();
    if (mirrored) ctx.scale(1, -1);

    ctx.beginPath();
    ctx.moveTo(-6, -8 - spread);
    ctx.quadraticCurveTo(3, -18 - spread, 16, -17);
    ctx.bezierCurveTo(28, -18, 44, -8, 52, -7);
    ctx.bezierCurveTo(61, -9, 73, -19, 87, -21);
    ctx.lineTo(91, -10);
    ctx.bezierCurveTo(73, -6, 59, 2, 49, 4);
    ctx.bezierCurveTo(33, 4, 22, -4, 16, -6);
    ctx.quadraticCurveTo(8, -7, 2, -3 - spread);
    ctx.lineTo(-6, -3 - spread);
    ctx.closePath();
    ctx.fillStyle = gradient(ctx, 0, -21, 6, 4, [
      [0, "#9e9486"], [0.18, "#655f57"], [0.39, "#46443e"], [0.66, "#282b2a"], [1, "#191c1b"],
    ]);
    ctx.fill();
    ctx.strokeStyle = "#1a1816";
    ctx.lineWidth = 1.05;
    ctx.stroke();
    stroke(ctx, [[-4, -8 - spread], [3, -13 - spread], [13, -15.4], [22, -15.4], [37, -10.5]], "#b5a89291", 1.05);
    for (let tooth = -4; tooth <= 4; tooth += 2.7) {
      stroke(ctx, [[tooth, -4 - spread], [tooth + 0.65, -2.2 - spread]], "#b9a18a", 0.95);
    }
    stroke(ctx, [[21, -7.9], [25, -6.7], [30, -6.5]], "#998a7769", 0.7);
    stroke(ctx, [[22, -10.5], [25, -9.5], [27.8, -9.3]], "#251e1bba", 0.6);

    const handleEnd = -21 - spread * 2.3;
    ctx.beginPath();
    ctx.moveTo(62, -13);
    ctx.bezierCurveTo(76, -21, 101, handleEnd - 6, 119, handleEnd - 11);
    ctx.quadraticCurveTo(136, handleEnd - 14, 141, handleEnd - 5);
    ctx.quadraticCurveTo(142, handleEnd + 3, 131, handleEnd + 5);
    ctx.bezierCurveTo(98, handleEnd + 8, 78, 0, 68, 0.4);
    ctx.quadraticCurveTo(62, 1, 60, -5);
    ctx.closePath();
    ctx.fillStyle = gradient(ctx, 93, handleEnd - 11, 102, handleEnd + 12, [
      [0, "#edb777"], [0.16, "#c9854d"], [0.36, "#aa5c35"], [0.67, "#733b26"], [1, "#46271e"],
    ]);
    ctx.fill();
    ctx.strokeStyle = "#33231d";
    ctx.lineWidth = 1.05;
    ctx.stroke();
    ctx.save();
    ctx.clip();
    for (let i = 1; i <= 6; i += 1) {
      ctx.beginPath();
      ctx.moveTo(62, -14 + i * 2.5);
      ctx.bezierCurveTo(85, handleEnd + i * 1.7, 109, handleEnd - 11 + i * 2.4, 144, handleEnd - 11 + i * 2.55);
      ctx.strokeStyle = i % 2 ? "#f2b77542" : "#47261a64";
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }
    stroke(ctx, [[66, -13.8], [69, -6], [69, -0.7]], "#211612bf", 1.35);
    stroke(ctx, [[67.6, -14], [70.6, -6.5], [70.6, -1.5]], "#e2a1708c", 0.85);
    ctx.restore();
    ctx.restore();
  }

  function drawTool(ctx, nail, grip, width, height) {
    const position = nailHead(nail);
    const direction = position.x <= width / 2 ? 1 : -1;
    const angle = position.y < height * 0.73 ? 0.55 : -0.55;
    const scale = Math.min(1.36, Math.max(0.85, width / 600));
    const size = grip ? scale : scale * 0.92;
    const spread = grip ? 2.2 - grip.tension * 1.6 : 7;

    ctx.save();
    ctx.translate(position.x, position.y);
    ctx.scale(direction * size, size);
    ctx.rotate(angle + (grip?.angle ?? 0) * direction);
    if (!grip) {
      ctx.translate(14, 9);
      ctx.globalAlpha = 0.79;
    }

    const cast = ctx.createLinearGradient(1, 22, 138, 34);
    cast.addColorStop(0, "#0d08055c");
    cast.addColorStop(0.65, "#160e096a");
    cast.addColorStop(1, "#1c100900");
    ellipse(ctx, 62, 19, 70, 15, cast, 0.08);

    drawToolArm(ctx, spread, true);
    drawToolArm(ctx, spread, false);
    ellipse(ctx, 25.5, -0.2, 11.4, 10.6, "#251e19");
    const pivot = gradient(ctx, 19, -10, 30, 9, [
      [0, "#a69e8c"], [0.35, "#777267"], [0.56, "#504f45"], [1, "#292c28"],
    ]);
    ellipse(ctx, 25, -0.8, 10.1, 9.1, pivot);
    ellipse(ctx, 25.4, -0.5, 6.7, 6.2, "#302d29");
    ellipse(ctx, 25.3, -1, 5.8, 5.1, gradient(ctx, 22, -4, 27, 2, [
      [0, "#a39173"], [0.51, "#746756"], [1, "#4c473d"],
    ]));
    stroke(ctx, [[22.7, -0.4], [27.8, -1.6]], "#2c2924", 1.1);
    stroke(ctx, [[20.9, -6.5], [23.7, -8], [27, -8.3]], "#d2c7ad83", 0.7);
    ctx.restore();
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

    draw({ nails, selected, grip, particles }) {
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
      if (active && !active.pulled) drawTool(ctx, active, grip, width, height);
      drawParticles(ctx, particles);
    }
  }

  window.NailScene = NailScene;
})();
