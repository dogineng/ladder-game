(() => {
  const PALETTE = [
    "#4f46e5", "#ec4899", "#059669", "#d97706",
    "#0284c7", "#9333ea", "#e11d48", "#0d9488",
    "#ea580c", "#2563eb", "#65a30d", "#db2777",
  ];

  const SAMPLE_NAMES = [
    "김철수", "이영희", "박민수", "최지은",
    "정우성", "한소희", "강호동", "유재석",
    "신짱구", "김유리", "이도현", "박보영",
  ];

  const SAMPLE_RESULTS = [
    "☕ 커피 쏘기", "🎉 면제!", "🍗 치킨 쏘기", "🎁 간식 당첨",
    "🧹 정리 당번", "💎 행운상", "🎤 노래 한 곡", "🍰 디저트 쏘기",
    "🍀 프리패스", "🚕 막차 지킴이", "🏆 1등 상품", "👏 박수 짝짝",
  ];

  const { minParticipants, maxParticipants } = window.LADDER_CONFIG;

  // DOM Elements
  const countInput = document.getElementById("participantCountInput");
  const decreaseBtn = document.getElementById("decreaseCountBtn");
  const increaseBtn = document.getElementById("increaseCountBtn");
  const presetBtns = document.querySelectorAll(".preset-btn");
  const entriesContainer = document.getElementById("entriesContainer");
  const fillSampleBtn = document.getElementById("fillSampleBtn");
  const shuffleResultsBtn = document.getElementById("shuffleResultsBtn");
  const resetInputsBtn = document.getElementById("resetInputsBtn");
  const generateLadderBtn = document.getElementById("generateLadderBtn");
  const regenerateBtn = document.getElementById("regenerateBtn");
  const runAllBtn = document.getElementById("runAllBtn");
  const toggleBlindBtn = document.getElementById("toggleBlindBtn");
  const soundToggleBtn = document.getElementById("soundToggleBtn");
  const statusBadge = document.getElementById("gameStatusBadge");
  const boardHint = document.getElementById("boardHint");
  const participantsRow = document.getElementById("participantsRow");
  const resultsRow = document.getElementById("resultsRow");
  const summaryStrip = document.getElementById("summaryStrip");
  const ladderCanvas = document.getElementById("ladderCanvas");
  const confettiCanvas = document.getElementById("confettiCanvas");

  // Modal Elements
  const resultModal = document.getElementById("resultModal");
  const modalCloseX = document.getElementById("modalCloseX");
  const modalConfirmBtn = document.getElementById("modalConfirmBtn");
  const replayFanfareBtn = document.getElementById("replayFanfareBtn");
  const modalTitle = document.getElementById("modalTitle");
  const modalHighlight = document.getElementById("modalHighlight");
  const modalAllResults = document.getElementById("modalAllResults");

  // State
  let currentCount = 4;
  let participantValues = ["참여자 1", "참여자 2", "참여자 3", "참여자 4"];
  let resultValues = ["당첨 🎉", "통과 😊", "커피 쏘기 ☕", "간식 당번 🍪"];
  let gameData = null;
  let revealedParticipants = new Set();
  let revealedResults = new Set();
  let completedTraces = []; // Array of { startCol, color }
  let activeAnimations = []; // Array of { trace, color, progress, lastSegment }
  let isAnimating = false;
  let blindMode = true;
  let animFrameId = null;

  // Confetti State
  let confettiParticles = [];
  let confettiFrameId = null;

  function clampCount(val) {
    const num = Number.parseInt(val, 10);
    if (Number.isNaN(num)) return minParticipants;
    return Math.max(minParticipants, Math.min(maxParticipants, num));
  }

  function syncInputsFromDOM() {
    const pInputs = entriesContainer.querySelectorAll(".participant-name-input");
    const rInputs = entriesContainer.querySelectorAll(".result-label-input");
    pInputs.forEach((input, idx) => {
      participantValues[idx] = input.value;
    });
    rInputs.forEach((input, idx) => {
      resultValues[idx] = input.value;
    });
  }

  function renderEntryInputs() {
    entriesContainer.innerHTML = "";
    for (let i = 0; i < currentCount; i++) {
      if (participantValues[i] === undefined) {
        participantValues[i] = `참여자 ${i + 1}`;
      }
      if (resultValues[i] === undefined) {
        resultValues[i] = i === 0 ? "당첨 🎉" : `결과 ${i + 1}`;
      }

      const row = document.createElement("div");
      row.className = "entry-row";

      const dot = document.createElement("span");
      dot.className = "entry-dot";
      dot.style.background = PALETTE[i % PALETTE.length];
      dot.textContent = String(i + 1);

      const pInput = document.createElement("input");
      pInput.type = "text";
      pInput.className = "text-input participant-name-input";
      pInput.placeholder = `참여자 ${i + 1}`;
      pInput.value = participantValues[i];
      pInput.maxLength = 20;
      pInput.addEventListener("input", () => {
        participantValues[i] = pInput.value;
      });

      const rInput = document.createElement("input");
      rInput.type = "text";
      rInput.className = "text-input result-label-input";
      rInput.placeholder = `결과 ${i + 1}`;
      rInput.value = resultValues[i];
      rInput.maxLength = 24;
      rInput.addEventListener("input", () => {
        resultValues[i] = rInput.value;
      });

      row.append(dot, pInput, rInput);
      entriesContainer.appendChild(row);
    }

    presetBtns.forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.count) === currentCount);
    });
  }

  function updateCount(nextCount) {
    syncInputsFromDOM();
    currentCount = clampCount(nextCount);
    countInput.value = String(currentCount);
    renderEntryInputs();
  }

  function getColumnX(colIndex, width, count) {
    const padX = Math.max(36, width / (count * 2));
    if (count <= 1) return width / 2;
    const usable = width - padX * 2;
    return padX + (usable * colIndex) / (count - 1);
  }

  function resizeLadderCanvas() {
    const wrap = ladderCanvas.parentElement;
    const dpr = window.devicePixelRatio || 1;
    const width = Math.max(520, wrap.clientWidth);
    const height = wrap.clientHeight || 360;

    ladderCanvas.width = Math.floor(width * dpr);
    ladderCanvas.height = Math.floor(height * dpr);
    ladderCanvas.style.width = `${width}px`;
    ladderCanvas.style.height = `${height}px`;

    const ctx = ladderCanvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, width, height };
  }

  function interpolatePath(waypoints, progress, width, height, count) {
    if (!waypoints || waypoints.length === 0) return { x: 0, y: 0, segIdx: 0, horizontal: false };

    const pts = waypoints.map((pt) => ({
      x: getColumnX(pt.x, width, count),
      y: pt.y * (height - 16) + 8,
    }));

    const segments = [];
    let totalLen = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const dx = pts[i + 1].x - pts[i].x;
      const dy = pts[i + 1].y - pts[i].y;
      const len = Math.hypot(dx, dy);
      segments.push({ start: pts[i], end: pts[i + 1], len, horizontal: Math.abs(dx) > Math.abs(dy) });
      totalLen += len;
    }

    const targetDist = Math.max(0, Math.min(1, progress)) * totalLen;
    let walked = 0;
    const passedPoints = [pts[0]];

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      if (walked + seg.len >= targetDist) {
        const localT = seg.len === 0 ? 1 : (targetDist - walked) / seg.len;
        const curr = {
          x: seg.start.x + (seg.end.x - seg.start.x) * localT,
          y: seg.start.y + (seg.end.y - seg.start.y) * localT,
        };
        passedPoints.push(curr);
        return { point: curr, trail: passedPoints, segIdx: i, horizontal: seg.horizontal };
      }
      walked += seg.len;
      passedPoints.push(seg.end);
    }

    return {
      point: pts[pts.length - 1],
      trail: pts,
      segIdx: segments.length - 1,
      horizontal: false,
    };
  }

  function drawLadder() {
    const { ctx, width, height } = resizeLadderCanvas();
    ctx.clearRect(0, 0, width, height);

    if (!gameData) {
      ctx.fillStyle = "#94a3b8";
      ctx.font = "600 15px Pretendard, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("참여자를 입력하고 [사다리 생성하기]를 눌러주세요", width / 2, height / 2);
      return;
    }

    const { count, rows, rungs, traces } = gameData;
    const topY = 8;
    const bottomY = height - 8;

    // 1. Base vertical poles
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 6;
    for (let c = 0; c < count; c++) {
      const x = getColumnX(c, width, count);
      ctx.beginPath();
      ctx.moveTo(x, topY);
      ctx.lineTo(x, bottomY);
      ctx.stroke();
    }

    // 2. Horizontal rungs
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 5;
    for (let r = 0; r < rows; r++) {
      const yNorm = (r + 1) / (rows + 1);
      const y = yNorm * (height - 16) + 8;
      rungs[r].forEach((c) => {
        const x1 = getColumnX(c, width, count);
        const x2 = getColumnX(c + 1, width, count);
        ctx.beginPath();
        ctx.moveTo(x1, y);
        ctx.lineTo(x2, y);
        ctx.stroke();
      });
    }

    // 3. Completed trails
    completedTraces.forEach(({ startCol, color }) => {
      const trace = traces[startCol];
      if (!trace) return;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 6;
      ctx.beginPath();
      trace.path.forEach((pt, idx) => {
        const x = getColumnX(pt.x, width, count);
        const y = pt.y * (height - 16) + 8;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.restore();
    });

    // 4. Active animating trails & glowing markers
    activeAnimations.forEach((anim) => {
      const { point, trail } = interpolatePath(
        anim.trace.path,
        anim.progress,
        width,
        height,
        count
      );
      ctx.save();
      ctx.strokeStyle = anim.color;
      ctx.lineWidth = 7;
      ctx.shadowColor = anim.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      trail.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();

      // Moving orb
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(point.x, point.y, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = anim.color;
      ctx.beginPath();
      ctx.arc(point.x, point.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  function renderBoardNodes() {
    if (!gameData) {
      participantsRow.innerHTML = "";
      resultsRow.innerHTML = "";
      summaryStrip.innerHTML = "";
      return;
    }

    const { count, participants, results, traces } = gameData;
    const gridTemplate = `repeat(${count}, minmax(0, 1fr))`;
    participantsRow.style.gridTemplateColumns = gridTemplate;
    resultsRow.style.gridTemplateColumns = gridTemplate;

    participantsRow.innerHTML = "";
    participants.forEach((name, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "participant-chip";
      if (revealedParticipants.has(idx)) btn.classList.add("done");
      btn.style.background = PALETTE[idx % PALETTE.length];
      btn.textContent = name;
      btn.disabled = isAnimating;
      btn.title = `${name} 출발하기`;
      btn.addEventListener("click", () => startSingleRun(idx));
      participantsRow.appendChild(btn);
    });

    resultsRow.innerHTML = "";
    results.forEach((resText, colIdx) => {
      const box = document.createElement("div");
      box.className = "result-chip";
      const isRevealed = !blindMode || revealedResults.has(colIdx);
      const matchedTrace = traces.find(
        (t) => t.end_col === colIdx && revealedParticipants.has(t.start_col)
      );

      if (matchedTrace) {
        box.classList.add("revealed");
        box.innerHTML = `<span class="matched-owner">${escapeHtml(matchedTrace.participant)}</span>${escapeHtml(resText)}`;
      } else if (isRevealed) {
        box.textContent = resText;
      } else {
        box.textContent = "❓ 비밀 결과";
      }
      resultsRow.appendChild(box);
    });

    renderSummaryStrip();
  }

  function renderSummaryStrip() {
    summaryStrip.innerHTML = "";
    if (!gameData) return;

    gameData.traces.forEach((trace) => {
      if (!revealedParticipants.has(trace.start_col)) return;
      const pill = document.createElement("span");
      pill.className = "summary-pill";
      pill.innerHTML = `<strong style="color:${PALETTE[trace.start_col % PALETTE.length]}">${escapeHtml(trace.participant)}</strong> ➜ ${escapeHtml(trace.result)}`;
      summaryStrip.appendChild(pill);
    });
  }

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  async function generateLadder() {
    syncInputsFromDOM();
    if (isAnimating) return;

    const participants = participantValues.slice(0, currentCount);
    const results = resultValues.slice(0, currentCount);

    generateLadderBtn.disabled = true;
    statusBadge.textContent = "사다리 생성 중...";

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ count: currentCount, participants, results }),
      });
      const data = await response.json();
      if (!response.ok) {
        alert(data.error || "사다리 생성에 실패했습니다.");
        return;
      }

      gameData = data;
      revealedParticipants.clear();
      revealedResults.clear();
      completedTraces = [];
      activeAnimations = [];

      // Sync normalized names back into input fields
      participantValues = [...data.participants];
      resultValues = [...data.results];
      renderEntryInputs();

      regenerateBtn.disabled = false;
      runAllBtn.disabled = false;
      statusBadge.textContent = `${data.count}명 준비 완료`;
      boardHint.innerHTML =
        "상단의 <strong>참여자 이름</strong>을 클릭해 한 명씩 출발하거나, <strong>[▶ 전체 동시 출발]</strong>을 눌러보세요!";

      renderBoardNodes();
      drawLadder();
    } catch (err) {
      alert("서버와 통신하는 중 오류가 발생했습니다.");
      console.error(err);
    } finally {
      generateLadderBtn.disabled = false;
    }
  }

  function runAnimation(indices, isBatch) {
    if (!gameData || isAnimating) return;
    isAnimating = true;
    runAllBtn.disabled = true;
    regenerateBtn.disabled = true;
    generateLadderBtn.disabled = true;
    statusBadge.textContent = "사다리 타는 중...";

    activeAnimations = indices.map((idx) => ({
      trace: gameData.traces[idx],
      color: PALETTE[idx % PALETTE.length],
      progress: 0,
      lastSeg: -1,
    }));

    // Remove previous trails of these indices if re-running
    completedTraces = completedTraces.filter((c) => !indices.includes(c.startCol));
    renderBoardNodes();

    const durationMs = isBatch ? 2600 : 2100;
    const startTime = performance.now();

    function step(now) {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      // Smooth ease-in-out
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

      const { width, height } = resizeLadderCanvas();
      activeAnimations.forEach((anim, animIdx) => {
        anim.progress = eased;
        const info = interpolatePath(
          anim.trace.path,
          eased,
          width,
          height,
          gameData.count
        );
        if (info.segIdx !== anim.lastSeg) {
          anim.lastSeg = info.segIdx;
          if (animIdx === 0) {
            if (info.horizontal) SoundEngine.playCrossSound();
            else SoundEngine.playStepSound(info.segIdx);
          }
        }
      });

      drawLadder();

      if (t < 1) {
        animFrameId = requestAnimationFrame(step);
      } else {
        // Finish
        activeAnimations.forEach((anim) => {
          revealedParticipants.add(anim.trace.start_col);
          revealedResults.add(anim.trace.end_col);
          completedTraces.push({
            startCol: anim.trace.start_col,
            color: anim.color,
          });
        });
        activeAnimations = [];
        isAnimating = false;
        runAllBtn.disabled = false;
        regenerateBtn.disabled = false;
        generateLadderBtn.disabled = false;

        const allFinished = revealedParticipants.size === gameData.count;
        statusBadge.textContent = allFinished
          ? "전체 결정 완료 🎉"
          : `${revealedParticipants.size}/${gameData.count}명 완료`;

        renderBoardNodes();
        drawLadder();

        if (isBatch) {
          showFinalModal(null, true);
        } else {
          showFinalModal(gameData.traces[indices[0]], false);
        }
      }
    }

    animFrameId = requestAnimationFrame(step);
  }

  function startSingleRun(idx) {
    runAnimation([idx], false);
  }

  function startAllRun() {
    if (!gameData) return;
    const allIndices = Array.from({ length: gameData.count }, (_, i) => i);
    runAnimation(allIndices, true);
  }

  // Confetti Fireworks Engine
  function launchConfetti() {
    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth;
    const h = window.innerHeight;
    confettiCanvas.width = w * dpr;
    confettiCanvas.height = h * dpr;
    const ctx = confettiCanvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const colors = ["#4f46e5", "#ec4899", "#f59e0b", "#10b981", "#38bdf8", "#f43f5e", "#facc15"];
    confettiParticles = [];

    // Left & Right & Top-center fanfare bursts
    const origins = [
      { x: w * 0.2, y: h * 0.65 },
      { x: w * 0.8, y: h * 0.65 },
      { x: w * 0.5, y: h * 0.28 },
    ];

    origins.forEach((origin) => {
      for (let i = 0; i < 48; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 4 + Math.random() * 10;
        confettiParticles.push({
          x: origin.x,
          y: origin.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 4.5,
          size: 6 + Math.random() * 6,
          color: colors[Math.floor(Math.random() * colors.length)],
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.25,
          life: 1,
          shape: Math.random() > 0.35 ? "rect" : "circle",
        });
      }
    });

    if (confettiFrameId) cancelAnimationFrame(confettiFrameId);

    function tick() {
      ctx.clearRect(0, 0, w, h);
      confettiParticles = confettiParticles.filter((p) => p.life > 0.02 && p.y < h + 40);

      confettiParticles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.22; // gravity
        p.vx *= 0.99;
        p.rot += p.vRot;
        p.life -= 0.0085;

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === "rect") {
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      if (confettiParticles.length > 0) {
        confettiFrameId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, w, h);
      }
    }

    confettiFrameId = requestAnimationFrame(tick);
  }

  function showFinalModal(singleTrace, isBatch) {
    if (!gameData) return;

    if (isBatch) {
      modalTitle.textContent = "전체 사다리타기 최종 결정!";
      modalHighlight.innerHTML = `
        <div class="highlight-pair">
          <span>🎊 총 <strong>${gameData.count}명</strong> 매칭 완료!</span>
        </div>
      `;
    } else if (singleTrace) {
      modalTitle.textContent = `${singleTrace.participant}님의 최종 결과!`;
      modalHighlight.innerHTML = `
        <div class="highlight-pair">
          <span>${escapeHtml(singleTrace.participant)}</span>
          <span class="highlight-arrow">➜</span>
          <span class="highlight-result">${escapeHtml(singleTrace.result)}</span>
        </div>
      `;
    }

    // Show all currently decided pairs (or all pairs in batch mode)
    const itemsToShow = isBatch
      ? gameData.traces
      : gameData.traces.filter((t) => revealedParticipants.has(t.start_col));

    modalAllResults.innerHTML = "";
    itemsToShow.forEach((trace) => {
      const item = document.createElement("div");
      item.className = "modal-result-item";
      item.innerHTML = `
        <span>${escapeHtml(trace.participant)}</span>
        <span class="res-tag">${escapeHtml(trace.result)}</span>
      `;
      modalAllResults.appendChild(item);
    });

    resultModal.classList.add("open");
    triggerCelebrationEffects();
  }

  function triggerCelebrationEffects() {
    SoundEngine.playFanfare();
    launchConfetti();
  }

  function closeModal() {
    resultModal.classList.remove("open");
  }

  // Event Listeners
  decreaseBtn.addEventListener("click", () => updateCount(currentCount - 1));
  increaseBtn.addEventListener("click", () => updateCount(currentCount + 1));
  countInput.addEventListener("change", () => updateCount(countInput.value));

  presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => updateCount(btn.dataset.count));
  });

  fillSampleBtn.addEventListener("click", () => {
    for (let i = 0; i < currentCount; i++) {
      participantValues[i] = SAMPLE_NAMES[i % SAMPLE_NAMES.length];
      resultValues[i] = SAMPLE_RESULTS[i % SAMPLE_RESULTS.length];
    }
    renderEntryInputs();
  });

  shuffleResultsBtn.addEventListener("click", () => {
    syncInputsFromDOM();
    const subset = resultValues.slice(0, currentCount);
    for (let i = subset.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [subset[i], subset[j]] = [subset[j], subset[i]];
    }
    for (let i = 0; i < currentCount; i++) {
      resultValues[i] = subset[i];
    }
    renderEntryInputs();
  });

  resetInputsBtn.addEventListener("click", () => {
    participantValues = Array.from({ length: currentCount }, (_, i) => `참여자 ${i + 1}`);
    resultValues = Array.from({ length: currentCount }, (_, i) =>
      i === 0 ? "당첨 🎉" : `결과 ${i + 1}`
    );
    renderEntryInputs();
  });

  generateLadderBtn.addEventListener("click", generateLadder);
  regenerateBtn.addEventListener("click", generateLadder);
  runAllBtn.addEventListener("click", startAllRun);

  toggleBlindBtn.addEventListener("click", () => {
    blindMode = !blindMode;
    toggleBlindBtn.textContent = blindMode ? "👁️ 결과 미리보기" : "🙈 결과 가리기";
    renderBoardNodes();
  });

  soundToggleBtn.addEventListener("click", () => {
    const nextMuted = !SoundEngine.isMuted();
    SoundEngine.setMuted(nextMuted);
    soundToggleBtn.textContent = nextMuted ? "🔇 효과음 꺼짐" : "🔊 효과음 켜짐";
    soundToggleBtn.setAttribute("aria-pressed", String(nextMuted));
  });

  modalCloseX.addEventListener("click", closeModal);
  modalConfirmBtn.addEventListener("click", closeModal);
  replayFanfareBtn.addEventListener("click", triggerCelebrationEffects);
  resultModal.addEventListener("click", (e) => {
    if (e.target === resultModal) closeModal();
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && resultModal.classList.contains("open")) {
      closeModal();
    }
  });

  window.addEventListener("resize", () => {
    drawLadder();
  });

  // Initial render
  renderEntryInputs();
  drawLadder();
})();
