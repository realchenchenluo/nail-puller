(() => {
  "use strict";

  const tools = {
    pliers: { name: "钢丝钳", detail: "快摇细钉", rock: 1.18, lift: .9, reach: 2 },
    locking: { name: "大力钳", detail: "锁紧歪钉", rock: 1.06, lift: 1, reach: 3 },
    pry: { name: "撬钉杆", detail: "卡住贴地钉帽", rock: .95, lift: 1.1, reach: 2 },
    jack: { name: "拔钉器", detail: "拔深埋地栓", rock: .91, lift: 1.21, reach: 5 },
  };
  const types = {
    round: { name: "圆头锈钉", note: "细钉杆容易摇松。", best: "pliers", limit: 65, fit: { pliers: 1, locking: .85, pry: .56 } },
    bent: { name: "歪头地钉", note: "歪钉头受力时容易滑开。", best: "locking", limit: 54, fit: { pliers: .6, locking: 1, pry: .57 } },
    bolt: { name: "六角地栓", note: "粗螺纹咬得紧，松手再分段拔。", best: "locking", limit: 46, fit: { pliers: .48, locking: 1, pry: .42, jack: .93 } },
    flush: { name: "贴地扁钉", note: "钉帽贴地，只留了一道缝。", best: "pry", limit: 43, fit: { pry: 1 } },
    anchor: { name: "膨胀地栓", note: "套筒卡在水泥里，适合短拉多次。", best: "jack", limit: 38, fit: { locking: .47, jack: 1 } },
  };
  const levels = window.NailCampaign;
  const progressKey = "nail-puller-campaign";
  const toolOrder = Object.keys(tools);

  const get = (id) => document.getElementById(id);
  const stage = get("stage");
  const targets = get("targets");
  const hint = get("hint");
  const forceMeter = get("force");
  const meters = [get("looseness"), get("tension")];
  const meterValues = [get("looseness-value"), get("tension-value")];
  const scene = new window.NailScene(get("surface"));
  const sound = window.NailSound;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const range = 27;
  const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
  const nailHeadHeight = (nail) => (nail.exposed ?? (nail.kind === "flush" ? 11 : 24)) * nail.size;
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

  const savedLevels = readPreference(progressKey, []);
  const cleared = new Set();
  for (let index = 0; Array.isArray(savedLevels) && savedLevels.includes(index) && index < levels.length; index += 1) {
    cleared.add(index);
  }
  let enabled = readPreference("nail-puller-sound", true) === true;
  let toolId = "pliers";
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

  function updateForce(force) {
    const load = Math.round(clamp(force * 100, 0, 120));
    forceMeter.style.setProperty("--fill", load / 1.2 + "%");
    forceMeter.setAttribute("aria-valuenow", load);
    forceMeter.dataset.danger = String(load > 100);
  }

  function currentStep(nail) {
    return nail?.steps?.[nail.stepIndex];
  }

  function toolFit(nail) {
    const step = currentStep(nail);
    return step ? Number(toolId === step.tool) : types[nail.kind].fit[toolId] ?? 0;
  }

  function describeStep(step) {
    return tools[step.tool].name + " · " + step.name;
  }

  function updateGuidance(nail) {
    const level = levels[levelIndex];
    const step = currentStep(nail);
    const recommended = step?.tool ?? (nail && types[nail.kind].best);
    const match = get("tool-match");
    match.textContent = recommended ? (step ? "本步使用 " : "推荐 ") + tools[recommended].name : "";
    get("tool-note").textContent = recommended ? (toolId === recommended ? "已选 " : "换用 ") + tools[recommended].name : "";

    const guide = get("stage-guide");
    guide.hidden = !nail || (!step && !level.guide);
    guide.textContent = step ? (nail.stepIndex + 1) + " / " + nail.steps.length + " · " + step.name : level.guide ?? "";
    for (const [key, button] of toolButtons) {
      button.disabled = toolOrder.indexOf(key) > levelIndex;
      button.classList.toggle("is-recommended", key === recommended);
      button.setAttribute("aria-pressed", String(key === toolId));
    }

    const list = get("task-steps");
    list.hidden = !step;
    list.replaceChildren();
    if (!step) return;
    nail.steps.forEach((entry, index) => {
      const row = document.createElement("li");
      row.dataset.state = index < nail.stepIndex ? "done" : index === nail.stepIndex ? "current" : "next";
      const tool = document.createElement("span");
      tool.className = "step-tool";
      tool.textContent = tools[entry.tool].name;
      const name = document.createElement("span");
      name.className = "step-name";
      name.textContent = entry.name;
      const status = document.createElement("span");
      status.className = "step-status";
      status.textContent = index < nail.stepIndex ? "✓" : index === nail.stepIndex ? "当前" : "";
      if (index === nail.stepIndex) row.setAttribute("aria-current", "step");
      row.append(tool, name, status);
      list.append(row);
    });
  }

  function gripHint(nail) {
    const step = currentStep(nail);
    const fit = toolFit(nail);
    if (step) {
      if (!fit) return "换用" + describeStep(step) + "。";
      return step.name + (step.action === "rock" ? "。左右来回摇。" : "。向上短拉，进红区前松手。");
    }
    const recommended = tools[types[nail.kind].best].name;
    if (!fit) return tools[toolId].name + "卡不住这颗钉，换" + recommended + "。";
    if (nail.loose >= 1) return nail.extracted > 0 ? "已保留这段进度。重新夹住，继续短拉。" : "松动到位。短拉一下，进红区前松手。";
    if (fit < .65) return "这件工具咬合偏弱，换" + recommended + "会更稳。";
    return "按住钉头，左右来回摇到完全松动。";
  }

  function selectNail(index) {
    selected = index;
    const nail = nails[index];
    for (const target of targets.children) {
      target.setAttribute("aria-pressed", String(Number(target.dataset.index) === index));
    }
    get("nail-title").textContent = nail?.name ?? "本处已清理";
    get("nail-note").textContent = nail?.note ?? "所有地钉都拔出来了。";
    updateGuidance(nail);
    updateMeters(nail);
    if (nail) setHint(gripHint(nail));
    requestDraw();
  }

  const toolButtons = new Map(Object.entries(tools).map(([id, tool]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "tool-button";
    button.dataset.tool = id;
    const thumbnail = document.createElement("canvas");
    thumbnail.setAttribute("aria-hidden", "true");
    const label = document.createElement("span");
    const name = document.createElement("span");
    name.className = "tool-name";
    name.textContent = tool.name;
    const detail = document.createElement("span");
    detail.className = "tool-detail";
    detail.textContent = tool.detail;
    label.append(name, detail);
    button.append(thumbnail, label);
    get("tool-list").append(button);
    window.NailToolsArt.icon(thumbnail, id);
    button.addEventListener("click", () => chooseTool(id));
    return [id, button];
  }));

  function chooseTool(id) {
    if (toolButtons.get(id).disabled) return;
    stopGrip();
    toolId = id;
    const nail = nails[selected];
    updateGuidance(nail);
    if (nail) setHint(gripHint(nail));
    requestDraw();
  }

  const levelButtons = levels.map((level, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "level-button";
    button.dataset.level = index + 1;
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
    get("campaign-progress").textContent = cleared.size + " / " + levels.length + " 已完成";
    levelButtons.forEach((button, index) => {
      const unlocked = index <= cleared.size;
      button.disabled = !unlocked;
      button.setAttribute("aria-current", String(index === levelIndex));
      button.querySelector(".level-state").textContent = cleared.has(index) ? "✓" : unlocked ? "→" : "🔒";
      button.setAttribute("aria-label", levels[index].title + (cleared.has(index) ? "，已清理" : unlocked ? "" : "，未解锁"));
    });
  }

  function startLevel(index) {
    if (index > cleared.size) return;
    clearTimeout(finishTimer);
    stopGrip(false);
    levelIndex = index;
    removed = 0;
    particles = [];
    flying = [];
    const level = levels[index];
    toolId = level.tool;
    stage.className = "stage " + level.skin;
    get("result").hidden = true;
    get("level-number").textContent = formatNumber(index + 1) + " / " + formatNumber(levels.length);
    get("level-title").textContent = level.title;
    get("level-objective").textContent = level.objective;
    get("removed").textContent = "0";
    get("total").textContent = level.nails.length;
    targets.replaceChildren();

    nails = level.nails.map(([kind, px, py, size, resistance, depth, name, note], nailIndex) => {
      const nail = {
        kind, px, py, size, resistance, depth,
        name: name ?? types[kind].name,
        note: note ?? types[kind].note,
        steps: level.steps, stepIndex: 0, exposed: level.steps ? 10 : undefined,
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
    updateForce(0);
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
      const lean = active && !gesture.fault ? gesture.rock * (.24 + nail.loose * .43) : 0;
      const extraction = active && !gesture.fault ? gesture.lift : nail.extracted;
      const maxRise = clamp(nail.y - nailHeadHeight(nail) - 41, 14, nail.depth);
      const lift = extraction * maxRise / nail.depth;
      const interpolation = reducedMotion.matches ? 1 : Math.min(1, elapsed / 36);
      nail.lean += (lean - nail.lean) * interpolation;
      nail.lift += (lift - nail.lift) * interpolation;
      moving ||= Math.abs(nail.lean - lean) > .2 || Math.abs(nail.lift - lift) > .2;
      const headX = nail.x + nail.lean;
      const headY = nail.y - nailHeadHeight(nail) - nail.lift;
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
    const grip = gesture ? { angle: gesture.rock / range * .28, tension: Math.min(1, gesture.force), fault: gesture.fault } : null;
    const tool = { id: toolId, blocked: !nails[selected] || !toolFit(nails[selected]) };
    scene.draw({ nails: [...nails, ...airborne], selected, grip, tool, particles: debris });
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
    const type = types[nail.kind];
    const step = currentStep(nail);
    const fit = toolFit(nail);
    if (!fit) {
      sound.unlock();
      sound.slip(toolId);
      return;
    }
    const tool = tools[toolId];
    gesture = { id: pointer?.pointerId, source: pointer?.currentTarget, baseX: pointer?.clientX ?? 0,
      baseY: pointer?.clientY ?? 0, startExtraction: nail.extracted, rock: 0,
      limit: step?.limit ?? (type.limit + tool.reach - levelIndex * 2) * (.72 + fit * .28), fit,
      force: 0, lift: nail.extracted, keyPull: 0, fault: null, dust: 0 };
    if (pointer) gesture.source.setPointerCapture(gesture.id);
    stage.classList.add("gripping");
    sound.unlock();
    sound.grip(toolId);
    setHint(gripHint(nail));
    requestDraw();
  }

  function stopGrip(commitStep = true) {
    if (!gesture) return;
    const { source, id, fault, startExtraction } = gesture;
    gesture = null;
    if (source?.hasPointerCapture(id)) source.releasePointerCapture(id);
    stage.classList.remove("gripping");
    updateForce(0);
    const nail = nails[selected];
    const step = currentStep(nail);
    if (step?.action === "pull") {
      if (!commitStep) {
        nail.extracted = startExtraction;
        updateMeters(nail);
      } else if (!fault && nail.extracted >= step.target) {
        advanceStep(nail);
        return;
      }
    }
    if (nail && !nail.pulled && !fault) setHint(gripHint(nail));
    requestDraw();
  }

  function advanceStep(nail) {
    nail.stepIndex += 1;
    const next = currentStep(nail);
    if (!next) {
      finishNail();
      return;
    }
    if (next.action === "rock") nail.loose = 0;
    scatter(nail, 9, 1.05);
    sound.creak(.9, toolId);
    selectNail(selected);
    setHint("这步完成。换用" + describeStep(next) + "。");
  }

  function workNail(rock, pull) {
    if (gesture.fault) return;
    const nail = nails[selected];
    const tool = tools[toolId];
    const step = currentStep(nail);
    const sway = Math.abs(rock - gesture.rock);
    const now = performance.now();
    gesture.rock = rock;
    if (step?.action !== "pull" && sway > 0 && nail.loose < 1) {
      const resistance = step?.resistance ?? nail.resistance;
      nail.loose = Math.min(1, nail.loose + sway * tool.rock * gesture.fit / resistance);
      if (now - gesture.dust > 90 && sway > .5) {
        scatter(nail, 2, .53);
        sound.creak(.25 + nail.loose * .65, toolId);
        gesture.dust = now;
      }
      if (step && nail.loose >= 1) {
        stopGrip(false);
        advanceStep(nail);
        return;
      }
    }

    const readyToPull = step ? step.action === "pull" : nail.loose >= 1;
    if (readyToPull) {
      gesture.force = pull / gesture.limit;
      if (gesture.force > 1) {
        gesture.fault = "jam";
        nail.extracted = gesture.startExtraction;
        sound.jam(toolId);
        scatter(nail, 7, 1.05);
        setHint("拉过头，卡住了！松手后再短拉。");
      } else {
        const lift = Math.max(0, pull - 3) * tool.lift * (.54 + gesture.fit * .46);
        const target = step?.target ?? nail.depth;
        nail.extracted = Math.min(target, Math.max(nail.extracted, gesture.startExtraction + lift));
        gesture.lift = nail.extracted;
        if (!step && nail.extracted >= nail.depth) {
          finishNail();
          return;
        }
        setHint(step && nail.extracted >= target ? "高度到了，松手完成这一步。" :
          gesture.force >= .72 ? "拉力快到红区了，松手保留这段进度。" :
          lift > 0 ? "钉子在往上走，留意拉力。" : "松动到位，向上短拉。");
      }
    } else {
      const slipLimit = 28 + 15 * nail.loose;
      gesture.force = pull / slipLimit;
      gesture.lift = nail.extracted + pull * (.03 + nail.loose * .11);
      if (gesture.force > 1) {
        gesture.fault = "slip";
        sound.slip(toolId);
        scatter(nail, 4, .7);
        setHint("打滑了！松手，再左右摇松。");
      } else if (sway > .5 || pull > 10) {
        setHint(nail.loose > .73 ? "快松开了，再摇一下。" : "继续左右摇，钉子正在松动。");
      }
    }
    updateForce(gesture.force);
    updateMeters(nail);
    requestDraw();
  }

  function finishNail() {
    const index = selected;
    const nail = nails[index];
    const focusWasOnNail = targets.children[index] === document.activeElement;
    nail.pulled = true;
    stopGrip();
    targets.children[index].hidden = true;
    sound.release(toolId);
    scatter(nail, 19, 1.65);
    if (!reducedMotion.matches) {
      flying.push({ ...nail, pulled: false, born: performance.now(), drift: nail.x > stage.clientWidth / 2 ? -115 : 115 });
    }
    get("removed").textContent = ++removed;
    const nextNail = nails.findIndex((candidate) => !candidate.pulled);
    selectNail(nextNail);

    if (nextNail >= 0) {
      if (focusWasOnNail) targets.children[nextNail].focus({ preventScroll: true });
      const nextType = types[nails[nextNail].kind];
      setHint(nextType.fit[toolId] ? "拔出来了！换下一颗。" : "拔出来了！下一颗试试" + tools[nextType.best].name + "。");
      return;
    }

    cleared.add(levelIndex);
    savePreference(progressKey, [...cleared]);
    updateLevelButtons();
    setHint("这片路面已经清理完成。");
    finishTimer = setTimeout(() => {
      const allCleared = cleared.size === levels.length;
      get("result-title").textContent = allCleared ? "五处地点全部清理完成" : "清理完成";
      get("result-detail").textContent = "拔出 " + removed + " 颗地钉 · 已清理 " + cleared.size + " / " + levels.length + " 处";
      get("next").textContent = allCleared ? "回到第一关 ↻" : "前往" + levels[Math.min(cleared.size, levels.length - 1)].title + " →";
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
      if (gesture && gesture.id === event.pointerId) stopGrip(eventName === "pointerup");
    });
  }
  targets.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Escape"].includes(event.key)) return;
    if (gesture && gesture.id !== undefined) return;
    event.preventDefault();
    if (event.key === "Escape" || event.key === "ArrowDown") {
      stopGrip();
      return;
    }
    if (!gesture) startGrip(Number(event.target.dataset.index));
    if (!gesture) return;
    if (event.key === "ArrowUp") {
      gesture.keyPull += Math.min(13, gesture.limit / 4);
      workNail(gesture.rock, gesture.keyPull);
    } else {
      workNail(event.key === "ArrowLeft" ? -range : range, gesture.keyPull);
    }
  });
  targets.addEventListener("focusout", () => {
    if (gesture && gesture.id === undefined) stopGrip();
  });
  window.addEventListener("blur", () => stopGrip(false));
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
  startLevel(cleared.size === levels.length ? levels.length - 1 : cleared.size);
})();
