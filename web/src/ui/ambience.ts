import type { Game } from "@/engine/game";
import { SFX_EVENT, type SfxName } from "@/engine/sfx";
import { clockRunning, timeLeftMs, TOAST_BONUS_EVENT } from "@/engine/clock";

/**
 * Âm thanh tổng hợp bằng WebAudio (không cần file): nền mưa + ù điện theo volMusic,
 * nhịp tim khi còn < 60s, và các tiếng ngắn cho sự kiện theo volSfx.
 * AudioContext chỉ tạo sau thao tác đầu tiên của người chơi (chính sách autoplay).
 */
export function mountAmbience(game: Game): void {
  let ctx: AudioContext | null = null;
  let musicGain: GainNode | null = null;
  let sfxGain: GainNode | null = null;
  let nextBeatAt = 0;

  const noiseBuffer = (ac: AudioContext, seconds: number) => {
    const buf = ac.createBuffer(1, ac.sampleRate * seconds, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  };

  // Nhiễu hồng (Paul Kellet): nghe tự nhiên hơn nhiễu trắng, ít chói
  const pinkBuffer = (ac: AudioContext, seconds: number) => {
    const buf = ac.createBuffer(1, ac.sampleRate * seconds, ac.sampleRate);
    const d = buf.getChannelData(0);
    let b0 = 0,
      b1 = 0,
      b2 = 0,
      b3 = 0,
      b4 = 0,
      b5 = 0,
      b6 = 0;
    for (let i = 0; i < d.length; i++) {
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
  };

  const start = () => {
    if (ctx) return;
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    ctx = new Ctor();
    musicGain = ctx.createGain();
    sfxGain = ctx.createGain();
    musicGain.connect(ctx.destination);
    sfxGain.connect(ctx.destination);

    // Mưa gồm 3 lớp: ào ạt (nhiễu hồng, dải giữa), lạo xạo trên kính (dải cao), rền thấp từ xa.
    const layer = (
      seconds: number,
      type: BiquadFilterType,
      freq: number,
      q: number,
      gain: number,
      pink: boolean,
    ) => {
      const src = ctx!.createBufferSource();
      src.buffer = pink ? pinkBuffer(ctx!, seconds) : noiseBuffer(ctx!, seconds);
      src.loop = true;
      const filt = ctx!.createBiquadFilter();
      filt.type = type;
      filt.frequency.value = freq;
      filt.Q.value = q;
      const g = ctx!.createGain();
      g.gain.value = gain;
      // Cường độ mưa dập dìu chậm, không đều như tiếng máy
      const lfo = ctx!.createOscillator();
      lfo.frequency.value = 0.07 + Math.random() * 0.09;
      const lfoAmt = ctx!.createGain();
      lfoAmt.gain.value = gain * 0.35;
      lfo.connect(lfoAmt).connect(g.gain);
      lfo.start();
      src.connect(filt).connect(g).connect(musicGain!);
      src.start(0, Math.random() * seconds);
    };
    layer(7, "bandpass", 900, 0.4, 0.2, true);
    layer(5, "highpass", 4200, 0.7, 0.025, false);
    layer(9, "lowpass", 220, 0.7, 0.11, true);

    // Giọt mưa rơi lộp độp trên kính, ngắt quãng ngẫu nhiên
    const drip = () => {
      if (ctx && musicGain && game.save.stage !== "title") {
        const o = ctx.createOscillator();
        o.type = "sine";
        const t0 = ctx.currentTime;
        const f0 = 1500 + Math.random() * 1800;
        o.frequency.setValueAtTime(f0, t0);
        o.frequency.exponentialRampToValueAtTime(f0 * 0.5, t0 + 0.05);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.012 + Math.random() * 0.02, t0 + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.06);
        o.connect(g).connect(musicGain);
        o.start(t0);
        o.stop(t0 + 0.08);
      }
      window.setTimeout(drip, 90 + Math.random() * 380);
    };
    drip();

    // Sấm xa thỉnh thoảng
    const thunder = () => {
      if (ctx && musicGain && game.save.stage !== "title") {
        const src = ctx.createBufferSource();
        src.buffer = pinkBuffer(ctx, 4);
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 160;
        const g = ctx.createGain();
        const t0 = ctx.currentTime;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.35, t0 + 0.6);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 4);
        src.connect(lp).connect(g).connect(musicGain);
        src.start(t0);
      }
      window.setTimeout(thunder, 25_000 + Math.random() * 40_000);
    };
    window.setTimeout(thunder, 12_000);

    const hum = ctx.createOscillator();
    hum.type = "sine";
    hum.frequency.value = 55;
    const humGain = ctx.createGain();
    humGain.gain.value = 0.05;
    hum.connect(humGain).connect(musicGain);
    hum.start();
    syncLevels();
  };

  const syncLevels = () => {
    if (!ctx || !musicGain || !sfxGain) return;
    const live = game.save.stage !== "title";
    const t = ctx.currentTime;
    musicGain.gain.setTargetAtTime(live ? game.save.settings.volMusic : 0, t, 0.4);
    sfxGain.gain.setTargetAtTime(game.save.settings.volSfx, t, 0.05);
  };

  const tone = (
    freq: number,
    dur: number,
    opts: { type?: OscillatorType; at?: number; vol?: number; slideTo?: number } = {},
  ) => {
    if (!ctx || !sfxGain) return;
    const t0 = ctx.currentTime + (opts.at ?? 0);
    const osc = ctx.createOscillator();
    osc.type = opts.type ?? "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (opts.slideTo) osc.frequency.exponentialRampToValueAtTime(opts.slideTo, t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(opts.vol ?? 0.3, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(sfxGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  };

  const crackle = (dur: number, vol: number) => {
    if (!ctx || !sfxGain) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(ctx, dur);
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 2500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    src.connect(hp).connect(g).connect(sfxGain);
    src.start();
  };

  const play = (name: SfxName | "bonus" | "beat") => {
    if (!ctx) return;
    switch (name) {
      case "solve":
        tone(523, 0.25, { type: "triangle" });
        tone(659, 0.25, { type: "triangle", at: 0.09 });
        tone(784, 0.45, { type: "triangle", at: 0.18 });
        break;
      case "wrong":
        tone(140, 0.28, { type: "square", vol: 0.12 });
        break;
      case "spark":
        crackle(0.35, 0.5);
        tone(90, 0.3, { type: "sawtooth", vol: 0.12 });
        break;
      case "secret":
        tone(880, 0.6, { vol: 0.12 });
        tone(1318, 0.8, { vol: 0.08, at: 0.12 });
        break;
      case "bonus":
        tone(660, 0.18, { type: "triangle", vol: 0.2, slideTo: 990 });
        break;
      case "pickup":
        tone(1046, 0.12, { type: "triangle", vol: 0.15 });
        break;
      case "alarm":
        for (let i = 0; i < 4; i++)
          tone(880, 0.32, { type: "square", vol: 0.12, at: i * 0.4, slideTo: 620 });
        break;
      case "beat":
        tone(62, 0.16, { vol: 0.5 });
        tone(58, 0.18, { vol: 0.4, at: 0.2 });
        break;
    }
  };

  const unlock = () => {
    start();
    void ctx?.resume();
  };
  window.addEventListener("pointerdown", unlock, { passive: true });
  window.addEventListener("keydown", unlock);

  window.addEventListener(SFX_EVENT, (ev) => {
    const name = (ev as CustomEvent<{ name: SfxName }>).detail?.name;
    if (name) play(name);
  });
  window.addEventListener(TOAST_BONUS_EVENT, () => play("bonus"));
  game.subscribe(syncLevels);

  // Nhịp tim: nhanh dần khi đồng hồ cạn (60s → 0s: 1.1s → 0.45s mỗi nhịp)
  window.setInterval(() => {
    if (!ctx || document.hidden || !clockRunning(game.save)) return;
    const left = timeLeftMs(game.save);
    if (left > 60_000) return;
    const now = performance.now();
    if (now < nextBeatAt) return;
    play("beat");
    nextBeatAt = now + 450 + (left / 60_000) * 650;
  }, 100);
}
