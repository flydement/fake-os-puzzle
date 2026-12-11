(function () {
  "use strict";

  const NS = (window.ChronoOS = window.ChronoOS || {});

  const STORE_KEY = "chrono_os_99_state_v3";
  const RECORDS_KEY = "chrono_os_99_records_v1";

  const listeners = {};
  NS.bus = {
    on(evt, fn) {
      (listeners[evt] = listeners[evt] || []).push(fn);
    },
    emit(evt, payload) {
      (listeners[evt] || []).forEach((fn) => {
        try { fn(payload); } catch (e) {}
      });
    }
  };

  // 18 枚成就定义
  const ACHIEVEMENTS = [
    { id: "restorer", icon: "🗑️", name: "拾荒者", desc: "从回收站还原了林远的维修备忘录。" },
    { id: "y2k_witness", icon: "🎆", name: "跨年见证者", desc: "把系统时间拨入千禧年（2000年）并解除时间锁。" },
    { id: "detective", icon: "📧", name: "细心调查员", desc: "翻阅邮件与像素相册，收集到解密密钥线索。" },
    { id: "sysadmin", icon: "🛠️", name: "系统管理员", desc: "开启调试模式并终止了占资源的守护进程。" },
    { id: "terminal_pro", icon: "💻", name: "极客终端", desc: "在 ChronoTerm 命令行中执行了至少 5 条指令。" },
    { id: "retro_style", icon: "🎨", name: "复古美学", desc: "在控制面板切换过壁纸、主题或 CRT 扫描线。" },
    { id: "minesweeper_win", icon: "💣", name: "扫雷老兵", desc: "在 1999 年的旧电脑上通关了一局扫雷 99。" },
    { id: "final_plan", icon: "💌", name: "最终计划", desc: "成功解密《最终计划.locked》，完成全部 7 步主线。" },
    { id: "time_traveler", icon: "⏳", name: "时光旅人（隐藏）", desc: "发现隐藏密钥 1999-LIN，读到了写给未来的彩蛋信。" },
    { id: "dialup_surfer", icon: "📞", name: "56K 冲浪手", desc: "通过 56K 调制解调器成功拨号连上千禧网络。" },
    { id: "bbs_member", icon: "🌐", name: "星火网友", desc: "在 1999 星火 BBS 的除夕灌水区留下自己的跨年帖。" },
    { id: "pixel_artist", icon: "🖌️", name: "像素画师", desc: "使用 ChronoPaint 99 创作并保存了一幅画作到相册。" },
    { id: "hex_hacker", icon: "🔍", name: "逆向黑客", desc: "用十六进制查看器检视加密文件，发现了底层暗码。" },
    { id: "starfire_vault", icon: "🌟", name: "星火归档（第二章）", desc: "解开星火 BBS 私密版块，读到《2000年元旦的承诺》。" },
    { id: "icq_chatter", icon: "💬", name: "千禧网友", desc: "在 ChronoICQ 99 中与在线好友互动并拿到校验线索。" },
    { id: "capsule_opener", icon: "📦", name: "跨世纪解码者（第三章）", desc: "成功解压加密邮件附件 2000_capsule.zip，完成第三章。" },
    { id: "save_archivist", icon: "💾", name: "数据备份员", desc: "导出一份 ChronoOS 99 存档码或 JSON 备份文件。" },
    { id: "grand_master", icon: "👑", name: "千禧大满贯", desc: "完成全部三章共 13 项系统调查任务！" }
  ];

  const MAILS = [
    {
      id: "mail_y2k",
      from: "IT运维部 <ops@chrono99.local>",
      to: "林远 <lin@chrono99.local>",
      date: "1999-12-31 18:20",
      subject: "【紧急】千年虫（Y2K）时钟自检与锁文件说明",
      clue: true,
      body:
        "各位同事：\n\n" +
        "今晚 23:59 即将跨入 2000 年。老旧主机上的时间校验模块会在年份 >= 2000 时自动放行「千禧档案」。\n\n" +
        "另外提醒：如果你发现某些 .locked 加密档案无法读取，请检查任务管理器里是否有驻留的 lock_guard.exe 进程（PID 1999），" +
        "在开启 C:\\System\\config.ini 中的 debug_mode=true 后将其结束，再于终端使用 decode <密钥> 解密。\n\n" +
        "—— IT运维部 1999年除夕值班组"
    },
    {
      id: "mail_chenmo",
      from: "陈默 <chenmo@chrono99.local>",
      to: "林远 <lin@chrono99.local>",
      date: "1999-12-31 21:42",
      subject: "天台跨年照片我已经拷进相册了！",
      clue: true,
      body:
        "老林：\n\n" +
        "刚拍的「1999跨年天台.bmp」和你的「工作台快照.bmp」我都放到「像素相册」里了。\n" +
        "听说你把《最终计划》锁成了 7 层连环谜题？哈哈，真有你的。\n" +
        "对了，天台对面霓虹灯牌上亮着的那四个数字，就是你设的主解密密钥吧？\n\n" +
        "今晚 16300 拨号线路还通着，有空上「星火 BBS」灌水啊！\n—— 陈默"
    },
    {
      id: "mail_linxia",
      from: "林夏 <xia@home99.net>",
      to: "林远 <lin@chrono99.local>",
      date: "1999-12-31 22:15",
      subject: "哥，除夕夜别光顾着写程序啦",
      clue: false,
      body:
        "哥：\n\n" +
        "妈让我问你什么时候回来吃饺子！你电脑里那个 ChronoAmp 播放器我刚刚偷听了两首，" +
        "《1999除夕夜.mid》旋律还挺好听的。\n\n" +
        "对了，你平时总爱把自己的签名缩写和年份拼在一起当彩蛋密码（像 1999-LIN 这种），" +
        "这次是不是也在终端里藏了什么秘密指令？\n\n" +
        "—— 小夏"
    },
    {
      id: "mail_draft",
      from: "林远 <lin@chrono99.local>",
      to: "（草稿箱 · 未发送）",
      date: "1999-12-31 23:48",
      subject: "给未来打开这台机器的人",
      clue: false,
      body:
        "还有十二分钟就是新世纪了。\n" +
        "我把一些维修备忘录扔进了回收站，把日记藏成了隐藏文件，又把最终计划交给了守护进程看管。\n" +
        "如果你对底层字节感兴趣，也可以在文件管理器里用「Hex 检视」看看 .secret_2000.dat —— 我在里面埋了星火 BBS 私密归档的口令。\n" +
        "另外，C:\\System\\boot.log 里也记着一个小彩蛋。"
    },
    {
      id: "mail_capsule",
      from: "林远 <lin@chrono99.local>",
      to: "2000年后的你 <future@chrono99.local>",
      date: "1999-12-31 23:54",
      subject: "【加密附件】2000_capsule.zip — 跨世纪讯号",
      clue: false,
      attachment: { name: "2000_capsule.zip", size: "4.2 KB", encrypted: true },
      body:
        "这封邮件里附带了我打包好的跨世纪时间胶囊（2000_capsule.zip）。\n\n" +
        "为了防止被千年虫误删，我给压缩包设了一个 4 位数字校验密码。\n" +
        "密码的生成规则我留在了「ChronoICQ 99」里——连上 56K 拨号后，找在线的陈默或者星火站长 Bot 聊两句就知道怎么算了！\n\n" +
        "点击下方附件卡片即可启动 WinZip 99 解压器。"
    }
  ];

  // 第一章：主线 7 步
  const STEPS = [
    { key: "memoRestored", label: "1. 从「回收站」还原《维修备忘录.txt》" },
    { key: "renamedClue", label: "2. 在「文件管理器」显示隐藏文件，将 .secret_2000.dat 改后缀为 .txt" },
    { key: "timeUnlocked", label: "3. 将系统时间调至 2000 年之后，并打开 .secret_2000.txt 解除时间锁" },
    { key: "clueFound", label: "4. 翻阅「ChronoMail 邮件」或「像素相册」，确认最终解密密钥" },
    { key: "debugEnabled", label: "5. 用记事本编辑 C:\\System\\config.ini，设置 debug_mode=true 并保存" },
    { key: "lockerKilled", label: "6. 在「任务管理器」（或终端）结束占用资源的 lock_guard.exe" },
    { key: "decoded", label: "7. 在「命令行终端」执行 decode 2000，解密《最终计划.locked》" }
  ];

  // 第二章：千禧连线 3 步
  const CH2_STEPS = [
    { key: "dialConnected", label: "1. 打开「拨号上网 56K」拨打 16300 连上千禧网络" },
    { key: "hexInspected", label: "2. 用「Hex 检视」分析加密文件，找出星火 BBS 私密口令" },
    { key: "bbsVaultUnlocked", label: "3. 登录「星火 BBS」进入私密归档，解锁《2000年元旦的承诺》" }
  ];

  // 第三章：跨世纪讯号 3 步
  const CH3_STEPS = [
    { key: "icqChatted", label: "1. 在「ChronoICQ 99」与好友或星火 Bot 互动，获取压缩包校验规则" },
    { key: "mailAttachmentOpened", label: "2. 在「ChronoMail」中打开加密附件 2000_capsule.zip" },
    { key: "capsuleUnlocked", label: "3. 输入 4 位校验密码解压时间胶囊，阅读《致新世纪的回信.txt》" }
  ];

  function defaultState() {
    return {
      year: 1999,
      month: 12,
      day: 31,
      hour: 23,
      minute: 55,
      second: 0,
      showHidden: false,
      memoRestored: false,
      draftRestored: false,
      renamedClue: false,
      timeUnlocked: false,
      y2kTriggered: false,
      clueFound: false,
      debugEnabled: false,
      lockerKilled: false,
      decoded: false,
      secretDecoded: false,
      // 第二章与扩展应用状态
      dialConnected: false,
      hexInspected: false,
      bbsVaultUnlocked: false,
      bbsUserPosts: [],
      savedPaintings: [],
      stickyText: "【我的调查笔记】\n• 主线密钥：\n• BBS 口令：\n• 胶囊密码：\n",
      // 第三章：跨世纪讯号
      icqChatted: false,
      icqHistory: {},
      mailAttachmentOpened: false,
      capsuleUnlocked: false,
      readMails: [],
      viewedPhotos: [],
      achievements: [],
      termCmdCount: 0,
      hintLevel: {},
      theme: "classic",
      wallpaper: "teal",
      crt: true,
      muted: false,
      startedAt: Date.now(),
      completedAt: null,
      configText:
        "# ChronoOS 99 系统配置 (C:\\System\\config.ini)\n" +
        "owner=LinYuan\n" +
        "build=1999.12.31\n" +
        "debug_mode=false\n" +
        "terminal_decode=strict\n" +
        "modem_dial=16300\n"
    };
  }

  let state = null;

  function save() {
    if (!state) return;
    state.muted = NS.audio.isMuted();
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function load(reset) {
    if (reset) {
      try { localStorage.removeItem(STORE_KEY); } catch (e) {}
      state = defaultState();
    } else {
      try {
        const raw = localStorage.getItem(STORE_KEY) || localStorage.getItem("chrono_os_99_state_v2");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object") {
            state = Object.assign(defaultState(), parsed);
          }
        }
      } catch (e) {}
      if (!state) state = defaultState();
    }
    NS.audio.setMuted(!!state.muted);
    applyVisualSettings();
    NS.bus.emit("state:change");
    return state;
  }

  function applyVisualSettings() {
    if (!state) return;
    document.body.classList.remove("theme-classic", "theme-midnight", "theme-amber");
    document.body.classList.add("theme-" + (state.theme || "classic"));
    document.body.classList.remove("wp-teal", "wp-starry", "wp-sunset");
    document.body.classList.add("wp-" + (state.wallpaper || "teal"));
    document.body.classList.toggle("crt-on", !!state.crt);
  }

  function countSteps() {
    if (!state) return 0;
    return STEPS.reduce((acc, s) => acc + (state[s.key] ? 1 : 0), 0);
  }

  function countCh2Steps() {
    if (!state) return 0;
    return CH2_STEPS.reduce((acc, s) => acc + (state[s.key] ? 1 : 0), 0);
  }

  function countCh3Steps() {
    if (!state) return 0;
    return CH3_STEPS.reduce((acc, s) => acc + (state[s.key] ? 1 : 0), 0);
  }

  function countTotalSteps() {
    return countSteps() + countCh2Steps() + countCh3Steps();
  }

  function getTotalStepCount() {
    return STEPS.length + CH2_STEPS.length + CH3_STEPS.length;
  }

  function checkGrandMaster() {
    if (state && countTotalSteps() >= getTotalStepCount() && !state.achievements.includes("grand_master")) {
      unlockAchievement("grand_master");
      recordRun("全三章通关");
    }
  }

  function unlockAchievement(id) {
    if (!state || state.achievements.includes(id)) return false;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return false;
    state.achievements.push(id);
    save();
    NS.audio.playSfx("achieve");
    NS.bus.emit("toast", {
      title: `🏆 解锁成就：${def.icon} ${def.name}`,
      body: def.desc
    });
    NS.bus.emit("state:change");
    return true;
  }

  // ===================== 速通排行榜（独立持久化，重置存档不丢失） =====================
  function getRecords() {
    try {
      const raw = localStorage.getItem(RECORDS_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) return arr;
      }
    } catch (e) {}
    return [];
  }

  function recordRun(category) {
    if (!state) return;
    const elapsedSec = Math.max(1, Math.floor((Date.now() - (state.startedAt || Date.now())) / 1000));
    const records = getRecords();
    const now = new Date();
    const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    records.push({
      category: category || "第一章通关",
      elapsedSec,
      elapsedText: `${String(Math.floor(elapsedSec / 60)).padStart(2, "0")}:${String(elapsedSec % 60).padStart(2, "0")}`,
      achievements: state.achievements.length,
      date: dateStr
    });
    records.sort((a, b) => a.elapsedSec - b.elapsedSec);
    try {
      localStorage.setItem(RECORDS_KEY, JSON.stringify(records.slice(0, 15)));
    } catch (e) {}
  }

  function clearRecords() {
    try { localStorage.removeItem(RECORDS_KEY); } catch (e) {}
  }

  // ===================== 存档导出 / 导入 =====================
  function exportSaveCode() {
    save();
    const payload = JSON.stringify({ v: 3, state });
    try {
      return btoa(unescape(encodeURIComponent(payload)));
    } catch (e) {
      return payload;
    }
  }

  function importSaveCode(raw) {
    const trimmed = (raw || "").trim();
    if (!trimmed) return { ok: false, error: "存档内容为空" };
    let jsonStr = trimmed;
    if (!trimmed.startsWith("{")) {
      try {
        jsonStr = decodeURIComponent(escape(atob(trimmed)));
      } catch (e) {
        return { ok: false, error: "存档码解码失败，请检查是否复制完整" };
      }
    }
    try {
      const parsed = JSON.parse(jsonStr);
      const importedState = parsed && parsed.state ? parsed.state : parsed;
      if (!importedState || typeof importedState !== "object" || typeof importedState.year !== "number") {
        return { ok: false, error: "无效的 ChronoOS 99 存档格式" };
      }
      state = Object.assign(defaultState(), importedState);
      save();
      NS.audio.setMuted(!!state.muted);
      applyVisualSettings();
      NS.bus.emit("state:change");
      return { ok: true };
    } catch (e) {
      return { ok: false, error: "JSON 解析失败，请确认存档未被篡改" };
    }
  }

  function markMailRead(id) {
    if (!state.readMails.includes(id)) {
      state.readMails.push(id);
    }
    const mail = MAILS.find((m) => m.id === id);
    if (mail && mail.clue && !state.clueFound) {
      state.clueFound = true;
      unlockAchievement("detective");
      NS.bus.emit("toast", {
        title: "🔍 线索已记录",
        body: "你从邮件中找到了关于千禧解密密钥与守护进程的关键线索！"
      });
    }
    save();
    NS.bus.emit("state:change");
  }

  function markPhotoViewed(id) {
    if (!state.viewedPhotos.includes(id)) {
      state.viewedPhotos.push(id);
    }
    if (id === "rooftop" && !state.clueFound) {
      state.clueFound = true;
      unlockAchievement("detective");
      NS.bus.emit("toast", {
        title: "🖼️ 相册线索发现",
        body: "天台霓虹灯牌上的「2000」似乎就是解密密钥！"
      });
    }
    save();
    NS.bus.emit("state:change");
  }

  function getUnreadMailCount() {
    if (!state) return 0;
    return MAILS.filter((m) => !state.readMails.includes(m.id)).length;
  }

  function getElapsedString() {
    const end = state.completedAt || Date.now();
    const sec = Math.max(0, Math.floor((end - (state.startedAt || end)) / 1000));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function listDir(path) {
    const p = (path || "C:\\MyFiles").replace(/\//g, "\\");
    if (p === "C:\\" || p === "C:") {
      return [
        { type: "dir", name: "MyFiles", path: "C:\\MyFiles", desc: "个人文档与加密档案" },
        { type: "dir", name: "System", path: "C:\\System", desc: "系统配置与启动日志" },
        { type: "dir", name: "Photos", path: "C:\\MyFiles\\Photos", desc: "1999 像素相册目录" }
      ];
    }
    if (p === "C:\\System") {
      return [
        { type: "config", name: "config.ini", path: "C:\\System\\config.ini", desc: "ChronoOS 99 核心配置" },
        {
          type: "note",
          name: "boot.log",
          path: "C:\\System\\boot.log",
          desc: "系统启动日志（含隐藏提示）",
          content:
            "[1999-12-31 23:55:01] ChronoOS 99 Kernel Ready.\n" +
            "[1999-12-31 23:55:02] Mounted C:\\MyFiles (FAT32)\n" +
            "[1999-12-31 23:55:02] Started lock_guard.exe (PID 1999) — locking 最终计划.locked\n" +
            "[1999-12-31 23:55:03] Modem COM3 Ready: Dial 16300 for Starfire BBS\n" +
            "[1999-12-31 23:55:03] Note from LinYuan: 终端还支持隐藏指令 `decode 1999-lin` 哦。"
        }
      ];
    }
    if (p === "C:\\MyFiles\\Photos") {
      const photos = [
        { type: "photo", photoId: "rooftop", name: "1999跨年天台.bmp", desc: "陈默拍摄 · 像素图" },
        { type: "photo", photoId: "desk", name: "工作台快照.bmp", desc: "林远的旧电脑桌" },
        { type: "photo", photoId: "fireworks", name: "千禧烟花.bmp", desc: state.year >= 2000 ? "2000年已显影" : "等待千禧年显影" }
      ];
      (state.savedPaintings || []).forEach((pt, idx) => {
        photos.push({
          type: "photo",
          photoId: "custom_" + idx,
          name: pt.name || `我的画作_${idx + 1}.bmp`,
          desc: `ChronoPaint 99 创作 · ${pt.date || "1999"}`
        });
      });
      return photos;
    }

    const list = [
      { type: "dir", name: "Photos", path: "C:\\MyFiles\\Photos", desc: "像素相册文件夹" },
      { type: "config", name: "config.ini（快捷方式）", path: "C:\\System\\config.ini", desc: "指向 C:\\System\\config.ini" }
    ];
    if (state.memoRestored) {
      list.push({
        type: "note",
        name: "维修备忘录.txt",
        path: "C:\\MyFiles\\维修备忘录.txt",
        desc: "已从回收站还原",
        content:
          "维修备忘录（林远 · 1999.12.31）\n\n" +
          "1. 秘密日记我藏成了隐藏文件「.secret_2000.dat」，在文件管理器里勾选“显示隐藏文件”并将后缀改为 .txt 就能查看。\n" +
          "2. 日记挂了千禧年时间锁，系统年份必须进入 2000 年（或之后）才能打开。\n" +
          "3. 关于《最终计划.locked》的解密步骤和密钥，去「ChronoMail 邮件」和「像素相册」翻一翻就明白了。\n" +
          "4. 如果想探索「星火 BBS」私密归档，试试对 .secret_2000 文件使用「Hex 检视」。"
      });
    }
    if (state.draftRestored) {
      list.push({
        type: "note",
        name: "未寄出的信.bak",
        path: "C:\\MyFiles\\未寄出的信.bak",
        desc: "已从回收站还原的碎片",
        content:
          "（文件部分损坏，仅余片段）\n\n" +
          "……有时候觉得 1999 年过得太快了，拨号猫呲啦呲啦响着，硬盘灯一闪一闪。\n" +
          "等过完今晚，不知道 2026 年的电脑会变成什么样子？还会有人记得扫雷、画图板和星火 BBS 吗？"
      });
    }
    if (state.showHidden) {
      if (!state.renamedClue) {
        list.push({
          type: "secret_dat",
          name: ".secret_2000.dat",
          hidden: true,
          hexTarget: "secret_dat",
          desc: "隐藏文件 · 扩展名被伪装为 .dat（支持 Hex 检视）"
        });
      } else {
        list.push({
          type: "secret_txt",
          name: ".secret_2000.txt",
          hidden: true,
          hexTarget: "secret_dat",
          desc: state.timeUnlocked ? "千禧时间锁已解除（支持 Hex 检视）" : "受千禧年时间锁保护"
        });
      }
    }
    if (state.secretDecoded) {
      list.push({
        type: "secret_bonus",
        name: "致2026年的彩蛋信.txt",
        desc: "隐藏支线已解锁"
      });
    }
    if (state.capsuleUnlocked) {
      list.push({
        type: "secret_capsule",
        name: "致新世纪的回信.txt",
        desc: "已从 2000_capsule.zip 解压（第三章）"
      });
    }
    return list;
  }

  NS.store = {
    ACHIEVEMENTS,
    MAILS,
    STEPS,
    CH2_STEPS,
    CH3_STEPS,
    get: () => state,
    load,
    save,
    applyVisualSettings,
    countSteps,
    countCh2Steps,
    countCh3Steps,
    countTotalSteps,
    getTotalStepCount,
    checkGrandMaster,
    unlockAchievement,
    markMailRead,
    markPhotoViewed,
    getUnreadMailCount,
    getElapsedString,
    getRecords,
    recordRun,
    clearRecords,
    exportSaveCode,
    importSaveCode,
    listDir
  };
})();
