// 제타 몰입 — Web Audio 합성 엔진
// 외부 사운드 파일 없이 노이즈/오실레이터/필터/LFO를 조합해 무드별 배경음을 실시간 합성한다.
import type { MoodKey } from "./moods";

const MASTER_HEADROOM = 0.6; // 합성음이 클리핑되지 않게 마스터 게인에 주는 여유
const FADE_IN_SEC = 1.3; // 새 무드가 서서히 올라오는 시간(크로스페이드 인)
const FADE_OUT_SEC = 1.0; // 이전 무드가 사라지는 시간
const DISPOSE_MS = FADE_OUT_SEC * 1000 + 300; // 페이드가 끝난 뒤 노드 정리(여유 300ms) — FADE_OUT_SEC 에서 파생

// 정리 대상: 멈춰야 하는 음원 노드(oscillator·bufferSource·constantSource = 전부 AudioScheduledSourceNode),
// 또는 예약 타이머를 끄는 함수. (연결만 된 gain/filter 는 disposables 에 넣지 않는다)
type Disposable = AudioScheduledSourceNode | (() => void);
type Builder = (ctx: AudioContext, out: GainNode, pink: AudioBuffer) => Disposable[];

function makePinkNoise(ctx: AudioContext, seconds: number): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179;
    b1 = 0.99332 * b1 + w * 0.0750759;
    b2 = 0.969 * b2 + w * 0.153852;
    b3 = 0.8665 * b3 + w * 0.3104856;
    b4 = 0.55 * b4 + w * 0.5329522;
    b5 = -0.7616 * b5 - w * 0.016898;
    d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
    b6 = w * 0.115926;
  }
  return buf;
}

function lfo(ctx: AudioContext, freq: number, min: number, max: number, target: AudioParam): Disposable[] {
  const osc = ctx.createOscillator(); osc.type = "sine"; osc.frequency.value = freq;
  const depth = ctx.createGain(); depth.gain.value = (max - min) / 2;
  const base = ctx.createConstantSource(); base.offset.value = (max + min) / 2;
  osc.connect(depth).connect(target);
  base.connect(target);
  osc.start(); base.start();
  return [osc, base];
}

function scheduleRandom(minSec: number, maxSec: number, fn: () => void): () => void {
  let stopped = false; let id: ReturnType<typeof setTimeout>;
  const tick = () => { if (stopped) return; fn(); id = setTimeout(tick, (minSec + Math.random() * (maxSec - minSec)) * 1000); };
  id = setTimeout(tick, (minSec * 0.4 + Math.random() * minSec) * 1000);
  return () => { stopped = true; clearTimeout(id); };
}

function burst(ctx: AudioContext, out: GainNode, buf: AudioBuffer, dur: number, lp: number, vol: number, attack: number) {
  const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = lp;
  const g = ctx.createGain(); g.gain.value = 0;
  s.connect(f).connect(g).connect(out);
  const t = ctx.currentTime;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.start(t); s.stop(t + dur + 0.05);
}

function tone(ctx: AudioContext, out: GainNode, freq: number, dur: number, vol: number, type: OscillatorType = "sine", glide = 0) {
  const o = ctx.createOscillator(); o.type = type;
  const g = ctx.createGain(); g.gain.value = 0;
  o.connect(g).connect(out);
  const t = ctx.currentTime;
  o.frequency.setValueAtTime(freq, t);
  if (glide) o.frequency.exponentialRampToValueAtTime(freq * glide, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + Math.min(0.03, dur * 0.3));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.start(t); o.stop(t + dur + 0.05);
}

function reedTone(ctx: AudioContext, out: GainNode, freq: number, dur: number, vol: number) {
  const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = freq;
  const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = freq * 2.2; bp.Q.value = 4;
  const g = ctx.createGain(); g.gain.value = 0;
  o.connect(bp).connect(g).connect(out);
  const t = ctx.currentTime;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.03);
  g.gain.setValueAtTime(vol, t + dur * 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.start(t); o.stop(t + dur + 0.05);
}

