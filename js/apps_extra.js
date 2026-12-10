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

  NS.extra = {
    launchFireworks,
    startY2KCountdown,
    startScreensaver,
    openDialer,
    openBBS,
    openHexViewer,
    openPaint,
    openStickyNote
  };
})();
