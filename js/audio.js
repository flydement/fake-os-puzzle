(function () {
  "use strict";

  const NS = (window.ChronoOS = window.ChronoOS || {});

  let ctx = null;
  let muted = false;
  let masterVol = 0.65;

  const TRACKS = [
    {
      id: "eve99",
      title: "01. 1999除夕夜.mid — 林远自制",
      bpm: 108,
      notes: [261.63, 329.63, 392.0, 493.88, 440.0, 392.0, 329.63, 293.66, 261.63, 293.66, 329.63, 392.0, 523.25, 493.88, 392.0, 329.63],
      bass: [130.81, 130.81, 164.81, 164.81, 146.83, 146.83, 196.0, 196.0],
      wave: "triangle"
    },
    {
      id: "dialup",
      title: "02. 拨号上网的夏天.mid — 8-Bit Lo-Fi",
      bpm: 124,
      notes: [329.63, 392.0, 440.0, 523.25, 440.0, 392.0, 329.63, 392.0, 293.66, 349.23, 440.0, 493.88, 440.0, 392.0, 349.23, 329.63],
      bass: [110.0, 110.0, 130.81, 130.81, 146.83, 146.83, 164.81, 196.0],
      wave: "square"
    },
    {
      id: "signal",
      title: "03. 加密脉冲_1999.wav — 隐藏频道",
      bpm: 92,
      notes: [440.0, 0, 523.25, 440.0, 659.25, 0, 587.33, 523.25, 440.0, 392.0, 329.63, 0, 392.0, 440.0, 523.25, 659.25],
      bass: [110.0, 0, 110.0, 146.83, 130.81, 0, 164.81, 110.0],
      wave: "sine"
    }
  ];

  let musicPlaying = false;
  let trackIndex = 0;
  let stepIndex = 0;
  let musicTimer = null;
  let musicVol = 0.45;
  const visLevels = new Array(16).fill(0.08);

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, dur, type, gainVal, delay) {
    if (muted || !freq) return;
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + (delay || 0);
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || "square";
    o.frequency.setValueAtTime(freq, t0);
    const peak = Math.max(0.0005, (gainVal || 0.04) * masterVol);
    g.gain.setValueAtTime(peak, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.01);
  }

  function playModemHandshake() {
    if (muted) return;
    // 复古 56K 拨号 DTMF + 载波握手音效
    const dtmf = [697, 770, 852, 941, 1209, 1336];
    dtmf.forEach((f, i) => {
      tone(f, 0.09, "sine", 0.04, i * 0.11);
      tone(f + 512, 0.09, "sine", 0.03, i * 0.11);
    });
    // 载波哨音与噪声交替
    tone(2100, 0.35, "sine", 0.04, 0.72);
    tone(1450, 0.18, "sawtooth", 0.032, 1.12);
    tone(1820, 0.22, "square", 0.025, 1.32);
    tone(980, 0.16, "sawtooth", 0.03, 1.56);
    tone(1280, 0.25, "triangle", 0.04, 1.75);
  }

  function playSfx(kind) {
    if (muted) return;
    try {
      switch (kind) {
        case "click":
          tone(640, 0.045, "square", 0.03);
          break;
        case "open":
          tone(520, 0.06, "triangle", 0.04, 0);
          tone(760, 0.07, "triangle", 0.04, 0.045);
          break;
        case "close":
          tone(520, 0.055, "triangle", 0.035, 0);
          tone(360, 0.065, "triangle", 0.035, 0.04);
          break;
        case "error":
          tone(210, 0.12, "sawtooth", 0.055, 0);
          tone(165, 0.16, "sawtooth", 0.055, 0.11);
          break;
        case "ding":
          tone(880, 0.1, "sine", 0.05, 0);
          tone(1174.66, 0.18, "sine", 0.045, 0.08);
          break;
        case "boot":
          tone(392.0, 0.18, "triangle", 0.05, 0.0);
          tone(493.88, 0.18, "triangle", 0.05, 0.15);
          tone(587.33, 0.22, "triangle", 0.055, 0.30);
          tone(783.99, 0.42, "sine", 0.06, 0.48);
          break;
        case "y2k":
          [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
            tone(f, 0.28, "triangle", 0.06, idx * 0.11);
          });
          break;
        case "achieve":
          tone(659.25, 0.11, "triangle", 0.05, 0);
          tone(880.0, 0.12, "triangle", 0.05, 0.09);
          tone(1318.5, 0.24, "sine", 0.055, 0.18);
          break;
        case "key":
          tone(460 + Math.random() * 90, 0.025, "square", 0.015);
          break;
        case "modem":
          playModemHandshake();
          break;
        case "tick":
          tone(1040, 0.04, "sine", 0.035);
          break;
        case "firework":
          tone(220 + Math.random() * 240, 0.09, "sawtooth", 0.025);
          tone(880 + Math.random() * 440, 0.12, "triangle", 0.02, 0.05);
          break;
        case "icq":
          // 复古 ICQ/OICQ 经典“咳咳/敲门”消息提示音
          tone(987.77, 0.075, "triangle", 0.055, 0);
          tone(1318.51, 0.11, "sine", 0.055, 0.085);
          break;
        case "unzip":
          [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
            tone(f, 0.14, "triangle", 0.05, idx * 0.065);
          });
          break;
        default:
          tone(620, 0.05, "square", 0.03);
      }
    } catch (e) {}
  }

  function scheduleMusicStep() {
    if (!musicPlaying) return;
    const track = TRACKS[trackIndex];
    const lead = track.notes[stepIndex % track.notes.length];
    const bass = track.bass[Math.floor(stepIndex / 2) % track.bass.length];
    const stepSec = 60 / track.bpm / 2;

    if (!muted) {
      if (lead > 0) tone(lead, stepSec * 0.85, track.wave, 0.035 * musicVol);
      if (bass > 0 && stepIndex % 2 === 0) tone(bass, stepSec * 1.6, "triangle", 0.03 * musicVol);
    }

    for (let i = 0; i < visLevels.length; i++) {
      const target = lead > 0
        ? Math.min(1, 0.25 + Math.abs(Math.sin(stepIndex * 0.7 + i * 0.6)) * 0.75)
        : 0.12;
      visLevels[i] = target;
    }

    stepIndex++;
    musicTimer = setTimeout(scheduleMusicStep, stepSec * 1000);
  }

  function playMusic(idx) {
    if (typeof idx === "number") {
      trackIndex = (idx + TRACKS.length) % TRACKS.length;
      stepIndex = 0;
    }
    if (musicTimer) clearTimeout(musicTimer);
    musicPlaying = true;
    ensureCtx();
    scheduleMusicStep();
    if (NS.bus) NS.bus.emit("music:change");
  }

  function stopMusic() {
    musicPlaying = false;
    if (musicTimer) {
      clearTimeout(musicTimer);
      musicTimer = null;
    }
    for (let i = 0; i < visLevels.length; i++) visLevels[i] = 0.06;
    if (NS.bus) NS.bus.emit("music:change");
  }

  function toggleMusic() {
    if (musicPlaying) stopMusic();
    else playMusic();
  }

  NS.audio = {
    playSfx,
    isMuted: () => muted,
    setMuted: (val) => {
      muted = !!val;
    },
    getVolume: () => masterVol,
    setVolume: (v) => {
      masterVol = Math.max(0, Math.min(1, Number(v) || 0));
    },
    getTracks: () => TRACKS,
    getTrackIndex: () => trackIndex,
    isMusicPlaying: () => musicPlaying,
    getMusicVolume: () => musicVol,
    setMusicVolume: (v) => {
      musicVol = Math.max(0, Math.min(1, Number(v) || 0));
    },
    getVisLevels: () => {
      for (let i = 0; i < visLevels.length; i++) {
        visLevels[i] = Math.max(0.06, visLevels[i] * (musicPlaying ? 0.94 : 0.85));
      }
      return visLevels;
    },
    playMusic,
    stopMusic,
    toggleMusic
  };
})();