function noiseLoop(ctx: AudioContext, buf: AudioBuffer) {
  const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; return s;
}

// Record<MoodKey, …> 라서 10개 무드 전부 빌더가 있어야 하고, MOODS 와 키가 어긋나면 컴파일 에러.
const BUILDERS: Record<MoodKey, Builder> = {
  rain(ctx, out, pink) {
    const src = noiseLoop(ctx, pink);
    const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 420;
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1800; bp.Q.value = 0.4;
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(hp).connect(bp).connect(g).connect(out); src.start();
    const thunder = scheduleRandom(10, 24, () => burst(ctx, out, pink, 1.9, 420, 0.42, 0.06));
    return [src, ...lfo(ctx, 0.08, 0.75, 1.0, g.gain), thunder];
  },
  night(ctx, out, pink) {
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 600;
    const g = ctx.createGain(); g.gain.value = 0;
    const o1 = ctx.createOscillator(); o1.type = "sine"; o1.frequency.value = 98;
    const o2 = ctx.createOscillator(); o2.type = "sine"; o2.frequency.value = 147;
    o1.connect(lp); o2.connect(lp); lp.connect(g).connect(out); o1.start(); o2.start();
    const n = noiseLoop(ctx, pink);
    const nlp = ctx.createBiquadFilter(); nlp.type = "lowpass"; nlp.frequency.value = 2200;
    const ng = ctx.createGain(); ng.gain.value = 0.05;
    n.connect(nlp).connect(ng).connect(out); n.start();
    const crick = scheduleRandom(2.5, 6, () => {
      tone(ctx, out, 4300, 0.08, 0.045, "sine");
      setTimeout(() => tone(ctx, out, 4300, 0.08, 0.04, "sine"), 110);
    });
    return [o1, o2, n, ...lfo(ctx, 0.06, 0.18, 0.3, g.gain), crick];
  },
  cafe(ctx, out, pink) {
    const g = ctx.createGain(); g.gain.value = 0;
    const src = noiseLoop(ctx, pink);
    const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 180;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 0;
    const murmur = ctx.createGain(); murmur.gain.value = 0.6;
    src.connect(hp).connect(lp).connect(murmur).connect(g);
    const pad = ctx.createOscillator(); pad.type = "sine"; pad.frequency.value = 174.6;
    const padg = ctx.createGain(); padg.gain.value = 0.045;
    pad.connect(padg).connect(g);
    g.connect(out); src.start(); pad.start();
    return [src, pad, ...lfo(ctx, 0.18, 0.4, 0.62, g.gain), ...lfo(ctx, 0.1, 320, 500, lp.frequency)];
  },
  tension(ctx, out) {
    const g = ctx.createGain(); g.gain.value = 0;
    const o1 = ctx.createOscillator(); o1.type = "sawtooth"; o1.frequency.value = 98;
    const o1f = ctx.createBiquadFilter(); o1f.type = "lowpass"; o1f.frequency.value = 420;
    o1.connect(o1f).connect(g);
    const o2 = ctx.createOscillator(); o2.type = "sine"; o2.frequency.value = 138.59;
    const o2g = ctx.createGain(); o2g.gain.value = 0.5; o2.connect(o2g).connect(g);
    const o3 = ctx.createOscillator(); o3.type = "sine"; o3.frequency.value = 392;
    const o3g = ctx.createGain(); o3g.gain.value = 0.07; o3.connect(o3g).connect(g);
    g.connect(out); o1.start(); o2.start(); o3.start();
    return [o1, o2, o3, ...lfo(ctx, 0.07, 0.4, 0.85, g.gain)];
  },
  ocean(ctx, out, pink) {
    const src = noiseLoop(ctx, pink);
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 0;
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(lp).connect(g).connect(out); src.start();
    return [src, ...lfo(ctx, 0.1, 0.2, 0.95, g.gain), ...lfo(ctx, 0.1, 500, 1400, lp.frequency)];
  },
  warm(ctx, out) {
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1400;
    const g = ctx.createGain(); g.gain.value = 0;
    const oscs: OscillatorNode[] = [];
    [220, 277.18, 329.63].forEach((f) => {
      [-0.5, 0.5].forEach((d) => {
        const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = f + d;
        o.connect(lp); o.start(); oscs.push(o);
      });
    });
    lp.connect(g).connect(out);
    const twk = scheduleRandom(4.5, 9, () => {
      const notes = [659.25, 783.99, 880, 1046.5];
      let k = 0;
      const play = () => { if (k >= 3) return; tone(ctx, out, notes[k + Math.floor(Math.random() * 2)]!, 1.4, 0.05, "sine"); k += 1; setTimeout(play, 230); };
      play();
    });
    return [...oscs, ...lfo(ctx, 0.12, 0.15, 0.26, g.gain), twk];
  },
  forest(ctx, out, pink) {
    const wind = noiseLoop(ctx, pink);
    const wlp = ctx.createBiquadFilter(); wlp.type = "lowpass"; wlp.frequency.value = 0;
    const wg = ctx.createGain(); wg.gain.value = 0;
    wind.connect(wlp).connect(wg).connect(out); wind.start();
    const leaves = noiseLoop(ctx, pink);
    const lhp = ctx.createBiquadFilter(); lhp.type = "highpass"; lhp.frequency.value = 3500;
    const lg = ctx.createGain(); lg.gain.value = 0.02;
    leaves.connect(lhp).connect(lg).connect(out); leaves.start();
    const birds = scheduleRandom(2.5, 6, () => {
      const f = 1800 + Math.random() * 1400;
      tone(ctx, out, f, 0.16, 0.06, "sine", 1.25);
      if (Math.random() < 0.5) setTimeout(() => tone(ctx, out, f * 1.08, 0.13, 0.05, "sine", 1.2), 150);
    });
    return [wind, leaves, ...lfo(ctx, 0.07, 0.35, 0.7, wg.gain), ...lfo(ctx, 0.05, 320, 700, wlp.frequency), birds];
  },
  snow(ctx, out, pink) {
    const wind = noiseLoop(ctx, pink);
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 0;
    const g = ctx.createGain(); g.gain.value = 0;
    wind.connect(lp).connect(g).connect(out); wind.start();
    const air = noiseLoop(ctx, pink);
    const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 6500;
    const ag = ctx.createGain(); ag.gain.value = 0.012;
    air.connect(hp).connect(ag).connect(out); air.start();
    const twinkle = scheduleRandom(2.5, 6, () => {
      const notes = [1046.5, 1318.5, 1568, 2093];
      tone(ctx, out, notes[Math.floor(Math.random() * notes.length)]!, 1.9, 0.04, "sine");
    });
    return [wind, air, ...lfo(ctx, 0.05, 0.28, 0.6, g.gain), ...lfo(ctx, 0.04, 240, 520, lp.frequency), twinkle];
  },
  festival(ctx, out, pink) {
    const src = noiseLoop(ctx, pink);
    const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 240;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2000;
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(hp).connect(lp).connect(g).connect(out); src.start();
    const drum = scheduleRandom(0.48, 0.6, () => tone(ctx, out, 96, 0.2, 0.16, "sine", 0.55));
    const gong = scheduleRandom(3, 6, () => { tone(ctx, out, 880, 0.5, 0.05, "square"); tone(ctx, out, 1320, 0.4, 0.025, "square"); });
    const scale = [523.25, 587.33, 659.25, 783.99, 880];
    const phrase = [0, 2, 1, 2, 3, 2, 1];
    let mi = 0, mstop = false;
    const mtick = () => { if (mstop) return; reedTone(ctx, out, scale[phrase[mi % phrase.length]!]!, 0.3, 0.06); mi += 1; setTimeout(mtick, (mi % phrase.length === 0 ? 2.4 : 0.42) * 1000); };
    setTimeout(mtick, 700);
    const melody = () => { mstop = true; };
    return [src, ...lfo(ctx, 0.2, 0.4, 0.62, g.gain), drum, gong, melody];
  },
  mystic(ctx, out, pink) {
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1600;
    const g = ctx.createGain(); g.gain.value = 0;
    const oscs: OscillatorNode[] = [220, 277.18, 329.63].map((f, i) => {
      const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = f + (i - 1) * 0.4;
      o.connect(lp); o.start(); return o;
    });
    lp.connect(g).connect(out);
    const sh = noiseLoop(ctx, pink);
    const shp = ctx.createBiquadFilter(); shp.type = "highpass"; shp.frequency.value = 5000;
    const shg = ctx.createGain(); shg.gain.value = 0.02;
    sh.connect(shp).connect(shg).connect(out); sh.start();
    const scale = [523.25, 587.33, 659.25, 783.99, 880];
    const bells = scheduleRandom(4, 9, () => {
      const f = scale[Math.floor(Math.random() * scale.length)]!;
      tone(ctx, out, f, 2.6, 0.08, "sine"); tone(ctx, out, f * 2, 2.3, 0.03, "sine");
    });
    return [...oscs, sh, ...lfo(ctx, 0.08, 0.16, 0.3, g.gain), bells];
  },
};

