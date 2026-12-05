(() => {
  "use strict";

  const types = {
    round: { name: "圆头锈钉", note: "钉得不深，先练练手。" },
    bent: { name: "歪头地钉", note: "钉头有点歪，左右多摇几下。" },
    bolt: { name: "六角地栓", note: "锈在水泥里了，摇松再拔。" },
  };
  const levels = [
    { title: "路边旧桩", material: "砂石路面", skin: "gravel", nails: [
      ["round", .49, .52, 1.2, 112, 49],
      ["bent", .24, .72, .94, 146, 54],
      ["bolt", .75, .67, 1.08, 171, 60],
    ] },
    { title: "补丁街角", material: "修补水泥", skin: "patch", nails: [
      ["bolt", .47, .49, 1.27, 193, 58],
      ["round", .21, .64, 1, 155, 49],
      ["bent", .74, .70, 1.08, 220, 65],
      ["bolt", .70, .36, .85, 210, 57],
    ] },
    { title: "旧巷钉子户", material: "开裂水泥", skin: "cracked", nails: [
      ["bolt", .48, .52, 1.43, 305, 78, "钉子户", "这颗埋得最深，得耐心摇到完全松动。"],
      ["bent", .2, .66, 1.06, 228, 63],
      ["round", .28, .35, .86, 190, 53],
      ["bolt", .73, .34, 1.03, 255, 64],
      ["bent", .77, .72, 1.19, 253, 72],
    ] },
  ];

  const get = (id) => document.getElementById(id);
  const stage = get("stage");
  const targets = get("targets");
  const hint = get("hint");
  const meters = [get("looseness"), get("tension")];
  const meterValues = [get("looseness-value"), get("tension-value")];
  const scene = new window.NailScene(get("surface"));
  const sound = window.NailSound;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const range = 27;
  const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
  const formatNumber = (number) => String(number).padStart(2, "0");

  function readPreference(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
      return fallback;
    }
  }

  function savePreference(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // The game can also run with storage disabled.
    }
  }

  const savedLevels = readPreference("nail-puller-levels", []);
  const cleared = new Set(Array.isArray(savedLevels) ? savedLevels.filter((number) => Number.isInteger(number) && levels[number]) : []);
  let enabled = readPreference("nail-puller-sound", true) === true;
  let levelIndex = 0;
  let nails = [];
  let selected = 0;
  let removed = 0;
  let gesture = null;
  let particles = [];
  let flying = [];
  let frame = 0;
  let previousTime = 0;
  let finishTimer = 0;

  function setHint(message) {
    if (hint.textContent !== message) hint.textContent = message;
  }

  function updateSound() {
    sound.setEnabled(enabled);
    get("sound").setAttribute("aria-pressed", String(enabled));
    get("sound-label").textContent = enabled ? "音效开" : "音效关";
  }

  function updateMeters(nail) {
    const values = nail ? [Math.floor(nail.loose * 100), Math.floor(nail.extracted / nail.depth * 100)] : [100, 100];
    values.forEach((value, index) => {
      if (meters[index].value === value) return;
      meters[index].value = value;
      meterValues[index].textContent = value + "%";
    });
  }

  function selectNail(index) {
    selected = index;
    const nail = nails[index];
    for (const target of targets.children) {
      target.setAttribute("aria-pressed", String(Number(target.dataset.index) === index));
    }
    get("nail-title").textContent = nail?.name ?? "本处已清理";
    get("nail-note").textContent = nail?.note ?? "所有地钉都拔出来了。";
    updateMeters(nail);
    requestDraw();
  }

  const levelButtons = levels.map((level, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "level-button";
    button.innerHTML = '<span class="swatch ' + level.skin + '"></span><span><span class="level-name">' + level.title +
      '</span><span class="level-note">' + level.material + " · " + level.nails.length +
      ' 颗地钉</span></span><span class="level-state" aria-hidden="true"></span>';
    button.addEventListener("click", () => {
      if (index !== levelIndex) startLevel(index);
    });
    get("level-list").append(button);
    return button;
  });

  function updateLevelButtons() {
    levelButtons.forEach((button, index) => {
      button.setAttribute("aria-current", String(index === levelIndex));
      button.querySelector(".level-state").textContent = cleared.has(index) ? "✓" : index === levelIndex ? "●" : "";
      button.setAttribute("aria-label", levels[index].title + (cleared.has(index) ? "，已清理" : ""));
    });
  }

  function startLevel(index) {
    clearTimeout(finishTimer);
    stopGrip();
    levelIndex = index;
    removed = 0;
    particles = [];
    flying = [];
    const level = levels[index];
    stage.className = "stage " + level.skin;
    get("result").hidden = true;
    get("level-number").textContent = formatNumber(index + 1) + " / " + formatNumber(levels.length);
    get("level-title").textContent = level.title;
    get("removed").textContent = "0";
    get("total").textContent = level.nails.length;
    targets.replaceChildren();

    nails = level.nails.map(([kind, px, py, size, resistance, depth, name, note], nailIndex) => {
      const nail = {
        kind, px, py, size, resistance, depth,
        name: name ?? types[kind].name,
        note: note ?? types[kind].note,
        x: 0, y: 0, loose: 0, extracted: 0, lift: 0, lean: 0, pulled: false,
      };
      const target = document.createElement("button");
      target.type = "button";
      target.className = "nail-target";
      target.dataset.index = nailIndex;
      target.setAttribute("aria-label", "第 " + (nailIndex + 1) + " 颗 · " + nail.name);
      target.addEventListener("focus", () => {
        if (!nail.pulled && !gesture) selectNail(nailIndex);
      });
      target.addEventListener("click", () => {
        if (!nail.pulled && !gesture) selectNail(nailIndex);
      });
      targets.append(target);
      return nail;
    });

    selectNail(0);
    updateLevelButtons();
    setHint("按住钉头，左右摇松，再向上拔。");
  }

  function requestDraw() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function draw(now) {
    frame = 0;
    const elapsed = previousTime ? Math.min(32, now - previousTime) : 16;
    previousTime = now;
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    let moving = Boolean(particles.length || flying.length);
    nails.forEach((nail, index) => {
      nail.x = width * nail.px;
      nail.y = height * nail.py;
      if (nail.pulled) return;
      const active = gesture && index === selected;
      const lean = active ? gesture.rock * (.27 + nail.loose * .45) : 0;
      const lift = active && !gesture.slipped ? gesture.lift : nail.extracted;
      const interpolation = reducedMotion.matches ? 1 : Math.min(1, elapsed / 36);
      nail.lean += (lean - nail.lean) * interpolation;
      nail.lift += (lift - nail.lift) * interpolation;
      moving ||= Math.abs(nail.lean - lean) > .2 || Math.abs(nail.lift - lift) > .2;
      const headX = nail.x + nail.lean;
      const headY = nail.y - 24 * nail.size - nail.lift;
      targets.children[index].style.transform = "translate(" + (headX - 28) + "px," + (headY - 28) + "px)";
    });

    particles = particles.filter((particle) => now - particle.born < particle.life);
    const debris = particles.map((particle) => {
      const age = (now - particle.born) / 1000;
      return { x: particle.x + particle.vx * age, y: particle.y + particle.vy * age + 110 * age * age,
        size: particle.size, rotation: particle.rotation + age * 7, alpha: 1 - age * 1000 / particle.life };
    });
    flying = flying.filter((nail) => now - nail.born < 460);
    const airborne = flying.map((nail) => {
      const age = (now - nail.born) / 1000;
      return { ...nail, airborne: true, x: nail.x + age * nail.drift, lean: nail.lean + age * nail.drift * .56,
        lift: nail.depth + age * (290 - age * 288), alpha: Math.min(1, (0.46 - age) * 6) };
    });
    const grip = gesture ? { angle: gesture.rock / range * .28, tension: gesture.strain } : null;
    scene.draw({ nails: [...nails, ...airborne], selected, grip, particles: debris, now });
    if (moving) requestDraw();
  }

  function scatter(nail, count, force) {
    if (reducedMotion.matches) return;
    for (let index = 0; index < count; index += 1) {
      particles.push({ x: nail.x, y: nail.y, vx: (Math.random() - .5) * 112 * force,
        vy: -Math.random() * 90 * force, size: 1 + Math.random() * 2.5, rotation: Math.random() * Math.PI,
        born: performance.now(), life: 250 + Math.random() * 250 });
    }
  }

  function startGrip(index, pointer = null) {
    const nail = nails[index];
    if (!nail || nail.pulled || gesture) return;
    selectNail(index);
    gesture = { id: pointer?.pointerId, source: pointer?.currentTarget, baseX: pointer?.clientX ?? 0,
      baseY: pointer?.clientY ?? 0, startExtraction: nail.extracted, rock: 0, strain: 0,
      lift: nail.extracted, keyPull: 0, slipped: false, dust: 0 };
    if (pointer) gesture.source.setPointerCapture(gesture.id);
    stage.classList.add("gripping");
    sound.unlock();
    sound.grip();
    setHint(nail.loose >= 1 ? "钉子已经松了，向上提。" : "夹住了。左右来回摇，先把钉子松开。");
    requestDraw();
  }

  function stopGrip() {
    if (!gesture) return;
    const { source, id, slipped } = gesture;
    gesture = null;
    if (source?.hasPointerCapture(id)) source.releasePointerCapture(id);
    stage.classList.remove("gripping");
    const nail = nails[selected];
    if (nail && !nail.pulled && !slipped) {
      setHint(nail.loose >= 1 ? "钉子已经松了，按住它向上拔。" : "松动程度已保留，继续摇。");
    }
    requestDraw();
  }

  function workNail(rock, pull) {
    const nail = nails[selected];
    const sway = Math.abs(rock - gesture.rock);
    const now = performance.now();
    gesture.rock = rock;
    if (sway > 0 && nail.loose < 1) {
      nail.loose = Math.min(1, nail.loose + sway / nail.resistance);
      if (now - gesture.dust > 90 && sway > .5) {
        scatter(nail, 2, .53);
        sound.creak(.25 + nail.loose * .65);
        gesture.dust = now;
      }
    }

    if (nail.loose >= 1) {
      gesture.slipped = false;
      nail.extracted = Math.min(nail.depth, Math.max(nail.extracted, gesture.startExtraction + pull * .97 - 3));
      gesture.lift = nail.extracted;
      gesture.strain = nail.extracted / nail.depth;
      setHint(nail.extracted > 0 ? "正在拔出，继续向上提。" : "钉子已经松了，向上提。");
      if (nail.extracted >= nail.depth) finishNail();
    } else if (pull > 41) {
      if (!gesture.slipped) {
        sound.slip();
        scatter(nail, 4, .7);
      }
      gesture.slipped = true;
      gesture.lift = 0;
      gesture.strain = 0;
      setHint("打滑了！先左右摇松，再向上拔。");
    } else {
      gesture.slipped = false;
      gesture.lift = pull * (.03 + nail.loose * .11);
      gesture.strain = Math.min(1, pull / 41);
      if (sway > .5 || pull > 10) {
        setHint(nail.loose > .73 ? "快松开了，再摇一下。" : "继续左右摇，钉子正在松动。");
      }
    }
    updateMeters(nails[selected]);
    requestDraw();
  }

  function finishNail() {
    const index = selected;
    const nail = nails[index];
    const focusWasOnNail = targets.children[index] === document.activeElement;
    nail.pulled = true;
    stopGrip();
    targets.children[index].hidden = true;
    sound.release();
    scatter(nail, 19, 1.65);
    if (!reducedMotion.matches) {
      flying.push({ ...nail, pulled: false, born: performance.now(), drift: nail.x > stage.clientWidth / 2 ? -115 : 115 });
    }
    get("removed").textContent = ++removed;
    const nextNail = nails.findIndex((candidate) => !candidate.pulled);
    selectNail(nextNail);

    if (nextNail >= 0) {
      setHint("拔出来了！换下一颗。");
      if (focusWasOnNail) targets.children[nextNail].focus({ preventScroll: true });
      return;
    }

    cleared.add(levelIndex);
    savePreference("nail-puller-levels", [...cleared]);
    updateLevelButtons();
    setHint("这片路面已经清理完成。");
    finishTimer = setTimeout(() => {
      const allCleared = cleared.size === levels.length;
      get("result-title").textContent = allCleared ? "所有地点都清理完了" : "这一片清干净了";
      get("result-detail").textContent = "拔出 " + removed + " 颗地钉 · 已清理 " + cleared.size + " / " + levels.length + " 处";
      get("next").textContent = allCleared ? "再玩一次 ↻" : "下一处 →";
      get("result").hidden = false;
      if (focusWasOnNail) get("next").focus({ preventScroll: true });
      sound.win();
    }, reducedMotion.matches ? 0 : 460);
  }

  // Capture on the nail target so a pull can continue beyond the scene.
  targets.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    const target = event.target.closest(".nail-target");
    if (!target) return;
    event.preventDefault();
    if (gesture && gesture.id === undefined) stopGrip();
    if (gesture) return;
    target.focus({ preventScroll: true });
    startGrip(Number(target.dataset.index), { pointerId: event.pointerId,
      clientX: event.clientX, clientY: event.clientY, currentTarget: target });
  });
  targets.addEventListener("pointermove", (event) => {
    if (!gesture || gesture.id !== event.pointerId) return;
    const rock = clamp(event.clientX - gesture.baseX, -range, range);
    workNail(rock, Math.max(0, gesture.baseY - event.clientY));
  });
  for (const eventName of ["pointerup", "pointercancel", "lostpointercapture"]) {
    targets.addEventListener(eventName, (event) => {
      if (gesture && gesture.id === event.pointerId) stopGrip();
    });
  }
  targets.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "Escape"].includes(event.key)) return;
    if (gesture && gesture.id !== undefined) return;
    event.preventDefault();
    if (event.key === "Escape") {
      stopGrip();
      return;
    }
    if (!gesture) startGrip(Number(event.target.dataset.index));
    if (!gesture) return;
    if (event.key === "ArrowUp") {
      if (nails[selected].loose >= 1) {
        if (gesture.slipped) gesture.keyPull = 0;
        gesture.keyPull += 16;
        workNail(gesture.rock * .68, gesture.keyPull);
      } else {
        workNail(gesture.rock, 44);
      }
    } else {
      gesture.keyPull = 0;
      gesture.startExtraction = nails[selected].extracted;
      workNail(event.key === "ArrowLeft" ? -range : range, 0);
    }
  });
  targets.addEventListener("focusout", () => {
    if (gesture && gesture.id === undefined) stopGrip();
  });
  window.addEventListener("blur", stopGrip);
  get("sound").addEventListener("click", () => {
    enabled = !enabled;
    updateSound();
    savePreference("nail-puller-sound", enabled);
  });
  get("restart").addEventListener("click", () => startLevel(levelIndex));
  get("next").addEventListener("click", () => {
    const next = levels.findIndex((_, index) => index > levelIndex && !cleared.has(index));
    const firstRemaining = levels.findIndex((_, index) => !cleared.has(index));
    startLevel(next >= 0 ? next : Math.max(0, firstRemaining));
    targets.children[0].focus({ preventScroll: true });
  });
  new ResizeObserver(requestDraw).observe(stage);
  window.addEventListener("resize", requestDraw);
  updateSound();
  startLevel(0);
})();
