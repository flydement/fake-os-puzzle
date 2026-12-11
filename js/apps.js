(function () {
  "use strict";

  const NS = (window.ChronoOS = window.ChronoOS || {});

  const termHistory = [];
  let explorerPath = "C:\\MyFiles";

  function openNoteWindow(title, text, x, y) {
    NS.wm.createWindow({
      id: "note_" + title.replace(/[^\w\u4e00-\u9fa5]/g, "_"),
      title: "📄 " + title,
      x: x,
      y: y,
      width: 450,
      builder(body) {
        body.innerHTML = "";
        const pre = document.createElement("pre");
        pre.className = "sunken-panel";
        pre.style.whiteSpace = "pre-wrap";
        pre.style.fontFamily = "inherit";
        pre.style.margin = "0";
        pre.style.lineHeight = "1.65";
        pre.textContent = text;
        body.appendChild(pre);
      }
    });
  }

  // ===================== 1. 文件管理器 =====================
  function openExplorer(path) {
    if (path) explorerPath = path;
    const state = NS.store.get();
    let keyword = "";

    NS.wm.createWindow({
      id: "explorer",
      title: "📁 文件管理器 - " + explorerPath,
      width: 550,
      height: 410,
      builder(body, win, entry) {
        entry.setTitle("📁 文件管理器 - " + explorerPath);
        body.innerHTML = "";

        // 工具栏
        const toolbar = document.createElement("div");
        toolbar.className = "win-toolbar";
        const btnUp = document.createElement("button");
        btnUp.className = "win-btn";
        btnUp.textContent = "⬆ 上一级";
        btnUp.disabled = explorerPath === "C:\\";
        btnUp.addEventListener("click", () => {
          if (explorerPath === "C:\\MyFiles\\Photos") openExplorer("C:\\MyFiles");
          else openExplorer("C:\\");
        });

        const btnHome = document.createElement("button");
        btnHome.className = "win-btn";
        btnHome.textContent = "🏠 MyFiles";
        btnHome.addEventListener("click", () => openExplorer("C:\\MyFiles"));

        const addr = document.createElement("div");
        addr.className = "win-address";
        addr.textContent = explorerPath;

        const searchInp = document.createElement("input");
        searchInp.type = "search";
        searchInp.placeholder = "过滤文件名...";
        searchInp.style.cssText = "width:110px;padding:3px 6px;font-size:12px;border:1px solid #808080;";

        const chkLabel = document.createElement("label");
        chkLabel.style.cssText = "font-size:12px;display:inline-flex;align-items:center;gap:4px;cursor:pointer;";
        chkLabel.innerHTML = `<input type="checkbox" ${state.showHidden ? "checked" : ""}/> 显示隐藏文件`;
        chkLabel.querySelector("input").addEventListener("change", (e) => {
          state.showHidden = e.target.checked;
          NS.store.save();
          NS.audio.playSfx("click");
          openExplorer(explorerPath);
        });

        toolbar.append(btnUp, btnHome, addr, searchInp, chkLabel);
        body.appendChild(toolbar);

        // 文件列表
        const listWrap = document.createElement("div");
        listWrap.style.cssText = "display:flex;flex-direction:column;gap:6px;flex:1;overflow-y:auto;";
        const status = document.createElement("div");
        status.className = "win-statusbar";

        function renderList() {
          listWrap.innerHTML = "";
          const allItems = NS.store.listDir(explorerPath);
          const q = keyword.trim().toLowerCase();
          const items = q
            ? allItems.filter((it) => it.name.toLowerCase().includes(q) || (it.desc || "").toLowerCase().includes(q))
            : allItems;

          if (items.length === 0) {
            listWrap.innerHTML = `<div class="sunken-panel" style="color:var(--ink-muted);text-align:center;">未找到匹配「${keyword}」的文件。</div>`;
          }

          items.forEach((it) => {
            const row = document.createElement("div");
            row.className = "file-row";

            const meta = document.createElement("div");
            meta.className = "file-meta";

            const icon =
              it.type === "dir" ? "📂" :
              it.type === "config" ? "⚙️" :
              it.type === "photo" ? "🖼️" :
              it.type === "secret_dat" ? "🔒" :
              it.type === "secret_txt" ? "📄" :
              it.type === "secret_capsule" ? "💌" :
              it.type === "secret_bonus" ? "✨" : "📝";

            const nameLine = document.createElement("div");
            nameLine.className = "file-name";
            nameLine.textContent = `${icon} ${it.name}`;
            if (it.hidden) {
              const tag = document.createElement("span");
              tag.className = "tag-pill hidden-tag";
              tag.style.marginLeft = "6px";
              tag.textContent = "隐藏";
              nameLine.appendChild(tag);
            }

            const sub = document.createElement("div");
            sub.className = "file-sub";
            sub.textContent = it.desc || "";
            meta.append(nameLine, sub);

            const actions = document.createElement("div");
            actions.className = "file-actions";

            const addBtn = (label, fn, cls) => {
              const b = document.createElement("button");
              b.type = "button";
              b.className = "win-btn" + (cls ? " " + cls : "");
              b.textContent = label;
              b.addEventListener("click", fn);
              actions.appendChild(b);
            };

            if (it.type === "dir") {
              addBtn("打开文件夹", () => openExplorer(it.path));
            } else if (it.type === "config") {
              addBtn("用记事本编辑", () => openConfigEditor());
            } else if (it.type === "note") {
              addBtn("阅读", () => openNoteWindow(it.name, it.content));
            } else if (it.type === "photo") {
              addBtn("查看像素图", () => openPhotos(it.photoId));
            } else if (it.type === "secret_dat") {
              addBtn("重命名为 .txt", () => {
                state.renamedClue = true;
                NS.store.save();
                NS.audio.playSfx("ding");
                NS.bus.emit("toast", {
                  title: "📄 文件扩展名已修改",
                  body: ".secret_2000.dat 已成功重命名为 .secret_2000.txt！"
                });
                NS.bus.emit("state:change");
                openExplorer(explorerPath);
              }, "primary");
            } else if (it.type === "secret_txt") {
              addBtn("打开日记", () => {
                if (state.year < 2000) {
                  NS.audio.playSfx("error");
                  NS.wm.shakeWindow("explorer");
                  openNoteWindow(
                    "时间锁拦截",
                    `⛔ 无法打开 .secret_2000.txt\n\n该档案绑定了「千禧年时间锁」：当前系统年份为 ${state.year} 年。\n请点击右下角任务栏时钟，把系统日期调整至 2000 年 1 月 1 日或之后再来打开！`
                  );
                } else {
                  if (!state.timeUnlocked) {
                    state.timeUnlocked = true;
                    NS.store.save();
                    NS.store.unlockAchievement("y2k_witness");
                    NS.bus.emit("state:change");
                  }
                  openNoteWindow(
                    ".secret_2000.txt（已解除时间锁）",
                    "🎉 欢迎来到新世纪！千禧年时间锁已解除。\n\n" +
                    "这是我留给解密者的核心笔记：\n" +
                    "1. 最终解密密钥藏在陈默发来的邮件与「像素相册 · 1999跨年天台.bmp」的霓虹灯牌上。\n" +
                    "2. 解密《最终计划.locked》前，必须在 C:\\System\\config.ini 中把 debug_mode 改为 true 并保存。\n" +
                    "3. 别忘了打开「任务管理器」结束占满 CPU 的 lock_guard.exe，或者直接在终端里用 kill 命令干掉它。\n" +
                    "4. 一切就绪后，在命令行终端输入：decode <4位密钥>"
                  );
                  openExplorer(explorerPath);
                }
              }, "primary");
            } else if (it.type === "secret_bonus") {
              addBtn("阅读彩蛋信", () => openBonusLetter(), "primary");
            } else if (it.type === "secret_capsule") {
              addBtn("阅读回信", () => NS.extra && NS.extra.openCapsuleLetter(), "primary");
            }

            if (it.hexTarget && NS.extra) {
              addBtn("🔍 Hex 检视", () => NS.extra.openHexViewer(it.name));
            }

            row.append(meta, actions);
            listWrap.appendChild(row);
          });

          status.innerHTML = `<span>${items.length} / ${allItems.length} 个对象</span><span>${state.showHidden ? "已显示隐藏项目" : "隐藏项目已折叠"}</span>`;
        }

        searchInp.addEventListener("input", () => {
          keyword = searchInp.value;
          renderList();
        });

        body.append(listWrap, status);
        renderList();
      }
    });
  }

  // ===================== 2. 回收站 =====================
  function openRecycleBin() {
    const state = NS.store.get();
    NS.wm.createWindow({
      id: "recycle",
      title: "🗑️ 回收站",
      width: 450,
      builder(body) {
        body.innerHTML = "";
        const deleted = [];
        if (!state.memoRestored) {
          deleted.push({
            id: "memo",
            name: "📝 维修备忘录.txt",
            sub: "原位置：C:\\MyFiles · 删除时间：1999-12-31 23:40",
            restore() {
              state.memoRestored = true;
              NS.store.save();
              NS.store.unlockAchievement("restorer");
              NS.bus.emit("state:change");
              openRecycleBin();
              openExplorer("C:\\MyFiles");
            }
          });
        }
        if (!state.draftRestored) {
          deleted.push({
            id: "draft",
            name: "📜 未寄出的信.bak",
            sub: "原位置：C:\\MyFiles · 删除时间：1999-12-31 23:12",
            restore() {
              state.draftRestored = true;
              NS.store.save();
              NS.audio.playSfx("ding");
              NS.bus.emit("toast", { title: "📜 已还原", body: "「未寄出的信.bak」已还原到 C:\\MyFiles。" });
              NS.bus.emit("state:change");
              openRecycleBin();
            }
          });
        }

        if (deleted.length === 0) {
          body.innerHTML = `<div class="sunken-panel">回收站已空。所有被删除的档案都已还原到 <code>C:\\MyFiles</code>。</div>`;
          return;
        }

        const topBar = document.createElement("div");
        topBar.className = "win-toolbar";
        const btnAll = document.createElement("button");
        btnAll.className = "win-btn primary";
        btnAll.textContent = "♻️ 还原全部项目";
        btnAll.addEventListener("click", () => {
          const hadMemo = !state.memoRestored;
          state.memoRestored = true;
          state.draftRestored = true;
          NS.store.save();
          if (hadMemo) NS.store.unlockAchievement("restorer");
          NS.bus.emit("state:change");
          openRecycleBin();
          openExplorer("C:\\MyFiles");
        });
        topBar.appendChild(btnAll);
        body.appendChild(topBar);

        deleted.forEach((item) => {
          const row = document.createElement("div");
          row.className = "file-row";
          row.innerHTML = `<div class="file-meta"><div class="file-name">${item.name}</div><div class="file-sub">${item.sub}</div></div>`;
          const b = document.createElement("button");
          b.className = "win-btn";
          b.textContent = "还原";
          b.addEventListener("click", item.restore);
          row.appendChild(b);
          body.appendChild(row);
        });
      }
    });
  }

  // ===================== 3. ChronoMail 邮件客户端 =====================
  function openMail(selectedId) {
    const state = NS.store.get();
    const mails = NS.store.MAILS;
    let activeId = selectedId || mails[0].id;

    NS.wm.createWindow({
      id: "mail",
      title: "📧 ChronoMail 99 — 收件箱",
      width: 590,
      height: 400,
      builder(body) {
        function render() {
          body.innerHTML = "";
          const layout = document.createElement("div");
          layout.className = "mail-layout";

          const listEl = document.createElement("div");
          listEl.className = "mail-list";

          mails.forEach((m) => {
            const unread = !state.readMails.includes(m.id);
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "mail-item" + (m.id === activeId ? " active" : "") + (unread ? " unread" : "");
            btn.innerHTML = `
              <div class="mail-item-subj">${unread ? "● " : ""}${m.subject}</div>
              <div class="mail-item-meta">${m.from.split(" ")[0]} · ${m.date.slice(11)}</div>
            `;
            btn.addEventListener("click", () => {
              activeId = m.id;
              NS.store.markMailRead(m.id);
              NS.audio.playSfx("click");
              render();
            });
            listEl.appendChild(btn);
          });

          const current = mails.find((m) => m.id === activeId) || mails[0];
          if (!state.readMails.includes(current.id)) {
            NS.store.markMailRead(current.id);
          }

          const reader = document.createElement("div");
          reader.className = "mail-reader";
          reader.innerHTML = `
            <div class="mail-header">
              <div><strong>主题：</strong>${current.subject}</div>
              <div><strong>发件人：</strong>${current.from}</div>
              <div><strong>时间：</strong>${current.date}</div>
            </div>
            <div class="mail-body-text"></div>
          `;
          reader.querySelector(".mail-body-text").textContent = current.body;

          if (current.attachment) {
            const att = document.createElement("button");
            att.type = "button";
            att.className = "mail-attach-card";
            att.innerHTML = `
              <span style="font-size:22px;">📦</span>
              <span style="text-align:left;flex:1;">
                <strong style="display:block;font-size:12px;">${current.attachment.name}</strong>
                <span style="font-size:11px;color:var(--ink-muted);">${current.attachment.size} · ${state.capsuleUnlocked ? "已解压 ✅" : "PKZIP 加密附件（点击解压）"}</span>
              </span>
              <span class="win-btn primary">打开</span>
            `;
            att.addEventListener("click", () => {
              if (NS.extra) NS.extra.openZipUnpacker(current.attachment.name);
            });
            reader.appendChild(att);
          }

          layout.append(listEl, reader);
          body.appendChild(layout);

          const status = document.createElement("div");
          status.className = "win-statusbar";
          status.innerHTML = `<span>共 ${mails.length} 封邮件</span><span>未读：${NS.store.getUnreadMailCount()}</span>`;
          body.appendChild(status);
        }
        render();
      }
    });
  }

  // ===================== 4. 像素相册（纯 Canvas 绘制复古像素画） =====================
  function drawPixelArt(canvas, photoId, year) {
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.imageSmoothingEnabled = false;

    if (photoId === "rooftop") {
      // 1999 跨年天台夜景 + 霓虹灯牌「2000」
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#0b1026");
      g.addColorStop(0.65, "#1b284f");
      g.addColorStop(1, "#2b2140");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // 像素星星
      ctx.fillStyle = "#fef08a";
      [[22, 18], [56, 30], [110, 14], [180, 24], [240, 16], [290, 34], [340, 20], [380, 44], [90, 52]].forEach(([sx, sy]) => {
        ctx.fillRect(sx, sy, 3, 3);
      });
      // 月亮
      ctx.fillStyle = "#fde68a";
      ctx.fillRect(320, 28, 22, 22);
      ctx.fillStyle = "#121b38";
      ctx.fillRect(328, 26, 16, 16);

      // 城市剪影
      const buildings = [
        [0, 118, 56, 122], [58, 92, 64, 148], [124, 108, 54, 132],
        [182, 74, 88, 166], [274, 98, 62, 142], [338, 114, 62, 126]
      ];
      buildings.forEach(([bx, by, bw, bh]) => {
        ctx.fillStyle = "#0e1526";
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = "#f59e0b";
        for (let wy = by + 10; wy < h - 22; wy += 16) {
          for (let wx = bx + 8; wx < bx + bw - 10; wx += 14) {
            if ((wx + wy) % 3 !== 0) ctx.fillRect(wx, wy, 6, 8);
          }
        }
      });

      // 大楼顶部的霓虹灯牌「2000」
      ctx.fillStyle = "#1e1b4b";
      ctx.fillRect(184, 38, 86, 34);
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 3;
      ctx.strokeRect(184, 38, 86, 34);
      ctx.fillStyle = "#fde047";
      ctx.font = "bold 24px monospace";
      ctx.fillText("2000", 198, 63);

      // 天台栏杆
      ctx.fillStyle = "#334155";
      ctx.fillRect(0, 206, w, 34);
      ctx.fillStyle = "#64748b";
      ctx.fillRect(0, 204, w, 4);
    } else if (photoId === "desk") {
      // 工作台快照：CRT 显示器 + 便签
      ctx.fillStyle = "#263238";
      ctx.fillRect(0, 0, w, h);
      // 桌面
      ctx.fillStyle = "#6d4c41";
      ctx.fillRect(0, 174, w, 66);
      // CRT 外壳
      ctx.fillStyle = "#d4d0c8";
      ctx.fillRect(96, 34, 186, 132);
      ctx.fillStyle = "#8d8a82";
      ctx.fillRect(138, 166, 100, 14);
      // CRT 屏幕
      ctx.fillStyle = "#0a1f16";
      ctx.fillRect(112, 48, 154, 100);
      ctx.fillStyle = "#4ade80";
      ctx.font = "12px monospace";
      ctx.fillText("C:\\System\\config.ini", 120, 72);
      ctx.fillText("debug_mode=true", 120, 96);
      ctx.fillText("C:\\> kill lock_guard", 120, 120);
      // 黄色便利贴（带隐藏彩蛋提示）
      ctx.fillStyle = "#fef08a";
      ctx.fillRect(298, 86, 84, 72);
      ctx.fillStyle = "#713f12";
      ctx.font = "bold 11px monospace";
      ctx.fillText("SECRET:", 306, 108);
      ctx.fillText("1999-LIN", 306, 128);
      ctx.fillText("DON'T", 306, 146);
    } else {
      // 千禧烟花
      ctx.fillStyle = "#090d1f";
      ctx.fillRect(0, 0, w, h);
      if (year < 2000) {
        ctx.fillStyle = "#475569";
        ctx.font = "bold 15px monospace";
        ctx.fillText("TIME LOCKED: YEAR < 2000", 88, 114);
        ctx.font = "12px monospace";
        ctx.fillStyle = "#94a3b8";
        ctx.fillText("将系统时间调至 2000 年后自动显影", 98, 140);
      } else {
        const bursts = [
          [100, 82, "#f43f5e"], [210, 62, "#fde047"], [310, 90, "#38bdf8"], [165, 132, "#4ade80"]
        ];
        bursts.forEach(([cx, cy, color]) => {
          ctx.fillStyle = color;
          for (let a = 0; a < 12; a++) {
            const rad = (a * Math.PI) / 6;
            for (let r = 8; r <= 38; r += 10) {
              ctx.fillRect(Math.round(cx + Math.cos(rad) * r), Math.round(cy + Math.sin(rad) * r), 4, 4);
            }
          }
        });
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 20px monospace";
        ctx.fillText("HAPPY 2000!", 136, 212);
      }
    }
  }

  function openPhotos(initialId) {
    const state = NS.store.get();
    const photos = [
      { id: "rooftop", name: "1999跨年天台.bmp", caption: "陈默拍的天台夜景：对面楼顶那块亮着「2000」的霓虹灯牌格外显眼。" },
      { id: "desk", name: "工作台快照.bmp", caption: "林远的旧 CRT 电脑桌：屏幕上是配置记录，显示器旁还贴着一张写着「1999-LIN」的小黄便签。" },
      { id: "fireworks", name: "千禧烟花.bmp", caption: state.year >= 2000 ? "跨越千禧年！2000 年零点的电子烟花已完整显影。" : "胶片尚未显影：似乎需要系统时间进入 2000 年。" }
    ];
    (state.savedPaintings || []).forEach((p, idx) => {
      photos.push({
        id: "custom_" + idx,
        name: p.name,
        caption: `你在 ChronoPaint 99 中绘制并保存的作品（${p.date || "1999"}）。`,
        dataUrl: p.dataUrl
      });
    });
    let currentId = initialId || "rooftop";

    NS.wm.createWindow({
      id: "photos",
      title: "🖼️ 像素相册 — ChronoView 99",
      width: 480,
      builder(body) {
        function render() {
          body.innerHTML = "";
          const bar = document.createElement("div");
          bar.className = "win-toolbar";
          photos.forEach((p) => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "win-btn" + (p.id === currentId ? " primary" : "");
            b.textContent = p.name;
            b.addEventListener("click", () => {
              currentId = p.id;
              NS.store.markPhotoViewed(p.id);
              NS.audio.playSfx("click");
              render();
            });
            bar.appendChild(b);
          });
          body.appendChild(bar);

          const cur = photos.find((p) => p.id === currentId) || photos[0];
          NS.store.markPhotoViewed(cur.id);

          const stage = document.createElement("div");
          stage.className = "photo-stage";
          const canvas = document.createElement("canvas");
          canvas.className = "photo-canvas";
          canvas.width = 400;
          canvas.height = 240;
          if (cur.dataUrl) {
            const ctx = canvas.getContext("2d");
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            const img = new Image();
            img.onload = () => ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            img.src = cur.dataUrl;
          } else {
            drawPixelArt(canvas, cur.id, NS.store.get().year);
          }

          const cap = document.createElement("div");
          cap.className = "photo-caption";
          cap.textContent = cur.caption;

          stage.append(canvas, cap);
          body.appendChild(stage);
        }
        render();
      }
    });
  }

  // ===================== 5. 记事本 (config.ini) =====================
  function openConfigEditor() {
    const state = NS.store.get();
    let dirty = false;

    NS.wm.createWindow({
      id: "config",
      title: "📝 记事本 - C:\\System\\config.ini",
      width: 450,
      height: 330,
      builder(body, win, entry) {
        body.innerHTML = `
          <div class="win-toolbar">
            <button class="win-btn primary" id="btnSaveCfg" type="button">💾 保存 (Ctrl+S)</button>
            <button class="win-btn" id="btnQuickDebug" type="button">⚡ 一键切换 debug_mode</button>
          </div>
          <textarea class="notepad-area" id="cfgArea" spellcheck="false"></textarea>
          <div class="win-statusbar">
            <span id="cfgMsg">提示：将 debug_mode=false 改为 debug_mode=true 并保存</span>
            <span id="cfgCount"></span>
          </div>
        `;
        const area = body.querySelector("#cfgArea");
        const msg = body.querySelector("#cfgMsg");
        const cnt = body.querySelector("#cfgCount");
        area.value = state.configText;

        function updateCount() {
          const lines = area.value.split("\n").length;
          cnt.textContent = `${lines} 行 / ${area.value.length} 字符`;
        }
        updateCount();

        function doSave() {
          state.configText = area.value;
          dirty = false;
          entry.setTitle("📝 记事本 - C:\\System\\config.ini");
          if (/debug_mode\s*=\s*true/i.test(state.configText)) {
            state.debugEnabled = true;
            msg.style.color = "var(--ok)";
            msg.textContent = "✅ 已保存！debug_mode=true 已生效。";
            NS.audio.playSfx("ding");
            if (state.lockerKilled) NS.store.unlockAchievement("sysadmin");
          } else {
            state.debugEnabled = false;
            msg.style.color = "var(--warn)";
            msg.textContent = "已保存，但 debug_mode 仍未开启。";
            NS.audio.playSfx("click");
          }
          NS.store.save();
          NS.bus.emit("state:change");
        }

        entry.onSave = doSave;

        area.addEventListener("input", () => {
          dirty = true;
          entry.setTitle("📝 *记事本 - C:\\System\\config.ini");
          updateCount();
        });
        body.querySelector("#btnSaveCfg").addEventListener("click", doSave);
        body.querySelector("#btnQuickDebug").addEventListener("click", () => {
          if (/debug_mode\s*=\s*false/i.test(area.value)) {
            area.value = area.value.replace(/debug_mode\s*=\s*false/i, "debug_mode=true");
          } else if (/debug_mode\s*=\s*true/i.test(area.value)) {
            area.value = area.value.replace(/debug_mode\s*=\s*true/i, "debug_mode=false");
          } else {
            area.value += "\ndebug_mode=true\n";
          }
          doSave();
        });
      }
    });
  }

  // ===================== 6. 日期与时间属性（含模拟表盘 + Y2K 特效） =====================
  function drawAnalogClock(canvas, hour, minute) {
    const ctx = canvas.getContext("2d");
    const r = canvas.width / 2;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(r, r);

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(0, 0, r - 4, 0, Math.PI * 2);
    ctx.fill();

    // 刻度
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      ctx.strokeStyle = i % 3 === 0 ? "#0a246a" : "#64748b";
      ctx.lineWidth = i % 3 === 0 ? 2.5 : 1.2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (r - 14), Math.sin(a) * (r - 14));
      ctx.lineTo(Math.cos(a) * (r - 6), Math.sin(a) * (r - 6));
      ctx.stroke();
    }

    // 时针与分针
    const hAng = ((hour % 12) + minute / 60) * (Math.PI / 6) - Math.PI / 2;
    const mAng = minute * (Math.PI / 30) - Math.PI / 2;

    ctx.strokeStyle = "#111827";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(hAng) * (r - 30), Math.sin(hAng) * (r - 30));
    ctx.stroke();

    ctx.strokeStyle = "#0a246a";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(mAng) * (r - 18), Math.sin(mAng) * (r - 18));
    ctx.stroke();

    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function triggerY2KCelebration() {
    const state = NS.store.get();
    if (state.y2kTriggered) return;
    state.y2kTriggered = true;
    NS.store.save();
    NS.audio.playSfx("y2k");
    if (NS.extra) NS.extra.launchFireworks(4200);
    const flash = document.getElementById("y2kFlash");
    if (flash) {
      flash.classList.remove("hidden");
      setTimeout(() => flash.classList.add("hidden"), 2600);
    }
    NS.bus.emit("toast", {
      title: "🎆 跨越千禧年！",
      body: "系统时钟已进入 2000 年，现在可以去文件管理器打开 .secret_2000.txt 解除时间锁！"
    });
  }

  function openClockWindow() {
    const state = NS.store.get();
    NS.wm.createWindow({
      id: "clock",
      title: "🕒 日期与时间属性",
      width: 430,
      builder(body) {
        body.innerHTML = `
          <div class="clock-layout">
            <canvas class="analog-clock" id="analogClock" width="132" height="132"></canvas>
            <div style="flex:1;display:flex;flex-direction:column;gap:8px;">
              <div style="font-size:12px;color:var(--ink-muted);">调整系统日期与年份：</div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <label style="font-size:12px;">年 <input type="number" id="inpYear" value="${state.year}" min="1995" max="2099" style="width:68px;padding:3px;"></label>
                <label style="font-size:12px;">月 <input type="number" id="inpMonth" value="${state.month}" min="1" max="12" style="width:46px;padding:3px;"></label>
                <label style="font-size:12px;">日 <input type="number" id="inpDay" value="${state.day}" min="1" max="31" style="width:46px;padding:3px;"></label>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button class="win-btn" id="btnJump2000" type="button">⏩ 拨至 2000-01-01</button>
                <button class="win-btn" id="btnCountdown2000" type="button">⏱️ 10秒跨年倒计时</button>
                <button class="win-btn primary" id="btnApplyTime" type="button">应用时间</button>
              </div>
            </div>
          </div>
        `;
        const canvas = body.querySelector("#analogClock");
        drawAnalogClock(canvas, state.hour, state.minute);

        const apply = (y, m, d) => {
          const prevYear = state.year;
          state.year = Math.max(1995, Math.min(2099, Number(y) || 1999));
          state.month = Math.max(1, Math.min(12, Number(m) || 1));
          state.day = Math.max(1, Math.min(31, Number(d) || 1));
          state.second = 0;
          if (state.year >= 2000) {
            if (prevYear < 2000) {
              state.hour = 0;
              state.minute = 0;
            }
            if (state.renamedClue && !state.timeUnlocked) {
              state.timeUnlocked = true;
              NS.store.unlockAchievement("y2k_witness");
            }
            triggerY2KCelebration();
          } else {
            NS.audio.playSfx("click");
          }
          NS.store.save();
          NS.bus.emit("state:change");
          NS.wm.closeWindow("clock");
        };

        body.querySelector("#btnJump2000").addEventListener("click", () => apply(2000, 1, 1));
        body.querySelector("#btnCountdown2000").addEventListener("click", () => {
          NS.wm.closeWindow("clock");
          if (NS.extra) NS.extra.startY2KCountdown();
        });
        body.querySelector("#btnApplyTime").addEventListener("click", () => {
          apply(
            body.querySelector("#inpYear").value,
            body.querySelector("#inpMonth").value,
            body.querySelector("#inpDay").value
          );
        });
      }
    });
  }

  // ===================== 7. 任务管理器（含实时 CPU 曲线） =====================
  function openTaskManager() {
    let tab = "procs";
    let perfTimer = null;
    const cpuHistory = new Array(36).fill(12);

    NS.wm.createWindow({
      id: "taskmgr",
      title: "⚙️ 任务管理器",
      width: 450,
      height: 360,
      onClose() {
        if (perfTimer) {
          clearInterval(perfTimer);
          perfTimer = null;
        }
      },
      builder(body) {
        if (perfTimer) clearInterval(perfTimer);

        function render() {
          const state = NS.store.get();
          body.innerHTML = "";

          const tabs = document.createElement("div");
          tabs.className = "tab-bar";
          [
            { id: "procs", label: "进程" },
            { id: "perf", label: "性能监视" }
          ].forEach((t) => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "tab-btn" + (tab === t.id ? " active" : "");
            b.textContent = t.label;
            b.addEventListener("click", () => {
              tab = t.id;
              NS.audio.playSfx("click");
              render();
            });
            tabs.appendChild(b);
          });
          body.appendChild(tabs);

          if (tab === "procs") {
            const procs = [
              { pid: 4, name: "system_idle.exe", cpu: "2%", mem: "1.2 MB", killable: false },
              { pid: 108, name: "explorer99.exe", cpu: "5%", mem: "8.4 MB", killable: false },
              { pid: 244, name: "chrono_audio.drv", cpu: "1%", mem: "2.1 MB", killable: false }
            ];
            if (!state.lockerKilled) {
              procs.push({
                pid: 1999,
                name: "lock_guard.exe（正锁定《最终计划.locked》）",
                cpu: "89%",
                mem: "24.8 MB",
                killable: true
              });
            }

            procs.forEach((p) => {
              const row = document.createElement("div");
              row.className = "file-row";
              row.innerHTML = `
                <div class="file-meta">
                  <div class="file-name">${p.name}</div>
                  <div class="file-sub">PID ${p.pid} · CPU ${p.cpu} · 内存 ${p.mem}</div>
                </div>
              `;
              if (p.killable) {
                const b = document.createElement("button");
                b.type = "button";
                b.className = "win-btn danger";
                b.textContent = "结束进程";
                b.addEventListener("click", () => {
                  state.lockerKilled = true;
                  NS.store.save();
                  NS.audio.playSfx("ding");
                  if (state.debugEnabled) NS.store.unlockAchievement("sysadmin");
                  NS.bus.emit("toast", {
                    title: "⚙️ 守护进程已终止",
                    body: "lock_guard.exe (PID 1999) 已结束，CPU 占用恢复正常！"
                  });
                  NS.bus.emit("state:change");
                  render();
                });
                row.appendChild(b);
              }
              body.appendChild(row);
            });

            if (state.lockerKilled) {
              const ok = document.createElement("div");
              ok.className = "sunken-panel";
              ok.style.color = "var(--ok)";
              ok.textContent = "✅ lock_guard.exe 已终止，文件锁已释放！现在可以去终端执行 decode 2000。";
              body.appendChild(ok);
            }
          } else {
            const canvas = document.createElement("canvas");
            canvas.className = "perf-canvas";
            canvas.width = 400;
            canvas.height = 110;
            const label = document.createElement("div");
            label.id = "perfLabel";
            label.style.fontSize = "12px";
            body.append(canvas, label);
            drawPerf(canvas, label);
          }
        }

        function drawPerf(canvas, label) {
          if (!canvas || !canvas.isConnected) return;
          const state = NS.store.get();
          const base = state.lockerKilled ? 9 : 88;
          const val = Math.max(3, Math.min(99, base + Math.round((Math.random() - 0.5) * 10)));
          cpuHistory.push(val);
          cpuHistory.shift();

          const ctx = canvas.getContext("2d");
          const w = canvas.width, h = canvas.height;
          ctx.fillStyle = "#041109";
          ctx.fillRect(0, 0, w, h);

          // 网格
          ctx.strokeStyle = "#113621";
          ctx.lineWidth = 1;
          for (let x = 0; x < w; x += 25) {
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
          }
          for (let y = 0; y < h; y += 22) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
          }

          // 折线
          ctx.strokeStyle = state.lockerKilled ? "#4ade80" : "#ef4444";
          ctx.lineWidth = 2;
          ctx.beginPath();
          cpuHistory.forEach((v, i) => {
            const px = (i / (cpuHistory.length - 1)) * w;
            const py = h - (v / 100) * (h - 10) - 5;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          ctx.stroke();

          if (label) {
            label.textContent = `CPU 使用率：${val}% | 可用内存：${state.lockerKilled ? "52.3 / 64 MB" : "27.5 / 64 MB"}`;
          }
        }

        render();
        perfTimer = setInterval(() => {
          const c = body.querySelector(".perf-canvas");
          const l = body.querySelector("#perfLabel");
          if (c) drawPerf(c, l);
        }, 650);
      }
    });
  }

  // ===================== 8. 命令行终端 ChronoTerm =====================
  function openTerminal() {
    const COMMANDS = ["help", "ls", "ls -a", "cat", "ps", "kill lock_guard.exe", "date", "status", "whoami", "matrix", "clear", "decode 2000", "dial", "bbs", "icq", "unzip", "hex secret", "paint", "countdown", "neofetch"];

    NS.wm.createWindow({
      id: "terminal",
      title: "💻 ChronoTerm — C:\\>",
      width: 540,
      height: 390,
      builder(body) {
        body.innerHTML = `
          <div class="term-box" id="termOut">ChronoOS 99 Terminal [Version 3.00-Y2K]
输入 help 查看指令，支持 ↑↓ 历史记录与 Tab 自动补全。
</div>
          <div class="term-input-row">
            <span class="term-prompt">C:\\&gt;</span>
            <input type="text" id="termIn" autocomplete="off" placeholder="输入 help、status、hex secret 或 decode 2000" />
            <button class="win-btn" id="termRun" type="button">执行</button>
          </div>
        `;
        const out = body.querySelector("#termOut");
        const inp = body.querySelector("#termIn");
        let histPos = termHistory.length;

        const append = (txt) => {
          out.textContent += txt;
          out.scrollTop = out.scrollHeight;
        };

        const run = () => {
          const cmd = inp.value.trim();
          if (!cmd) return;
          const state = NS.store.get();
          termHistory.push(cmd);
          histPos = termHistory.length;
          inp.value = "";
          state.termCmdCount = (state.termCmdCount || 0) + 1;
          if (state.termCmdCount >= 5) NS.store.unlockAchievement("terminal_pro");
          NS.store.save();

          append(`\nC:\\> ${cmd}\n`);
          const low = cmd.toLowerCase();

          if (low === "help") {
            append(
              "常用命令：\n" +
              "  ls / ls -a          列出目录文件（-a 显示隐藏文件）\n" +
              "  cat <文件名>         阅读文本或配置文件（如 boot.log / config.ini）\n" +
              "  hex secret          以十六进制逆向检视 .secret_2000 档案\n" +
              "  ps / kill <进程>     查看或终止运行中进程（如 kill lock_guard.exe）\n" +
              "  date / status       查看当前系统日期与全部三章进度\n" +
              "  decode <密钥>        执行最终解密（或隐藏彩蛋指令）\n" +
              "  dial / bbs / icq / unzip / paint / countdown / neofetch / clear\n"
            );
          } else if (low === "clear" || low === "cls") {
            out.textContent = "ChronoOS 99 Terminal [Version 3.00-Y2K]\n";
          } else if (low === "whoami") {
            append("ChronoOS\\LinYuan (Guest Time-Traveler)\n");
          } else if (low === "neofetch") {
            append(
              "  ╔══════════════╗  OS: ChronoOS 99 Build 1999.12.31\n" +
              "  ║ CHRONO OS 99 ║  CPU: Pentium III 500MHz\n" +
              "  ║  [  Y2K  ]   ║  MEM: 64MB SDRAM | MODEM: 56K V.90\n" +
              `  ╚══════════════╝  NET: ${state.dialConnected ? "ONLINE (16300)" : "OFFLINE"} | ACH: ${state.achievements.length}/${NS.store.ACHIEVEMENTS.length}\n`
            );
          } else if (low === "dial") {
            append("[启动] 正在打开 56K 拨号网络…\n");
            if (NS.extra) NS.extra.openDialer();
          } else if (low === "bbs") {
            append("[启动] 正在连接星火 BBS 社区…\n");
            if (NS.extra) NS.extra.openBBS();
          } else if (low === "icq" || low === "oicq") {
            append("[启动] 正在打开 ChronoICQ 99 复古即时通讯…\n");
            if (NS.extra) NS.extra.openICQ();
          } else if (low === "unzip" || low.startsWith("unzip ")) {
            append("[WinZip] 正在打开 2000_capsule.zip 解压器…\n");
            if (NS.extra) NS.extra.openZipUnpacker("2000_capsule.zip");
          } else if (low === "paint") {
            append("[启动] 正在打开 ChronoPaint 99 画图板…\n");
            if (NS.extra) NS.extra.openPaint();
          } else if (low === "countdown") {
            append("[启动] 正在进入 10 秒千禧年跨年倒计时…\n");
            if (NS.extra) NS.extra.startY2KCountdown();
          } else if (low === "hex" || low.startsWith("hex ")) {
            append("[Hex] 正在打开 .secret_2000 十六进制查看器…\n");
            if (NS.extra) NS.extra.openHexViewer(state.renamedClue ? ".secret_2000.txt" : ".secret_2000.dat");
          } else if (low === "date") {
            append(`当前系统日期：${state.year}-${String(state.month).padStart(2, "0")}-${String(state.day).padStart(2, "0")} ${String(state.hour).padStart(2, "0")}:${String(state.minute).padStart(2, "0")}\n`);
          } else if (low === "ls" || low === "dir" || low === "ls -a") {
            const showAll = low.includes("-a") || state.showHidden;
            let list = "config.ini  boot.log  最终计划.locked";
            if (state.memoRestored) list += "  维修备忘录.txt";
            if (showAll) list += state.renamedClue ? "  .secret_2000.txt" : "  .secret_2000.dat";
            if (state.secretDecoded) list += "  致2026年的彩蛋信.txt";
            if (state.capsuleUnlocked) list += "  致新世纪的回信.txt";
            append(list + "\n");
          } else if (low.startsWith("cat ") || low.startsWith("type ")) {
            const target = cmd.slice(cmd.indexOf(" ") + 1).trim().toLowerCase();
            if (target.includes("config")) {
              append(state.configText + "\n");
            } else if (target.includes("boot")) {
              append("[1999-12-31 23:55:02] Started lock_guard.exe (PID 1999)\n[1999-12-31 23:55:03] Tip: 终端还藏着彩蛋指令 `decode 1999-lin`，拨号接入号为 16300。\n");
            } else if (target.includes("secret")) {
              if (!state.renamedClue) append("[错误] .secret_2000.dat 为二进制封装，请先在文件管理器改后缀为 .txt，或输入 `hex secret` 查看字节。\n");
              else if (state.year < 2000) append("[错误] 千禧年时间锁拦截：系统年份早于 2000。\n");
              else {
                state.timeUnlocked = true;
                NS.store.save();
                NS.store.unlockAchievement("y2k_witness");
                NS.bus.emit("state:change");
                append("[已解封] 密钥藏在天台照片的霓虹灯牌(2000)，开启 debug_mode=true 并结束 lock_guard.exe 后执行 decode 2000。\n");
              }
            } else {
              append(`cat: 未找到文件 '${target}'\n`);
            }
          } else if (low === "ps") {
            append("PID   NAME                CPU\n");
            append("4     system_idle.exe     2%\n");
            append("108   explorer99.exe      5%\n");
            if (!state.lockerKilled) append("1999  lock_guard.exe      89%  [LOCKING 最终计划.locked]\n");
            else append("(lock_guard.exe 已终止)\n");
          } else if (low.startsWith("kill ")) {
            const arg = low.slice(5).trim();
            if (arg.includes("lock_guard") || arg === "1999") {
              if (state.lockerKilled) {
                append("进程 lock_guard.exe 已经终止。\n");
              } else {
                state.lockerKilled = true;
                NS.store.save();
                NS.audio.playSfx("ding");
                if (state.debugEnabled) NS.store.unlockAchievement("sysadmin");
                NS.bus.emit("state:change");
                append("[OK] 已发送 SIGKILL -> lock_guard.exe (PID 1999)，文件锁已释放！\n");
              }
            } else {
              append(`[拒绝] 无法终止系统关键进程或未知 PID：${arg}\n`);
            }
          } else if (low === "status") {
            append(
              `年份: ${state.year} (${state.year >= 2000 ? "OK" : "需>=2000"})\n` +
              `debug_mode: ${state.debugEnabled ? "true (OK)" : "false"}\n` +
              `lock_guard.exe: ${state.lockerKilled ? "已终止 (OK)" : "运行中 (阻断)"}\n` +
              `56K 拨号网络: ${state.dialConnected ? "已连接 (16300)" : "离线"}\n` +
              `一章: ${NS.store.countSteps()}/${NS.store.STEPS.length} | 二章: ${NS.store.countCh2Steps()}/${NS.store.CH2_STEPS.length} | 三章: ${NS.store.countCh3Steps()}/${NS.store.CH3_STEPS.length}\n`
            );
          } else if (low === "matrix") {
            append("01000011 01101000 01110010 01101111 01101110 01101111 00111001 00111001\nWake up, Lin... The year 2000 has you.\n");
          } else if (low === "decode 1999-lin" || low === "unlock memory") {
            state.secretDecoded = true;
            NS.store.save();
            NS.store.unlockAchievement("time_traveler");
            NS.bus.emit("state:change");
            append("[隐藏通道开启] 正在解密《致2026年的彩蛋信.txt》…\n");
            openBonusLetter();
          } else if (low === "decode 2000" || low === "decode" || low === "decrypt 2000") {
            if (low === "decode") {
              append("[提示] 请提供 4 位密钥：decode <密钥>（线索在邮件与像素相册里）。\n");
            } else if (state.year < 2000) {
              NS.audio.playSfx("error");
              NS.wm.shakeWindow("terminal");
              append("[错误] 系统年份早于 2000 年，时间校验未通过。\n");
            } else if (!state.debugEnabled) {
              NS.audio.playSfx("error");
              NS.wm.shakeWindow("terminal");
              append("[错误] 权限不足：请先在 C:\\System\\config.ini 中设置 debug_mode=true。\n");
            } else if (!state.lockerKilled) {
              NS.audio.playSfx("error");
              NS.wm.shakeWindow("terminal");
              append("[错误] 最终计划.locked 正被 lock_guard.exe 占用，请先执行 kill lock_guard.exe 或在任务管理器结束它。\n");
            } else {
              const firstClear = !state.decoded;
              state.decoded = true;
              state.clueFound = true;
              state.timeUnlocked = true;
              if (!state.completedAt) state.completedAt = Date.now();
              NS.store.save();
              NS.store.unlockAchievement("final_plan");
              if (firstClear) NS.store.recordRun("第一章通关");
              NS.store.checkGrandMaster();
              if (NS.extra) NS.extra.launchFireworks(3200);
              NS.bus.emit("state:change");
              append("[成功] 校验全部通过！《最终计划.locked》已解密为《最终计划.txt》…\n");
              openFinalSecret();
            }
          } else {
            append(`未知命令：${cmd}（输入 help 查看可用命令）\n`);
          }
        };

        body.querySelector("#termRun").addEventListener("click", run);
        inp.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            run();
          } else if (e.key === "Tab") {
            e.preventDefault();
            const val = inp.value.toLowerCase();
            const hit = COMMANDS.find((c) => c.startsWith(val));
            if (hit) inp.value = hit;
          } else if (e.key === "ArrowUp" && histPos > 0) {
            e.preventDefault();
            histPos--;
            inp.value = termHistory[histPos] || "";
          } else if (e.key === "ArrowDown") {
            e.preventDefault();
            histPos = Math.min(termHistory.length, histPos + 1);
            inp.value = termHistory[histPos] || "";
          } else if (e.key.length === 1) {
            NS.audio.playSfx("key");
          }
        });
        inp.focus();
      }
    });
  }

  // ===================== 9. ChronoAmp 复古播放器 =====================
  function openPlayer() {
    let rafId = null;

    NS.wm.createWindow({
      id: "player",
      title: "🎵 ChronoAmp 99",
      width: 390,
      onClose() {
        if (rafId) cancelAnimationFrame(rafId);
      },
      builder(body) {
        if (rafId) cancelAnimationFrame(rafId);
        const tracks = NS.audio.getTracks();

        body.innerHTML = `
          <div class="amp-shell">
            <div class="amp-screen">
              <div class="amp-track-title" id="ampTitle"></div>
              <canvas class="amp-vis" id="ampVis" width="340" height="54"></canvas>
            </div>
            <div class="amp-controls">
              <button class="win-btn" id="ampPrev" type="button">⏮</button>
              <button class="win-btn primary" id="ampPlay" type="button">▶ 播放</button>
              <button class="win-btn" id="ampNext" type="button">⏭</button>
              <label style="font-size:11px;margin-left:auto;display:flex;align-items:center;gap:4px;">
                音量 <input type="range" id="ampVol" min="0" max="1" step="0.05" value="${NS.audio.getMusicVolume()}" style="width:76px;">
              </label>
            </div>
            <div class="amp-playlist" id="ampList"></div>
          </div>
        `;

        const titleEl = body.querySelector("#ampTitle");
        const playBtn = body.querySelector("#ampPlay");
        const listEl = body.querySelector("#ampList");
        const visCanvas = body.querySelector("#ampVis");
        const ctx = visCanvas.getContext("2d");

        function syncUI() {
          const idx = NS.audio.getTrackIndex();
          const playing = NS.audio.isMusicPlaying();
          titleEl.textContent = (playing ? "▶ " : "⏸ ") + tracks[idx].title;
          playBtn.textContent = playing ? "⏸ 暂停" : "▶ 播放";
          listEl.innerHTML = "";
          tracks.forEach((t, i) => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "amp-track-btn" + (i === idx ? " active" : "");
            b.textContent = t.title;
            b.addEventListener("click", () => {
              NS.audio.playMusic(i);
              syncUI();
            });
            listEl.appendChild(b);
          });
        }

        body.querySelector("#ampPlay").addEventListener("click", () => {
          NS.audio.toggleMusic();
          syncUI();
        });
        body.querySelector("#ampPrev").addEventListener("click", () => {
          NS.audio.playMusic(NS.audio.getTrackIndex() - 1);
          syncUI();
        });
        body.querySelector("#ampNext").addEventListener("click", () => {
          NS.audio.playMusic(NS.audio.getTrackIndex() + 1);
          syncUI();
        });
        body.querySelector("#ampVol").addEventListener("input", (e) => {
          NS.audio.setMusicVolume(e.target.value);
        });

        function drawVis() {
          if (!visCanvas.isConnected) return;
          const levels = NS.audio.getVisLevels();
          const w = visCanvas.width, h = visCanvas.height;
          ctx.fillStyle = "#040a07";
          ctx.fillRect(0, 0, w, h);
          const barW = Math.floor(w / levels.length) - 3;
          levels.forEach((lv, i) => {
            const bh = Math.max(3, Math.round(lv * (h - 6)));
            const grad = ctx.createLinearGradient(0, h - bh, 0, h);
            grad.addColorStop(0, "#facc15");
            grad.addColorStop(0.45, "#4ade80");
            grad.addColorStop(1, "#15803d");
            ctx.fillStyle = grad;
            ctx.fillRect(i * (barW + 3) + 2, h - bh, barW, bh);
          });
          rafId = requestAnimationFrame(drawVis);
        }

        syncUI();
        drawVis();
      }
    });
  }

  // ===================== 10. 扫雷 99 =====================
  function openMinesweeper() {
    const ROWS = 9, COLS = 9, MINES = 10;
    let board = [];
    let over = false;
    let won = false;
    let flags = 0;

    function resetBoard() {
      over = false;
      won = false;
      flags = 0;
      board = Array.from({ length: ROWS * COLS }, () => ({
        mine: false, revealed: false, flagged: false, count: 0
      }));
      let placed = 0;
      while (placed < MINES) {
        const idx = Math.floor(Math.random() * board.length);
        if (!board[idx].mine) {
          board[idx].mine = true;
          placed++;
        }
      }
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          let n = 0;
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nr = r + dr, nc = c + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && board[nr * COLS + nc].mine) n++;
            }
          }
          board[r * COLS + c].count = n;
        }
      }
    }

    resetBoard();

    NS.wm.createWindow({
      id: "minesweeper",
      title: "💣 扫雷 99",
      width: 310,
      builder(body) {
        function reveal(idx) {
          const cell = board[idx];
          if (over || cell.revealed || cell.flagged) return;
          cell.revealed = true;
          if (cell.mine) {
            over = true;
            NS.audio.playSfx("error");
            board.forEach((b) => { if (b.mine) b.revealed = true; });
            return;
          }
          NS.audio.playSfx("click");
          if (cell.count === 0) {
            const r = Math.floor(idx / COLS), c = idx % COLS;
            for (let dr = -1; dr <= 1; dr++) {
              for (let dc = -1; dc <= 1; dc++) {
                const nr = r + dr, nc = c + dc;
                if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) reveal(nr * COLS + nc);
              }
            }
          }
          const safeLeft = board.filter((b) => !b.mine && !b.revealed).length;
          if (safeLeft === 0) {
            over = true;
            won = true;
            NS.store.unlockAchievement("minesweeper_win");
          }
        }

        function render() {
          body.innerHTML = "";
          const hud = document.createElement("div");
          hud.className = "mine-hud";
          hud.innerHTML = `
            <span class="mine-led">${String(Math.max(0, MINES - flags)).padStart(3, "0")}</span>
            <button class="win-btn" id="mineReset" type="button">${won ? "😎" : over ? "😵" : "🙂"}</button>
            <span class="mine-led">${won ? "WIN" : over ? "END" : "99"}</span>
          `;
          hud.querySelector("#mineReset").addEventListener("click", () => {
            resetBoard();
            render();
          });
          body.appendChild(hud);

          const grid = document.createElement("div");
          grid.className = "mine-grid";
          board.forEach((cell, idx) => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "mine-cell" + (cell.revealed ? " revealed" : "") + (cell.revealed && cell.mine ? " boom" : "");
            if (cell.revealed) {
              if (cell.mine) b.textContent = "💣";
              else if (cell.count > 0) {
                b.textContent = String(cell.count);
                b.classList.add("mine-c" + Math.min(5, cell.count));
              }
            } else if (cell.flagged) {
              b.textContent = "🚩";
            }
            b.addEventListener("click", () => { reveal(idx); render(); });
            b.addEventListener("contextmenu", (e) => {
              e.preventDefault();
              if (over || cell.revealed) return;
              cell.flagged = !cell.flagged;
              flags += cell.flagged ? 1 : -1;
              NS.audio.playSfx("click");
              render();
            });
            grid.appendChild(b);
          });
          body.appendChild(grid);

          const tip = document.createElement("div");
          tip.style.cssText = "font-size:11px;color:var(--ink-muted);text-align:center;";
          tip.textContent = "左键翻开，右键插旗标雷";
          body.appendChild(tip);
        }
        render();
      }
    });
  }

  // ===================== 11. 控制面板 / 显示属性 =====================
  function openControlPanel() {
    const state = NS.store.get();
    NS.wm.createWindow({
      id: "control",
      title: "🎨 控制面板 — 显示与声音",
      width: 430,
      builder(body) {
        function render() {
          body.innerHTML = `
            <div class="sunken-panel" style="display:flex;flex-direction:column;gap:10px;">
              <div>
                <div style="font-weight:700;margin-bottom:5px;">桌面壁纸</div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;" id="wpBtns"></div>
              </div>
              <div>
                <div style="font-weight:700;margin-bottom:5px;">窗口主题配色</div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;" id="themeBtns"></div>
              </div>
              <label style="display:flex;align-items:center;gap:6px;cursor:pointer;">
                <input type="checkbox" id="chkCrt" ${state.crt ? "checked" : ""}/>
                开启复古 CRT 显示器扫描线与暗角
              </label>
              <label style="display:flex;align-items:center;gap:8px;font-size:12px;">
                系统音效音量
                <input type="range" id="rngVol" min="0" max="1" step="0.05" value="${NS.audio.getVolume()}">
              </label>
              <div style="display:flex;gap:8px;flex-wrap:wrap;padding-top:4px;border-top:1px solid #cbd5e1;">
                <button class="win-btn" id="btnLaunchSaver" type="button">✨ 启动 3D 星空屏保</button>
              </div>
            </div>
          `;

          const wpBtns = body.querySelector("#wpBtns");
          [
            { id: "teal", label: "🌊 青绿记忆" },
            { id: "starry", label: "🌌 千禧星空" },
            { id: "sunset", label: "🌆 九九晚霞" }
          ].forEach((w) => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "win-btn" + (state.wallpaper === w.id ? " primary" : "");
            b.textContent = w.label;
            b.addEventListener("click", () => {
              state.wallpaper = w.id;
              NS.store.applyVisualSettings();
              NS.store.save();
              NS.store.unlockAchievement("retro_style");
              NS.bus.emit("wallpaper:change");
              render();
            });
            wpBtns.appendChild(b);
          });

          const themeBtns = body.querySelector("#themeBtns");
          [
            { id: "classic", label: "💙 经典 99 蓝" },
            { id: "midnight", label: "🌲 墨绿工作站" },
            { id: "amber", label: "🟧 琥珀终端" }
          ].forEach((t) => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "win-btn" + (state.theme === t.id ? " primary" : "");
            b.textContent = t.label;
            b.addEventListener("click", () => {
              state.theme = t.id;
              NS.store.applyVisualSettings();
              NS.store.save();
              NS.store.unlockAchievement("retro_style");
              render();
            });
            themeBtns.appendChild(b);
          });

          body.querySelector("#chkCrt").addEventListener("change", (e) => {
            state.crt = e.target.checked;
            NS.store.applyVisualSettings();
            NS.store.save();
            NS.store.unlockAchievement("retro_style");
          });
          body.querySelector("#rngVol").addEventListener("input", (e) => {
            NS.audio.setVolume(e.target.value);
          });
          body.querySelector("#btnLaunchSaver").addEventListener("click", () => {
            if (NS.extra) NS.extra.startScreensaver();
          });
        }
        render();
      }
    });
  }

  // ===================== 12. 成就与调查进度 =====================
  function openAchievements(initialTab) {
    let activeTab = initialTab || "progress";

    NS.wm.createWindow({
      id: "achievements",
      title: "🏆 成就、速通榜与存档管理",
      width: 560,
      height: 460,
      builder(body) {
        function render() {
          const state = NS.store.get();
          body.innerHTML = "";

          const tabs = document.createElement("div");
          tabs.className = "tab-bar";
          [
            { id: "progress", label: "🏆 进度与成就" },
            { id: "leaderboard", label: "⏱️ 速通排行榜" },
            { id: "saves", label: "💾 存档导出/导入" }
          ].forEach((t) => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "tab-btn" + (activeTab === t.id ? " active" : "");
            b.textContent = t.label;
            b.addEventListener("click", () => {
              activeTab = t.id;
              NS.audio.playSfx("click");
              render();
            });
            tabs.appendChild(b);
          });
          body.appendChild(tabs);

          if (activeTab === "progress") {
            const summary = document.createElement("div");
            summary.className = "sunken-panel";
            summary.innerHTML = `<strong>总进度：</strong>${NS.store.countTotalSteps()}/${NS.store.getTotalStepCount()} &nbsp;|&nbsp; <strong>成就：</strong>${state.achievements.length}/${NS.store.ACHIEVEMENTS.length} &nbsp;|&nbsp; <strong>耗时：</strong>${NS.store.getElapsedString()}`;
            body.appendChild(summary);

            const addSection = (title, steps) => {
              const h = document.createElement("div");
              h.style.cssText = "font-weight:700;margin-top:4px;";
              h.textContent = title;
              body.appendChild(h);
              steps.forEach((s) => {
                const done = !!state[s.key];
                const item = document.createElement("div");
                item.className = "checklist-item" + (done ? " done" : "");
                item.innerHTML = `<span>${done ? "✅" : "⬜"}</span><span>${s.label}</span>`;
                body.appendChild(item);
              });
            };

            addSection("📋 第一章：7 层系统锁", NS.store.STEPS);
            addSection("🌐 第二章：千禧连线（3 步）", NS.store.CH2_STEPS);
            addSection("💬 第三章：跨世纪讯号（3 步）", NS.store.CH3_STEPS);

            const achTitle = document.createElement("div");
            achTitle.style.cssText = "font-weight:700;margin-top:6px;";
            achTitle.textContent = `🏅 徽章收藏 (${state.achievements.length} / ${NS.store.ACHIEVEMENTS.length})`;
            body.appendChild(achTitle);

            const grid = document.createElement("div");
            grid.className = "ach-grid";
            NS.store.ACHIEVEMENTS.forEach((a) => {
              const unlocked = state.achievements.includes(a.id);
              const card = document.createElement("div");
              card.className = "ach-card" + (unlocked ? " unlocked" : "");
              card.innerHTML = `
                <div class="ach-icon">${unlocked ? a.icon : "❔"}</div>
                <div>
                  <div class="ach-name">${a.name}</div>
                  <div class="ach-desc">${unlocked ? a.desc : "尚未解锁"}</div>
                </div>
              `;
              grid.appendChild(card);
            });
            body.appendChild(grid);
          } else if (activeTab === "leaderboard") {
            const records = NS.store.getRecords();
            const wrap = document.createElement("div");
            wrap.className = "sunken-panel";
            wrap.style.cssText = "display:flex;flex-direction:column;gap:8px;flex:1;overflow-y:auto;";
            if (records.length === 0) {
              wrap.innerHTML = `<div style="color:var(--ink-muted);text-align:center;padding:24px 8px;">暂无速通记录。<br>完成第一章（decode 2000）或全三章通关后将自动登记用时！</div>`;
            } else {
              const tbl = document.createElement("table");
              tbl.className = "lb-table";
              tbl.innerHTML = `<thead><tr><th>#</th><th>通关类别</th><th>耗时</th><th>成就</th><th>记录时间</th></tr></thead><tbody></tbody>`;
              const tb = tbl.querySelector("tbody");
              records.forEach((r, idx) => {
                const tr = document.createElement("tr");
                tr.innerHTML = `<td>${idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : idx + 1}</td><td>${r.category}</td><td><strong>${r.elapsedText}</strong></td><td>${r.achievements}/${NS.store.ACHIEVEMENTS.length}</td><td>${r.date}</td>`;
                tb.appendChild(tr);
              });
              wrap.appendChild(tbl);
            }
            body.appendChild(wrap);

            const bar = document.createElement("div");
            bar.className = "win-statusbar";
            bar.innerHTML = `<span>榜单独立存储，重置系统档案不会清空记录</span>`;
            if (records.length > 0) {
              const clr = document.createElement("button");
              clr.type = "button";
              clr.className = "win-btn danger";
              clr.textContent = "清空榜单";
              clr.addEventListener("click", () => {
                NS.store.clearRecords();
                NS.audio.playSfx("click");
                render();
              });
              bar.appendChild(clr);
            }
            body.appendChild(bar);
          } else {
            const box = document.createElement("div");
            box.className = "save-box";
            box.innerHTML = `
              <div style="font-weight:700;">📤 导出当前存档</div>
              <div style="font-size:12px;color:var(--ink-muted);">可复制 Base64 存档码，或直接下载 <code>.json</code> 文件留存备份。</div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button class="win-btn primary" id="btnGenSave" type="button">📋 生成并复制存档码</button>
                <button class="win-btn" id="btnDlSave" type="button">⬇️ 下载 .json 存档</button>
              </div>
              <textarea class="notepad-area" id="saveCodeArea" style="min-height:95px;" placeholder="生成的存档码会显示在这里，也可粘贴他人的存档码或 JSON 后点击导入..."></textarea>
              <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                <button class="win-btn primary" id="btnImportSave" type="button">📥 从文本框导入存档</button>
                <label class="win-btn" style="cursor:pointer;">📂 选择 .json 文件导入<input type="file" id="fileImportSave" accept=".json,.txt" style="display:none;"></label>
              </div>
              <div id="saveMsg" style="font-size:12px;"></div>
            `;
            const area = box.querySelector("#saveCodeArea");
            const msg = box.querySelector("#saveMsg");

            box.querySelector("#btnGenSave").addEventListener("click", () => {
              const code = NS.store.exportSaveCode();
              area.value = code;
              area.select();
              if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(code).catch(() => {}); }
              NS.store.unlockAchievement("save_archivist");
              msg.style.color = "var(--ok)";
              msg.textContent = "✅ 存档码已生成并尝试复制到剪贴板！";
            });

            box.querySelector("#btnDlSave").addEventListener("click", () => {
              const payload = JSON.stringify({ v: 3, state: NS.store.get() }, null, 2);
              const blob = new Blob([payload], { type: "application/json" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = "chrono_os_99_save.json";
              a.click();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
              NS.store.unlockAchievement("save_archivist");
              msg.style.color = "var(--ok)";
              msg.textContent = "✅ 已导出 chrono_os_99_save.json！";
            });

            const doImport = (txt) => {
              const res = NS.store.importSaveCode(txt);
              if (res.ok) {
                NS.audio.playSfx("ding");
                msg.style.color = "var(--ok)";
                msg.textContent = "✅ 存档导入成功！所有进度、画作与设置已恢复。";
                NS.wm.showToast("💾 存档已恢复", "ChronoOS 99 进度已从备份还原！");
              } else {
                NS.audio.playSfx("error");
                NS.wm.shakeWindow("achievements");
                msg.style.color = "var(--danger)";
                msg.textContent = "⛔ 导入失败：" + res.error;
              }
            };

            box.querySelector("#btnImportSave").addEventListener("click", () => doImport(area.value));
            box.querySelector("#fileImportSave").addEventListener("change", (e) => {
              const f = e.target.files && e.target.files[0];
              if (!f) return;
              const reader = new FileReader();
              reader.onload = () => {
                area.value = String(reader.result || "");
                doImport(area.value);
              };
              reader.readAsText(f);
            });
            body.appendChild(box);
          }
        }
        render();
      }
    });
  }

  // ===================== 13. 智能渐进式提示（3 级提示不剧透） =====================
  function openHintAssistant() {
    const state = NS.store.get();
    let stepKey = "done";
    let hints = ["👑 恭喜！你已经完成了全部三章共 13 项调查任务！还可以去终端探索 `decode 1999-lin` 彩蛋、打一局扫雷 99，或在成就窗导出你的通关存档。"];

    if (!state.memoRestored) {
      stepKey = "step1";
      hints = [
        "【轻提示】林远好像不小心删掉了一份重要文档，去桌面角落找找？",
        "【明确方向】打开桌面上的「回收站」，里面躺着被删除的《维修备忘录.txt》。",
        "【直接步骤】打开「回收站」→ 点击「还原」恢复《维修备忘录.txt》，再去文件管理器阅读它。"
      ];
    } else if (!state.renamedClue) {
      stepKey = "step2";
      hints = [
        "【轻提示】《维修备忘录.txt》提到一个被藏起来的文件，默认看不到哦。",
        "【明确方向】打开「文件管理器」，勾选右上角的“显示隐藏文件”。",
        "【直接步骤】勾选“显示隐藏文件”后，找到 .secret_2000.dat，点击「重命名为 .txt」。"
      ];
    } else if (!state.timeUnlocked) {
      stepKey = "step3";
      hints = [
        "【轻提示】.secret_2000.txt 似乎对当前年份（1999）不太满意。",
        "【明确方向】点击右下角任务栏的时钟，把系统年份拨到 2000 年或以后。",
        "【直接步骤】点击右下角时钟 → 点「拨至 2000-01-01」（或体验 10 秒倒计时）→ 回文件管理器打开 .secret_2000.txt。"
      ];
    } else if (!state.clueFound) {
      stepKey = "step4";
      hints = [
        "【轻提示】最终解密需要一个 4 位数字密钥，翻翻朋友发来的消息或照片吧。",
        "【明确方向】打开「ChronoMail 邮件」或「像素相册」，留意天台霓虹灯牌。",
        "【直接步骤】阅读陈默/IT运维部的邮件，或打开「像素相册」查看《1999跨年天台.bmp》，密钥是 2000。"
      ];
    } else if (!state.debugEnabled) {
      stepKey = "step5";
      hints = [
        "【轻提示】直接去终端解密会报权限不足，需要先改系统配置文件。",
        "【明确方向】在「文件管理器」里用记事本打开 config.ini，寻找 debug_mode。",
        "【直接步骤】把 debug_mode=false 改为 debug_mode=true，然后点击「保存」或按 Ctrl+S。"
      ];
    } else if (!state.lockerKilled) {
      stepKey = "step6";
      hints = [
        "【轻提示】电脑风扇狂转，有个占满 CPU 的进程死死锁住了最终计划。",
        "【明确方向】打开「任务管理器」（或终端输入 ps），找到占用 89% CPU 的守护进程。",
        "【直接步骤】在任务管理器点击结束 lock_guard.exe，或在终端输入 kill lock_guard.exe。"
      ];
    } else if (!state.decoded) {
      stepKey = "step7";
      hints = [
        "【轻提示】所有前置锁都已解除，最后一步在黑底绿字的命令行里完成。",
        "【明确方向】打开「命令行终端」，使用 decode 加上你找到的 4 位千禧密钥。",
        "【直接步骤】在命令行终端输入：decode 2000 并按下回车！"
      ];
    } else if (!state.dialConnected) {
      stepKey = "ch2_1";
      hints = [
        "【第二章 · 轻提示】单机主线已通关！想连上 1999 年的星火 BBS，得先用桌面的 56K 调制解调器拨号上网。",
        "【第二章 · 明确方向】打开「拨号上网 56K」，输入接入号（线索在 boot.log 里）。",
        "【第二章 · 直接步骤】打开「拨号上网 56K」，输入 16300 并点击「拨号连接」。"
      ];
    } else if (!state.hexInspected) {
      stepKey = "ch2_2";
      hints = [
        "【第二章 · 轻提示】星火 BBS 的「私密归档区」需要 6 位口令，林远在极客互助区说他藏在了隐藏文件的十六进制字节里。",
        "【第二章 · 明确方向】在文件管理器显示隐藏文件后，对 .secret_2000 点击「Hex 检视」，或在终端输入 hex secret。",
        "【第二章 · 直接步骤】打开「Hex 十六进制查看器」，在 0x0030 偏移处可以看到暗码 STAR99。"
      ];
    } else if (!state.bbsVaultUnlocked) {
      stepKey = "ch2_3";
      hints = [
        "【第二章 · 轻提示】已经拿到 6 位暗码了，回到星火 BBS 的私密归档区试试吧！",
        "【第二章 · 明确方向】打开「星火 BBS」→ 切换到「🔐 私密归档区」标签页。",
        "【第二章 · 直接步骤】在星火 BBS 私密归档区输入口令 STAR99 并点击「解锁归档」！"
      ];
    } else if (!state.icqChatted) {
      stepKey = "ch3_1";
      hints = [
        "【第三章 · 轻提示】ChronoMail 收件箱里还有一封带加密附件的邮件，密码算法藏在老式即时通讯软件里。",
        "【第三章 · 明确方向】打开桌面上的「ChronoICQ 99」，找在线的陈默或星火站长 Bot 聊两句。",
        "【第三章 · 直接步骤】在「ChronoICQ 99」点选「星火站长 Bot」，发送 `checksum` 即可获得密码算法（1999 + 2000 = 3999）。"
      ];
    } else if (!state.mailAttachmentOpened) {
      stepKey = "ch3_2";
      hints = [
        "【第三章 · 轻提示】校验算法已经拿到，去邮箱翻翻那封带加密压缩包附件的邮件吧！",
        "【第三章 · 明确方向】打开「ChronoMail 邮件」，选中《【加密附件】2000_capsule.zip》。",
        "【第三章 · 直接步骤】在邮件正文下方点击「📦 2000_capsule.zip」卡片启动 WinZip 99 解压器。"
      ];
    } else if (!state.capsuleUnlocked) {
      stepKey = "ch3_3";
      hints = [
        "【第三章 · 轻提示】WinZip 99 正在等待 4 位数字校验密码（旧世纪末年 + 新世纪元年）。",
        "【第三章 · 明确方向】把 1999 和 2000 相加，得到 4 位数字密码。",
        "【直接步骤】在 WinZip 99 中输入 3999 并点击「解锁解压」，阅读终章《致新世纪的回信.txt》！"
      ];
    }

    let lv = state.hintLevel[stepKey] || 0;

    NS.wm.createWindow({
      id: "hint",
      title: "💡 智能提示便签",
      width: 430,
      builder(body) {
        function render() {
          body.innerHTML = "";
          const box = document.createElement("div");
          box.className = "sunken-panel";
          box.style.background = "#fffbeb";
          box.style.lineHeight = "1.7";
          box.textContent = hints[Math.min(lv, hints.length - 1)];
          body.appendChild(box);

          const row = document.createElement("div");
          row.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:8px;";
          const info = document.createElement("span");
          info.style.cssText = "font-size:11px;color:var(--ink-muted);";
          info.textContent = `当前提示深度：${Math.min(lv + 1, hints.length)} / ${hints.length}`;

          const nextBtn = document.createElement("button");
          nextBtn.type = "button";
          nextBtn.className = "win-btn";
          nextBtn.textContent = lv + 1 < hints.length ? "再给明确一点的提示 →" : "已是最详细提示";
          nextBtn.disabled = lv + 1 >= hints.length;
          nextBtn.addEventListener("click", () => {
            lv = Math.min(hints.length - 1, lv + 1);
            state.hintLevel[stepKey] = lv;
            NS.store.save();
            NS.audio.playSfx("click");
            render();
          });

          row.append(info, nextBtn);
          body.appendChild(row);
        }
        render();
      }
    });
  }

  // ===================== 14. 最终结局 & 隐藏彩蛋信 =====================
  function openFinalSecret() {
    const state = NS.store.get();
    openNoteWindow(
      "🎉 最终计划（已解密）",
      "写给二十多年后打开这台旧电脑的人：\n\n" +
      "如果你能一步步翻出回收站、改好后缀、把时钟拨过千禧年、翻阅邮件与像素相册、打开调试模式并终结守护进程，" +
      "说明你和当年的我一样，对这个世界保持着耐心与好奇。\n\n" +
      "所谓的「最终计划」其实很简单：\n" +
      "「无论科技演进得多么迅速，都别忘了偶尔停下来，做一点只为了好玩、能让人会心一笑的小玩意儿。」\n\n" +
      "————————————————————\n" +
      `🏆 ChronoOS 99 通关认证\n` +
      `• 调查耗时：${NS.store.getElapsedString()}\n` +
      `• 已解锁成就：${state.achievements.length} / ${NS.store.ACHIEVEMENTS.length}\n` +
      `• 隐藏支线：${state.secretDecoded ? "已发现《致2026年的彩蛋信》" : "尚未发现（提示：留意林夏的邮件与 C:\\System\\boot.log）"}`
    );
  }

  function openBonusLetter() {
    openNoteWindow(
      "✨ 致2026年的彩蛋信.txt",
      "嘿，你竟然真的找到了 1999-LIN 这条隐藏通道！\n\n" +
      "此刻是 1999 年除夕夜，窗外开始放零星的烟花，机箱里的散热风扇嗡嗡作响。\n" +
      "我不知道 2026 年的世界是什么模样——也许屏幕不再厚重，也许不再需要拨号上网，\n" +
      "但很高兴在这块小小的像素桌面里，跨越二十多年和你握了握手。\n\n" +
      "愿你永远保留拆开旧电脑、点亮未知开关的那份快乐。\n\n" +
      "—— 林远 · 1999.12.31 23:59"
    );
  }

  function openWelcome() {
    openNoteWindow(
      "欢迎留言.txt",
      "致后来点亮这台 ChronoOS 99 旧电脑的朋友：\n\n" +
      "我把一份加密的《最终计划.locked》留在了桌面上，并设了 7 层老式系统防护锁。\n" +
      "别急着暴力破解——试着像使用一台真正的 1999 年电脑那样，翻翻「回收站」、「ChronoMail 邮件」、「像素相册」与「文件管理器」，线索就藏在日常角落里。\n\n" +
      "如果卡关了，随时点任务栏右下角的「💡 提示」查看渐进式提示；也可以按 Esc 关闭顶层窗口，或右键桌面切换 CRT 风格。\n\n" +
      "—— 1999 年除夕的林远",
      128,
      36
    );
  }

  NS.apps = {
    openExplorer,
    openRecycleBin,
    openMail,
    openPhotos,
    openConfigEditor,
    openClockWindow,
    openTaskManager,
    openTerminal,
    openPlayer,
    openMinesweeper,
    openControlPanel,
    openAchievements,
    openHintAssistant,
    openFinalSecret,
    openBonusLetter,
    openWelcome,
    openNoteWindow,
    triggerY2KCelebration
  };
})();
