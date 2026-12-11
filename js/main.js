(function () {
  "use strict";

  const NS = (window.ChronoOS = window.ChronoOS || {});

  const desktop = document.getElementById("desktop");
  const desktopIcons = document.getElementById("desktopIcons");
  const bgCanvas = document.getElementById("desktopBgCanvas");
  const progressText = document.getElementById("progressText");
  const progressDot = document.getElementById("progressDot");
  const btnProgress = document.getElementById("btnProgress");
  const btnNetTray = document.getElementById("btnNetTray");
  const btnClock = document.getElementById("btnClock");
  const btnStart = document.getElementById("btnStart");
  const startMenu = document.getElementById("startMenu");
  const startMailBadge = document.getElementById("startMailBadge");
  const btnHint = document.getElementById("btnHint");
  const btnMusicMini = document.getElementById("btnMusicMini");
  const btnMute = document.getElementById("btnMute");
  const btnReset = document.getElementById("btnReset");
  const contextMenu = document.getElementById("contextMenu");

  const bootScreen = document.getElementById("bootScreen");
  const biosLog = document.getElementById("biosLog");
  const bootSplash = document.getElementById("bootSplash");
  const splashBarFill = document.getElementById("splashBarFill");
  const splashStatus = document.getElementById("splashStatus");
  const btnSkipBoot = document.getElementById("btnSkipBoot");

  let bootDone = false;
  let bootTimers = [];

  let stars = [];
  function resizeBg() {
    bgCanvas.width = window.innerWidth;
    bgCanvas.height = window.innerHeight;
    stars = Array.from({ length: 65 }, () => ({
      x: Math.random() * bgCanvas.width,
      y: Math.random() * bgCanvas.height,
      s: Math.random() > 0.7 ? 2 : 1,
      a: 0.25 + Math.random() * 0.75,
      sp: 0.008 + Math.random() * 0.02
    }));
  }

  function renderBgLoop() {
    const state = NS.store.get();
    const ctx = bgCanvas.getContext("2d");
    ctx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
    if (state && (state.wallpaper === "starry" || state.wallpaper === "sunset")) {
      stars.forEach((st) => {
        st.a += st.sp;
        const alpha = 0.2 + Math.abs(Math.sin(st.a)) * 0.75;
        ctx.fillStyle = state.wallpaper === "starry"
          ? `rgba(254, 249, 195, ${alpha.toFixed(2)})`
          : `rgba(255, 228, 230, ${(alpha * 0.55).toFixed(2)})`;
        ctx.fillRect(Math.round(st.x), Math.round(st.y), st.s, st.s);
      });
    }
    requestAnimationFrame(renderBgLoop);
  }

  function updateHUD() {
    const state = NS.store.get();
    if (!state) return;

    const done = NS.store.countSteps();
    const total = NS.store.STEPS.length;
    const totDone = NS.store.countTotalSteps();
    const totAll = NS.store.getTotalStepCount();
    progressText.textContent = done >= total ? `总 ${totDone}/${totAll}` : `${done} / ${total}`;
    progressDot.classList.toggle("done", totDone >= totAll);

    const mm = String(state.month).padStart(2, "0");
    const dd = String(state.day).padStart(2, "0");
    const hh = String(state.hour).padStart(2, "0");
    const mi = String(state.minute).padStart(2, "0");
    const ss = state.second ? ":" + String(state.second).padStart(2, "0") : "";
    btnClock.textContent = `${state.year}-${mm}-${dd} ${hh}:${mi}${ss}`;

    if (btnNetTray) {
      btnNetTray.textContent = state.dialConnected ? "📶 56K" : "📵";
      btnNetTray.classList.toggle("online", !!state.dialConnected);
      btnNetTray.title = state.dialConnected ? "56K 拨号已连接（点击打开拨号器）" : "未连接网络（点击拨号上网）";
    }

    btnMute.textContent = NS.audio.isMuted() ? "🔇" : "🔊";

    const unread = NS.store.getUnreadMailCount();
    startMailBadge.textContent = String(unread);
    startMailBadge.classList.toggle("hidden", unread <= 0);

    renderDesktopIcons();
  }

  function renderDesktopIcons() {
    const state = NS.store.get();
    const unread = NS.store.getUnreadMailCount();
    desktopIcons.innerHTML = "";

    const items = [
      { glyph: "📁", label: "文件管理器", fn: () => NS.apps.openExplorer() },
      { glyph: "📧", label: "ChronoMail", badge: unread > 0 ? unread : 0, fn: () => NS.apps.openMail() },
      { glyph: "🖼️", label: "像素相册", fn: () => NS.apps.openPhotos() },
      { glyph: "💻", label: "命令行终端", fn: () => NS.apps.openTerminal() },
      { glyph: "⚙️", label: "任务管理器", fn: () => NS.apps.openTaskManager() },
      { glyph: "🗑️", label: "回收站", badge: !state.memoRestored ? 1 : 0, fn: () => NS.apps.openRecycleBin() },
      { glyph: "📞", label: "拨号上网", fn: () => NS.extra.openDialer() },
      { glyph: "🌐", label: "星火 BBS", pulse: state.dialConnected && !state.bbsVaultUnlocked, fn: () => NS.extra.openBBS() },
      { glyph: "💬", label: "ChronoICQ", badge: state.dialConnected && !state.icqChatted ? 1 : 0, pulse: state.dialConnected && !state.icqChatted, fn: () => NS.extra.openICQ() },
      { glyph: "🎨", label: "画图板 99", fn: () => NS.extra.openPaint() },
      { glyph: "🎵", label: "ChronoAmp", fn: () => NS.apps.openPlayer() },
      { glyph: "🗒️", label: "调查便签", fn: () => NS.extra.openStickyNote() },
      { glyph: "📝", label: "欢迎留言.txt", fn: () => NS.apps.openWelcome() },
      {
        glyph: state.decoded ? "💌" : "🔐",
        label: state.decoded ? "最终计划.txt" : "最终计划.locked",
        pulse: state.decoded,
        fn: () => {
          if (state.decoded) {
            NS.apps.openFinalSecret();
          } else {
            NS.audio.playSfx("error");
            NS.apps.openNoteWindow(
              "文件已加密",
              "🔒《最终计划.locked》受 7 层老式系统保护，无法直接打开。\n\n请阅读桌面上的「欢迎留言.txt」并逐步调查，或点击任务栏「💡 提示」获取渐进式指引。"
            );
          }
        }
      }
    ];

    if (state.secretDecoded) {
      items.push({
        glyph: "✨",
        label: "2026彩蛋信",
        pulse: true,
        fn: () => NS.apps.openBonusLetter()
      });
    }
    if (state.capsuleUnlocked) {
      items.push({
        glyph: "📦",
        label: "新世纪回信",
        pulse: true,
        fn: () => NS.extra.openCapsuleLetter()
      });
    }

    items.forEach((it) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "desk-icon" + (it.pulse ? " pulse-new" : "");
      btn.setAttribute("role", "listitem");
      btn.innerHTML =
        `<span class="glyph" aria-hidden="true">${it.glyph}</span>` +
        `<span>${it.label}</span>` +
        (it.badge ? `<span class="icon-badge">${it.badge}</span>` : "");
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        desktopIcons.querySelectorAll(".desk-icon").forEach((el) => el.classList.remove("selected"));
        btn.classList.add("selected");
        it.fn();
      });
      desktopIcons.appendChild(btn);
    });
  }

  function finishBoot() {
    if (bootDone) return;
    bootDone = true;
    bootTimers.forEach((t) => clearTimeout(t));
    bootTimers = [];
    bootScreen.classList.add("fade-out");
    setTimeout(() => bootScreen.classList.add("hidden"), 460);
    NS.audio.playSfx("boot");
    NS.apps.openWelcome();
  }

  function runBootSequence() {
    const lines = [
      "ChronoBIOS v4.99 — Memory Test: 65536K OK",
      "Detecting Primary Master ... ChronoDisk 4.3GB [FAT32]",
      "Detecting COM3 Modem ... 56K V.90 Ready (Dial 16300)",
      "Checking RTC Clock ... 1999-12-31 23:55:00 [Y2K WARNING]",
      "Loading lock_guard.exe (PID 1999) ... ACTIVE",
      "Starting ChronoOS 99 Desktop Environment..."
    ];
    biosLog.textContent = "";
    lines.forEach((line, i) => {
      bootTimers.push(setTimeout(() => {
        biosLog.textContent += line + "\n";
      }, i * 190));
    });

    bootTimers.push(setTimeout(() => {
      biosLog.classList.add("hidden");
      bootSplash.classList.remove("hidden");
      splashBarFill.style.width = "38%";
      splashStatus.textContent = "正在加载桌面图标与任务栏...";
    }, 1220));

    bootTimers.push(setTimeout(() => {
      splashBarFill.style.width = "76%";
      splashStatus.textContent = "正在挂载星火 BBS 模块与本地存档...";
    }, 1680));

    bootTimers.push(setTimeout(() => {
      splashBarFill.style.width = "100%";
      splashStatus.textContent = "准备就绪，欢迎回到 1999。";
    }, 2050));

    bootTimers.push(setTimeout(finishBoot, 2420));
  }

  btnSkipBoot.addEventListener("click", finishBoot);
  window.addEventListener("keydown", (e) => {
    if (!bootDone && (e.key === "Escape" || e.key === "Enter" || e.key === " ")) {
      finishBoot();
    }
  });

  function launchApp(app) {
    if (app === "explorer") NS.apps.openExplorer();
    else if (app === "mail") NS.apps.openMail();
    else if (app === "photos") NS.apps.openPhotos();
    else if (app === "terminal") NS.apps.openTerminal();
    else if (app === "taskmgr") NS.apps.openTaskManager();
    else if (app === "recycle") NS.apps.openRecycleBin();
    else if (app === "dialer") NS.extra.openDialer();
    else if (app === "bbs") NS.extra.openBBS();
    else if (app === "icq") NS.extra.openICQ();
    else if (app === "paint") NS.extra.openPaint();
    else if (app === "sticky") NS.extra.openStickyNote();
    else if (app === "player") NS.apps.openPlayer();
    else if (app === "minesweeper") NS.apps.openMinesweeper();
    else if (app === "control") NS.apps.openControlPanel();
    else if (app === "achievements") NS.apps.openAchievements("progress");
    else if (app === "saves") NS.apps.openAchievements("saves");
    else if (app === "clock") NS.apps.openClockWindow();
  }

  btnStart.addEventListener("click", (e) => {
    e.stopPropagation();
    const isHidden = startMenu.classList.toggle("hidden");
    btnStart.classList.toggle("open", !isHidden);
    btnStart.setAttribute("aria-expanded", String(!isHidden));
    NS.audio.playSfx("click");
  });

  startMenu.querySelectorAll(".start-item[data-app]").forEach((btn) => {
    btn.addEventListener("click", () => {
      startMenu.classList.add("hidden");
      btnStart.classList.remove("open");
      launchApp(btn.dataset.app);
    });
  });

  btnClock.addEventListener("click", () => NS.apps.openClockWindow());
  btnHint.addEventListener("click", () => NS.apps.openHintAssistant());
  btnProgress.addEventListener("click", () => NS.apps.openAchievements());
  btnMusicMini.addEventListener("click", () => NS.apps.openPlayer());
  if (btnNetTray) btnNetTray.addEventListener("click", () => NS.extra.openDialer());

  btnMute.addEventListener("click", () => {
    NS.audio.setMuted(!NS.audio.isMuted());
    NS.store.save();
    updateHUD();
  });

  btnReset.addEventListener("click", () => {
    startMenu.classList.add("hidden");
    btnStart.classList.remove("open");
    NS.audio.stopMusic();
    NS.wm.closeAll();
    NS.store.load(true);
    updateHUD();
    NS.wm.showToast("🔄 系统已重置", "所有档案与解谜进度已恢复至 1999-12-31 23:55。");
    NS.apps.openWelcome();
  });

  desktop.addEventListener("contextmenu", (e) => {
    if (e.target.closest(".window") || e.target.closest(".taskbar") || e.target.closest(".start-menu")) return;
    e.preventDefault();
    const x = Math.min(e.clientX, window.innerWidth - 195);
    const y = Math.min(e.clientY, window.innerHeight - 280);
    contextMenu.style.left = x + "px";
    contextMenu.style.top = y + "px";
    contextMenu.classList.remove("hidden");
  });

  contextMenu.querySelectorAll(".ctx-item").forEach((item) => {
    item.addEventListener("click", () => {
      contextMenu.classList.add("hidden");
      const act = item.dataset.ctx;
      if (act === "refresh") {
        renderDesktopIcons();
        NS.audio.playSfx("click");
      } else if (act === "arrange") {
        NS.wm.cascadeAll();
      } else if (act === "sticky") {
        NS.extra.openStickyNote();
      } else if (act === "terminal") {
        NS.apps.openTerminal();
      } else if (act === "explorer") {
        NS.apps.openExplorer();
      } else if (act === "dialer") {
        NS.extra.openDialer();
      } else if (act === "icq") {
        NS.extra.openICQ();
      } else if (act === "crt") {
        const s = NS.store.get();
        s.crt = !s.crt;
        NS.store.applyVisualSettings();
        NS.store.save();
        NS.store.unlockAchievement("retro_style");
      } else if (act === "screensaver") {
        NS.extra.startScreensaver();
      } else if (act === "control") {
        NS.apps.openControlPanel();
      }
    });
  });

  document.addEventListener("click", (e) => {
    if (!startMenu.classList.contains("hidden") && !startMenu.contains(e.target) && !btnStart.contains(e.target)) {
      startMenu.classList.add("hidden");
      btnStart.classList.remove("open");
      btnStart.setAttribute("aria-expanded", "false");
    }
    if (!contextMenu.classList.contains("hidden") && !contextMenu.contains(e.target)) {
      contextMenu.classList.add("hidden");
    }
  });

  NS.bus.on("state:change", updateHUD);
  window.addEventListener("resize", resizeBg);

  NS.store.load(false);
  resizeBg();
  renderBgLoop();
  updateHUD();
  runBootSequence();
})();
