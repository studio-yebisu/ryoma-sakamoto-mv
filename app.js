(function (global) {
  'use strict';

  const FALLBACK_SCORE = {
    title: '龍馬黎明 — RYOMA REIMEI',
    duration_sec: 75.08,
    fps: 60,
    bpm: 127.66,
    sections: [
      {
        id: 'act1_tosa',
        index: 1,
        jp_title: '一、土佐・脱藩',
        en_title: 'I. TOSA & DEPARTURE',
        quote_jp: '世の人は我を何とも言わば言え、我が成す事は我のみぞ知る',
        quote_en: 'Let the world say what it will; only I know what I must accomplish.',
        start_sec: 0.0,
        end_sec: 15.55
      },
      {
        id: 'act2_kurofune',
        index: 2,
        jp_title: '二、黒船・桂浜',
        en_title: 'II. BLACK SHIPS & KATSURAHAMA',
        quote_jp: '太平洋の波涛を越えて、日本の夜明けを見よ',
        quote_en: "Look beyond the surging waves of the Pacific toward Japan's dawn.",
        start_sec: 15.55,
        end_sec: 30.43
      },
      {
        id: 'act3_kaientai',
        index: 3,
        jp_title: '三、海援隊・薩長同盟',
        en_title: 'III. KAIENTAI & THE ALLIANCE',
        quote_jp: '敵をも結び、海を拓き、時代の鎖を解き放つ',
        quote_en: 'Uniting rivals, opening the seas, breaking the chains of an isolated age.',
        start_sec: 30.43,
        end_sec: 43.45
      },
      {
        id: 'act4_hassaku',
        index: 4,
        jp_title: '四、船中八策',
        en_title: 'IV. EIGHT PROPOSALS ABOARD',
        quote_jp: '大政奉還と万民の議会、新しき国の礎を船上に描く',
        quote_en: 'Drafting the blueprint of a modern nation upon restless waters.',
        start_sec: 43.45,
        end_sec: 58.33
      },
      {
        id: 'act5_reimei',
        index: 5,
        jp_title: '五、黎明の足跡',
        en_title: 'V. FOOTPRINT AT DAWN',
        quote_jp: '日本近代化に大きな足跡を残した男 — その志は今も脈打つ',
        quote_en: 'A man who left a big footprint in the modernization of Japan — his spirit still fascinates.',
        start_sec: 58.33,
        end_sec: 75.08
      }
    ]
  };

  function fmtTime(sec, precision) {
    const s = Math.max(0, Number(sec) || 0);
    const m = Math.floor(s / 60);
    const rem = (s % 60).toFixed(precision || 2).padStart(precision ? 3 + precision : 2, '0');
    return String(m).padStart(2, '0') + ':' + rem;
  }

  async function loadScoreSync() {
    try {
      const resp = await global.fetch('assets/data/score_sync.json');
      if (resp.ok) return await resp.json();
    } catch (_err) {
      // Offline file:// fallback uses score_sync_embed.js.
    }
    return global.RYOMA_SCORE_SYNC || FALLBACK_SCORE;
  }

  function wirePlateFallbacks() {
    const imgs = document.querySelectorAll('.act-plate-img');
    imgs.forEach((img) => {
      img.addEventListener('error', () => {
        const fb = img.dataset.fallback;
        if (fb && !img.dataset.fallbackApplied) {
          img.dataset.fallbackApplied = '1';
          img.src = fb;
        }
      });
    });
  }

  function checkFonts() {
    const badge = document.getElementById('font-status');
    if (!badge) return;
    if (!document.fonts || !document.fonts.ready) {
      badge.textContent = 'FONTS READY';
      return;
    }
    document.fonts.ready.then(() => {
      const families = ['Dela Gothic One', 'Zen Old Mincho', 'Archivo', 'M PLUS 1 Code'];
      const loaded = families.filter((f) => document.fonts.check('16px "' + f + '"'));
      badge.textContent = loaded.length === families.length
        ? 'OFL 1.1 FONTS 4/4'
        : 'FONTS ' + loaded.length + '/4';
    });
  }

  async function init() {
    wirePlateFallbacks();
    checkFonts();

    const score = await loadScoreSync();
    const sections = score.sections || FALLBACK_SCORE.sections;
    const duration = score.duration_sec || 75.08;

    const root = document.documentElement;
    const hallBtn = document.getElementById('hall-toggle-btn');
    const heroTheaterBtn = document.getElementById('hero-theater-btn');
    const mvTheaterBtn = document.getElementById('mv-theater-btn');
    const motionBtn = document.getElementById('motion-toggle-btn');
    const themeMeta = document.getElementById('theme-color-meta');
    const headerActPill = document.getElementById('header-act-pill');
    const liveStatus = document.getElementById('app-live-status');

    const tabVideo = document.getElementById('tab-video');
    const tabLive = document.getElementById('tab-live');
    const panelVideo = document.getElementById('panel-video');
    const panelLive = document.getElementById('panel-live');

    const videoEl = document.getElementById('mv-video');
    const pendingBanner = document.getElementById('mv-pending-banner');
    const mvSwitchLiveBtn = document.getElementById('mv-switch-live-btn');
    const mvPlayBtn = document.getElementById('mv-play-btn');
    const mvBackBtn = document.getElementById('mv-back-btn');
    const mvFwdBtn = document.getElementById('mv-fwd-btn');
    const mvMuteBtn = document.getElementById('mv-mute-btn');
    const mvFsBtn = document.getElementById('mv-fs-btn');
    const mvChapterBar = document.getElementById('mv-chapter-bar');

    const mvActBadge = document.getElementById('mv-act-badge');
    const mvTimeReadout = document.getElementById('mv-time-readout');
    const mvQuoteJp = document.getElementById('mv-quote-jp');
    const mvQuoteEn = document.getElementById('mv-quote-en');
    const mvProgressFill = document.getElementById('mv-act-progress-fill');

    const liveStage = new global.RyomaLiveStage({
      canvas: document.getElementById('jizura-canvas'),
      audioEl: document.getElementById('live-audio-el'),
      score: score,
      onActChange: (act, energy, t, stageRef) => {
        const stg = stageRef || liveStage;
        const dur = stg.getDuration();
        const actEl = document.getElementById('live-act-badge');
        const energyEl = document.getElementById('live-energy-badge');
        const timeEl = document.getElementById('live-time');
        const seekEl = document.getElementById('live-seek');
        const playBtn = document.getElementById('live-play-btn');
        if (actEl && act) actEl.textContent = act.jp_title;
        if (energyEl) energyEl.textContent = 'ENERGY ' + energy.toFixed(2);
        if (timeEl) timeEl.textContent = fmtTime(t, 1) + ' / ' + fmtTime(dur, 1);
        if (seekEl && !seekEl.matches(':active')) {
          seekEl.max = String(dur);
          seekEl.value = String(t);
        }
        if (playBtn) {
          playBtn.setAttribute('aria-pressed', String(stg.playing));
          playBtn.textContent = stg.playing ? 'PAUSE LIVE STAGE' : 'PLAY LIVE STAGE';
        }
      },
      onStatus: (msg) => {
        const st = document.getElementById('live-status-text');
        if (st) st.textContent = msg;
      }
    });

    const liveBpmBadge = document.getElementById('live-bpm-badge');
    if (liveBpmBadge && score.bpm) liveBpmBadge.textContent = score.bpm.toFixed(2) + ' BPM';

    function setHall(mode) {
      const isNight = mode === 'night';
      root.dataset.hall = isNight ? 'night' : 'day';
      if (themeMeta) themeMeta.content = isNight ? '#14110F' : '#F4EFE6';
      [hallBtn, heroTheaterBtn, mvTheaterBtn].forEach((btn) => {
        if (btn) btn.setAttribute('aria-pressed', String(isNight));
      });
      if (liveStatus) liveStatus.textContent = isNight ? 'Theater Mode enabled' : 'Washi Day Mode enabled';
    }

    function toggleHall() {
      setHall(root.dataset.hall === 'night' ? 'day' : 'night');
    }

    function setDeck(mode) {
      const isVideo = mode === 'video';
      root.dataset.deck = mode;
      tabVideo.setAttribute('aria-selected', String(isVideo));
      tabLive.setAttribute('aria-selected', String(!isVideo));
      panelVideo.hidden = !isVideo;
      panelLive.hidden = isVideo;
      if (isVideo) {
        liveStage.pause();
      } else if (videoEl && !videoEl.paused) {
        videoEl.pause();
      }
      liveStage.drawFrame(liveStage.getCurrentTime());
    }

    function activeActForTime(t) {
      for (let i = 0; i < sections.length; i++) {
        if (t >= sections[i].start_sec && t <= sections[i].end_sec) return sections[i];
      }
      return sections[sections.length - 1] || sections[0];
    }

    function syncVideoHud() {
      if (!videoEl) return;
      const t = videoEl.currentTime || 0;
      const dur = (isFinite(videoEl.duration) && videoEl.duration > 0) ? videoEl.duration : duration;
      const act = activeActForTime(t);
      if (act) {
        if (mvActBadge) mvActBadge.textContent = act.jp_title;
        if (headerActPill) headerActPill.textContent = act.jp_title;
        if (mvQuoteJp) mvQuoteJp.textContent = act.quote_jp;
        if (mvQuoteEn) mvQuoteEn.textContent = act.quote_en;
        const span = Math.max(0.1, act.end_sec - act.start_sec);
        const pct = Math.min(100, Math.max(0, ((t - act.start_sec) / span) * 100));
        if (mvProgressFill) mvProgressFill.style.width = pct.toFixed(1) + '%';
        document.querySelectorAll('.chapter-btn').forEach((btn) => {
          btn.setAttribute('aria-current', String(btn.dataset.actId === act.id));
        });
      }
      if (mvTimeReadout) mvTimeReadout.textContent = fmtTime(t, 2) + ' / ' + fmtTime(dur, 2);
      if (mvPlayBtn) mvPlayBtn.textContent = videoEl.paused ? 'PLAY' : 'PAUSE';
      if (mvMuteBtn) {
        mvMuteBtn.setAttribute('aria-pressed', String(videoEl.muted));
        mvMuteBtn.textContent = videoEl.muted ? 'MUTED' : 'SOUND ON';
      }
    }

    function buildChaptersAndSyncCards() {
      if (mvChapterBar) {
        mvChapterBar.innerHTML = '';
        sections.forEach((sec, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'chapter-btn';
          btn.dataset.actId = sec.id;
          btn.setAttribute('aria-current', idx === 0 ? 'true' : 'false');
          btn.innerHTML = '<span class="chapter-btn-title">' + sec.jp_title + '</span>' +
            '<span class="chapter-btn-time">' + fmtTime(sec.start_sec, 1) + ' – ' + fmtTime(sec.end_sec, 1) + '</span>';
          btn.addEventListener('click', () => jumpToAct(sec.start_sec, true));
          mvChapterBar.appendChild(btn);
        });
      }

      document.querySelectorAll('.act-card').forEach((card, idx) => {
        const sec = sections[idx];
        if (!sec) return;
        const badge = card.querySelector('.act-time-badge');
        const btn = card.querySelector('.act-jump-btn');
        if (badge) badge.textContent = fmtTime(sec.start_sec, 1) + ' – ' + fmtTime(sec.end_sec, 1);
        if (btn) btn.dataset.jumpSec = String(sec.start_sec);
      });
    }

    function jumpToAct(sec, autoplay) {
      setDeck('video');
      const cinemaEl = document.getElementById('cinema');
      if (cinemaEl) cinemaEl.scrollIntoView({ behavior: root.dataset.motion === 'on' ? 'smooth' : 'auto' });
      if (videoEl) {
        const applyJump = () => {
          videoEl.currentTime = Math.max(0, Number(sec) || 0);
          syncVideoHud();
          if (autoplay) videoEl.play().catch(function () {});
        };
        if (videoEl.readyState >= 1) applyJump();
        else {
          videoEl.addEventListener('loadedmetadata', applyJump, { once: true });
          syncVideoHud();
        }
      }
    }

    buildChaptersAndSyncCards();
    syncVideoHud();

    // Theater & Motion controls
    [hallBtn, heroTheaterBtn, mvTheaterBtn].forEach((btn) => {
      if (btn) btn.addEventListener('click', toggleHall);
    });
    if (motionBtn) {
      motionBtn.addEventListener('click', () => {
        const next = root.dataset.motion === 'on' ? 'off' : 'on';
        root.dataset.motion = next;
        motionBtn.setAttribute('aria-pressed', String(next === 'on'));
        motionBtn.textContent = next === 'on' ? 'MOTION ON' : 'MOTION OFF';
      });
    }

    // Hero & Tab controls
    const heroPlayBtn = document.getElementById('hero-play-mv-btn');
    const heroLiveBtn = document.getElementById('hero-live-stage-btn');
    if (heroPlayBtn) heroPlayBtn.addEventListener('click', () => jumpToAct(0, true));
    if (heroLiveBtn) {
      heroLiveBtn.addEventListener('click', () => {
        setDeck('live');
        document.getElementById('cinema')?.scrollIntoView({ behavior: root.dataset.motion === 'on' ? 'smooth' : 'auto' });
        liveStage.play();
      });
    }
    if (tabVideo) tabVideo.addEventListener('click', () => setDeck('video'));
    if (tabLive) tabLive.addEventListener('click', () => setDeck('live'));
    if (mvSwitchLiveBtn) {
      mvSwitchLiveBtn.addEventListener('click', () => {
        setDeck('live');
        liveStage.play();
      });
    }

    // Video player controls & graceful pending fallback
    if (videoEl) {
      const sourceEl = videoEl.querySelector('source');
      const showPending = () => {
        if (pendingBanner) pendingBanner.hidden = false;
      };
      if (sourceEl) sourceEl.addEventListener('error', showPending);
      videoEl.addEventListener('error', showPending);
      if (videoEl.networkState === 3 || videoEl.error) showPending();
      videoEl.addEventListener('loadeddata', () => {
        if (pendingBanner) pendingBanner.hidden = true;
        syncVideoHud();
      });
      videoEl.addEventListener('timeupdate', syncVideoHud);
      videoEl.addEventListener('play', () => {
        liveStage.pause();
        syncVideoHud();
      });
      videoEl.addEventListener('pause', syncVideoHud);
      videoEl.addEventListener('volumechange', syncVideoHud);
    }

    if (mvPlayBtn && videoEl) {
      mvPlayBtn.addEventListener('click', () => {
        if (videoEl.paused) videoEl.play().catch(function () {});
        else videoEl.pause();
      });
    }
    if (mvBackBtn && videoEl) {
      mvBackBtn.addEventListener('click', () => {
        videoEl.currentTime = Math.max(0, videoEl.currentTime - 5);
        syncVideoHud();
      });
    }
    if (mvFwdBtn && videoEl) {
      mvFwdBtn.addEventListener('click', () => {
        videoEl.currentTime = Math.min(videoEl.duration || duration, videoEl.currentTime + 5);
        syncVideoHud();
      });
    }
    if (mvMuteBtn && videoEl) {
      mvMuteBtn.addEventListener('click', () => {
        videoEl.muted = !videoEl.muted;
        syncVideoHud();
      });
    }
    if (mvFsBtn && videoEl) {
      mvFsBtn.addEventListener('click', () => {
        if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
        else if (videoEl.requestFullscreen) videoEl.requestFullscreen().catch(function () {});
      });
    }

    // Live Stage controls & Earshot SFX pads
    const livePlayBtn = document.getElementById('live-play-btn');
    const liveSeek = document.getElementById('live-seek');
    const liveVolume = document.getElementById('live-volume');
    if (livePlayBtn) {
      livePlayBtn.addEventListener('click', () => {
        if (liveStage.playing) liveStage.pause();
        else liveStage.play();
      });
    }
    if (liveSeek) {
      liveSeek.addEventListener('input', () => liveStage.seek(Number(liveSeek.value)));
    }
    if (liveVolume) {
      liveVolume.addEventListener('input', () => liveStage.setVolume(Number(liveVolume.value)));
    }
    document.querySelectorAll('.theme-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const theme = btn.dataset.canvasTheme;
        document.querySelectorAll('.theme-btn').forEach((b) => {
          b.setAttribute('aria-pressed', String(b === btn));
        });
        root.dataset.theme = theme;
        liveStage.setTheme(theme);
      });
    });
    document.querySelectorAll('.sfx-pad').forEach((pad) => {
      pad.addEventListener('click', () => {
        pad.classList.remove('is-triggered');
        void pad.offsetWidth;
        pad.classList.add('is-triggered');
        global.setTimeout(() => pad.classList.remove('is-triggered'), 220);
        liveStage.triggerSfx(pad.dataset.sfxId, pad.dataset.sfxSrc);
      });
    });

    // Gallery Click-to-Jump
    document.querySelectorAll('.act-jump-btn').forEach((btn) => {
      btn.addEventListener('click', () => jumpToAct(Number(btn.dataset.jumpSec || 0), true));
    });

    // Notices modal
    const noticesDialog = document.getElementById('notices-dialog');
    const noticesOpenBtn = document.getElementById('notices-open-btn');
    const noticesCloseBtn = document.getElementById('notices-close-btn');
    const noticesPre = document.getElementById('notices-pre');
    if (noticesOpenBtn && noticesDialog) {
      noticesOpenBtn.addEventListener('click', async () => {
        try {
          const resp = await global.fetch('THIRD_PARTY_NOTICES.txt');
          if (resp.ok && noticesPre) noticesPre.textContent = await resp.text();
        } catch (_err) {
          if (noticesPre) {
            noticesPre.textContent = 'THIRD_PARTY_NOTICES.txt\n\n- Music: YuE2-3B (CC BY-NC 4.0)\n- SFX: Earshot (MIT License, Copyright 2026 Leon Lin)\n- Fonts: Dela Gothic One, Zen Old Mincho, Archivo, M PLUS 1 Code (SIL OFL 1.1)';
          }
        }
        noticesDialog.showModal();
      });
    }
    if (noticesCloseBtn && noticesDialog) {
      noticesCloseBtn.addEventListener('click', () => noticesDialog.close());
    }

    // Keyboard shortcuts (Space, ArrowLeft, ArrowRight, F, T, 1-5)
    document.addEventListener('keydown', (ev) => {
      if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
      const tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      const key = ev.key.toLowerCase();

      if (key === 't') {
        ev.preventDefault();
        toggleHall();
      } else if (key === 'f' && root.dataset.deck === 'video' && videoEl) {
        ev.preventDefault();
        if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
        else if (videoEl.requestFullscreen) videoEl.requestFullscreen().catch(function () {});
      } else if (ev.key === 'ArrowLeft') {
        ev.preventDefault();
        if (root.dataset.deck === 'live') liveStage.seek(liveStage.getCurrentTime() - 5);
        else if (videoEl) {
          videoEl.currentTime = Math.max(0, videoEl.currentTime - 5);
          syncVideoHud();
        }
      } else if (ev.key === 'ArrowRight') {
        ev.preventDefault();
        if (root.dataset.deck === 'live') liveStage.seek(liveStage.getCurrentTime() + 5);
        else if (videoEl) {
          videoEl.currentTime = Math.min(videoEl.duration || duration, videoEl.currentTime + 5);
          syncVideoHud();
        }
      } else if (ev.key === ' ' && tag !== 'button' && tag !== 'a') {
        ev.preventDefault();
        if (root.dataset.deck === 'live') {
          if (liveStage.playing) liveStage.pause();
          else liveStage.play();
        } else if (videoEl) {
          if (videoEl.paused) videoEl.play().catch(function () {});
          else videoEl.pause();
        }
      } else if (['1', '2', '3', '4', '5'].includes(key)) {
        const idx = Number(key) - 1;
        if (sections[idx]) {
          ev.preventDefault();
          jumpToAct(sections[idx].start_sec, false);
        }
      }
    });

    root.dataset.appReady = 'true';
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
