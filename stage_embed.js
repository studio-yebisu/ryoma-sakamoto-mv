(function (global) {
  'use strict';

  const THEMES = {
    tosa: {
      id: 'tosa',
      label: '土佐朱墨',
      bg: '#F4EFE6',
      fg: '#14110F',
      accent: '#D93829',
      secondary: '#C89B3C',
      dark: false
    },
    kurofune: {
      id: 'kurofune',
      label: '黒船漆黒',
      bg: '#132238',
      fg: '#F4EFE6',
      accent: '#D93829',
      secondary: '#82A6D8',
      dark: true
    },
    reimei: {
      id: 'reimei',
      label: '黎明金箔',
      bg: '#14110F',
      fg: '#F4EFE6',
      accent: '#C89B3C',
      secondary: '#D93829',
      dark: true
    }
  };

  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, Number(v) || 0));
  }

  function formatSec(sec) {
    const s = Math.max(0, Number(sec) || 0);
    const m = Math.floor(s / 60);
    const rem = (s % 60).toFixed(1).padStart(4, '0');
    return String(m).padStart(2, '0') + ':' + rem;
  }

  class RyomaLiveStage {
    constructor(options) {
      this.canvas = options.canvas;
      this.ctx2d = this.canvas ? this.canvas.getContext('2d') : null;
      this.audioEl = options.audioEl;
      this.score = options.score;
      this.onActChange = options.onActChange || function () {};
      this.onStatus = options.onStatus || function () {};

      this.themeId = 'tosa';
      this.playing = false;
      this.audioCtx = null;
      this.analyser = null;
      this.masterGain = null;
      this.sfxGain = null;
      this.trackBuffer = null;
      this.trackSource = null;
      this.sfxBuffers = new Map();
      this.usingElementFallback = false;
      this.startOffset = 0;
      this.startCtxTime = 0;
      this.volume = 0.85;
      this.rafId = 0;
      this.lastDownbeatIndex = -1;
      this.stamps = [];
      this.ripples = [];
      this.shake = 0;
      this.fftBins = new Uint8Array(1024);

      this.portraits = {
        ink: this._loadImage('assets/images/coaster/ryoma_portrait_ink.png'),
        vermilion: this._loadImage('assets/images/coaster/ryoma_portrait_vermilion.png'),
        glow: this._loadImage('assets/images/coaster/ryoma_silhouette_glow.png')
      };

      this._bindAudioFallback();
      this.drawFrame(0);
    }

    _loadImage(src) {
      const img = new Image();
      img.src = src;
      return img;
    }

    _bindAudioFallback() {
      if (!this.audioEl) return;
      this.audioEl.volume = this.volume;
      this.audioEl.addEventListener('ended', () => {
        this.playing = false;
        this.startOffset = 0;
        this.onStatus('Track finished — press Play Live Stage to replay.');
      });
    }

    setScore(score) {
      this.score = score;
    }

    setTheme(themeId) {
      if (THEMES[themeId]) {
        this.themeId = themeId;
        this.triggerStamp(THEMES[themeId].label, 0.9);
        this.drawFrame(this.getCurrentTime());
      }
    }

    setVolume(val) {
      this.volume = clamp(val, 0, 1);
      if (this.masterGain && this.audioCtx) {
        this.masterGain.gain.setTargetAtTime(this.volume, this.audioCtx.currentTime, 0.02);
      }
      if (this.audioEl) this.audioEl.volume = this.volume;
    }

    getDuration() {
      if (this.trackBuffer) return this.trackBuffer.duration;
      if (this.audioEl && isFinite(this.audioEl.duration) && this.audioEl.duration > 0) {
        return this.audioEl.duration;
      }
      return (this.score && this.score.duration_sec) || 75.08;
    }

    getCurrentTime() {
      if (this.usingElementFallback && this.audioEl) {
        return this.audioEl.currentTime || 0;
      }
      if (this.playing && this.audioCtx && this.trackSource) {
        return Math.min(this.getDuration(), this.startOffset + (this.audioCtx.currentTime - this.startCtxTime));
      }
      return this.startOffset;
    }

    async _ensureAudioContext() {
      if (!this.audioCtx) {
        const Ctx = global.AudioContext || global.webkitAudioContext;
        if (!Ctx) throw new Error('Web Audio API unavailable');
        this.audioCtx = new Ctx();
        this.analyser = this.audioCtx.createAnalyser();
        this.analyser.fftSize = 2048;
        this.analyser.smoothingTimeConstant = 0.72;
        this.masterGain = this.audioCtx.createGain();
        this.masterGain.gain.value = this.volume;
        this.sfxGain = this.audioCtx.createGain();
        this.sfxGain.gain.value = 0.95;

        this.analyser.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.audioCtx.destination);
      }
      if (this.audioCtx.state === 'suspended') {
        await this.audioCtx.resume();
      }
    }

    async _loadTrackBuffer() {
      if (this.trackBuffer) return this.trackBuffer;
      const urls = ['assets/audio/master.m4a', 'assets/audio/master.mp3'];
      for (const url of urls) {
        try {
          const resp = await global.fetch(url);
          if (!resp.ok) continue;
          const arr = await resp.arrayBuffer();
          this.trackBuffer = await this.audioCtx.decodeAudioData(arr);
          return this.trackBuffer;
        } catch (_err) {
          // Try next format or element fallback.
        }
      }
      throw new Error('Fetch decode unavailable');
    }

    async play() {
      if (this.playing) return;
      this.onStatus('Loading local master audio...');
      try {
        await this._ensureAudioContext();
        await this._loadTrackBuffer();
        if (this.startOffset >= this.getDuration() - 0.1) this.startOffset = 0;
        const src = this.audioCtx.createBufferSource();
        src.buffer = this.trackBuffer;
        src.connect(this.analyser);
        src.onended = () => {
          if (this.trackSource === src) {
            this.trackSource = null;
            if (this.playing && this.getCurrentTime() >= this.getDuration() - 0.15) {
              this.playing = false;
              this.startOffset = 0;
              this.onStatus('Playback complete.');
            }
          }
        };
        this.trackSource = src;
        this.startCtxTime = this.audioCtx.currentTime;
        src.start(0, this.startOffset);
        this.usingElementFallback = false;
        this.playing = true;
        this.onStatus('Playing Web Audio AnalyserNode + JIZURA 60fps canvas.');
        this._startLoop();
      } catch (_err) {
        this.usingElementFallback = true;
        if (this.audioEl) {
          this.audioEl.currentTime = this.startOffset;
          await this.audioEl.play();
          this.playing = true;
          this.onStatus('Playing local HTMLAudio fallback + score_sync 60fps canvas.');
          this._startLoop();
        } else {
          this.onStatus('Unable to start audio playback.');
        }
      }
    }

    pause() {
      if (!this.playing) return;
      this.startOffset = this.getCurrentTime();
      if (this.trackSource) {
        try {
          this.trackSource.onended = null;
          this.trackSource.stop();
          this.trackSource.disconnect();
        } catch (_err) {}
        this.trackSource = null;
      }
      if (this.audioEl && !this.audioEl.paused) {
        this.audioEl.pause();
      }
      this.playing = false;
      this.onStatus('Paused at ' + formatSec(this.startOffset) + '.');
    }

    seek(sec) {
      const target = clamp(sec, 0, this.getDuration());
      const wasPlaying = this.playing;
      if (wasPlaying) this.pause();
      this.startOffset = target;
      if (this.audioEl) this.audioEl.currentTime = target;
      this.lastDownbeatIndex = -1;
      this.drawFrame(target);
      if (wasPlaying) this.play();
    }

    async triggerSfx(sfxId, sfxUrl) {
      const stampMap = {
        taiko_hit: { kanji: '太鼓', color: '#D93829', ring: 1.0, shake: 12 },
        wind_whoosh: { kanji: '潮風', color: '#132238', ring: 0.85, shake: 5 },
        stamp_snap: { kanji: '印章', color: '#D93829', ring: 0.75, shake: 14 },
        blade_shimmer: { kanji: '黎明', color: '#C89B3C', ring: 1.15, shake: 7 }
      };
      const fx = stampMap[sfxId] || { kanji: '響', color: '#D93829', ring: 0.8, shake: 8 };
      this.triggerStamp(fx.kanji, fx.ring, fx.color);
      this.shake = Math.max(this.shake, fx.shake);

      try {
        await this._ensureAudioContext();
        let buf = this.sfxBuffers.get(sfxId);
        if (!buf) {
          const resp = await global.fetch(sfxUrl);
          if (!resp.ok) throw new Error('HTTP ' + resp.status);
          buf = await this.audioCtx.decodeAudioData(await resp.arrayBuffer());
          this.sfxBuffers.set(sfxId, buf);
        }
        const src = this.audioCtx.createBufferSource();
        src.buffer = buf;
        src.connect(this.sfxGain);
        src.start(0);
      } catch (_err) {
        const audio = new Audio(sfxUrl);
        audio.volume = this.volume;
        audio.play().catch(function () {});
      }
      if (!this.playing) this._startLoop();
    }

    triggerStamp(kanji, intensity, colorOverride) {
      const theme = THEMES[this.themeId] || THEMES.tosa;
      this.stamps.push({
        kanji: kanji,
        x: 0.16 + Math.random() * 0.68,
        y: 0.2 + Math.random() * 0.56,
        rot: (Math.random() - 0.5) * 0.26,
        born: performance.now(),
        life: 1050,
        color: colorOverride || theme.accent
      });
      this.ripples.push({
        born: performance.now(),
        life: 900,
        scale: intensity || 0.9,
        color: colorOverride || theme.accent
      });
      if (this.stamps.length > 8) this.stamps.shift();
      if (this.ripples.length > 8) this.ripples.shift();
    }

    _startLoop() {
      if (this.rafId) return;
      const tick = () => {
        const t = this.getCurrentTime();
        this.drawFrame(t);
        if (this.playing || this.stamps.length > 0 || this.ripples.length > 0 || this.shake > 0.2) {
          this.rafId = global.requestAnimationFrame(tick);
        } else {
          this.rafId = 0;
        }
      };
      this.rafId = global.requestAnimationFrame(tick);
    }

    _scoreSample(t) {
      const score = this.score;
      if (!score) return { energy: 0.15, bass: 0.15, beatPulse: 0, act: null };
      const fps = score.fps || 60;
      const idx = clamp(Math.floor(t * fps), 0, (score.energy_per_frame || []).length - 1);
      const energy = (score.energy_per_frame && score.energy_per_frame[idx]) || 0;
      const bass = (score.bass_per_frame && score.bass_per_frame[idx]) || 0;

      let beatPulse = 0;
      const beats = score.beats_sec || [];
      for (let i = 0; i < beats.length; i++) {
        const d = t - beats[i];
        if (d >= 0 && d < 0.28) {
          beatPulse = Math.max(beatPulse, Math.pow(1 - d / 0.28, 2));
        }
      }

      const downs = score.downbeats_sec || [];
      let downIdx = -1;
      for (let i = 0; i < downs.length; i++) {
        if (downs[i] <= t) downIdx = i;
        else break;
      }
      if (this.playing && downIdx > this.lastDownbeatIndex && downIdx >= 0) {
        this.lastDownbeatIndex = downIdx;
        if (downIdx % 2 === 0) {
          const glyphs = ['龍馬', '黎明', '土佐', '海援'];
          this.triggerStamp(glyphs[downIdx % glyphs.length], 0.65);
        }
      }

      let act = null;
      const acts = score.sections || [];
      for (let i = 0; i < acts.length; i++) {
        if (t >= acts[i].start_sec && t <= acts[i].end_sec) {
          act = acts[i];
          break;
        }
      }
      if (!act && acts.length) act = acts[0];
      return { energy, bass, beatPulse, act };
    }

    drawFrame(timeSec) {
      const ctx = this.ctx2d;
      if (!ctx || !this.canvas) return;
      const w = this.canvas.width;
      const h = this.canvas.height;
      const theme = THEMES[this.themeId] || THEMES.tosa;
      const now = performance.now();
      const s = this._scoreSample(timeSec);

      let fftEnergy = 0;
      if (this.analyser && this.playing && !this.usingElementFallback) {
        this.analyser.getByteFrequencyData(this.fftBins);
        let sum = 0;
        for (let i = 0; i < 64; i++) sum += this.fftBins[i];
        fftEnergy = sum / (64 * 255);
      }
      const energy = Math.max(s.energy, fftEnergy);
      const bass = Math.max(s.bass, fftEnergy);

      const reducedMotion = global.document.documentElement.dataset.motion === 'off' ||
        (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
      if (reducedMotion) this.shake = 0;
      const shakeX = this.shake > 0.2 ? (Math.random() - 0.5) * this.shake : 0;
      const shakeY = this.shake > 0.2 ? (Math.random() - 0.5) * this.shake : 0;
      this.shake *= 0.85;

      ctx.save();
      ctx.fillStyle = theme.bg;
      ctx.fillRect(0, 0, w, h);
      ctx.translate(shakeX, shakeY);

      // Sun / Meiji dawn radial rays
      const cx = w * 0.5;
      const cy = h * 0.48;
      const sunR = 138 + bass * 42 + s.beatPulse * 24;
      ctx.save();
      ctx.globalAlpha = theme.dark ? 0.24 : 0.16;
      ctx.fillStyle = theme.accent;
      ctx.beginPath();
      ctx.arc(cx, cy, sunR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // JIZURA concentric woodblock rings
      for (let r = 0; r < 5; r++) {
        const radius = 155 + r * 54 + s.beatPulse * (16 - r * 2);
        ctx.save();
        ctx.strokeStyle = r % 2 === 0 ? theme.accent : theme.secondary;
        ctx.globalAlpha = 0.18 + energy * 0.25;
        ctx.lineWidth = 1.5 + (r === 0 ? bass * 3 : 0);
        ctx.setLineDash(r % 2 === 1 ? [10, 8] : []);
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Kurofune ocean horizon waves along lower third
      ctx.save();
      ctx.strokeStyle = theme.secondary;
      ctx.lineWidth = 2;
      for (let wave = 0; wave < 3; wave++) {
        ctx.globalAlpha = 0.28 + wave * 0.12;
        ctx.beginPath();
        const baseY = h * (0.72 + wave * 0.06);
        for (let x = 0; x <= w; x += 24) {
          const amp = 8 + bass * 22 + s.beatPulse * 10;
          const y = baseY + Math.sin(x * 0.015 + timeSec * (2.6 + wave * 0.7) + wave) * amp;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();

      // Active SFX & beat ripples
      this.ripples = this.ripples.filter(rp => (now - rp.born) < rp.life);
      for (const rp of this.ripples) {
        const p = (now - rp.born) / rp.life;
        ctx.save();
        ctx.strokeStyle = rp.color;
        ctx.globalAlpha = (1 - p) * 0.85;
        ctx.lineWidth = 4 * (1 - p) + 1;
        ctx.beginPath();
        ctx.arc(cx, cy, 90 + p * 420 * rp.scale, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Extracted clean Ryoma portrait centerpiece
      const portraitImg = theme.dark ? this.portraits.glow : this.portraits.ink;
      const vermilionImg = this.portraits.vermilion;
      const size = Math.min(w, h) * (0.62 + s.beatPulse * 0.025);
      const px = cx - size / 2;
      const py = cy - size / 2 - 22;
      if (vermilionImg && vermilionImg.complete && vermilionImg.naturalWidth > 0) {
        ctx.save();
        ctx.globalAlpha = 0.35 + s.beatPulse * 0.45;
        ctx.drawImage(vermilionImg, px + 6 + s.beatPulse * 5, py + 4, size, size);
        ctx.restore();
      }
      if (portraitImg && portraitImg.complete && portraitImg.naturalWidth > 0) {
        ctx.save();
        if (theme.dark) ctx.globalCompositeOperation = 'lighten';
        ctx.drawImage(portraitImg, px, py, size, size);
        ctx.restore();
      }

      // FFT Spectrum brush bars along bottom
      const barCount = 48;
      const barW = (w - 120) / barCount;
      for (let i = 0; i < barCount; i++) {
        const binVal = (this.playing && !this.usingElementFallback)
          ? (this.fftBins[i * 2] / 255)
          : Math.max(0.06, energy * (0.5 + 0.5 * Math.sin(timeSec * 6 + i * 0.45)));
        const bh = 8 + binVal * 95;
        ctx.fillStyle = i % 3 === 0 ? theme.accent : theme.fg;
        ctx.globalAlpha = 0.82;
        ctx.fillRect(60 + i * barW, h - 24 - bh, Math.max(4, barW - 4), bh);
      }
      ctx.globalAlpha = 1;

      // Dynamic Hanko Stamp Hits
      this.stamps = this.stamps.filter(st => (now - st.born) < st.life);
      for (const st of this.stamps) {
        const p = (now - st.born) / st.life;
        const pop = p < 0.15 ? (0.7 + 0.3 * (p / 0.15)) : 1;
        ctx.save();
        ctx.translate(st.x * w, st.y * h);
        ctx.rotate(st.rot);
        ctx.scale(pop, pop);
        ctx.globalAlpha = Math.max(0, 1 - p);
        ctx.strokeStyle = st.color;
        ctx.lineWidth = 3;
        ctx.strokeRect(-42, -42, 84, 84);
        ctx.fillStyle = st.color;
        ctx.font = '900 28px "Zen Old Mincho", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(st.kanji, 0, 2);
        ctx.restore();
      }

      // Double coaster frame + Act HUD inside canvas
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 3;
      ctx.strokeRect(18, 18, w - 36, h - 36);
      ctx.lineWidth = 1;
      ctx.strokeRect(26, 26, w - 52, h - 52);

      if (s.act) {
        ctx.fillStyle = theme.fg;
        ctx.font = '900 24px "Zen Old Mincho", serif';
        ctx.textAlign = 'left';
        ctx.fillText(s.act.jp_title, 44, 60);
        ctx.fillStyle = theme.accent;
        ctx.font = '700 13px "Archivo", sans-serif';
        ctx.fillText(s.act.en_title + '  ·  ' + formatSec(timeSec), 44, 82);
        this.onActChange(s.act, energy, timeSec, this);
      }

      ctx.restore();
    }
  }

  global.RyomaLiveStage = RyomaLiveStage;
})(window);