type Unit = { key: MoodKey; out: GainNode; disposables: Disposable[] };

export class Ambience {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private pink: AudioBuffer | null = null;
  private volume = 0.6;
  private current: Unit | null = null;

  private ensure() {
    if (this.ctx) return;
    const AC: typeof AudioContext =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.volume * MASTER_HEADROOM;
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 64;
    this.analyser.smoothingTimeConstant = 0.82;
    this.master.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
    this.pink = makePinkNoise(this.ctx, 4);
  }

  getAnalyser() { return this.analyser; }

  setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.volume * MASTER_HEADROOM, this.ctx.currentTime, 0.05);
  }

  async play(key: string) {
    this.ensure();
    const ctx = this.ctx!;
    if (ctx.state === "suspended") { try { await ctx.resume(); } catch { /* noop */ } }
    // play 는 외부(저장소)에서 온 문자열을 받는 경계 → 여기서 한 번만 MoodKey 로 검증하고,
    // 이후 코드·상태는 전부 MoodKey 로 다룬다.
    const moodKey = key as MoodKey;
    const builder = BUILDERS[moodKey];
    if (!builder) return; // 모르는 키면 무시
    if (this.current && this.current.key === moodKey) return;
    const t = ctx.currentTime;
    const out = ctx.createGain(); out.gain.value = 0; out.connect(this.master!);
    const disposables = builder(ctx, out, this.pink!);
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(1, t + FADE_IN_SEC);
    const prev = this.current;
    this.current = { key: moodKey, out, disposables };
    if (prev) this.fadeOutAndStop(prev);
  }

  stop() {
    if (this.current) { this.fadeOutAndStop(this.current); this.current = null; }
  }

  private fadeOutAndStop(unit: Unit) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    try {
      unit.out.gain.cancelScheduledValues(t);
      unit.out.gain.setValueAtTime(unit.out.gain.value, t);
      unit.out.gain.linearRampToValueAtTime(0, t + FADE_OUT_SEC);
    } catch { /* noop */ }
    setTimeout(() => {
      for (const d of unit.disposables) {
        if (typeof d === "function") { try { d(); } catch { /* noop */ } }
        else { try { d.stop(); } catch { /* noop */ } try { d.disconnect(); } catch { /* noop */ } }
      }
      try { unit.out.disconnect(); } catch { /* noop */ }
    }, DISPOSE_MS);
  }

  get currentKey(): MoodKey | null { return this.current ? this.current.key : null; }
}
