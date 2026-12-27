// Sea, street murmur and gulls made on the fly, with a recorded guitar piece of our own (tools/guitar.mjs, tools/nylon.py); without it, a slow improvised guitar
export class Sound {
  constructor() { this.on = false; }
  start() {
    if (this.c) { this.c.resume(); this.on = true; this.m.gain.setTargetAtTime(.8, this.c.currentTime, .4); this.play(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C(), m = this.m = c.createGain(); m.gain.value = 0; m.connect(c.destination); m.gain.setTargetAtTime(.8, c.currentTime, 1);
    const n = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = n.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = .97 * b + .03 * (Math.random() * 2 - 1); d[i] = b * 6; }
    const loop = (f, q, type) => { const s = c.createBufferSource(); s.buffer = n; s.loop = true; const F = c.createBiquadFilter(); F.type = type; F.frequency.value = f; F.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(F).connect(g).connect(m); s.start(0, Math.random() * 3); return g; };
    this.sea = loop(520, .4, 'lowpass'); this.street = loop(420, .8, 'bandpass'); this.wind = loop(900, .5, 'bandpass'); const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = .11; lg.gain.value = .35; const v = c.createGain(); v.gain.value = .65; l.connect(lg).connect(v.gain); l.start(); this.sea.disconnect(); this.sea.connect(v).connect(m);
    const dl = this.rev = c.createDelay(1); dl.delayTime.value = .31; const fb = c.createGain(); fb.gain.value = .32; const lp = c.createBiquadFilter(); lp.frequency.value = 1800; dl.connect(lp).connect(fb).connect(dl); const wet = c.createGain(); wet.gain.value = .35; lp.connect(wet).connect(m); this.gt = c.createGain(); this.gt.gain.value = .5; this.gt.connect(m); this.gt.connect(dl); this.on = true; this.t = c.currentTime + 1.5; this.bar = 0; this.bufs = {}; this.music();
  }
  stop() { if (this.c) { this.on = false; this.m.gain.setTargetAtTime(0, this.c.currentTime, .15); this.a?.pause(); } }
  music() { // streamed, so that a phone never holds the whole piece in memory; a pause between one round and the next
    const a = this.a = new Audio(); a.preload = 'auto'; a.volume = .34; a.src = 'data/alegria.mp3'; a.onended = () => { this.wait = setTimeout(() => this.play(), 9000); }; a.onerror = () => { if (!this.blob) { this.blob = 1; fetch('data/alegria.mp3').then(r => r.ok ? r.blob() : Promise.reject()).then(b => { a.src = URL.createObjectURL(b); this.play(); }).catch(() => this.lost()); } else this.lost(); }; this.play();
    document.addEventListener('visibilitychange', () => document.hidden ? a.pause() : this.play());
  }
  play() { clearTimeout(this.wait); if (this.on && this.a && !document.hidden) this.a.play().catch(() => 0); }
  lost() { this.a = null; this.t = this.c.currentTime + 1; }
  pluck(midi, t, v) { const c = this.c; let b = this.bufs[midi]; if (!b) { const f = 440 * 2 ** ((midi - 69) / 12), sr = c.sampleRate, N = Math.round(sr / f), L = sr * 2.2 | 0; b = this.bufs[midi] = c.createBuffer(1, L, sr); const d = b.getChannelData(0), r = new Float32Array(N); let p = 0; for (let i = 0; i < N; i++) { p = .5 * p + .5 * (Math.random() * 2 - 1); r[i] = p; } for (let i = 0, k = 0; i < L; i++, k = (k + 1) % N) { d[i] = r[k]; r[k] = .4975 * (r[k] + r[(k + 1) % N]); } } const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = v; s.connect(g).connect(this.gt); s.start(t); }
  cry() { if (!this.on) return; const c = this.c; let t = c.currentTime + .02; const n = 2 + Math.random() * 3 | 0; for (let i = 0; i < n; i++) { const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); o.type = 'sawtooth'; f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 2.5; const p = 1000 + Math.random() * 200; o.frequency.setValueAtTime(p * .8, t); o.frequency.linearRampToValueAtTime(p * 1.35, t + .07); o.frequency.exponentialRampToValueAtTime(p * .75, t + .3); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .05); g.gain.linearRampToValueAtTime(0, t + .3); o.connect(f).connect(g).connect(this.m); g.connect(this.rev); o.start(t); o.stop(t + .35); t += .3 + Math.random() * .1; } }
  chime() { if (!this.on) return; const t = this.c.currentTime + .02;[76, 80, 83, 88].forEach((m, i) => this.pluck(m, t + i * .09, .7)); }
  update(sea, alt, sp) {
    if (!this.on) return; const c = this.c, now = c.currentTime, T = .5; this.sea.gain.setTargetAtTime(.55 * Math.exp(-sea / 90) + .03, now, T); this.street.gain.setTargetAtTime(.16 * Math.exp(-alt / 50) * (1 - Math.exp(-sea / 60)), now, T); this.wind.gain.setTargetAtTime(Math.min(.35, sp * .008), now, T); if (Math.random() < .0016 * (sea < 200 ? 2 : .5)) this.cry();
    if (!this.a) while (this.t < now + .6) { // Am G F E, the Andalusian cadence
      const ch = [[45, 57, 60, 64, 69], [43, 55, 59, 62, 67], [41, 53, 57, 60, 65], [40, 52, 56, 59, 64]][this.bar % 4], e = .29, pat = [0, 2, 3, 4, 3, 2, 3, 2]; pat.forEach((k, i) => { if (i && Math.random() < .14) return; this.pluck(ch[k], this.t + i * e + Math.random() * .012, i ? .2 : .34); }); if (Math.random() < .55) { const sc = [64, 65, 68, 69, 71, 72, 74, 76]; let p = 3 + Math.random() * 4 | 0; for (let i = 0; i < 4; i++) { this.pluck(sc[p] + (this.bar % 4 === 3 ? 0 : 0), this.t + e * (3 + i), .26); p = Math.max(0, Math.min(7, p + (Math.random() < .65 ? -1 : 1))); } } this.t += e * 8; this.bar++;
      if (this.bar % 8 === 0) this.t += 2.5;
    }
  }
}
