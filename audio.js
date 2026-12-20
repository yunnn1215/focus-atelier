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
  muteAmbience(on) {
    this.muted = on;
    if (this.bus)
      this.bus.ambience.gain.setTargetAtTime(on ? 0 : 1, this.ctx.currentTime, 0.025);
  }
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
    for (const key of ["master", "ambience", ...tracks]) {
      const g = (bus[key] = c.createGain());
      g.gain.value = key === "ambience" ? Number(!this.muted) : this.config[key];
      if (key === "master") g.connect(limiter);
      else if (["rain", "wind", "cafe"].includes(key)) g.connect(bus.ambience);
      else g.connect(bus.master);
    }
    this.sources = new Set();
    const data = c.createBuffer(1, c.sampleRate * 6, c.sampleRate);
    const samples = data.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    this.noise = data;
    // Keep the noise floor below the keys. Slowly vary level without sweeping pitch.
    for (const [key, low, high, level, rate] of [
      ["rain", 450, 2800, 0.035, 0.08],
      ["wind", 105, 480, 0.074, 0.115],
      ["cafe", 280, 1250, 0.043, 0.055],
    ]) {
      const source = c.createBufferSource();
      source.buffer = data;
      source.loop = true;
      const hp = c.createBiquadFilter(), lp = c.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = low;
      lp.type = "lowpass";
      lp.frequency.value = high;
      hp.Q.value = lp.Q.value = -3;
      const gain = c.createGain();
      gain.gain.value = 0;
      gain.gain.setTargetAtTime(level, c.currentTime, 0.15);
      source.connect(hp).connect(lp).connect(gain).connect(bus[key]);
      source.start(0, Math.random() * 4);
      this.sources.add(source);
      const lfo = c.createOscillator(), depth = c.createGain();
      lfo.frequency.value = rate;
      depth.gain.value = level * (key === "wind" ? 0.22 : 0.08);
      lfo.connect(depth).connect(gain.gain);
      lfo.start();
      this.sources.add(lfo);
    }
    let notes;
    let next = c.currentTime + 0.06,
      step = 0;
    const schedule = () => {
      if (next < c.currentTime) next = c.currentTime + 0.02;
      while (next < c.currentTime + 0.14) {
        const cfg = this.config,
          beat = 60 / cfg.bpm;
        const i = step % 8;
        if (i === 0) notes = chords[cfg.chords[step / 8]];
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
        if (i === 6) play("cafe", 1160, 0.13, 0.009);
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
