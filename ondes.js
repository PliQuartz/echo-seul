/* Écho seul — calcul partagé par la page hors ligne et les essais Node.
   Les indices sont des entiers. x augmente vers la droite, y vers le bas. */
(function (root, factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Echo = api;
})(globalThis, function () {
  "use strict";
  const W = 121, H = 85, N = W * H, STEPS = 480, CENTER = 16, FOCUS = STEPS - 1 - CENTER;
  const C2 = 0.62 ** 2;
  const ZONE = Object.freeze({ left: 9, right: 49, top: 9, bottom: 75 });
  const SENSOR = Object.freeze({ x: 111, y: 34 });
  const AXIS = Object.freeze({ x: 111, y: 42 });
  const DISKS = Object.freeze([
    [59,14,6], [61,41,7], [56,68,5], [77,25,7], [75,54,6],
    [81,75,4], [94,10,4], [96,39,6], [97,65,6]
  ].map(Object.freeze));
  const CASES = Object.freeze([12,24,36,48,60,72].flatMap(y =>
    [12,23,34,45].map(x => Object.freeze({ x, y }))));
  const idx = p => p.y * W + p.x;
  function inZone(p) {
    return !!p && Number.isInteger(p.x) && Number.isInteger(p.y) &&
      p.x >= ZONE.left && p.x <= ZONE.right && p.y >= ZONE.top && p.y <= ZONE.bottom;
  }

  function tank(disks) {
    const solid = new Uint8Array(N);
    const l = new Uint16Array(N), r = new Uint16Array(N);
    const u = new Uint16Array(N), d = new Uint16Array(N);
    for (let i = 0; i < N; i++) {
      const x = i % W, y = Math.floor(i / W);
      solid[i] = disks.some(([a,b,z]) => (x-a)**2 + (y-b)**2 <= z*z);
    }
    // Une arête traversant une paroi n'échange rien. Dans le stencil,
    // remplacer la valeur du voisin absent par celle du point lui-même.
    for (let i = 0; i < N; i++) {
      l[i] = solid[i] || i % W === 0 || solid[i-1] ? i : i-1;
      r[i] = solid[i] || i % W === W-1 || solid[i+1] ? i : i+1;
      u[i] = solid[i] || i < W || solid[i-W] ? i : i-W;
      d[i] = solid[i] || i >= N-W || solid[i+W] ? i : i+W;
    }
    return { l, r, u, d, solid, disks };
  }
  const CLEAR = tank([]), SCATTER = tank(DISKS);
  function impulse() {
    const pulse = new Float64Array(STEPS);
    for (let t = 0; t <= 2 * CENTER; t++) {
      const q = (Math.PI * 0.08 * (t - CENTER)) ** 2;
      pulse[t] = (1 - 2*q) * Math.exp(-q);
    }
    return pulse;
  }
  function checkPoint(map, p) {
    if (!p || !Number.isInteger(p.x) || !Number.isInteger(p.y) || p.x<0 || p.x>=W ||
        p.y<0 || p.y>=H || map.solid[idx(p)]) throw new RangeError("Point hors de l’eau.");
  }

  // callback(t, champ) voit p[t] avant injection, et doit le copier pour le garder.
  function propagate(map, at, samples, callback) {
    checkPoint(map, at);
    if (samples.length !== STEPS || !samples.every(Number.isFinite))
      throw new RangeError("Il faut 480 échantillons finis.");
    let past = new Float64Array(N), now = new Float64Array(N);
    const { l, r, u, d } = map, pos = idx(at);
    for (let t = 0; t < STEPS; t++) {
      callback(t, now);
      for (let i = 0; i < N; i++) {
        const sum = (now[l[i]] + now[r[i]]) + (now[u[i]] + now[d[i]]);
        past[i] = 2*now[i] - past[i] + C2*(sum - 4*now[i]);
      }
      past[pos] += samples[t];
      const swap = past; past = now; now = swap;
    }
    callback(STEPS, now);
  }
  function listen(map, source, sensor = SENSOR, frame) {
    checkPoint(map, sensor);
    const trace = new Float64Array(STEPS), k = idx(sensor);
    propagate(map, source, impulse(), (t, p) => {
      if (t < STEPS) trace[t] = p[k];
      if (frame) frame(t, p);
    });
    return trace;
  }
  function locate(field) {
    if (field.length !== N) throw new RangeError("Taille du champ incorrecte.");
    let peak = 0, point = null;
    for (let y = ZONE.top; y <= ZONE.bottom; y++) {
      for (let x = ZONE.left; x <= ZONE.right; x++) {
        const value = Math.abs(field[y*W+x]);
        if (!Number.isFinite(value)) throw new RangeError("Champ non fini.");
        if (value > peak) { peak = value; point = { x, y }; }
      }
    }
    return { point, peak };
  }

  // Cette fonction et locate ignorent le départ et la liste des 24 cas.
  function replay(map, trace, sensor = SENSOR, reverse = true, frame) {
    const playback = Float64Array.from(trace);
    if (reverse) playback.reverse();
    let field;
    propagate(map, sensor, playback, (t, p) => {
      if (t === FOCUS) field = p.slice();
      if (frame) frame(t, p);
    });
    return { ...locate(field), field, playback };
  }
  function score(point, source) {
    if (!inZone(source)) throw new RangeError("Départ hors de la zone de recherche.");
    const distance = point ? Math.hypot(point.x-source.x, point.y-source.y) : Infinity;
    return { distance, hit: distance <= 3 };
  }
  function trial(map, source, sensor = SENSOR) {
    if (!inZone(source)) throw new RangeError("Départ hors de la zone de recherche.");
    const trace = listen(map, source, sensor);
    function evaluate(reverse) {
      const { point, peak } = replay(map, trace, sensor, reverse);
      return { point, peak, ...score(point, source) };
    }
    return { trace, inverse: evaluate(true), normal: evaluate(false) };
  }
  return Object.freeze({ W, H, STEPS, CENTER, FOCUS, ZONE, SENSOR, AXIS, DISKS, CASES, idx,
    inZone, CLEAR, SCATTER, impulse, propagate, listen, locate, replay, score, trial });
});
