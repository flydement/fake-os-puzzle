(function () {
  "use strict";

  const desktopIcons = document.getElementById("desktopIcons");
  const windowsLayer = document.getElementById("windowsLayer");
  const progressText = document.getElementById("progressText");
  const btnClock = document.getElementById("btnClock");
  const btnStart = document.getElementById("btnStart");
  const startMenu = document.getElementById("startMenu");
  const btnHint = document.getElementById("btnHint");
  const btnReset = document.getElementById("btnReset");
  const btnMute = document.getElementById("btnMute");

  const STORE_KEY = "chrono_os_99_state_v1";
  let audioCtx = null;
  let muted = false;
  let zCounter = 10;
  let state = null;
  const termHistory = [];

  function clickSound(freq) {
    if (muted) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = "square";
      o.frequency.setValueAtTime(freq || 620, audioCtx.currentTime);
      g.gain.setValueAtTime(0.03, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.06);
      o.connect(g);
      g.connect(audioCtx.destination);
      o.start();
      o.stop(audioCtx.currentTime + 0.06);
    } catch (e) {}
  }

  function defaultState() {
    return {
      year: 1999,
      month: 12,
      day: 31,
      showHidden: false,
      memoRestored: false,
      renamedClue: false,
      timeUnlocked: false,
      debugEnabled: false,
      lockerKilled: false,
      decoded: false,
      muted: false,
      configText: "# ChronoOS 99 系统配置\nuser=Lin\ndebug_mode=false\nterminal_decode=auto\n"
    };
  }

  function saveState() {
    if (!state) return;
    state.muted = muted;
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  function loadSavedState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          return { ...defaultState(), ...parsed };
        }
      }
    } catch (e) {}
    return null;
  }

  function initState(resetStorage) {
    if (resetStorage) {
      try { localStorage.removeItem(STORE_KEY); } catch (e) {}
      state = defaultState();
    } else {
      state = loadSavedState() || defaultState();
    }
    muted = !!state.muted;
    btnMute.textContent = muted ? "🔇" : "🔊";
    windowsLayer.innerHTML = "";
    updateClockDisplay();
    updateProgress();
    renderDesktop();
    openNoteWindow("欢迎留言.txt",
      "致后来打开这台旧电脑的朋友：\n\n" +
      "我把一份《最终计划.locked》留在了桌面上。为了防止别人误删，我设了 5 层老式系统锁：\n" +
      "1. 先去「回收站」找回我误删的维修备忘录；\n" +
      "2. 在「文件管理器」里显示隐藏文件并改对后缀；\n" +
      "3. 把右下角系统时间调到千禧年（2000年）之后；\n" +
      "4. 用记事本修改 config.ini 开启 debug_mode=true；\n" +
      "5. 结束占用资源的 lock_guard.exe 进程，最后在终端执行 decode！\n\n" +
      "—— 1999 年除夕的林远",
      120, 32
    );
  }

  function countSteps() {
    let n = 0;
    if (state.memoRestored) n++;
    if (state.renamedClue) n++;
    if (state.timeUnlocked) n++;
    if (state.debugEnabled) n++;
    if (state.decoded) n++;
    return n;
  }

  function updateProgress() {
    progressText.textContent = `${countSteps()} / 5`;
    saveState();
  }

  function updateClockDisplay() {
    const mm = String(state.month).padStart(2, "0");
    const dd = String(state.day).padStart(2, "0");
    btnClock.textContent = `${state.year}-${mm}-${dd} 23:55`;
  }

  function clampPos(x, y, width) {
    const maxW = Math.max(0, window.innerWidth - Math.min(width || 360, window.innerWidth - 16) - 8);
    const maxH = Math.max(0, window.innerHeight - 120);
    return {
      x: Math.max(8, Math.min(x, maxW)),
      y: Math.max(8, Math.min(y, maxH))
    };
  }

  function createWindow(id, title, x, y, width, contentBuilder) {
    const existing = document.getElementById("win_" + id);
    if (existing) {
      existing.style.zIndex = ++zCounter;
      contentBuilder(existing.querySelector(".win-body"), existing);
      return existing;
    }
    const winW = Math.min(width || 420, window.innerWidth - 16);
    const pos = clampPos(x, y, winW);
    const win = document.createElement("div");
    win.className = "window";
    win.id = "win_" + id;
    win.style.left = pos.x + "px";
    win.style.top = pos.y + "px";
    win.style.width = winW + "px";
    win.style.zIndex = ++zCounter;

    const bar = document.createElement("div");
    bar.className = "win-title";
    const titleSpan = document.createElement("span");
    titleSpan.textContent = title;
    const closeBtn = document.createElement("button");
    closeBtn.className = "win-close";
    closeBtn.textContent = "×";
    closeBtn.setAttribute("aria-label", "关闭窗口");
    bar.appendChild(titleSpan);
    bar.appendChild(closeBtn);

    const body = document.createElement("div");
    body.className = "win-body";

    win.appendChild(bar);
    win.appendChild(body);
    windowsLayer.appendChild(win);

    let dragging = false, ox = 0, oy = 0;

    function onPointerMove(e) {
      if (!dragging) return;
      const nx = Math.max(0, Math.min(e.clientX - ox, window.innerWidth - 80));
      const ny = Math.max(0, Math.min(e.clientY - oy, window.innerHeight - 70));
      win.style.left = nx + "px";
      win.style.top = ny + "px";
    }
    function onPointerUp() {
      dragging = false;
    }

    function destroyWindow() {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      win.remove();
    }

    win.addEventListener("pointerdown", () => { win.style.zIndex = ++zCounter; });
    closeBtn.addEventListener("click", () => { clickSound(420); destroyWindow(); });

    bar.addEventListener("pointerdown", (e) => {
      if (e.target === closeBtn) return;
      dragging = true;
      ox = e.clientX - win.offsetLeft;
      oy = e.clientY - win.offsetTop;
    });
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);

    win._destroy = destroyWindow;
    contentBuilder(body, win);
    clickSound(680);
    return win;
  }

  function openNoteWindow(title, text, x, y) {
    createWindow("note_" + title, title, x || 140, y || 60, 420, (body) => {
      body.innerHTML = "";
      const pre = document.createElement("pre");
      pre.style.whiteSpace = "pre-wrap";
      pre.style.fontFamily = "inherit";
      pre.textContent = text;
      body.appendChild(pre);
    });
  }

  function openExplorer() {
    createWindow("explorer", "📁 文件管理器 - C:\\MyFiles", 140, 56, 470, (body) => {
      body.innerHTML = "";
      const bar = document.createElement("div");
      bar.style.marginBottom = "10px";
      bar.innerHTML = `<label style="cursor:pointer;"><input type="checkbox" id="chkHidden" ${state.showHidden ? "checked" : ""}/> 显示隐藏文件</label>`;
      body.appendChild(bar);
      bar.querySelector("#chkHidden").addEventListener("change", (e) => {
        state.showHidden = e.target.checked;
        saveState();
        openExplorer();
      });

      const addRow = (name, actions) => {
        const row = document.createElement("div");
        row.className = "file-row";
        const span = document.createElement("span");
        span.textContent = name;
        const box = document.createElement("div");
        box.style.display = "flex";
        box.style.gap = "6px";
        actions.forEach((a) => {
          const b = document.createElement("button");
          b.className = "win-btn";
          b.textContent = a.label;
          b.addEventListener("click", a.fn);
          box.appendChild(b);
        });
        row.appendChild(span);
        row.appendChild(box);
        body.appendChild(row);
      };

      addRow("⚙️ config.ini", [{ label: "用记事本编辑", fn: openConfigEditor }]);

      if (state.memoRestored) {
        addRow("📝 维修备忘录.txt", [{
          label: "打开",
          fn: () => openNoteWindow("维修备忘录.txt",
            "备忘录（已从回收站还原）：\n\n" +
            "1. 我把秘密日记藏成了隐藏文件「.secret_2000.dat」，需要勾选“显示隐藏文件”并将后缀改为 .txt 才能阅读。\n" +
            "2. 日记还绑定了千禧年时间锁，必须把系统时间调到 2000 年或之后！",
            220, 100
          )
        }]);
      }

      if (state.showHidden) {
        if (!state.renamedClue) {
          addRow("🔒 .secret_2000.dat（隐藏文件）", [
            { label: "改后缀为 .txt", fn: () => { state.renamedClue = true; updateProgress(); openExplorer(); } }
          ]);
        } else {
          addRow("📄 .secret_2000.txt", [
            {
              label: "打开",
              fn: () => {
                if (state.year < 2000) {
                  openNoteWindow("时间锁拦截", "⛔ 该文件设置了千禧年时间锁：当前系统年份为 " + state.year + " 年，请点击右下角任务栏时钟调至 2000 年及以后再打开！", 240, 120);
                } else {
                  state.timeUnlocked = true;
                  updateProgress();
                  openNoteWindow(".secret_2000.txt",
                    "🎉 千禧年时间锁已解除！\n\n" +
                    "最后两步解锁《最终计划.locked》：\n" +
                    "1. 在文件管理器编辑 config.ini，把 debug_mode=false 改为 debug_mode=true 并保存；\n" +
                    "2. 打开「任务管理器」结束 lock_guard.exe，然后在「命令行终端」输入：decode 2000",
                    240, 110
                  );
                }
              }
            }
          ]);
        }
      }
    });
  }

  function openRecycleBin() {
    createWindow("recycle", "🗑️ 回收站", 170, 82, 420, (body) => {
      body.innerHTML = "";
      if (!state.memoRestored) {
        const row = document.createElement("div");
        row.className = "file-row";
        row.innerHTML = `<span>📝 维修备忘录.txt（已删除）</span><button class="win-btn" id="btnRestore">还原到文件管理器</button>`;
        row.querySelector("#btnRestore").addEventListener("click", () => {
          state.memoRestored = true;
          updateProgress();
          openRecycleBin();
          openExplorer();
        });
        body.appendChild(row);
      } else {
        body.innerHTML = "<p>回收站已空。「维修备忘录.txt」已还原到文件管理器。</p>";
      }
    });
  }

  function openConfigEditor() {
    createWindow("config", "📝 记事本 - config.ini", 200, 96, 420, (body) => {
      body.innerHTML = `<textarea class="notepad-area" id="cfgArea"></textarea>
        <div style="margin-top:8px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <span id="cfgMsg" style="font-size:12px;color:#0a246a;">提示：将 debug_mode=false 改为 true 后保存</span>
          <button class="win-btn" id="btnSaveCfg">保存配置</button>
        </div>`;
      const area = body.querySelector("#cfgArea");
      area.value = state.configText;
      body.querySelector("#btnSaveCfg").addEventListener("click", () => {
        state.configText = area.value;
        if (/debug_mode\s*=\s*true/i.test(state.configText)) {
          state.debugEnabled = true;
          updateProgress();
          body.querySelector("#cfgMsg").textContent = "✅ 已保存！调试模式已开启。";
        } else {
          state.debugEnabled = false;
          updateProgress();
          body.querySelector("#cfgMsg").textContent = "已保存，但 debug_mode 仍未设为 true。";
        }
      });
    });
  }

  function openClockWindow() {
    createWindow("clock", "🕒 日期与时间属性", 240, 120, 340, (body, win) => {
      body.innerHTML = `
        <p style="margin-bottom:10px;">调整系统年份与日期：</p>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:12px;">
          <label>年份：<input type="number" id="inpYear" value="${state.year}" min="1995" max="2099" style="width:78px;padding:3px;"></label>
          <label>月：<input type="number" id="inpMonth" value="${state.month}" min="1" max="12" style="width:50px;padding:3px;"></label>
          <label>日：<input type="number" id="inpDay" value="${state.day}" min="1" max="31" style="width:50px;padding:3px;"></label>
        </div>
        <button class="win-btn" id="btnApplyTime">应用时间</button>
      `;
      body.querySelector("#btnApplyTime").addEventListener("click", () => {
        state.year = Math.max(1995, Math.min(2099, Number(body.querySelector("#inpYear").value) || 1999));
        state.month = Math.max(1, Math.min(12, Number(body.querySelector("#inpMonth").value) || 1));
        state.day = Math.max(1, Math.min(31, Number(body.querySelector("#inpDay").value) || 1));
        if (state.year >= 2000 && state.renamedClue) state.timeUnlocked = true;
        updateClockDisplay();
        updateProgress();
        clickSound(820);
        if (win._destroy) win._destroy();
      });
    });
  }

  function openTaskManager() {
    createWindow("taskmgr", "⚙️ 任务管理器", 210, 108, 420, (body) => {
      body.innerHTML = "";
      const procs = [
        { name: "system_idle.exe", cpu: "2%", killable: false },
        { name: "explorer99.exe", cpu: "6%", killable: false }
      ];
      if (!state.lockerKilled) {
        procs.push({ name: "lock_guard.exe（正占用最终计划文件）", cpu: "89%", killable: true });
      }
      procs.forEach((p) => {
        const row = document.createElement("div");
        row.className = "file-row";
        const sp = document.createElement("span");
        sp.textContent = `${p.name} — CPU ${p.cpu}`;
        row.appendChild(sp);
        if (p.killable) {
          const b = document.createElement("button");
          b.className = "win-btn";
          b.textContent = "结束进程";
          b.addEventListener("click", () => {
            state.lockerKilled = true;
            saveState();
            clickSound(520);
            openTaskManager();
          });
          row.appendChild(b);
        }
        body.appendChild(row);
      });
      if (state.lockerKilled) {
        const tip = document.createElement("p");
        tip.style.color = "#15803d";
        tip.textContent = "✅ lock_guard.exe 已终止，文件锁已释放！现在可以去终端执行 decode 2000。";
        body.appendChild(tip);
      }
    });
  }

  function openTerminal() {
    createWindow("terminal", "💻 ChronoOS 命令行终端", 180, 96, 480, (body) => {
      body.innerHTML = `
        <div class="term-box" id="termOut">ChronoOS 99 Terminal [Version 1.99]\n输入 help 查看可用命令（支持 ↑↓ 历史记录）。\n</div>
        <div class="term-input-row">
          <input type="text" id="termIn" placeholder="输入命令，例如 help 或 decode 2000" />
          <button class="win-btn" id="termRun">执行</button>
        </div>
      `;
      const out = body.querySelector("#termOut");
      const inp = body.querySelector("#termIn");
      let histPos = termHistory.length;

      const run = () => {
        const cmd = inp.value.trim();
        if (!cmd) return;
        termHistory.push(cmd);
        histPos = termHistory.length;
        inp.value = "";
        out.textContent += `\nC:\\> ${cmd}\n`;
        const low = cmd.toLowerCase();
        if (low === "help") {
          out.textContent += "可用命令：help | ls | status | clear | decode 2000\n";
        } else if (low === "clear" || low === "cls") {
          out.textContent = "ChronoOS 99 Terminal [Version 1.99]\n";
        } else if (low === "ls" || low === "dir") {
          out.textContent += "欢迎留言.txt  config.ini  最终计划.locked" + (state.showHidden ? "  .secret_2000" : "") + "\n";
        } else if (low === "status") {
          out.textContent += `年份: ${state.year} | debug_mode: ${state.debugEnabled} | lock_guard活跃: ${!state.lockerKilled}\n`;
        } else if (low === "decode 2000" || low === "decode") {
          if (state.year < 2000) {
            out.textContent += "[错误] 系统年份早于 2000 年，时间校验未通过。\n";
          } else if (!state.debugEnabled) {
            out.textContent += "[错误] 权限不足：请先在 config.ini 中设置 debug_mode=true。\n";
          } else if (!state.lockerKilled) {
            out.textContent += "[错误] 最终计划.locked 正被 lock_guard.exe 占用，请先在任务管理器结束该进程。\n";
          } else {
            state.decoded = true;
            updateProgress();
            out.textContent += "[成功] 解密完成！正在打开《最终计划》…\n";
            renderDesktop();
            openFinalSecret();
          }
        } else {
          out.textContent += `未知命令: ${cmd}（输入 help 查看）\n`;
        }
        out.scrollTop = out.scrollHeight;
      };
      body.querySelector("#termRun").addEventListener("click", run);
      inp.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { run(); }
        else if (e.key === "ArrowUp" && histPos > 0) {
          e.preventDefault();
          histPos--;
          inp.value = termHistory[histPos] || "";
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          histPos = Math.min(termHistory.length, histPos + 1);
          inp.value = termHistory[histPos] || "";
        }
      });
      inp.focus();
    });
  }

  function openFinalSecret() {
    openNoteWindow("🎉 最终计划（已解密）",
      "写给二十多年后打开这台旧电脑的人：\n\n" +
      "如果你能一步步翻出回收站、改好后缀、把时钟拨过千禧年、打开调试模式并终结守护进程，说明你和当年的我一样，对世界保持着耐心与好奇。\n\n" +
      "所谓的「最终计划」其实很简单：\n" +
      "「无论科技变成什么样，都别忘了偶尔停下来，做一点只为了好玩的小玩意儿。」\n\n" +
      "恭喜你完成 ChronoOS 99 全部 5 层桌面解谜！",
      160, 76
    );
  }

  function renderDesktop() {
    desktopIcons.innerHTML = "";
    const items = [
      { glyph: "📁", label: "文件管理器", fn: openExplorer },
      { glyph: "🗑️", label: "回收站", fn: openRecycleBin },
      { glyph: "💻", label: "命令行终端", fn: openTerminal },
      { glyph: "⚙️", label: "任务管理器", fn: openTaskManager },
      {
        glyph: state.decoded ? "💌" : "🔐",
        label: state.decoded ? "最终计划.txt" : "最终计划.locked",
        fn: () => {
          if (state.decoded) openFinalSecret();
          else openNoteWindow("文件已加密", "该文件受 5 层系统保护，无法直接打开。请按「欢迎留言.txt」的线索逐步解锁，或点击右下角「提示便签」。", 180, 100);
        }
      }
    ];
    items.forEach((it) => {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "desk-icon";
      el.innerHTML = `<span class="glyph" aria-hidden="true">${it.glyph}</span><span>${it.label}</span>`;
      el.addEventListener("click", it.fn);
      desktopIcons.appendChild(el);
    });
  }

  function showHint() {
    let msg = "";
    if (!state.memoRestored) msg = "第 1 步：打开桌面上的「回收站」，把被删掉的「维修备忘录.txt」点还原。";
    else if (!state.renamedClue) msg = "第 2 步：打开「文件管理器」，勾选“显示隐藏文件”，然后把 .secret_2000.dat 改后缀为 .txt。";
    else if (!state.timeUnlocked) msg = "第 3 步：点击右下角任务栏的时钟，把年份调到 2000 或之后，再去文件管理器打开 .secret_2000.txt。";
    else if (!state.debugEnabled) msg = "第 4 步：在文件管理器里用记事本打开 config.ini，把 debug_mode=false 改成 debug_mode=true 并保存。";
    else if (!state.lockerKilled) msg = "第 5 步（上）：打开「任务管理器」，结束占用资源的 lock_guard.exe 进程。";
    else if (!state.decoded) msg = "第 5 步（下）：打开「命令行终端」，输入 decode 2000 并回车！";
    else msg = "你已经全部通关啦！可以点击桌面上的「最终计划.txt」重温结局。";
    openNoteWindow("💡 提示便签", msg, 240, 140);
  }

  btnClock.addEventListener("click", openClockWindow);
  btnHint.addEventListener("click", showHint);
  btnReset.addEventListener("click", () => initState(true));
  btnMute.addEventListener("click", () => {
    muted = !muted;
    btnMute.textContent = muted ? "🔇" : "🔊";
    saveState();
  });
  btnStart.addEventListener("click", (e) => {
    e.stopPropagation();
    startMenu.classList.toggle("hidden");
  });
  document.addEventListener("click", (e) => {
    if (!startMenu.classList.contains("hidden") && !startMenu.contains(e.target) && e.target !== btnStart) {
      startMenu.classList.add("hidden");
    }
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!startMenu.classList.contains("hidden")) {
        startMenu.classList.add("hidden");
        return;
      }
      const wins = Array.from(windowsLayer.querySelectorAll(".window"));
      if (wins.length > 0) {
        wins.sort((a, b) => Number(b.style.zIndex || 0) - Number(a.style.zIndex || 0));
        if (wins[0]._destroy) wins[0]._destroy();
      }
    }
  });
  startMenu.querySelectorAll(".start-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      startMenu.classList.add("hidden");
      const app = btn.dataset.app;
      if (app === "explorer") openExplorer();
      else if (app === "recycle") openRecycleBin();
      else if (app === "terminal") openTerminal();
      else if (app === "taskmgr") openTaskManager();
      else if (app === "clock") openClockWindow();
    });
  });

  initState(false);
})();
