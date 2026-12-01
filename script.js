(() => {
  "use strict";

  /* =========================================================
     VERIFIED HANUKKAH START DATES (2026–2031, 25 Kislev Eve)
     Hanukkah begins at sundown on the listed evening and runs
     for 8 nights. Edit or add future years in YYYY-MM-DD format.
     ========================================================= */
  const DATES = {
    2026: "2026-12-04",
    2027: "2027-12-24",
    2028: "2028-12-12",
    2029: "2029-12-01",
    2030: "2030-12-20",
    2031: "2031-12-09"
  };

  const FUN_FACTS = [
    "Hanukkah celebrates the eight-night miracle of the temple oil lamp burning eight times longer than expected.",
    "The nine-branched hanukkiah holds eight candles for the eight nights plus the elevated shamash helper candle.",
    "Candles are placed from right to left and lit from left to right — greeting each newest night first.",
    "Spinning the four-sided dreidel has been a cherished Hanukkah game for generations.",
    "Crispy potato latkes and jelly-filled sufganiyot are cooked in oil to honor the festival's miracle.",
    "Because the Hebrew calendar is lunisolar, Hanukkah can start anywhere from late November to late December.",
    "Tap anywhere across the deep blue sky to scatter silver starlight and warm candlelight sparks."
  ];

  const canvas = document.getElementById("bg-canvas");
  const ctx = canvas.getContext("2d");
  const targetDateLabel = document.getElementById("target-date-label");
  const milestoneBadge = document.getElementById("milestone-badge");
  const finalPulseEl = document.getElementById("final-pulse");
  const progressFill = document.getElementById("progress-fill");
  const progressPercent = document.getElementById("progress-percent");
  const progressLabel = document.getElementById("progress-label");
  const factEl = document.getElementById("fact-text");
  const celebrationEl = document.getElementById("celebration");
  const stageEl = document.getElementById("stage");
  const soundBtn = document.getElementById("sound-btn");
  const shareBtn = document.getElementById("share-btn");
  const fullscreenBtn = document.getElementById("fullscreen-btn");
  const toastEl = document.getElementById("toast");

  const digitContainers = {
    days: document.getElementById("days-digits"),
    hours: document.getElementById("hours-digits"),
    minutes: document.getElementById("minutes-digits"),
    seconds: document.getElementById("seconds-digits")
  };

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const params = new URLSearchParams(window.location.search);
  const testSeconds = parseInt(params.get("test"), 10);
  const isTestMode = Number.isFinite(testSeconds) && testSeconds > 0;
  const testTargetMs = isTestMode ? Date.now() + testSeconds * 1000 : null;
  const testStartMs = isTestMode ? Date.now() : null;
  let celebrationTriggered = false;

  /* Progressive Menorah Candle Lighting (1 through 8) */
  const candleFlames = Array.from(document.querySelectorAll(".m-flame[data-candle]"))
    .filter((el) => el.dataset.candle !== "0")
    .sort((a, b) => Number(a.dataset.candle) - Number(b.dataset.candle));
  let litCount = 1;

  function updateMenorahLights(count) {
    candleFlames.forEach((el, idx) => {
      el.classList.toggle("lit", idx < count);
    });
  }
  updateMenorahLights(litCount);
  setInterval(() => {
    if (celebrationTriggered) {
      updateMenorahLights(8);
      return;
    }
    litCount = (litCount % 8) + 1;
    updateMenorahLights(litCount);
  }, 2200);

  function parseLocalDate(str) {
    const [y, m, d] = str.split("-").map(Number);
    return new Date(y, m - 1, d, 0, 0, 0, 0);
  }
  function formatFriendlyDate(date) {
    return date.toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });
  }

  function getTargetInfo(now) {
    if (isTestMode) {
      return {
        isCelebration: testTargetMs - now.getTime() <= 0,
        target: new Date(testTargetMs),
        prev: new Date(testStartMs),
        year: now.getFullYear()
      };
    }
    const entries = Object.keys(DATES).map(Number).sort((a, b) => a - b).map((y) => ({ year: y, date: parseLocalDate(DATES[y]) }));
    for (let i = 0; i < entries.length; i++) {
      const start = entries[i].date;
      const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
      const prev = i > 0 ? entries[i - 1].date : new Date(start.getFullYear() - 1, 11, 14);
      if (now >= start && now < end) return { isCelebration: true, target: start, prev, year: entries[i].year };
      if (now < start) return { isCelebration: false, target: start, prev, year: entries[i].year };
    }
    const last = entries[entries.length - 1].date;
    const next = new Date(last.getTime() + 354 * 86400000);
    return { isCelebration: false, target: next, prev: last, year: next.getFullYear() };
  }

  const prevStrings = { days: "", hours: "", minutes: "", seconds: "" };
  function renderDigits(unit, valueStr) {
    const container = digitContainers[unit];
    const prev = prevStrings[unit];
    if (prev === valueStr) return;

    if (container.children.length !== valueStr.length) {
      container.innerHTML = "";
      for (let i = 0; i < valueStr.length; i++) {
        const slot = document.createElement("span");
        slot.className = "digit-slot";
        const ch = document.createElement("span");
        ch.className = "digit-char active";
        ch.textContent = valueStr[i];
        slot.appendChild(ch);
        container.appendChild(slot);
      }
      prevStrings[unit] = valueStr;
      return;
    }

    for (let i = 0; i < valueStr.length; i++) {
      if (prev[i] === valueStr[i]) continue;
      const slot = container.children[i];
      if (prefersReducedMotion) { slot.firstChild.textContent = valueStr[i]; continue; }
      slot.querySelectorAll(".digit-char").forEach((el) => {
        el.classList.remove("active", "enter");
        el.classList.add("exit");
        setTimeout(() => el.remove(), 380);
      });
      const nextEl = document.createElement("span");
      nextEl.className = "digit-char enter";
      nextEl.textContent = valueStr[i];
      slot.appendChild(nextEl);
      void nextEl.offsetHeight;
      nextEl.classList.remove("enter");
      nextEl.classList.add("active");
    }
    prevStrings[unit] = valueStr;
  }

  /* Web Audio: Pure Crystal Silver Bell */
  let audioCtx = null;
  let soundEnabled = false;
  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  }

  function playCrystal(freq, delay = 0, vol = 0.05) {
    if (!soundEnabled || !audioCtx) return;
    const t = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    osc.connect(g);
    g.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + 1.15);
  }

  function playHanukkahChime() {
    const notes = [587.33, 659.25, 783.99, 880, 1174.66];
    const f = notes[Math.floor(Math.random() * notes.length)];
    playCrystal(f, 0, 0.05);
    playCrystal(f * 1.5, 0.09, 0.03);
  }

  /* Silver Starlight Bokeh & Six-Point Sparkles Canvas */
  let w = 0, h = 0, dpr = 1;
  const mouse = { x: -9999, y: -9999, active: false };
  const stars = [];
  const bursts = [];

  function resize() {
    w = window.innerWidth;
    h = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawSixStar(x, y, r, rot, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.2;
    for (let t = 0; t < 2; t++) {
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 + t * Math.PI;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
  }

  function initStars() {
    stars.length = 0;
    const count = prefersReducedMotion ? 20 : 72;
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1.5 + Math.random() * 4.5,
        vy: 0.18 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
        isStar: Math.random() < 0.35
      });
    }
  }

  function spawnSilverBurst(x, y, count = 24) {
    const palette = ["#ffffff", "#d4e1f2", "#ffdf82", "#8bb8f8"];
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
      const spd = 1.5 + Math.random() * 4.2;
      bursts.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 3 + Math.random() * 5,
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.1,
        life: 1,
        decay: 0.015 + Math.random() * 0.014,
        color: palette[Math.floor(Math.random() * palette.length)]
      });
    }
  }

  let frame = 0;
  function animate() {
    frame++;
    ctx.clearRect(0, 0, w, h);

    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      if (!prefersReducedMotion) {
        s.y -= s.vy;
        s.x += Math.sin(frame * 0.014 + s.phase) * 0.35;
        if (mouse.active) {
          const dx = s.x - mouse.x;
          const dy = s.y - mouse.y;
          const d = Math.hypot(dx, dy);
          if (d < 130 && d > 1) {
            s.x += (dx / d) * (1 - d / 130) * 2;
            s.y += (dy / d) * (1 - d / 130) * 2;
          }
        }
        if (s.y < -14) { s.y = h + 14; s.x = Math.random() * w; }
      }
      const alpha = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(frame * 0.03 + s.phase));
      if (s.isStar) {
        drawSixStar(s.x, s.y, s.r * 1.3, frame * 0.008 + s.phase, "#d4e1f2", alpha);
      } else {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.x += b.vx;
      b.y += b.vy;
      b.vx *= 0.975;
      b.vy *= 0.975;
      b.rot += b.vRot;
      b.life -= b.decay;
      if (b.life <= 0) { bursts.splice(i, 1); continue; }
      drawSixStar(b.x, b.y, b.r, b.rot, b.color, b.life);
    }

    if (celebrationTriggered && !prefersReducedMotion && frame % 38 === 0) {
      spawnSilverBurst(w * (0.2 + Math.random() * 0.6), h * (0.2 + Math.random() * 0.45), 24);
    }
    requestAnimationFrame(animate);
  }

  let factIdx = 0;
  factEl.textContent = FUN_FACTS[0];
  setInterval(() => {
    factIdx = (factIdx + 1) % FUN_FACTS.length;
    factEl.classList.add("fading");
    setTimeout(() => {
      factEl.textContent = FUN_FACTS[factIdx];
      factEl.classList.remove("fading");
    }, prefersReducedMotion ? 0 : 300);
  }, 6000);

  let lastFinalSec = null;
  function tick() {
    const now = new Date();
    const info = getTargetInfo(now);

    if (info.isCelebration) {
      if (!celebrationTriggered) {
        celebrationTriggered = true;
        updateMenorahLights(8);
        document.body.classList.remove("final-ten");
        celebrationEl.hidden = false;
        stageEl.style.opacity = "0.14";
        progressFill.style.width = "100%";
        progressPercent.textContent = "100%";
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => playCrystal(f, i * 0.14, 0.065));
        if (!prefersReducedMotion) spawnSilverBurst(w * 0.5, h * 0.44, 48);
      }
      return;
    }

    if (celebrationTriggered) {
      celebrationTriggered = false;
      celebrationEl.hidden = true;
      stageEl.style.opacity = "1";
    }

    targetDateLabel.textContent = isTestMode
      ? `Test Mode (${testSeconds}s Preview)`
      : `Begins ${formatFriendlyDate(info.target)}`;

    const diffMs = Math.max(0, info.target.getTime() - now.getTime());
    const totalSec = Math.ceil(diffMs / 1000);
    const days = Math.floor(diffMs / 86400000);
    const hours = Math.floor((diffMs / 3600000) % 24);
    const minutes = Math.floor((diffMs / 60000) % 60);
    const seconds = Math.floor((diffMs / 1000) % 60);

    const p2 = (n) => String(n).padStart(2, "0");
    renderDigits("days", days >= 100 ? String(days) : p2(days));
    renderDigits("hours", p2(hours));
    renderDigits("minutes", p2(minutes));
    renderDigits("seconds", p2(seconds));

    const span = Math.max(1, info.target.getTime() - info.prev.getTime());
    const pct = Math.min(100, Math.max(0, ((now.getTime() - info.prev.getTime()) / span) * 100));
    progressFill.style.width = `${pct.toFixed(2)}%`;
    progressPercent.textContent = `${pct.toFixed(1)}%`;
    progressLabel.textContent = isTestMode ? "Menorah preview" : `Approaching Hanukkah ${info.year}`;

    if (totalSec <= 10 && totalSec > 0) {
      milestoneBadge.textContent = "Final 10 Seconds — Light the Menorah!";
      milestoneBadge.hidden = false;
      document.body.classList.add("final-ten");
      if (lastFinalSec !== totalSec) {
        lastFinalSec = totalSec;
        finalPulseEl.textContent = String(totalSec);
        finalPulseEl.classList.remove("pop");
        void finalPulseEl.offsetWidth;
        finalPulseEl.classList.add("pop");
        playCrystal(587.33 + (10 - totalSec) * 35, 0, 0.055);
      }
    } else {
      document.body.classList.remove("final-ten");
      lastFinalSec = null;
      if ([100, 50, 10, 1].includes(days)) {
        milestoneBadge.textContent = days === 1 ? "Hanukkah Begins Tomorrow!" : `${days} Days Until Hanukkah`;
        milestoneBadge.hidden = false;
      } else {
        milestoneBadge.hidden = true;
      }
    }
  }

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2200);
  }

  soundBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    soundEnabled = !soundEnabled;
    soundBtn.setAttribute("aria-pressed", String(soundEnabled));
    soundBtn.title = soundEnabled ? "Sound: On" : "Sound: Off";
    if (soundEnabled) { ensureAudio(); playHanukkahChime(); showToast("Crystal chimes enabled"); }
    else showToast("Sound muted");
  });

  shareBtn.addEventListener("click", async (e) => {
    e.stopPropagation();
    try { await navigator.clipboard.writeText(window.location.href); showToast("Hanukkah link copied!"); }
    catch { showToast("Copy URL from address bar"); }
  });

  fullscreenBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  });
  document.addEventListener("fullscreenchange", () => document.body.classList.toggle("is-fullscreen", Boolean(document.fullscreenElement)));

  window.addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true; });
  window.addEventListener("pointerleave", () => { mouse.active = false; });
  window.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".controls")) return;
    spawnSilverBurst(e.clientX, e.clientY, 24);
    if (soundEnabled) { ensureAudio(); playHanukkahChime(); }
  });
  window.addEventListener("resize", () => { resize(); initStars(); });

  resize();
  initStars();
  animate();
  tick();
  setInterval(tick, 200);
})();
