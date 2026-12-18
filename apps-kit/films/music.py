"""Small original soundtrack for each film: warm pad, plucked arpeggio, soft kick. python3 music.py <name> <secs> <out.wav>"""
import numpy as np, sys, wave
SR = 44100
STYLES = {  # root midi, bpm, chord degrees (semitones from root) per bar, brightness
  "drape":    (57, 92,  [[0,4,7,11],[5,9,12,16],[2,5,9,12],[7,11,14,17]], 0.6),
  "momentum": (50, 108, [[0,3,7,10],[5,8,12,15],[3,7,10,14],[7,10,14,17]], 0.8),
  "vitrine":  (52, 72,  [[0,3,7,14],[8,12,15,19],[5,8,12,15],[7,11,14,17]], 0.35),
  "shoebox":  (55, 112, [[0,4,7,9],[5,9,12,14],[9,12,16,19],[7,11,14,16]], 0.9),
  "folio":    (53, 84,  [[0,4,7,11],[9,12,16,19],[5,9,12,16],[7,11,14,18]], 0.5),
}
name, secs, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]
root, bpm, chords, bright = STYLES[name]
n = int(secs * SR); t = np.arange(n) / SR; mix = np.zeros(n)
f = lambda m: 440 * 2 ** ((m - 69) / 12)
beat = 60 / bpm; bar = beat * 4
rng = np.random.default_rng(7)
for b in range(int(secs / bar) + 1):
    ch = chords[b % len(chords)]; s0 = int(b * bar * SR); s1 = min(n, int((b + 1) * bar * SR) + SR // 2)
    if s0 >= n: break
    tt = t[s0:s1] - b * bar
    env = np.minimum(1, tt / 0.8) * np.exp(-np.maximum(0, tt - bar) * 3)
    for d in ch:  # pad: detuned saws softened
        for det in (-0.08, 0.08):
            ph = 2 * np.pi * f(root + d + det) * tt
            mix[s0:s1] += 0.022 * env * (np.sin(ph) + 0.3 * np.sin(2 * ph) * bright)
    for k in range(8):  # arpeggio, eighth notes
        a0 = s0 + int(k * beat / 2 * SR); if_end = min(n, a0 + int(0.6 * SR))
        if a0 >= n: break
        ta = t[a0:if_end] - t[a0]; m = root + 12 + ch[(k * 3 + b) % 4] + (12 if k % 4 == 3 else 0)
        mix[a0:if_end] += 0.05 * np.exp(-ta * (7 - 3 * bright)) * np.sin(2 * np.pi * f(m) * ta) * (0.8 + 0.2 * rng.random())
    for k in range(4):  # kick on each beat after the first 2 bars
        if b < 2: break
        k0 = s0 + int(k * beat * SR); k1 = min(n, k0 + int(0.25 * SR))
        if k0 >= n: break
        tk = t[k0:k1] - t[k0]
        mix[k0:k1] += 0.16 * np.exp(-tk * 18) * np.sin(2 * np.pi * (48 + 90 * np.exp(-tk * 30)) * tk)
# simple room: two short echoes
for dly, g in ((0.19, 0.25), (0.37, 0.12)):
    d = int(dly * SR); mix[d:] += g * mix[:-d]
fade = np.minimum(1, np.minimum(t / 1.5, (secs - t) / 2.5)); mix *= np.clip(fade, 0, 1)
mix = mix / (np.abs(mix).max() + 1e-9) * 0.7
st = np.stack([mix, np.roll(mix, 220)], 1)
with wave.open(out, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype(np.int16).tobytes())
print("ok", out)
