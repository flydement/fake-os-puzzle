(function () {
  "use strict";

  const NS = (window.ChronoOS = window.ChronoOS || {});

  const windowsLayer = document.getElementById("windowsLayer");
  const taskWindows = document.getElementById("taskWindows");
  const toastStack = document.getElementById("toastStack");
  const contextMenu = document.getElementById("contextMenu");
  const snapPreview = document.getElementById("snapPreview");

  let zCounter = 20;
  let cascadeOffset = 0;
  const openMap = new Map();

  function clampPos(x, y, w, h) {
    const maxX = Math.max(4, window.innerWidth - Math.min(w || 420, window.innerWidth - 12) - 4);
    const maxY = Math.max(4, window.innerHeight - Math.min(h || 260, window.innerHeight - 60) - 44);
    return {
      x: Math.max(4, Math.min(x, maxX)),
      y: Math.max(4, Math.min(y, maxY))
    };
  }

  function setActive(id) {
    openMap.forEach((entry, key) => {
      const isAct = key === id && !entry.win.classList.contains("minimized");
      entry.win.classList.toggle("active", isAct);
      entry.tab.classList.toggle("active", isAct);
    });
    const target = openMap.get(id);
    if (target) {
      target.win.classList.remove("minimized");
      target.win.style.zIndex = ++zCounter;
      target.win.classList.add("active");
      target.tab.classList.add("active");
    }
  }

  function focusTopVisible() {
    let topId = null;
    let topZ = -1;
    openMap.forEach((entry, key) => {
      if (!entry.win.classList.contains("minimized")) {
        const z = Number(entry.win.style.zIndex || 0);
        if (z > topZ) {
          topZ = z;
          topId = key;
        }
      }
    });
    if (topId) setActive(topId);
  }

  function closeWindow(id) {
    const entry = openMap.get(id);
    if (!entry) return;
    if (entry.onClose) {
      try { entry.onClose(); } catch (e) {}
    }
    entry.cleanup();
    entry.win.remove();
    entry.tab.remove();
    openMap.delete(id);
    NS.audio.playSfx("close");
    focusTopVisible();
  }

  function minimizeWindow(id) {
    const entry = openMap.get(id);
    if (!entry) return;
    entry.win.classList.add("minimized");
    entry.win.classList.remove("active");
    entry.tab.classList.remove("active");
    NS.audio.playSfx("click");
    focusTopVisible();
  }

  function toggleMaximize(id) {
    const entry = openMap.get(id);
    if (!entry) return;
    entry.win.classList.toggle("maximized");
    setActive(id);
    NS.audio.playSfx("click");
  }

  function shakeWindow(id) {
    const entry = openMap.get(id);
    if (!entry) return;
    entry.win.classList.remove("shake");
    void entry.win.offsetWidth;
    entry.win.classList.add("shake");
    setTimeout(() => entry.win.classList.remove("shake"), 350);
  }

  function updateSnapPreview(snapZone) {
    if (!snapPreview) return;
    if (!snapZone) {
      snapPreview.classList.add("hidden");
      return;
    }
    snapPreview.classList.remove("hidden");
    const usableH = window.innerHeight - 40;
    if (snapZone === "left") {
      snapPreview.style.left = "0px";
      snapPreview.style.top = "0px";
      snapPreview.style.width = Math.floor(window.innerWidth / 2) + "px";
      snapPreview.style.height = usableH + "px";
    } else if (snapZone === "right") {
      snapPreview.style.left = Math.floor(window.innerWidth / 2) + "px";
      snapPreview.style.top = "0px";
      snapPreview.style.width = Math.floor(window.innerWidth / 2) + "px";
      snapPreview.style.height = usableH + "px";
    } else if (snapZone === "top") {
      snapPreview.style.left = "0px";
      snapPreview.style.top = "0px";
      snapPreview.style.width = window.innerWidth + "px";
      snapPreview.style.height = usableH + "px";
    }
  }

  function createWindow(opts) {
    const id = opts.id;
    const existing = openMap.get(id);
    if (existing) {
      existing.titleSpan.textContent = opts.title;
      existing.tab.textContent = opts.title;
      existing.onSave = opts.onSave || existing.onSave;
      if (opts.builder) {
        opts.builder(existing.body, existing.win, existing);
      }
      setActive(id);
      return existing.win;
    }

    const mobile = window.innerWidth <= 768;
    const width = mobile ? window.innerWidth - 12 : Math.min(opts.width || 460, window.innerWidth - 20);
    const height = opts.height ? Math.min(opts.height, window.innerHeight - 58) : null;

    let x = typeof opts.x === "number" ? opts.x : 118 + (cascadeOffset % 6) * 26;
    let y = typeof opts.y === "number" ? opts.y : 34 + (cascadeOffset % 6) * 24;
    cascadeOffset++;
    if (mobile) { x = 6; y = 8; }

    const pos = clampPos(x, y, width, height || 320);

    const win = document.createElement("div");
    win.className = "window";
    win.id = "win_" + id;
    win.style.left = pos.x + "px";
    win.style.top = pos.y + "px";
    win.style.width = width + "px";
    if (height) win.style.height = height + "px";
    win.style.zIndex = ++zCounter;

    const bar = document.createElement("div");
    bar.className = "win-title";
    const titleSpan = document.createElement("span");
    titleSpan.className = "win-title-text";
    titleSpan.textContent = opts.title;

    const ctrls = document.createElement("div");
    ctrls.className = "win-controls";

    const btnMin = document.createElement("button");
    btnMin.type = "button";
    btnMin.className = "win-ctrl-btn";
    btnMin.textContent = "—";
    btnMin.title = "最小化";
    btnMin.setAttribute("aria-label", "最小化窗口");

    const btnMax = document.createElement("button");
    btnMax.type = "button";
    btnMax.className = "win-ctrl-btn";
    btnMax.textContent = "□";
    btnMax.title = "最大化 / 还原";
    btnMax.setAttribute("aria-label", "最大化或还原窗口");

    const btnClose = document.createElement("button");
    btnClose.type = "button";
    btnClose.className = "win-ctrl-btn";
    btnClose.textContent = "×";
    btnClose.title = "关闭";
    btnClose.setAttribute("aria-label", "关闭窗口");

    ctrls.append(btnMin, btnMax, btnClose);
    bar.append(titleSpan, ctrls);

    const body = document.createElement("div");
    body.className = "win-body";

    const resizer = document.createElement("div");
    resizer.className = "win-resize-handle";
    resizer.title = "拖动调整窗口大小";

    win.append(bar, body, resizer);
    windowsLayer.appendChild(win);

    const tab = document.createElement("button");
    tab.type = "button";
    tab.className = "task-tab";
    tab.textContent = opts.title;
    tab.title = opts.title;
    taskWindows.appendChild(tab);

    tab.addEventListener("click", () => {
      if (win.classList.contains("active") && !win.classList.contains("minimized")) {
        minimizeWindow(id);
      } else {
        setActive(id);
        NS.audio.playSfx("click");
      }
    });

    let dragMode = null;
    let snapZone = null;
    let ox = 0, oy = 0, startW = 0, startH = 0, startX = 0, startY = 0;

    function onMove(e) {
      if (!dragMode) return;
      if (dragMode === "move") {
        const nx = Math.max(-win.offsetWidth + 90, Math.min(e.clientX - ox, window.innerWidth - 70));
        const ny = Math.max(0, Math.min(e.clientY - oy, window.innerHeight - 76));
        win.style.left = nx + "px";
        win.style.top = ny + "px";

        // 桌面端贴边吸附检测
        if (window.innerWidth > 760) {
          if (e.clientY <= 10) snapZone = "top";
          else if (e.clientX <= 12) snapZone = "left";
          else if (e.clientX >= window.innerWidth - 12) snapZone = "right";
          else snapZone = null;
          updateSnapPreview(snapZone);
        }
      } else if (dragMode === "resize") {
        const nw = Math.max(300, Math.min(window.innerWidth - win.offsetLeft - 8, startW + (e.clientX - startX)));
        const nh = Math.max(190, Math.min(window.innerHeight - win.offsetTop - 48, startH + (e.clientY - startY)));
        win.style.width = nw + "px";
        win.style.height = nh + "px";
      }
    }

    function onUp() {
      if (dragMode === "move" && snapZone) {
        const usableH = window.innerHeight - 40;
        if (snapZone === "top") {
          win.classList.add("maximized");
        } else if (snapZone === "left") {
          win.classList.remove("maximized");
          win.style.left = "0px";
          win.style.top = "0px";
          win.style.width = Math.floor(window.innerWidth / 2) + "px";
          win.style.height = usableH + "px";
        } else if (snapZone === "right") {
          win.classList.remove("maximized");
          win.style.left = Math.floor(window.innerWidth / 2) + "px";
          win.style.top = "0px";
          win.style.width = Math.floor(window.innerWidth / 2) + "px";
          win.style.height = usableH + "px";
        }
        NS.audio.playSfx("click");
      }
      snapZone = null;
      updateSnapPreview(null);
      dragMode = null;
    }

    bar.addEventListener("pointerdown", (e) => {
      if (e.target.closest(".win-controls") || win.classList.contains("maximized")) return;
      dragMode = "move";
      ox = e.clientX - win.offsetLeft;
      oy = e.clientY - win.offsetTop;
      setActive(id);
    });
    bar.addEventListener("dblclick", (e) => {
      if (e.target.closest(".win-controls")) return;
      toggleMaximize(id);
    });
    resizer.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      dragMode = "resize";
      startW = win.offsetWidth;
      startH = win.offsetHeight;
      startX = e.clientX;
      startY = e.clientY;
      setActive(id);
    });

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);

    win.addEventListener("pointerdown", () => setActive(id));
    btnMin.addEventListener("click", () => minimizeWindow(id));
    btnMax.addEventListener("click", () => toggleMaximize(id));
    btnClose.addEventListener("click", () => closeWindow(id));

    const entry = {
      id,
      win,
      body,
      tab,
      titleSpan,
      onClose: opts.onClose || null,
      onSave: opts.onSave || null,
      setTitle(t) {
        titleSpan.textContent = t;
        tab.textContent = t;
        tab.title = t;
      },
      cleanup() {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
      }
    };

    openMap.set(id, entry);
    setActive(id);
    if (opts.builder) opts.builder(body, win, entry);
    NS.audio.playSfx("open");
    return win;
  }

  function closeAll() {
    Array.from(openMap.keys()).forEach((id) => closeWindow(id));
    cascadeOffset = 0;
  }

  function cascadeAll() {
    let i = 0;
    openMap.forEach((entry) => {
      entry.win.classList.remove("maximized", "minimized");
      const pos = clampPos(90 + i * 28, 28 + i * 26, entry.win.offsetWidth, entry.win.offsetHeight);
      entry.win.style.left = pos.x + "px";
      entry.win.style.top = pos.y + "px";
      entry.win.style.zIndex = ++zCounter;
      i++;
    });
    focusTopVisible();
  }

  function showToast(title, body, duration) {
    const el = document.createElement("div");
    el.className = "toast";
    el.innerHTML = `<div class="toast-title"></div><div class="toast-body"></div>`;
    el.querySelector(".toast-title").textContent = title;
    el.querySelector(".toast-body").textContent = body;
    toastStack.appendChild(el);
    const ms = duration || 4200;
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.3s ease";
      setTimeout(() => el.remove(), 320);
    }, ms);
  }

  window.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
      let activeEntry = null;
      openMap.forEach((entry) => {
        if (entry.win.classList.contains("active")) activeEntry = entry;
      });
      if (activeEntry && activeEntry.onSave) {
        e.preventDefault();
        activeEntry.onSave();
      }
      return;
    }
    if (e.key === "Escape") {
      if (!contextMenu.classList.contains("hidden")) {
        contextMenu.classList.add("hidden");
        return;
      }
      const startMenu = document.getElementById("startMenu");
      if (startMenu && !startMenu.classList.contains("hidden")) {
        startMenu.classList.add("hidden");
        return;
      }
      let topId = null;
      let topZ = -1;
      openMap.forEach((entry, key) => {
        if (!entry.win.classList.contains("minimized")) {
          const z = Number(entry.win.style.zIndex || 0);
          if (z > topZ) {
            topZ = z;
            topId = key;
          }
        }
      });
      if (topId) closeWindow(topId);
    }
  });

  window.addEventListener("resize", () => {
    const mobile = window.innerWidth <= 768;
    openMap.forEach((entry) => {
      if (entry.win.classList.contains("maximized")) return;
      if (mobile) {
        entry.win.style.left = "6px";
        entry.win.style.top = "8px";
        entry.win.style.width = (window.innerWidth - 12) + "px";
      } else {
        const pos = clampPos(entry.win.offsetLeft, entry.win.offsetTop, entry.win.offsetWidth, entry.win.offsetHeight);
        entry.win.style.left = pos.x + "px";
        entry.win.style.top = pos.y + "px";
      }
    });
  });

  NS.bus.on("toast", (payload) => {
    if (payload) showToast(payload.title, payload.body, payload.duration);
  });

  NS.wm = {
    createWindow,
    closeWindow,
    closeAll,
    cascadeAll,
    setActive,
    shakeWindow,
    showToast,
    isOpen: (id) => openMap.has(id)
  };
})();
