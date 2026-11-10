/** Waveform/spectrum từ remote MediaStream (AnalyserNode). */

export function createVisualizer(canvas, opts = {}) {
  const reduced =
    opts.reducedMotion ??
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let audioCtx = null;
  let analyser = null;
  let source = null;
  let raf = 0;
  let mode = "wave";

  const ctx = canvas.getContext("2d");

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || 640;
    const h = canvas.clientHeight || 88;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawIdle() {
    resize();
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = "#2a3344";
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();
  }

  function frame() {
    if (!analyser) return;
    resize();
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    ctx.clearRect(0, 0, w, h);

    if (reduced) {
      const data = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i += 1) sum += data[i];
      const avg = sum / data.length / 255;
      ctx.fillStyle = `rgba(143,173,122,${0.15 + avg * 0.5})`;
      ctx.fillRect(0, h * (1 - avg), w, h * avg);
      raf = requestAnimationFrame(frame);
      return;
    }

    if (mode === "spectrum") {
      const data = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(data);
      const bars = 48;
      const step = Math.floor(data.length / bars);
      const gap = 2;
      const bw = (w - gap * bars) / bars;
      for (let i = 0; i < bars; i += 1) {
        const v = data[i * step] / 255;
        const bh = Math.max(2, v * h);
        ctx.fillStyle = `rgba(143,173,122,${0.35 + v * 0.65})`;
        ctx.fillRect(i * (bw + gap), h - bh, bw, bh);
      }
    } else {
      const data = new Uint8Array(analyser.fftSize);
      analyser.getByteTimeDomainData(data);
      ctx.strokeStyle = "#8fad7a";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < data.length; i += 1) {
        const x = (i / (data.length - 1)) * w;
        const y = (data[i] / 255) * h;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    raf = requestAnimationFrame(frame);
  }

  function connect(stream) {
    stop();
    if (!stream) {
      drawIdle();
      return;
    }
    audioCtx = new AudioContext();
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.75;
    source = audioCtx.createMediaStreamSource(stream);
    source.connect(analyser);
    frame();
  }

  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
    try {
      source?.disconnect();
    } catch {
      /* ignore */
    }
    source = null;
    analyser = null;
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
    }
    drawIdle();
  }

  function setMode(next) {
    mode = next === "spectrum" ? "spectrum" : "wave";
  }

  drawIdle();
  return { connect, stop, setMode };
}
