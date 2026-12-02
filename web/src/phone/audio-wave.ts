/** Gắn remote MediaStream → <audio> + AnalyserNode vẽ sóng trên canvas LCD. */

export class CallAudioWave {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private raf = 0;
  private audioEl: HTMLAudioElement | null = null;
  private revision = 0;

  private play(audioEl: HTMLAudioElement, onError?: () => void): void {
    const revision = this.revision;
    void audioEl.play().catch(() => {
      if (revision === this.revision) onError?.();
    });
  }

  attach(stream: MediaStream, audioEl: HTMLAudioElement, canvas: HTMLCanvasElement, onError?: () => void): void {
    this.detach();
    this.audioEl = audioEl;
    audioEl.srcObject = stream;
    audioEl.autoplay = true;
    canvas.hidden = false;
    this.play(audioEl, onError);

    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 128;
    this.source = this.ctx.createMediaStreamSource(stream);
    this.source.connect(this.analyser);
    // Không connect destination nếu đã phát qua <audio> (tránh echo kép)
    const data = new Uint8Array(this.analyser.frequencyBinCount);
    const c2d = canvas.getContext("2d");
    if (!c2d) return;

    const draw = () => {
      this.raf = requestAnimationFrame(draw);
      if (!this.analyser || !c2d) return;
      this.analyser.getByteTimeDomainData(data);
      const { width, height } = canvas;
      c2d.fillStyle = "#0a1a12";
      c2d.fillRect(0, 0, width, height);
      c2d.strokeStyle = "#5dff9a";
      c2d.lineWidth = 1.5;
      c2d.beginPath();
      const step = width / data.length;
      for (let i = 0; i < data.length; i++) {
        const v = data[i] / 128;
        const y = (v * height) / 2;
        if (i === 0) c2d.moveTo(0, y);
        else c2d.lineTo(i * step, y);
      }
      c2d.stroke();
    };
    draw();
  }

  /** Offline files use native playback progress in the UI, never a synthetic signal. */
  playFile(url: string, audioEl: HTMLAudioElement, canvas: HTMLCanvasElement, onError?: () => void): void {
    this.detach();
    this.audioEl = audioEl;
    audioEl.srcObject = null;
    audioEl.src = url;
    canvas.hidden = true;
    this.play(audioEl, onError);
  }

  detach(): void {
    this.revision++;
    cancelAnimationFrame(this.raf);
    try {
      this.source?.disconnect();
    } catch {
      /* ignore */
    }
    void this.ctx?.close().catch(() => undefined);
    this.ctx = null;
    this.analyser = null;
    this.source = null;
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.srcObject = null;
      this.audioEl.removeAttribute("src");
      this.audioEl = null;
    }
  }
}
