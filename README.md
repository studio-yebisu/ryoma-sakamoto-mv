# 龍馬黎明 — RYOMA REIMEI

Local Music Video & Woodblock-Editorial Web Exhibition celebrating Sakamoto Ryoma (*"土佐の偉人 — 日本近代化に大きな足跡を残した男 / A man who left a big footprint in the modernization of Japan"*).

- **Live Exhibition**: https://studio-yebisu.github.io/ryoma-sakamoto-mv/
- **Third-Party & Font Notices**: [THIRD_PARTY_NOTICES.txt](./THIRD_PARTY_NOTICES.txt)

## Features

- **Woodblock Hero Poster (`#poster`)**: Extracted Sakamoto Ryoma coaster portrait layered with vermilion registration ink, `トンボ` crop marks, and **暗転 Theater Mode** (`data-hall="night"`).
- **Dual Cinema Deck (`#cinema`)**:
  - **Rendered 1080p60 Master**: Streaming `1920x1080` 60fps H.264/AAC MV (`assets/video/ryoma_mv_web.mp4`, `75.08s`, `24.21 MB`) with 5-Act chapter jump buttons and synced bilingual quote ribbon.
  - **Live JIZURA Canvas**: Real-time 60fps HTML5 Canvas + Web Audio `AnalyserNode` playing `assets/audio/master.m4a` (`master.mp3` fallback), 3 switchable plate palettes (`土佐朱墨`, `黒船漆黒`, `黎明金箔`), and 4 playable **Earshot SFX** pads (`太鼓`, `潮風`, `印章`, `黎明`).
- **Five-Act Woodblock Chronicle (`#chronicle`)**: 5 historical 16:9 woodblock-editorial plates aligned to measured audio downbeats with click-to-jump playback.

## 100% Local Production Toolchain

All audio, artwork, video frames, and typography subsets were produced locally with zero cloud generation APIs and zero external CDN requests:

- **Music Score (RTX 4090)**: Local `YuE2-3B` instrumental synthesis (`75.08s`, `127.66 BPM`, mastered to `-14.00 LUFS` / `-1.25 dBTP`).
- **Sound Effects (CPU)**: Deterministic `Earshot` 48 kHz / 24-bit WAV synthesis (`taiko_hit.wav`, `wind_whoosh.wav`, `stamp_snap.wav`, `blade_shimmer.wav`).
- **Portrait & Plates (Local CPU)**: Perspective-rectified Sakamoto Ryoma woodblock portrait isolation and 1344x768 woodblock-editorial plate composition (`plate_01..05.png`). ComfyUI port `8190` stayed reserved for background jobs, so Qwen Image 2.1 and MiniMax H3 were not used.
- **MV & Typography**: Deterministic 60fps Playwright Canvas + FFmpeg JIZURA MV pipeline (`1920x1080` BT.709 H.264/AAC) and locally subsetted SIL OFL 1.1 WOFF2 fonts (`Dela Gothic One`, `Zen Old Mincho`, `Archivo`, `M PLUS 1 Code`).

## Non-Commercial & Third-Party License Notice

This project includes audio generated with non-commercial model weights and open-licensed assets. Do not use the YuE2 audio assets commercially.

- **YuE2-3B / YuE2-Vae**: Creative Commons Attribution-NonCommercial 4.0 International (`CC BY-NC 4.0`)
- **Earshot Sound Effects**: MIT License
- **Embedded Fonts**: SIL Open Font License Version 1.1 (`OFL-1.1`)

See [THIRD_PARTY_NOTICES.txt](./THIRD_PARTY_NOTICES.txt) and `assets/fonts/OFL-*.txt` for full license texts.
