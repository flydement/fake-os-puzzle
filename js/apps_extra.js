(function () {
  "use strict";

  const NS = (window.ChronoOS = window.ChronoOS || {});

  // ===================== 1. 全屏烟花粒子特效 =====================
  function launchFireworks(durationMs) {
    const canvas = document.getElementById("fireworksCanvas");
    if (!canvas) return;
    canvas.classList.remove("hidden");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const ctx = canvas.getContext("2d");

    const particles = [];
    const colors = ["#fde047", "#f43f5e", "#38bdf8", "#4ade80", "#c084fc", "#fb923c"];
    const endAt = Date.now() + (durationMs || 4200);
    let lastBurst = 0;

    function spawnBurst() {
      const cx = canvas.width * (0.18 + Math.random() * 0.64);
      const cy = canvas.height * (0.14 + Math.random() * 0.42);
      const col = colors[Math.floor(Math.random() * colors.length)];
      NS.audio.playSfx("firework");
      for (let i = 0; i < 36; i++) {
        const ang = (Math.PI * 2 * i) / 36 + (Math.random() - 0.5) * 0.15;
        const spd = 1.6 + Math.random() * 3.8;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 1,
          decay: 0.014 + Math.random() * 0.015,
          color: col,
          size: 2 + Math.random() * 2.5
        });
      }
    }

    function step() {
      const now = Date.now();
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (now < endAt - 800 && now - lastBurst > 520) {
        spawnBurst();
        lastBurst = now;
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.055;
        p.vx *= 0.985;
        p.life -= p.decay;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
      ctx.globalAlpha = 1;

      if (now < endAt || particles.length > 0) {
        requestAnimationFrame(step);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        canvas.classList.add("hidden");
      }
    }

    spawnBurst();
    lastBurst = Date.now();
    requestAnimationFrame(step);
  }

  // ===================== 2. 10 秒跨年倒计时 =====================
  let countdownTimer = null;
  function startY2KCountdown() {
    if (countdownTimer) clearInterval(countdownTimer);
    const state = NS.store.get();
    state.year = 1999;
    state.month = 12;
    state.day = 31;
    state.hour = 23;
    state.minute = 59;
    state.second = 50;
    state.y2kTriggered = false;
    NS.store.save();
    NS.bus.emit("state:change");
    NS.wm.showToast("⏱️ 千禧年倒计时开始！", "距离 2000 年仅剩 10 秒，留意右下角时钟！");

    countdownTimer = setInterval(() => {
      const s = NS.store.get();
      s.second = (s.second || 0) + 1;
      if (s.second >= 60) {
        clearInterval(countdownTimer);
        countdownTimer = null;
        s.year = 2000;
        s.month = 1;
        s.day = 1;
        s.hour = 0;
        s.minute = 0;
        s.second = 0;
        if (s.renamedClue && !s.timeUnlocked) {
          s.timeUnlocked = true;
          NS.store.unlockAchievement("y2k_witness");
        }
        NS.store.save();
        NS.bus.emit("state:change");
        if (NS.apps && NS.apps.triggerY2KCelebration) {
          NS.apps.triggerY2KCelebration();
        }
        launchFireworks(5000);
        return;
      }
      NS.audio.playSfx("tick");
      NS.bus.emit("state:change");
    }, 1000);
  }

  // ===================== 3. 3D 复古星空屏保 =====================
  function startScreensaver() {
    const overlay = document.getElementById("screensaverOverlay");
    const canvas = document.getElementById("screensaverCanvas");
    if (!overlay || !canvas) return;

    overlay.classList.remove("hidden");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const ctx = canvas.getContext("2d");

    const stars = Array.from({ length: 240 }, () => ({
      x: (Math.random() - 0.5) * 1600,
      y: (Math.random() - 0.5) * 1000,
      z: Math.random() * 1000 + 20
    }));

    let active = true;
    let raf = null;

    function stop() {
      if (!active) return;
      active = false;
      if (raf) cancelAnimationFrame(raf);
      overlay.classList.add("hidden");
      window.removeEventListener("keydown", stop);
      window.removeEventListener("pointerdown", stop);
      overlay.removeEventListener("pointermove", onMoveExit);
    }

    let moveCount = 0;
    function onMoveExit() {
      moveCount++;
      if (moveCount > 4) stop();
    }

    setTimeout(() => {
      if (!active) return;
      window.addEventListener("keydown", stop);
      window.addEventListener("pointerdown", stop);
      overlay.addEventListener("pointermove", onMoveExit);
    }, 350);

    function render() {
      if (!active) return;
      const w = canvas.width, h = canvas.height;
      ctx.fillStyle = "rgba(2, 4, 12, 0.36)";
      ctx.fillRect(0, 0, w, h);

      stars.forEach((st) => {
        st.z -= 11;
        if (st.z <= 12) {
          st.x = (Math.random() - 0.5) * 1600;
          st.y = (Math.random() - 0.5) * 1000;
          st.z = 1000;
        }
        const k = 280 / st.z;
        const sx = st.x * k + w / 2;
        const sy = st.y * k + h / 2;
        if (sx >= 0 && sx < w && sy >= 0 && sy < h) {
          const size = Math.max(1, (1 - st.z / 1000) * 3.8);
          const bright = Math.min(255, Math.floor((1 - st.z / 1000) * 255));
          ctx.fillStyle = `rgb(${bright}, ${bright}, 255)`;
          ctx.fillRect(sx, sy, size, size);
        }
      });

      raf = requestAnimationFrame(render);
    }

    render();
  }

  // ===================== 4. 拨号上网 56K =====================
  function openDialer() {
    let dialing = false;

    NS.wm.createWindow({
      id: "dialer",
      title: "📞 拨号网络 — 56K V.90 Modem",
      width: 440,
      builder(body) {
        function render(logText, stage) {
          const state = NS.store.get();
          const online = !!state.dialConnected;
          body.innerHTML = `
            <div class="modem-box">
              <div class="modem-leds">
                <span><i class="led-dot on"></i>PWR</span>
                <span><i class="led-dot ${dialing ? "blink" : online ? "on" : ""}"></i>TX/RX</span>
                <span><i class="led-dot ${online ? "on" : ""}"></i>ONLINE 56K</span>
              </div>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:12px;">
                <label>拨号号码：<input type="text" id="inpDialNum" value="16300" style="width:92px;padding:3px;font-family:monospace;"></label>
                <span style="color:#94a3b8;">端口：COM3 (ChronoNet)</span>
              </div>
              <div class="modem-log" id="modemLog"></div>
              <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;">
                ${online ? `<button class="win-btn primary" id="btnOpenBbsNow" type="button">🌐 立即进入星火 BBS</button>` : ""}
                <button class="win-btn ${online ? "danger" : "primary"}" id="btnDialToggle" type="button" ${dialing ? "disabled" : ""}>
                  ${dialing ? "正在握手..." : online ? "挂断连接" : "📞 拨号连接"}
                </button>
              </div>
            </div>
          `;
          const logEl = body.querySelector("#modemLog");
          logEl.textContent = logText || (online
            ? "ATDT 16300\nCONNECT 56000 / V.90\n状态：已接入 ChronoNet 千禧节点，可以打开「星火 BBS」。"
            : "Modem 就绪 (COM3)。\n输入接入号 16300 并点击「拨号连接」以接入 1999 星火 BBS。");

          const openBbsBtn = body.querySelector("#btnOpenBbsNow");
          if (openBbsBtn) openBbsBtn.addEventListener("click", () => openBBS());

          body.querySelector("#btnDialToggle").addEventListener("click", () => {
            if (online) {
              state.dialConnected = false;
              NS.store.save();
              NS.audio.playSfx("close");
              NS.bus.emit("state:change");
              render("ATH0\nNO CARRIER — 已主动挂断拨号连接。");
              return;
            }
            const num = (body.querySelector("#inpDialNum").value || "").trim();
            if (num !== "16300") {
              NS.audio.playSfx("error");
              NS.wm.shakeWindow("dialer");
              render(`ATDT ${num}\nBUSY / 无效接入号。\n提示：查阅陈默的邮件或 C:\\System\\boot.log 获取拨号接入号（16300）。`);
              return;
            }
            dialing = true;
            NS.audio.playSfx("modem");
            render("ATZ OK\nATDT 16300 ...\n正在拨号并等待载波响应...", 1);
            setTimeout(() => {
              render("ATZ OK\nATDT 16300 ...\n检测到 56K V.90 载波信号，正在协商 PPP 协议...", 2);
            }, 900);
            setTimeout(() => {
              dialing = false;
              state.dialConnected = true;
              NS.store.save();
              NS.store.unlockAchievement("dialup_surfer");
              NS.bus.emit("state:change");
              render("ATDT 16300\nCONNECT 56000 / V.90\nPPP 验证通过！欢迎回到 1999 拨号互联网，现在可以打开「星火 BBS」了！");
            }, 2050);
          });
        }
        render();
      }
    });
  }

  // ===================== 5. 星火 BBS 社区（第二章主舞台） =====================
  function openBBS() {
    let activeBoard = "geek";

    NS.wm.createWindow({
      id: "bbs",
      title: "🌐 星火 BBS 社区 (bbs.starfire99.net)",
      width: 580,
      height: 430,
      builder(body) {
        function render() {
          const state = NS.store.get();
          body.innerHTML = "";

          if (!state.dialConnected) {
            body.innerHTML = `
              <div class="sunken-panel" style="padding:18px;text-align:center;display:flex;flex-direction:column;gap:10px;align-items:center;">
                <div style="font-size:28px;">📵</div>
                <div style="font-weight:700;">无法连接到 bbs.starfire99.net</div>
                <div style="font-size:12px;color:var(--ink-muted);">请先打开「拨号上网 56K」拨打 16300 建立网络连接。</div>
                <button class="win-btn primary" id="btnGoDial" type="button">📞 打开拨号网络 56K</button>
              </div>
            `;
            body.querySelector("#btnGoDial").addEventListener("click", openDialer);
            return;
          }

          const head = document.createElement("div");
          head.className = "bbs-header";
          head.innerHTML = `<span>★ STARFIRE BBS 1999 · 星火社区 ★</span><span style="font-size:11px;color:#93c5fd;">56K ONLINE · 在线人数: 42</span>`;
          body.appendChild(head);

          const tabs = document.createElement("div");
          tabs.className = "tab-bar";
          [
            { id: "geek", label: "💻 极客互助区" },
            { id: "chat", label: "🎆 除夕灌水区" },
            { id: "vault", label: "🔐 私密归档区" }
          ].forEach((t) => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "tab-btn" + (activeBoard === t.id ? " active" : "");
            b.textContent = t.label;
            b.addEventListener("click", () => {
              activeBoard = t.id;
              NS.audio.playSfx("click");
              render();
            });
            tabs.appendChild(b);
          });
          body.appendChild(tabs);

          const feed = document.createElement("div");
          feed.style.cssText = "display:flex;flex-direction:column;gap:8px;flex:1;overflow-y:auto;";

          if (activeBoard === "geek") {
            const posts = [
              {
                author: "@LinYuan99 (林远)",
                time: "1999-12-31 20:14",
                body: "【分享】刚给自己写的 ChronoOS 99 加了个 7 层桌面锁，还把星火私密归档的 6 位口令埋进了 `.secret_2000.dat` 的十六进制字节里！懂得用 Hex 查看器的朋友一眼就能认出来。"
              },
              {
                author: "@SysOp_Chen (陈默)",
                time: "1999-12-31 20:49",
                body: "楼上老林太会玩了！顺便提醒大家，今晚 23:59:50 可以在「时钟属性」或终端输入 `countdown` 一起看 10 秒千禧年倒计时烟花！"
              },
              {
                author: "@RetroFox",
                time: "1999-12-31 22:05",
                body: "刚试了 ChronoPaint 99 画图板，画完还能直接保存到像素相册里，感觉比 Windows 98 自带的还好玩哈哈。"
              }
            ];
            posts.forEach((p) => {
              const el = document.createElement("div");
              el.className = "bbs-post";
              el.innerHTML = `<div class="bbs-post-meta"><strong>${p.author}</strong><span>${p.time}</span></div><div class="bbs-post-body"></div>`;
              el.querySelector(".bbs-post-body").textContent = p.body;
              feed.appendChild(el);
            });
          } else if (activeBoard === "chat") {
            const basePosts = [
              { author: "@Mille2000", time: "23:41", body: "还有不到二十分钟就 2000 年了！希望千年虫别把我的存档吃掉！" },
              { author: "@LinXia (小夏)", time: "23:49", body: "我哥还在电脑前敲终端呢，祝楼下所有看到这条帖子的网友新年快乐！🥟" }
            ];
            const allPosts = basePosts.concat(state.bbsUserPosts || []);
            allPosts.forEach((p) => {
              const el = document.createElement("div");
              el.className = "bbs-post";
              el.innerHTML = `<div class="bbs-post-meta"><strong>${p.author}</strong><span>${p.time}</span></div><div class="bbs-post-body"></div>`;
              el.querySelector(".bbs-post-body").textContent = p.body;
              feed.appendChild(el);
            });

            const replyRow = document.createElement("div");
            replyRow.className = "bbs-reply-row";
            replyRow.innerHTML = `<input type="text" id="bbsInput" placeholder="以 @TimeTraveler 身份发表跨年留言..." maxlength="140"><button class="win-btn primary" id="bbsSend" type="button">发帖</button>`;
            const sendPost = () => {
              const inp = replyRow.querySelector("#bbsInput");
              const txt = inp.value.trim();
              if (!txt) return;
              state.bbsUserPosts = state.bbsUserPosts || [];
              state.bbsUserPosts.push({
                author: "@TimeTraveler (你)",
                time: `${state.year}-${String(state.month).padStart(2, "0")}-${String(state.day).padStart(2, "0")}`,
                body: txt
              });
              NS.store.save();
              NS.store.unlockAchievement("bbs_member");
              NS.audio.playSfx("ding");
              render();
            };
            replyRow.querySelector("#bbsSend").addEventListener("click", sendPost);
            replyRow.querySelector("#bbsInput").addEventListener("keydown", (e) => {
              if (e.key === "Enter") sendPost();
            });
            body.append(feed, replyRow);
            return;
          } else {
            if (!state.bbsVaultUnlocked) {
              const lockBox = document.createElement("div");
              lockBox.className = "sunken-panel";
              lockBox.style.cssText = "display:flex;flex-direction:column;gap:10px;padding:14px;";
              lockBox.innerHTML = `
                <div style="font-weight:700;">🔐 私密版块：时间胶囊归档</div>
                <div style="font-size:12px;color:var(--ink-muted);">请输入 6 位版块口令（线索藏在 <code>.secret_2000.dat</code> 的十六进制字节中，可在文件管理器点击「Hex 检视」或在终端输入 <code>hex secret</code> 查看）。</div>
                <div class="bbs-reply-row">
                  <input type="text" id="vaultCode" placeholder="输入 6 位口令（例如 STAR..）" style="text-transform:uppercase;">
                  <button class="win-btn primary" id="btnUnlockVault" type="button">解锁归档</button>
                </div>
                <div id="vaultMsg" style="font-size:12px;color:var(--danger);"></div>
              `;
              const tryUnlock = () => {
                const code = (lockBox.querySelector("#vaultCode").value || "").trim().toUpperCase();
                if (code === "STAR99") {
                  state.bbsVaultUnlocked = true;
                  NS.store.save();
                  NS.store.unlockAchievement("starfire_vault");
                  NS.store.checkGrandMaster();
                  launchFireworks(3600);
                  NS.bus.emit("state:change");
                  render();
                } else {
                  NS.audio.playSfx("error");
                  NS.wm.shakeWindow("bbs");
                  lockBox.querySelector("#vaultMsg").textContent = "⛔ 口令错误。请检查 .secret_2000 的 Hex 检视结果！";
                }
              };
              lockBox.querySelector("#btnUnlockVault").addEventListener("click", tryUnlock);
              lockBox.querySelector("#vaultCode").addEventListener("keydown", (e) => {
                if (e.key === "Enter") tryUnlock();
              });
              feed.appendChild(lockBox);
            } else {
              const doc = document.createElement("div");
              doc.className = "bbs-post";
              doc.style.background = "#fefce8";
              doc.style.borderColor = "#eab308";
              doc.innerHTML = `
                <div class="bbs-post-meta"><strong>🌟 《2000年元旦的承诺》 — @LinYuan99 置顶归档</strong><span>已解锁</span></div>
                <div class="bbs-post-body">写给同样热爱老式拨号网络与像素世界的你：

如果说《最终计划》是留给这台单机电脑的告别信，那这份藏在星火 BBS 里的归档，就是我留给“连上世界那一刻”的纪念。

1999 年的网速只有 56K，打开一张图片都要一行一行加载，但每一次“滴——滋滋滋”的拨号声，都像打开了一扇通往远方的窗。

恭喜你完成了 ChronoOS 99 第二章「千禧连线」全部探索！</div>
              `;
              feed.appendChild(doc);
            }
          }

          body.appendChild(feed);
        }
        render();
      }
    });
  }

  // ===================== 6. Hex 十六进制查看器 =====================
  function openHexViewer(target) {
    const state = NS.store.get();
    if (!state.hexInspected) {
      state.hexInspected = true;
      NS.store.save();
      NS.store.unlockAchievement("hex_hacker");
      NS.bus.emit("state:change");
    }

    const dumpText =
      "OFFSET    00 01 02 03 04 05 06 07  08 09 0A 0B 0C 0D 0E 0F   ASCII\n" +
      "-------------------------------------------------------------------------\n" +
      "00000000  43 48 52 4F 4E 4F 39 39  00 01 07 D0 00 00 FF FE   CHRONO99........\n" +
      "00000010  59 32 4B 5F 4C 4F 43 4B  3D 32 30 30 30 0A 00 00   Y2K_LOCK=2000...\n" +
      "00000020  42 42 53 5F 56 41 55 4C  54 5F 4B 45 59 3A 20 20   BBS_VAULT_KEY:  \n" +
      "00000030  53 54 41 52 39 39 00 00  44 49 41 4C 3D 31 36 33   STAR99..DIAL=163\n" +
      "00000040  30 30 0A 45 4F 46 00 00  00 00 00 00 00 00 00 00   00.EOF..........\n";

    NS.wm.createWindow({
      id: "hexviewer",
      title: "🔍 Hex 十六进制查看器 — " + (target || ".secret_2000.dat"),
      width: 560,
      builder(body) {
        body.innerHTML = `
          <div class="hex-dump">${dumpText}</div>
          <div class="sunken-panel" style="font-size:12px;background:#f0fdf4;color:#166534;">
            💡 在偏移 <code>0x0030</code> 处发现可读 ASCII 暗码：<strong>STAR99</strong>（星火 BBS 私密归档口令）与拨号接入号 <strong>16300</strong>！
          </div>
        `;
      }
    });
  }

  // ===================== 7. ChronoPaint 99 复古画图板 =====================
  function openPaint() {
    const COLORS = ["#111111", "#ffffff", "#ef4444", "#f59e0b", "#22c55e", "#3b82f6", "#a855f7", "#ec4899"];
    let color = COLORS[0];
    let brush = 4;

    NS.wm.createWindow({
      id: "paint",
      title: "🎨 ChronoPaint 99 — 像素画图板",
      width: 470,
      builder(body) {
        body.innerHTML = `
          <div class="win-toolbar">
            <div class="paint-palette" id="paintPal"></div>
            <label style="font-size:12px;display:inline-flex;align-items:center;gap:4px;">
              粗细 <input type="range" id="paintSize" min="2" max="16" value="4" style="width:64px;">
            </label>
            <button class="win-btn" id="paintClear" type="button">清空</button>
            <button class="win-btn primary" id="paintSave" type="button">💾 保存到相册</button>
          </div>
          <canvas class="paint-canvas" id="paintCanvas" width="420" height="240"></canvas>
          <div class="win-statusbar">
            <span>在画布上自由绘制复古像素画</span>
            <span id="paintStatus">就绪</span>
          </div>
        `;

        const pal = body.querySelector("#paintPal");
        const canvas = body.querySelector("#paintCanvas");
        const ctx = canvas.getContext("2d");
        const statusEl = body.querySelector("#paintStatus");

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        COLORS.forEach((c) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "swatch-btn" + (c === color ? " active" : "");
          b.style.background = c;
          b.addEventListener("click", () => {
            color = c;
            pal.querySelectorAll(".swatch-btn").forEach((el) => el.classList.remove("active"));
            b.classList.add("active");
          });
          pal.appendChild(b);
        });

        body.querySelector("#paintSize").addEventListener("input", (e) => {
          brush = Number(e.target.value) || 4;
        });

        let drawing = false;
        function getPt(e) {
          const rect = canvas.getBoundingClientRect();
          return {
            x: ((e.clientX - rect.left) / rect.width) * canvas.width,
            y: ((e.clientY - rect.top) / rect.height) * canvas.height
          };
        }

        canvas.addEventListener("pointerdown", (e) => {
          drawing = true;
          canvas.setPointerCapture(e.pointerId);
          const p = getPt(e);
          ctx.fillStyle = color;
          ctx.fillRect(Math.round(p.x - brush / 2), Math.round(p.y - brush / 2), brush, brush);
        });
        canvas.addEventListener("pointermove", (e) => {
          if (!drawing) return;
          const p = getPt(e);
          ctx.fillStyle = color;
          ctx.fillRect(Math.round(p.x - brush / 2), Math.round(p.y - brush / 2), brush, brush);
        });
        canvas.addEventListener("pointerup", () => { drawing = false; });
        canvas.addEventListener("pointercancel", () => { drawing = false; });

        body.querySelector("#paintClear").addEventListener("click", () => {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          statusEl.textContent = "画布已清空";
          NS.audio.playSfx("click");
        });

        body.querySelector("#paintSave").addEventListener("click", () => {
          const state = NS.store.get();
          state.savedPaintings = state.savedPaintings || [];
          const idx = state.savedPaintings.length + 1;
          state.savedPaintings.push({
            name: `我的画作_${idx}.bmp`,
            date: `${state.year}-${String(state.month).padStart(2, "0")}-${String(state.day).padStart(2, "0")}`,
            dataUrl: canvas.toDataURL("image/png")
          });
          if (state.savedPaintings.length > 5) state.savedPaintings.shift();
          NS.store.save();
          NS.store.unlockAchievement("pixel_artist");
          NS.bus.emit("state:change");
          statusEl.textContent = `✅ 已保存为 我的画作_${idx}.bmp（可在像素相册查看）`;
        });
      }
    });
  }

  // ===================== 8. 桌面调查便签 =====================
  function openStickyNote() {
    const state = NS.store.get();
    NS.wm.createWindow({
      id: "sticky",
      title: "🗒️ 桌面调查便签",
      width: 340,
      height: 290,
      builder(body) {
        body.innerHTML = `
          <textarea class="sticky-area" id="stickyArea" placeholder="在这里随手记录发现的密码、PID 与线索..."></textarea>
          <div class="win-statusbar"><span>自动实时保存到本地</span><span id="stickyLen"></span></div>
        `;
        const area = body.querySelector("#stickyArea");
        const len = body.querySelector("#stickyLen");
        area.value = state.stickyText || "";
        len.textContent = `${area.value.length} 字`;
        area.addEventListener("input", () => {
          state.stickyText = area.value;
          len.textContent = `${area.value.length} 字`;
          NS.store.save();
        });
      }
    });
  }

  // ===================== 9. ChronoICQ 99 复古即时通讯（第三章） =====================
  function openICQ() {
    const CONTACTS = [
      {
        id: "chenmo",
        uin: "10002000",
        name: "陈默",
        avatar: "😎",
        online: true,
        sig: "在天台看烟花，56K 挂机中...",
        intro: "老林？不对，你是后来点亮这台电脑的朋友吧！林远让我如果有人上线，就转告你：ChronoMail 里那封《2000_capsule.zip》加密附件，密码是用「跨世纪年份校验法」算出来的。",
        quick: [
          { label: "校验法怎么算？", reply: "哈哈，具体公式我记不太清了，不过「星火站长 Bot (#10000001)」里有记录！你去点它发一句 `checksum` 或 `verify` 就能查到。" },
          { label: "今晚烟花好看吗？", reply: "超美！对面大楼顶上的 2000 霓虹灯牌亮得像白昼一样，我都拍进像素相册里了！" }
        ]
      },
      {
        id: "bot",
        uin: "10000001",
        name: "星火站长 Bot",
        avatar: "🤖",
        online: true,
        sig: "24h 自动值守 · 发送 checksum 查询算法",
        intro: "[Starfire Bot v1.99] 欢迎使用星火即时通！发送 `checksum`、`verify` 或点击下方快捷指令查询时间胶囊校验规则。",
        quick: [
          { label: "checksum (查询校验码)", reply: "[校验算法查询结果]\n跨世纪时间胶囊 2000_capsule.zip 采用「双世纪年份求和校验」：\n旧世纪末年 (1999) + 新世纪元年 (2000) = 3999\n请前往「ChronoMail 邮件」点击附件卡片，输入 3999 解压！" },
          { label: "help (可用指令)", reply: "支持指令：checksum / verify / status。提示：1999 + 2000 = 3999。" }
        ]
      },
      {
        id: "linyuan",
        uin: "10001999",
        name: "林远 (本机主人)",
        avatar: "🧑‍💻",
        online: false,
        sig: "离座吃除夕饺子去了，2000年见",
        intro: "[离线留言 · 1999-12-31 23:54] 我把最后一封信打成加密包 2000_capsule.zip 发到了 ChronoMail。连上网络后问问陈默或星火 Bot，就能算出解压密码。",
        quick: [
          { label: "新年快乐，林远！", reply: "[系统自动回复] 林远当前处于离线状态，你的跨世纪祝福已存入本地时间胶囊。" }
        ]
      }
    ];

    let activeId = "chenmo";

    NS.wm.createWindow({
      id: "icq",
      title: "💬 ChronoICQ 99 — 复古即时通讯",
      width: 560,
      height: 430,
      builder(body) {
        function render() {
          const state = NS.store.get();
          body.innerHTML = "";

          if (!state.dialConnected) {
            body.innerHTML = `
              <div class="sunken-panel" style="padding:18px;text-align:center;display:flex;flex-direction:column;gap:10px;align-items:center;">
                <div style="font-size:28px;">💬</div>
                <div style="font-weight:700;">ChronoICQ 99 当前处于离线状态</div>
                <div style="font-size:12px;color:var(--ink-muted);">请先通过「拨号上网 56K」拨打 16300 接入网络后再登录聊天。</div>
                <button class="win-btn primary" id="btnIcqDial" type="button">📞 打开拨号网络 56K</button>
              </div>
            `;
            body.querySelector("#btnIcqDial").addEventListener("click", openDialer);
            return;
          }

          const layout = document.createElement("div");
          layout.className = "icq-layout";

          const roster = document.createElement("div");
          roster.className = "icq-roster";
          CONTACTS.forEach((c) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "icq-contact" + (c.id === activeId ? " active" : "");
            btn.innerHTML = `
              <span class="icq-avatar">${c.avatar}</span>
              <span class="icq-cmeta">
                <span class="icq-cname"><i class="icq-dot ${c.online ? "on" : ""}"></i>${c.name}</span>
                <span class="icq-cuin">#${c.uin}</span>
              </span>
            `;
            btn.addEventListener("click", () => {
              activeId = c.id;
              NS.audio.playSfx("click");
              render();
            });
            roster.appendChild(btn);
          });

          const cur = CONTACTS.find((c) => c.id === activeId) || CONTACTS[0];
          state.icqHistory = state.icqHistory || {};
          const history = state.icqHistory[cur.id] || [];

          const chat = document.createElement("div");
          chat.className = "icq-chat";
          chat.innerHTML = `
            <div class="icq-chat-head">
              <div><strong>${cur.avatar} ${cur.name}</strong> <span style="font-size:11px;color:var(--ink-muted);">(#${cur.uin})</span></div>
              <div style="font-size:11px;color:var(--ink-muted);">${cur.sig}</div>
            </div>
            <div class="icq-messages" id="icqMsgs"></div>
            <div class="icq-quick" id="icqQuick"></div>
            <div class="bbs-reply-row">
              <input type="text" id="icqInput" placeholder="输入消息（试试发送 checksum 或打个招呼）..." maxlength="120">
              <button class="win-btn primary" id="icqSend" type="button">发送</button>
            </div>
          `;

          const msgsEl = chat.querySelector("#icqMsgs");
          const addBubble = (who, text, isMe) => {
            const b = document.createElement("div");
            b.className = "icq-msg" + (isMe ? " me" : "");
            b.innerHTML = `<div class="icq-msg-who">${who}</div><div class="icq-msg-txt"></div>`;
            b.querySelector(".icq-msg-txt").textContent = text;
            msgsEl.appendChild(b);
          };
          addBubble(cur.name, cur.intro, false);
          history.forEach((h) => addBubble(h.me ? "你 (@TimeTraveler)" : cur.name, h.text, h.me));
          setTimeout(() => { msgsEl.scrollTop = msgsEl.scrollHeight; }, 0);

          const sendText = (txt, presetReply) => {
            const clean = (txt || "").trim();
            if (!clean) return;
            state.icqHistory[cur.id] = state.icqHistory[cur.id] || [];
            state.icqHistory[cur.id].push({ me: true, text: clean });
            let reply = presetReply;
            if (!reply) {
              const low = clean.toLowerCase();
              if (cur.id === "bot") {
                if (low.includes("check") || low.includes("verify") || low.includes("密码") || low.includes("校验")) {
                  reply = cur.quick[0].reply;
                } else {
                  reply = "[Starfire Bot] 收到指令。输入 `checksum` 可查询 2000_capsule.zip 的校验密码算法（1999 + 2000 = 3999）。";
                }
              } else if (cur.id === "chenmo") {
                if (low.includes("密码") || low.includes("校验") || low.includes("zip") || low.includes("附件")) {
                  reply = cur.quick[0].reply;
                } else {
                  reply = "哈哈新年快乐！对了，别忘了问问星火站长 Bot 关于 `checksum` 的事，能解开老林的邮件压缩包！";
                }
              } else {
                reply = cur.quick[0].reply;
              }
            }
            state.icqHistory[cur.id].push({ me: false, text: reply });
            if (!state.icqChatted && cur.online) {
              state.icqChatted = true;
              NS.store.unlockAchievement("icq_chatter");
              NS.store.checkGrandMaster();
            }
            NS.store.save();
            NS.audio.playSfx("icq");
            NS.bus.emit("state:change");
            render();
          };

          const quickEl = chat.querySelector("#icqQuick");
          cur.quick.forEach((q) => {
            const qb = document.createElement("button");
            qb.type = "button";
            qb.className = "win-btn";
            qb.textContent = "⚡ " + q.label;
            qb.addEventListener("click", () => sendText(q.label, q.reply));
            quickEl.appendChild(qb);
          });

          chat.querySelector("#icqSend").addEventListener("click", () => {
            sendText(chat.querySelector("#icqInput").value);
          });
          chat.querySelector("#icqInput").addEventListener("keydown", (e) => {
            if (e.key === "Enter") sendText(e.target.value);
          });

          layout.append(roster, chat);
          body.appendChild(layout);
        }
        render();
      }
    });
  }

  // ===================== 10. WinZip 99 加密附件解压器（第三章） =====================
  function openZipUnpacker(fileName) {
    const state = NS.store.get();
    if (!state.mailAttachmentOpened) {
      state.mailAttachmentOpened = true;
      NS.store.save();
      NS.store.checkGrandMaster();
      NS.bus.emit("state:change");
    }

    NS.wm.createWindow({
      id: "winzip",
      title: "📦 WinZip 99 — " + (fileName || "2000_capsule.zip"),
      width: 440,
      builder(body) {
        function render() {
          const s = NS.store.get();
          body.innerHTML = `
            <div class="zip-box">
              <div style="display:flex;align-items:center;gap:10px;">
                <span style="font-size:30px;">📦</span>
                <div>
                  <div style="font-weight:700;">${fileName || "2000_capsule.zip"}</div>
                  <div style="font-size:11px;color:var(--ink-muted);">内含 1 个加密档案：致新世纪的回信.txt (PKZIP 2.0 加密)</div>
                </div>
              </div>
              ${s.capsuleUnlocked
                ? `<div class="sunken-panel" style="background:#f0fdf4;color:#166534;">✅ 已成功解压至 <code>C:\\MyFiles\\致新世纪的回信.txt</code>！</div>
                   <button class="win-btn primary" id="btnReadCapsule" type="button">💌 阅读《致新世纪的回信.txt》</button>`
                : `<div style="font-size:12px;color:var(--ink-muted);">请输入 4 位数字校验密码（线索在「ChronoICQ 99」的陈默与星火站长 Bot 对话中）：</div>
                   <div class="bbs-reply-row">
                     <input type="text" id="zipPwd" placeholder="输入 4 位密码..." maxlength="12">
                     <button class="win-btn primary" id="btnUnzip" type="button">🔓 解压档案</button>
                   </div>
                   <div id="zipMsg" style="font-size:12px;color:var(--danger);"></div>`
              }
            </div>
          `;

          if (s.capsuleUnlocked) {
            body.querySelector("#btnReadCapsule").addEventListener("click", openCapsuleLetter);
            return;
          }

          const tryUnzip = () => {
            const pwd = (body.querySelector("#zipPwd").value || "").trim();
            if (pwd === "3999") {
              s.capsuleUnlocked = true;
              NS.store.save();
              NS.audio.playSfx("unzip");
              NS.store.unlockAchievement("capsule_opener");
              NS.store.checkGrandMaster();
              launchFireworks(4800);
              NS.bus.emit("state:change");
              render();
              openCapsuleLetter();
            } else {
              NS.audio.playSfx("error");
              NS.wm.shakeWindow("winzip");
              body.querySelector("#zipMsg").textContent = "⛔ CRC 校验失败：密码错误！提示：在 ChronoICQ 99 找星火 Bot 发送 checksum。";
            }
          };
          body.querySelector("#btnUnzip").addEventListener("click", tryUnzip);
          body.querySelector("#zipPwd").addEventListener("keydown", (e) => {
            if (e.key === "Enter") tryUnzip();
          });
        }
        render();
      }
    });
  }

  function openCapsuleLetter() {
    const state = NS.store.get();
    NS.apps.openNoteWindow(
      "💌 致新世纪的回信.txt（终章）",
      "你好，跨越二十多年读到这封信的旅人：\n\n" +
      "从回收站里翻出备忘录，把系统时钟拨过 2000 年，在黑底绿字的终端里解开最终计划；\n" +
      "再到听着 56K 拨号声连上星火 BBS、用十六进制工具翻找暗码，最后在 ChronoICQ 里和当年的朋友打了个招呼……\n\n" +
      "这台老旧的 ChronoOS 99 已经把 1999 年除夕夜所有的记忆，完完整整地交到了你手里。\n" +
      "1999 + 2000 = 3999，愿新旧世纪交汇时的那份好奇与热忱，陪你走过每一个崭新的年份。\n\n" +
      "————————————————————\n" +
      `👑 ChronoOS 99 全部三章探索记录\n` +
      `• 总调查进度：${NS.store.countTotalSteps()} / ${NS.store.getTotalStepCount()}\n` +
      `• 已解锁成就：${state.achievements.length} / ${NS.store.ACHIEVEMENTS.length}\n` +
      `• 本次耗时：${NS.store.getElapsedString()}`
    );
  }

  NS.extra = {
    launchFireworks,
    startY2KCountdown,
    startScreensaver,
    openDialer,
    openBBS,
    openHexViewer,
    openPaint,
    openStickyNote,
    openICQ,
    openZipUnpacker,
    openCapsuleLetter
  };
})();
