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

    const rain = ctx.createBufferSource();
    rain.buffer = noiseBuffer(ctx, 3);
    rain.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 1400;
    band.Q.value = 0.6;
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.16;
    rain.connect(band).connect(rainGain).connect(musicGain);
    rain.start();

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
