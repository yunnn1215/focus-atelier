// Schedule a short window ahead. Each run owns its own output bus.
export const chords = {
  Cmaj7: [48, 60, 64, 67, 71],
  Am7: [45, 60, 64, 67, 69],
  Dm7: [38, 60, 62, 65, 69],
  G7: [43, 59, 62, 65, 71],
  Fmaj7: [41, 60, 64, 65, 69],
  Em7: [40, 59, 62, 64, 67],
};
export const tracks = ["piano", "bass", "drums", "rain", "wind", "cafe"];
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
export class Player {
  set(config) {
    this.config = config;
    if (this.bus)
      for (const k of [...tracks, "master"])
        this.bus[k].gain.setTargetAtTime(
          config[k],
          this.ctx.currentTime,
          0.045,
        );
  }
  async start() {
    this.stop();
    const c = (this.ctx ??= new AudioContext());
    const id = this.id;
    await c.resume();
    if (id !== this.id) return;
    const bus = (this.bus = {});
    // A mellow fundamental with a soft third harmonic and bell-like upper partial.
    this.keys = c.createPeriodicWave(
      new Float32Array(7),
      new Float32Array([0, 1, 0.37, 0.15, 0.08, 0.02, 0.01]),
    );
    const limiter = c.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.ratio.value = 15;
    limiter.connect(c.destination);
    for (const key of ["master", ...tracks]) {
      const g = (bus[key] = c.createGain());
      g.gain.value = this.config[key];
      g.connect(key === "master" ? limiter : bus.master);
    }
    this.sources = new Set();
    const data = c.createBuffer(1, c.sampleRate * 6, c.sampleRate);
    const samples = data.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    this.noise = data;
    for (const [key, freq, vol] of [
      ["rain", 3900, 0.15],
      ["wind", 290, 0.45],
      ["cafe", 800, 0.25],
    ]) {
      const source = c.createBufferSource(),
        filter = c.createBiquadFilter(),
        gain = c.createGain();
      source.buffer = data;
      source.loop = true;
      filter.type = "bandpass";
      filter.frequency.value = freq;
      gain.gain.value = vol;
      source.connect(filter).connect(gain).connect(bus[key]);
      source.start(0, Math.random() * 4);
      this.sources.add(source);
      const lfo = c.createOscillator(),
        depth = c.createGain();
      lfo.frequency.value = key === "wind" ? 0.13 : key === "rain" ? 0.28 : 2.1;
      depth.gain.value = freq * 0.38;
      lfo.connect(depth).connect(filter.frequency);
      lfo.start();
      this.sources.add(lfo);
    }
    let next = c.currentTime + 0.06,
      step = 0;
    const schedule = () => {
      if (next < c.currentTime) next = c.currentTime + 0.02;
      while (next < c.currentTime + 0.14) {
        const cfg = this.config,
          beat = 60 / cfg.bpm;
        const notes = chords[cfg.chords[Math.floor(step / 8)]],
          i = step % 8;
        const t = next + (i % 2 ? 0.065 * beat : 0);
        const play = (...args) => this.note(t, ...args);
        if (i === 0 || i === 5)
          notes
            .slice(1)
            .forEach((n, j) =>
              this.note(t + j * 0.017, "piano", hz(n), beat * 2, 0.105, "keys"),
            );
        if (i === 3 || i === 7)
          play("piano", hz(notes[i === 3 ? 4 : 2] + 12), beat, 0.06);
        if (i === 0 || i === 4)
          play("bass", hz(notes[0] - 12), beat * 1.8, 0.29);
        if (cfg.density > [0, 0.75, 0.12, 0.6, 0.18, 0.8, 0.12, 0.48][i]) {
          if (i % 4 === 0) play("drums", 132, 0.32, 0.5, "kick");
          else
            play(
              "drums",
              i % 2 ? 8500 : 2200,
              i % 2 ? 0.055 : 0.17,
              i % 2 ? 0.09 : 0.22,
              "noise",
            );
        }
        if (i === 6) play("cafe", 1160, 0.13, 0.025);
        step = (step + 1) % 32;
        next += beat / 2;
      }
    };
    schedule();
    this.timer = setInterval(schedule, 30);
  }
  note(t, key, f, d, v, type = "sine") {
    const c = this.ctx,
      g = c.createGain(),
      noise = type === "noise";
    const src = noise ? c.createBufferSource() : c.createOscillator();
    if (noise) {
      src.buffer = this.noise;
      const filter = c.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.value = f;
      src.connect(filter).connect(g);
    } else {
      if (type === "keys") src.setPeriodicWave(this.keys);
      else src.type = type === "kick" ? "sine" : type;
      src.frequency.setValueAtTime(f, t);
      if (type === "kick")
        src.frequency.exponentialRampToValueAtTime(42, t + 0.11);
      src.connect(g);
    }
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.009);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    g.connect(this.bus[key]);
    const group = this.sources;
    group.add(src);
    src.onended = () => group.delete(src);
    src.start(t);
    src.stop(t + d + 0.02);
  }
  stop() {
    this.id = (this.id || 0) + 1;
    clearInterval(this.timer);
    if (!this.bus) return;
    const end = this.ctx.currentTime + 0.09;
    this.bus.master.gain.setTargetAtTime(0, end - 0.09, 0.015);
    for (const s of this.sources) s.stop(end);
    this.bus = null;
  }
}
