// The 3D drawings on the Specialist site. This file also runs as its own background worker, so building the 3D shapes never holds up scrolling.
(() => {
  const PI = Math.PI;
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t * t * (3 - 2 * t);

  // Shapes. Each solid is a formula: below zero is inside, above zero is outside.
  // Units: the crown is about 1.2 high and the roots 2.1 long. x runs along the jaw, z from cheek to tongue.
  const { min, max, abs, sqrt, pow, sin, cos, exp, hypot } = Math;
  const smin = (a, b, k) => {
    const h = max(k - abs(a - b), 0) / k;
    return min(a, b) - h * h * k * 0.25;
  };
  const smax = (a, b, k) => -smin(-a, -b, k);
  const step = (a, b, x) => ease(min(1, max(0, (x - a) / (b - a))));

  // Lower first molar: x, z, height and steepness of each cusp, then the ridges at both ends
  const cusps = [
    [-0.42, 0.4, 1.13, 0.66],
    [-0.4, -0.4, 1.2, 0.7],
    [0.17, 0.43, 1.1, 0.66],
    [0.6, 0.2, 1.02, 0.7],
    [0.36, -0.4, 1.15, 0.7],
    [-0.7, 0, 0.94, 0.8],
    [0.7, -0.12, 0.92, 0.8],
  ];
  const tooth = (cusps, w, d, grooves) => (x, y, z) => {
    let top = -9;
    for (const [cx, cz, h, k] of cusps)
      top = smax(top, h + 0.05 - k * sqrt((x - cx) ** 2 + (z - cz) ** 2 + 0.006), 0.07);
    const k = min(1, max(0, y / 1.15));
    const r = 0.79 + 0.21 * sin(pow(k, 0.62) * PI * 0.8) - 0.06 * k * k;
    const lean = 0.05 * k;
    const groove =
      grooves *
      0.05 *
      step(0.35, 0.9, y) *
      (exp(-((x + 0.12) ** 2) / 0.006) + (z > 0 ? exp(-((x - 0.42) ** 2) / 0.006) : 0));
    const side =
      (pow(pow(abs(x) / w, 2.7) + pow(abs(z + lean) / d, 2.7), 1 / 2.7) - r + groove * min(1, abs(z) * 2)) *
      0.8;
    const neck = -0.05 + 0.1 * (x * x - z * z);
    return smax(smax(side, (y - top) * 0.8, 0.13), neck - y, 0.04);
  };
  const crown = tooth(cusps, 0.88, 0.81, 1);
  const premolar = tooth(
    [
      [0, 0.36, 1.2, 0.85],
      [0, -0.36, 1.08, 0.85],
      [-0.42, 0, 0.92, 0.9],
      [0.42, 0, 0.92, 0.9],
    ],
    0.6,
    0.78,
    0,
  );
  // Middle line of each root. Both bend the same way near the tip, as real ones do.
  const LONG = 2.1;
  const mid = (s, t) =>
    s < 0 ? -0.35 - 0.17 * sin(PI * t * 0.85) + 0.2 * t * t : 0.35 + 0.1 * sin(PI * t * 0.7) + 0.13 * t * t;
  function oneRoot(s, x, y, z) {
    const t = min(1, max(0, -y / LONG)),
      end = t > 0.74 ? sqrt(max(0.0004, 1 - ((t - 0.74) / 0.26) ** 2)) : 1;
    const a = (s < 0 ? 0.29 : 0.31) * (1 - 0.5 * t) * end,
      b = (s < 0 ? 0.6 : 0.54) * (1 - 0.5 * t) * end;
    const dx = x - mid(s, t),
      waist = 1 - 0.16 * exp(-(z * z) / 0.03) * step(0, 0.3, t) * (1 - t);
    const d = (hypot(dx / (a * waist), z / b) - 1) * min(a, b);
    return smax(d, -y - LONG, 0.03);
  }
  function roots(x, y, z) {
    const trunk = smax(
      (pow(pow(abs(x) / 0.69, 2.5) + pow(abs(z) / 0.63, 2.5), 0.4) - 1 + 0.12 * max(0, -y)) * 0.6,
      -0.42 - y - 0.35 * x * x,
      0.2,
    );
    return smax(smin(smin(oneRoot(-1, x, y, z), oneRoot(1, x, y, z), 0.1), trunk, 0.2), y - 0.14, 0.05);
  }
  function pulp(x, y, z) {
    let d = (hypot(x / 0.4, (y - 0.2) / 0.15, z / 0.34) - 1) * 0.15;
    for (const [cx, cz] of cusps.slice(0, 5)) {
      const t = min(1, max(0, (y - 0.2) / 0.38));
      d = smin(
        d,
        max(
          hypot(x - cx * mix(0.6, 0.8, t), z - cz * mix(0.6, 0.8, t)) - 0.075 * (1 - 0.8 * t),
          abs(y - 0.39) - 0.19,
        ),
        0.1,
      );
    }
    for (const [s, off] of [
      [-1, 0.2],
      [-1, -0.2],
      [1, 0],
    ]) {
      const t = min(1, max(0, -y / LONG));
      const w = (s > 0 ? 0.085 : 0.062) * (1 - 0.68 * t);
      const c =
        hypot(x - mid(s, t) * mix(0.8, 1, min(1, t * 5)), (z - off * (1 - 0.6 * t)) / (s > 0 ? 1.7 : 1)) - w;
      d = smin(d, max(c, y - 0.2, -y - 0.955 * LONG), 0.09);
    }
    return d;
  }

  // Turn a formula into a skin of small faces that sit exactly on its surface
  function solid(f, [x0, y0, z0, x1, y1, z1], h) {
    const nx = Math.ceil((x1 - x0) / h) + 1,
      ny = Math.ceil((y1 - y0) / h) + 1,
      nz = Math.ceil((z1 - z0) / h) + 1;
    const v = new Float32Array(nx * ny * nz),
      id = new Int32Array(v.length).fill(-1),
      at = (i, j, k) => i + nx * (j + ny * k);
    for (let k = 0; k < nz; k++)
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) v[at(i, j, k)] = f(x0 + i * h, y0 + j * h, z0 + k * h);
    const pos = [],
      idx = [],
      e = 0.004;
    const grad = (x, y, z) => [
      f(x + e, y, z) - f(x - e, y, z),
      f(x, y + e, z) - f(x, y - e, z),
      f(x, y, z + e) - f(x, y, z - e),
    ];
    for (let k = 0; k < nz - 1; k++)
      for (let j = 0; j < ny - 1; j++)
        for (let i = 0; i < nx - 1; i++) {
          let n = 0,
            sx = 0,
            sy = 0,
            sz = 0;
          for (let q = 0; q < 8; q++)
            for (let ax = 0; ax < 3; ax++) {
              if (q & (1 << ax)) continue;
              const a = q,
                b = q | (1 << ax),
                A = v[at(i + (a & 1), j + ((a >> 1) & 1), k + (a >> 2))],
                B = v[at(i + (b & 1), j + ((b >> 1) & 1), k + (b >> 2))];
              if (A < 0 === B < 0) continue;
              const t = A / (A - B);
              n++;
              sx += (a & 1) + (ax === 0 ? t : 0);
              sy += ((a >> 1) & 1) + (ax === 1 ? t : 0);
              sz += (a >> 2) + (ax === 2 ? t : 0);
            }
          if (!n) continue;
          let p = [x0 + (i + sx / n) * h, y0 + (j + sy / n) * h, z0 + (k + sz / n) * h],
            g;
          for (let r = 0; r < 3; r++) {
            g = grad(...p);
            const l = g[0] ** 2 + g[1] ** 2 + g[2] ** 2 || 1,
              m = max(-h, min(h, ((f(...p) * 2 * e) / l) * sqrt(l))) / sqrt(l);
            p = p.map((c, q) => c - g[q] * m * 0.9);
          }
          g = grad(...p);
          const l = hypot(...g) || 1;
          id[at(i, j, k)] = pos.length / 6;
          pos.push(...p, g[0] / l, g[1] / l, g[2] / l);
        }
    for (let k = 1; k < nz - 1; k++)
      for (let j = 1; j < ny - 1; j++)
        for (let i = 1; i < nx - 1; i++) {
          const A = v[at(i, j, k)] < 0;
          const quad = (B, a, b, c, d) => {
            if (A !== B) idx.push(a, b, c, a, c, d);
          };
          quad(
            v[at(i + 1, j, k)] < 0,
            id[at(i, j, k)],
            id[at(i, j - 1, k)],
            id[at(i, j - 1, k - 1)],
            id[at(i, j, k - 1)],
          );
          quad(
            v[at(i, j + 1, k)] < 0,
            id[at(i, j, k)],
            id[at(i - 1, j, k)],
            id[at(i - 1, j, k - 1)],
            id[at(i, j, k - 1)],
          );
          quad(
            v[at(i, j, k + 1)] < 0,
            id[at(i, j, k)],
            id[at(i - 1, j, k)],
            id[at(i - 1, j - 1, k)],
            id[at(i, j - 1, k)],
          );
        }
    return { pos, idx };
  }
  // A shape turned around the middle, for the implant and the gum
  function turned(nu, nv, f) {
    const pos = [],
      idx = [],
      w = nv + 1,
      e = 0.003;
    for (let i = 0; i <= nu; i++)
      for (let j = 0; j <= nv; j++) {
        const u = i / nu,
          v = (j / nv) * 2 * PI,
          a = f(min(1, u + e), v),
          b = f(max(0, u - e), v),
          c = f(u, v + e),
          d = f(u, v - e);
        const p = a.map((q, n) => q - b[n]),
          q = c.map((r, n) => r - d[n]);
        const m = [q[1] * p[2] - q[2] * p[1], q[2] * p[0] - q[0] * p[2], q[0] * p[1] - q[1] * p[0]],
          l = hypot(...m) || 1;
        pos.push(...f(u, v), ...m.map((x) => -x / l));
        if (i < nu && j < nv)
          idx.push(
            i * w + j,
            i * w + j + 1,
            (i + 1) * w + j,
            i * w + j + 1,
            (i + 1) * w + j + 1,
            (i + 1) * w + j,
          );
      }
    return { pos, idx };
  }
  // Front teeth: wide and thin at the biting edge, thick at the neck. A canine comes to a point.
  const front = (point) => (x, y, z) => {
    const t = min(1, max(0, y / 1.2)),
      a = 0.5 * (0.7 + 0.3 * sin((min(1, t * 1.25) * PI) / 2)),
      b = 0.42 * (1 - (point ? 0.6 : 0.8) * pow(t, 1.2)) + 0.02;
    const zz = z - 0.08 * sin(t * PI) + 0.1 * t * t;
    const side = (pow(pow(abs(x) / a, 2.6) + pow(abs(zz) / b, 2.2), 0.4) - 1) * min(a, b);
    return smax(smax(side, y - 1.2 + point * abs(x) * 0.75 + 0.25 * x * x, 0.12), -0.08 - y, 0.04);
  };

  // Teeth stand along an oval. Each gets a place on it and turns to face outwards.
  const UNIT = 0.06;
  function row(A, B, widths) {
    const out = [];
    let th = 0,
      need = 0;
    widths.forEach((w, i) => {
      const go = (len) => {
        while (len > 0) {
          th += 0.002;
          len -= 0.002 * hypot(A * cos(th), B * sin(th));
        }
      };
      go((w * UNIT) / 2);
      const x = A * sin(th),
        z = B * cos(th),
        yaw = Math.atan2(x / A / A, z / B / B);
      [1, -1].forEach((s) => out.push({ i, s, x: x * s, z, yaw: yaw * s, w: w * UNIT }));
      go((w * UNIT) / 2);
    });
    return out;
  }
  const upper = row(1.8, 2.5, [8.5, 6.6, 7.6, 7, 7, 10, 9.4]),
    lower = row(1.64, 2.33, [5.5, 6, 6.8, 7, 7, 10.8, 10]);
  // Gum that follows the oval and rises between the teeth
  const ridge =
    (A, B, z0, teeth, { deep, neck, base, rise, back }) =>
    (x, y, z) => {
      const zc = z - z0,
        e = hypot(x / A, zc / B) || 1e-4,
        d = (e - 1) / (hypot(x / A / A, zc / B / B) / e || 1);
      let k = 9;
      for (const t of teeth) k = min(k, hypot(x - t.x, z - t.z) / (t.w / 2));
      k = min(1.15, k);
      const down = min(1, max(0, -y / deep)),
        thick = mix(neck, base, sin((min(1, down * 1.5) * PI) / 2)) * (1 + 0.07 * (1 - k * k) * (1 - down));
      const floor = -deep + 0.25 * deep * min(1, abs(d) / base) ** 2;
      return smax(
        smax(
          smax(abs(d) - thick, y + 0.02 - rise * k * k + (0.4 * d * d) / base, neck * 0.7),
          floor - y,
          base * 0.9,
        ),
        back - z,
        neck,
      );
    };
  // The implant sits in the gap between four full teeth
  const near = [0.4, 0.8].flatMap((th) =>
    [1, -1].map((s) => {
      const x = 4.6 * sin(th),
        n = Math.atan2(x / 4.6 ** 2, (3.2 * cos(th)) / 3.2 ** 2);
      return { x: x * s, z: -3.2 + 3.2 * cos(th), yaw: n * s, w: 1.8 };
    }),
  );

  // Bone cut open down the middle, with a hard shell and a spongy inside
  const hash = (a, b, c) => {
    const h = sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
    return h - Math.floor(h);
  };
  const sick = [mid2(-1), -2.13, 0];
  function mid2(s) {
    return s < 0 ? -0.35 - 0.17 * sin(PI * 0.85) + 0.2 : 0.35 + 0.1 * sin(PI * 0.7) + 0.13;
  }
  const level = (x, loss) => -0.42 - loss * step(0.15, 0.75, x);
  const block = (x, y, grow, loss) =>
    smax(
      abs(x) - 1.2 - grow + 0.2 * y,
      y - level(x, loss) - grow * 1.6 + 0.25 * max(0, abs(x) - 0.75) ** 2,
      0.42,
    );
  const bone = (loss, infected) => (x, y, z) => {
    const shell = smax(smax(block(x, y, 0, loss), -0.8 - z, 0.14), -2.94 - y, 0.09);
    let d = smax(shell, z, 0.09);
    d = smax(d, 0.07 - roots(x, y, z), 0.09);
    if (infected) d = smax(d, 0.27 - hypot(x - sick[0], y - sick[1], z), 0.03);
    const c = 0.2,
      i = Math.floor(x / c),
      j = Math.floor(y / c),
      k = Math.round(z / c),
      off = 0.05;
    const r = 0.055 + 0.035 * hash(i, j, k),
      px = (i + 0.5) * c + (hash(j, k, i) - 0.5) * off,
      py = (j + 0.5) * c + (hash(k, i, j) - 0.5) * off;
    const hole = hypot((x - px) * (0.8 + 0.4 * hash(i, k, j)), y - py, z - k * c) - r;
    return shell < -0.17 && abs(y + 2.62) > 0.16 && roots(px, py, z) > 0.22 ? smax(d, -hole, 0.022) : d;
  };
  const gum = (loss) => (x, y, z) => {
    const out = smax(
      smax(smax(block(x, y, 0.17, loss * 0.55), -0.98 - z, 0.16), -2.95 - y, 0.09),
      z + 0.005,
      0.09,
    );
    return smax(
      smax(out, 0.012 - block(x, y, 0, loss), 0.07),
      0.05 - min(roots(x, y, z), crown(x, y, z)),
      0.07,
    );
  };

  // Tubes: nerves and instruments. Points are [x, y, z, radius].
  function tubes(lines, sides = 10) {
    const pos = [],
      idx = [];
    lines.forEach((pts) => {
      const from = pos.length / 6;
      pts.forEach((p, i) => {
        const a = pts[max(0, i - 1)],
          b = pts[min(pts.length - 1, i + 1)],
          d = [0, 1, 2].map((n) => b[n] - a[n]),
          l = hypot(...d) || 1;
        const [dx, dy, dz] = d.map((n) => n / l),
          up = abs(dz) > 0.9 ? [1, 0, 0] : [0, 0, 1];
        let u = [dy * up[2] - dz * up[1], dz * up[0] - dx * up[2], dx * up[1] - dy * up[0]];
        const m = hypot(...u);
        u = u.map((n) => n / m);
        const v = [dy * u[2] - dz * u[1], dz * u[0] - dx * u[2], dx * u[1] - dy * u[0]];
        for (let j = 0; j <= sides; j++) {
          const c = cos((j / sides) * 2 * PI),
            q = sin((j / sides) * 2 * PI),
            n = [0, 1, 2].map((k) => u[k] * c + v[k] * q);
          pos.push(p[0] + n[0] * p[3], p[1] + n[1] * p[3], p[2] + n[2] * p[3], ...n);
        }
        if (i)
          for (let j = 0; j < sides; j++) {
            const w = sides + 1,
              k = from + (i - 1) * w + j;
            idx.push(k, k + 1, k + w, k + 1, k + w + 1, k + w);
          }
      });
    });
    return { pos, idx };
  }
  const line = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  function nerves() {
    const out = [];
    [
      [-1, 0.2],
      [-1, -0.2],
      [1, 0],
    ].forEach(([s, off], c) => {
      for (let k = 0; k < 4; k++) {
        const turn = k * 1.57 + c,
          horn = cusps[(c * 2 + k) % 5];
        out.push(
          line(70, (u) => {
            if (u < 0.2) {
              const t = ease(u / 0.2);
              return [
                mix(horn[0] * 0.72, mid(s, 0) * 0.8, t),
                mix(0.5, 0.02, u / 0.2),
                mix(horn[1] * 0.72, off, t),
                0.011,
              ];
            }
            const t = min(1, (u - 0.2) / 0.62),
              w = 0.05 * (1 - 0.75 * t),
              a = turn + t * 9;
            const x = mid(s, t) * mix(0.8, 1, min(1, t * 5)) + w * cos(a),
              z = off * (1 - 0.6 * t) + w * sin(a),
              y = 0.02 - t * LONG;
            if (u <= 0.82) return [x, y, z, 0.013];
            const e = (u - 0.82) / 0.18;
            return [x + 0.03 * sin(e * 6 + k), y - 0.52 * e, mix(z, 0.05, ease(e)), 0.013];
          }),
        );
      }
    });
    for (let k = 0; k < 4; k++)
      out.push(
        line(60, (u) => [
          mix(-1.68, 1.68, u),
          -2.62 + 0.035 * sin(u * 16 + k * 1.6),
          0.04 + 0.035 * cos(u * 16 + k * 1.6),
          0.02,
        ]),
      );
    return tubes(out, 7);
  }
  // A dentist's probe: ribbed handle, thin neck, bent tip
  const probe = () =>
    tubes(
      [
        line(260, (u) => {
          const y = -2.5 + 4.1 * min(1, u / 0.9),
            bend = max(0, (u - 0.9) / 0.1);
          const grip = u > 0.12 && u < 0.6 ? 0.012 * (sin(u * 520) > 0 ? 1 : -0.3) : 0;
          const r =
            u < 0.01
              ? 0.09
              : u < 0.62
                ? 0.12 + grip
                : u < 0.68
                  ? mix(0.13, 0.055, (u - 0.62) / 0.06)
                  : mix(0.055, 0.006, (u - 0.68) / 0.32);
          return [-1.72 + 0.11 * (y + 2.5) + 0.62 * bend, y - 0.14 * bend, 0.55, r];
        }),
      ],
      20,
    );
  const ball = () =>
    turned(28, 36, (u, v) => {
      const a = u * PI,
        r = sin(a) + 0.001;
      return [r * cos(v), cos(a), r * sin(v)];
    });
  const screw = () =>
    turned(320, 48, (u, v) => {
      const y = 0.62 - 2.42 * u;
      if (y > 0.02) {
        const k = (0.62 - y) / 0.6,
          r = k < 0.72 ? mix(0.25, 0.4, k / 0.72) : mix(0.4, 0.29, (k - 0.72) / 0.28);
        return [r * cos(v) * (u ? 1 : 0.001), y, r * sin(v) * (u ? 1 : 0.001)];
      }
      const t = min(1, -y / 1.8 + 0.01),
        a = (((t * 10 + v / (2 * PI)) % 1) + 1) % 1;
      const thread = 0.085 * pow(1 - abs(a * 2 - 1), 1.3) * min(1, t * 12) * min(1, (1 - t) * 12);
      const r = max(
        0.001,
        (0.27 - 0.09 * t) * (t > 0.93 ? sqrt(max(0, 1 - ((t - 0.93) / 0.07) ** 2)) : 1) + thread,
      );
      return [r * cos(v), y, r * sin(v)];
    });
  const crownBox = [-1.05, -0.2, -1.05, 1.05, 1.35, 1.05],
    blockBox = [-2.05, -3.05, -1.1, 2.05, 0.2, 0.1];
  const decay = [-0.6, 0.95, 0.5];
  const make = {
    crown: () => solid(crown, crownBox, 0.045),
    decayed: () =>
      solid(
        (x, y, z) =>
          smax(
            crown(x, y, z),
            0.3 +
              0.035 * sin(x * 23) * sin(y * 19 + 1) * sin(z * 21) -
              hypot(x - decay[0] + 0.12, y - decay[1] - 0.1, z - decay[2] - 0.1),
            0.02,
          ),
        crownBox,
        0.04,
      ),
    root: () => solid(roots, [-0.95, -2.25, -0.85, 0.95, 0.3, 0.85], 0.045),
    pulp: () => solid(pulp, [-0.65, -2.15, -0.5, 0.75, 0.7, 0.5], 0.028),
    premolar: () => solid(premolar, [-0.8, -0.2, -1, 0.8, 1.35, 1], 0.05),
    incisor: () => solid(front(0), [-0.65, -0.2, -0.65, 0.65, 1.35, 0.65], 0.045),
    canine: () => solid(front(1), [-0.65, -0.2, -0.65, 0.65, 1.35, 0.65], 0.045),
    bone: () => solid(bone(0, false), blockBox, 0.032),
    boneSick: () => solid(bone(0, true), blockBox, 0.032),
    boneLost: () => solid(bone(0.95, false), blockBox, 0.032),
    gum: () => solid(gum(0), blockBox, 0.036),
    gumLost: () => solid(gum(0.95), blockBox, 0.036),
    jaw: () =>
      solid(
        ridge(4.6, 3.2, -3.2, [...near, { x: 0, z: 0, w: 1.8 }], {
          deep: 2.9,
          neck: 0.72,
          base: 1.05,
          rise: 0.3,
          back: -2.1,
        }),
        [-5.4, -3.1, -2.4, 5.4, 0.6, 1.3],
        0.1,
      ),
    upperGum: () =>
      solid(
        ridge(1.8, 2.5, 0, upper, { deep: 0.85, neck: 0.2, base: 0.36, rise: 0.12, back: -0.15 }),
        [-2.3, -0.95, -0.4, 2.3, 0.3, 3],
        0.05,
      ),
    lowerGum: () =>
      solid(
        ridge(1.64, 2.33, 0, lower, { deep: 0.85, neck: 0.19, base: 0.34, rise: 0.12, back: -0.15 }),
        [-2.2, -0.95, -0.4, 2.2, 0.3, 2.85],
        0.05,
      ),
    screw,
    nerves,
    probe,
    ball,
  };

  // What stands where. Each piece: shape, how solid, how bright, and extras. Drawn from the inside out.
  const WARM = [1.9, 0.72, 0.5],
    STEEL = [1.25, 1.12, 1.12],
    one = [1, 1, 1];
  const arch = (teeth, flip, move, skip) =>
    teeth.map((t) => {
      const shape = t.i < 2 ? "incisor" : t.i === 2 ? "canine" : t.i < 5 ? "premolar" : "crown";
      const tall = [0.6, 0.55, 0.62, 0.42, 0.4, 0.38, 0.36][t.i] * (flip < 0 ? 1 : 0.92),
        w = t.w / { incisor: 1, canine: 1, premolar: 1.2, crown: 1.78 }[shape];
      const lifted = skip && t.i === skip[0] && t.s === skip[1];
      return {
        shape,
        body: 0.92,
        glow: lifted ? 1.5 : 1,
        gloss: 0.8,
        yaw: t.yaw,
        size: [w, (tall / 1.2) * flip, shape === "crown" ? w * 1.05 : t.i > 2 ? w * 0.95 : 0.52],
        at: (k) => [t.x, move(k) + (lifted ? flip * 0.75 * rise(k) : 0), t.z - 1.3],
      };
    });
  const rise = (t) => ease(0.5 + 0.5 * cos(t * 0.6));
  const bite = (t) => 0.3 + 0.2 * cos(t * 0.45);
  const post = (teeth, i, sd, flip, move) => {
    const t = teeth.find((q) => q.i === i && q.s === sd),
      w = (t.w / 1.78) * 0.7;
    return {
      shape: "crown",
      body: 0.9,
      glow: 0.6,
      yaw: t.yaw,
      size: [w, 0.19 * flip, w],
      at: (k) => [t.x, move(k), t.z - 1.3],
    };
  };
  const inBone = (boneName, gumName, crownName, extra = []) => [
    { shape: "bone", mesh: boneName, body: 0.9, glow: 0.5, group: "gum" },
    { shape: "gum", mesh: gumName, body: 0.55, glow: 0.8, group: "gum" },
    { shape: "nerves", body: 1, glow: 1.7, group: "root" },
    ...extra,
    { shape: "pulp", body: 0.35, glow: 1, group: "root" },
    { shape: "root", body: 0.3, glow: 0.7, group: "root" },
    {
      shape: "crown",
      mesh: crownName,
      body: 0.34,
      glow: 0.85,
      gloss: 0.9,
      group: "crown",
      spot: crownName === "decayed",
    },
  ];
  const cut = { turn: (t) => 0.12 + 0.62 * sin(t * 0.35), tilt: 0.2, y: 0.78, zoom: 0.7, grid: 7 };
  const scenes = {
    tooth: { ...cut, items: inBone("bone", "gum", "crown") },
    endodontics: {
      ...cut,
      items: inBone("boneSick", "gum", "decayed", [
        {
          shape: "ball",
          body: 0.55,
          glow: 1.2,
          tint: WARM,
          size: (t) => {
            const r = 0.21 + 0.025 * sin(t * 2.2);
            return [r, r, r];
          },
          at: () => sick,
        },
      ]),
    },
    periodontics: {
      ...cut,
      turn: (t) => -0.1 + 0.6 * sin(t * 0.35),
      items: inBone("boneLost", "gumLost", "crown").map((p) =>
        p.group === "gum"
          ? { ...p, glow: p.glow * 1.35 }
          : p.shape === "nerves"
            ? { ...p, glow: 0.9 }
            : { ...p, body: 0.8 },
      ),
    },
    prosthodontics: {
      turn: (t) => 0.45 * sin(t * 0.3),
      tilt: 0.1,
      y: 0,
      zoom: 0.8,
      grid: 11,
      items: [
        ...arch(lower, 1, (t) => -bite(t) - 0.42, [3, 1]),
        post(lower, 3, 1, 1, (t) => -bite(t) - 0.42),
        ...arch(upper, -1, (t) => bite(t) + 0.42),
        { shape: "lowerGum", body: 0.8, glow: 0.7, at: (t) => [0, -bite(t) - 0.42, -1.3] },
        { shape: "upperGum", body: 0.8, glow: 0.7, size: [1, -1, 1], at: (t) => [0, bite(t) + 0.42, -1.3] },
      ],
    },
    "implant-dentistry": {
      turn: (t) => 0.5 * sin(t * 0.32),
      tilt: 0.14,
      y: 0.35,
      zoom: 0.37,
      grid: 4.5,
      items: [
        { shape: "screw", body: 1, glow: 1.5, gloss: 1.6, tint: STEEL },
        ...near.flatMap((t) =>
          [
            ["root", 0.75, 0.7],
            ["crown", 0.92, 0.9],
          ].map(([shape, body, glow]) => ({
            shape,
            body,
            glow,
            gloss: 0.7,
            yaw: t.yaw,
            at: () => [t.x, 0, t.z],
          })),
        ),
        { shape: "crown", body: 0.92, glow: 1.4, gloss: 1, at: (t) => [0, 0.05 + 1.15 * rise(t), 0] },
        { shape: "jaw", body: 0.22, glow: 0.6 },
      ],
    },
    "revision-dentistry": {
      turn: (t) => 0.4 + t * 0.28,
      tilt: 0.24,
      y: 0.3,
      zoom: 0.74,
      grid: 7.5,
      items: [
        {
          shape: "probe",
          body: 1,
          glow: 1.3,
          gloss: 1.6,
          tint: STEEL,
          fixed: true,
          at: (t) => [0.16 * sin(t * 0.7), 0.1 * sin(t * 1.1), 0],
        },
        { shape: "pulp", body: 1, glow: 1.3, tint: WARM },
        { shape: "root", body: 0.55, glow: 0.8 },
        { shape: "crown", body: 0.68, glow: 1, gloss: 1 },
      ],
    },
  };

  if (typeof document === "undefined") {
    self.onmessage = (e) => {
      const { pos, idx } = make[e.data](),
        p = new Float32Array(pos),
        i = new Uint32Array(idx);
      postMessage({ name: e.data, p, i }, [p.buffer, i.buffer]);
    };
    return;
  }
  const me = document.currentScript.src;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const VS = `#version 300 es
invariant gl_Position;layout(location=0) in vec3 p;layout(location=1) in vec3 n;uniform float rot,tilt,aspect,cy,zoom,yaw;uniform vec3 pos,siz;out vec3 q,m,o,e,l;out float wy;
mat3 Y(float r){float c=cos(r),d=sin(r);return mat3(c,0.,-d,0.,1.,0.,d,0.,c);}
void main(){l=p;q=p*siz;o=normalize(n/siz);vec3 a=Y(yaw)*q+pos;wy=a.y;a.y+=cy;a*=zoom;float g=cos(tilt),f=sin(tilt);
mat3 R=mat3(1.,0.,0.,0.,g,f,0.,-f,g)*Y(rot);a=R*a;m=R*Y(yaw)*o;e=vec3(0.,0.,6.4)-a;
float z=6.4-a.z,s=3.35*min(1.,aspect*.9);gl_Position=vec4(a.x*s/max(aspect,.01),a.y*s,(z-6.4)*z/5.,z);}`;
  // Fine ink lines on white, like a drawing in an anatomy book. The problem area is orange.
  const FS = `#version 300 es
precision highp float;in vec3 q,m,o,e,l;in float wy;uniform float body,glow,gloss,grid,px;uniform vec3 tint;uniform vec4 spot;uniform vec2 cut;out vec4 c;
float line(float v,float w){float d=fwidth(v);return (1.-smoothstep(px*.3,px*.95,abs(fract(v-.5)-.5)/max(d,.0001)))*w*(1.-smoothstep(.16/px,.42/px,d));}
void main(){if(gl_FragCoord.y<cut.x||gl_FragCoord.y>cut.y)discard;vec3 N=normalize(m),E=normalize(e);if(dot(N,E)<0.)N=-N;vec3 w=1.-abs(normalize(o));
float g=max(line(q.y*grid,smoothstep(.06,.35,w.y)),max(line(q.x*grid,smoothstep(.22,.55,w.x)),line(q.z*grid,smoothstep(.22,.55,w.z))));
vec3 L=normalize(vec3(-.45,.75,.6));float d=max(dot(N,L),0.),r=pow(1.-max(dot(N,E),0.),2.4),h=pow(max(dot(N,normalize(L+E)),0.),40.)*gloss;
float W=max(clamp(tint.r-tint.b-.3,0.,1.),(1.-smoothstep(spot.w*.8,spot.w*1.25,distance(l,spot.xyz)))*step(.01,spot.w));
vec3 ink=mix(vec3(.02,.19,.20),vec3(.79,.30,.09),W);
vec3 k=mix(mix(vec3(.70,.81,.80),vec3(.97,.75,.6),W),vec3(1.),min(1.,.12+d*.95)*(1.-.45*W));
k=mix(k,ink,clamp(g*(.62+.4*r)*max(glow,.8),0.,.95));k=mix(k,ink,clamp(r*.6*max(glow,.7),0.,.8));k+=h*.22;
float b=1.-smoothstep(0.,px*9.,min(gl_FragCoord.y-cut.x,cut.y-gl_FragCoord.y));k=mix(k,vec3(.10,.55,.54),b*.8);
float a=clamp(body+(1.-body)*(r*.6+g*.7*glow+h*.3)+b*.5,0.,1.);c=vec4(min(k,1.)*a,a);}`;

  document.querySelectorAll("canvas[data-tooth]").forEach((c) => {
    const gl = c.getContext("webgl2", { alpha: true, antialias: true });
    if (!gl) {
      c.parentNode.classList.add("flat");
      return;
    }
    const prog = gl.createProgram();
    [
      [gl.VERTEX_SHADER, VS],
      [gl.FRAGMENT_SHADER, FS],
    ].forEach(([k, src]) => {
      const sh = gl.createShader(k);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh));
      gl.attachShader(prog, sh);
    });
    gl.linkProgram(prog);
    gl.useProgram(prog);
    const u = {};
    [
      "rot",
      "tilt",
      "aspect",
      "cy",
      "zoom",
      "yaw",
      "pos",
      "siz",
      "body",
      "glow",
      "gloss",
      "grid",
      "px",
      "tint",
      "spot",
      "cut",
    ].forEach((k) => (u[k] = gl.getUniformLocation(prog, k)));
    gl.polygonOffset(1, 2);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const parts = (s) =>
      scenes[s].items.map((p) => ({ ...p, mesh: p.mesh || p.shape, grid: scenes[s].grid }));
    const ready = {},
      asked = {},
      queue = [];
    // Changing problem: a line sweeps down like a scanner. Above it is the new drawing, below it the old one,
    // and the camera glides from one to the other. "part" runs from 0 to 1 while that happens.
    let name = c.dataset.tooth,
      scene = scenes[name],
      items = parts(name),
      old = null,
      part = 1,
      spin = 0,
      want = null,
      since = 0;
    let quick = false,
      seen = false,
      id = 0,
      clock = 0,
      last = 0,
      detail = 1.5,
      slow = 0,
      worker,
      busy = false;
    // Dragging: "grab" is how far the visitor has turned the drawing, "fling" keeps it going for a moment after letting go
    let grab = 0,
      fling = 0,
      held = null,
      from = null;
    // On a phone a still picture shows until every piece is ready. In the big box the pieces join one by one.
    const any = () => items[c.parentNode.matches(".spot") ? "every" : "some"]((p) => ready[p.mesh]);
    const begin = (now, t) => {
      const next = parts(want);
      if (
        !next.every((p) => ready[p.mesh]) &&
        (quick || now - since < 1500 || !next.some((p) => ready[p.mesh]))
      )
        return;
      old = { scene, items, spin };
      name = want;
      want = null;
      scene = scenes[name];
      items = next;
      part = still || quick ? 1 : 0;
      // Turn the short way round
      spin = 2 * PI * Math.round((old.scene.turn(t) + old.spin - scene.turn(t)) / (2 * PI));
      // A new drawing starts from its own best side
      fling = 0;
      if (part < 1) from = grab;
      else {
        grab = 0;
        from = null;
      }
      // On phones it starts in the same pose as the still picture, so the change cannot be seen
      if (quick) {
        clock = 0;
        spin = 0;
      }
    };
    const draw = (t, now) => {
      const dpr = min(devicePixelRatio || 1, 2),
        W = c.clientWidth,
        H = c.clientHeight;
      const size = min(max(2, dpr * 1.5) * (detail / 1.5), sqrt(6e6 / max(1, W * H))),
        w = Math.round(W * size),
        h = Math.round(H * size);
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
      }
      const go = ease(part),
        cam = (f) => (part < 1 ? mix(f(old.scene, old.spin), f(scene, spin), go) : f(scene, spin)),
        edge = (k) => (k < 1 ? h * (1.04 - 1.08 * ease(k)) : -1e5);
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(u.px, max(1, size * 0.62));
      gl.uniform1f(u.tilt, cam((s) => s.tilt) + 0.04 * sin(t * 0.4));
      gl.uniform1f(u.aspect, w / h);
      gl.uniform1f(
        u.cy,
        cam((s) => s.y),
      );
      gl.uniform1f(
        u.zoom,
        cam((s) => s.zoom),
      );
      const rot = cam((s, o) => s.turn(t) + o) + grab;
      const paint = (list, top) =>
        list.forEach((p) => {
          const m = ready[p.mesh];
          if (!m) return;
          // A piece that finishes loading late sweeps in by itself
          const born = still ? 1 : min(1, (now - m.born) / 900);
          gl.bindVertexArray(m.vao);
          gl.uniform2f(u.cut, edge(top ? min(part, born) : born), top ? 1e5 : edge(part));
          gl.uniform1f(u.rot, p.fixed ? grab : rot);
          gl.uniform1f(u.yaw, p.yaw || 0);
          gl.uniform1f(u.grid, p.grid);
          gl.uniform3fv(u.pos, p.at ? p.at(t) : [0, 0, 0]);
          gl.uniform3fv(u.siz, typeof p.size === "function" ? p.size(t) : p.size || one);
          gl.uniform1f(u.body, p.body);
          gl.uniform1f(u.glow, p.glow);
          gl.uniform1f(u.gloss, p.gloss || 0.2);
          gl.uniform3fv(u.tint, p.tint || one);
          gl.uniform4fv(u.spot, p.spot ? [...decay, 0.34] : [0, 0, 0, 0]);
          gl.enable(gl.POLYGON_OFFSET_FILL);
          gl.colorMask(false, false, false, false);
          gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0);
          gl.disable(gl.POLYGON_OFFSET_FILL);
          gl.colorMask(true, true, true, true);
          gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0);
        });
      if (part < 1) paint(old.items, false);
      paint(items, true);
    };
    const tick = (now) => {
      id = 0;
      // Keep the last picture while an answer slides open
      if (c.classList.contains("hold")) {
        last = now;
        id = requestAnimationFrame(tick);
        return;
      }
      if (!any()) return;
      const gap = now - last;
      last = now;
      if (!held) clock += min(50, gap);
      // Slow device: draw with fewer pixels
      if (gap < 400 && part === 1) {
        slow = mix(slow, gap > 26 ? 1 : 0, 0.05);
        if (slow > 0.6 && detail > 0.75) {
          detail -= 0.25;
          slow = 0;
        }
      }
      // Another pick during a sweep makes the sweep finish faster
      if (part < 1) part = min(1, part + min(50, gap) / (want ? 400 : 1300));
      if (from !== null) {
        grab = mix(from, 2 * PI * Math.round(from / (2 * PI)), ease(part));
        if (part === 1) from = null;
      } else if (!held && !still && abs(fling) > 1e-5) {
        grab += fling * min(50, gap);
        fling *= Math.exp(-gap / 420);
      }
      if (want && (part === 1 || quick)) begin(now, clock / 1000);
      if (want && quick) {
        id = requestAnimationFrame(tick);
        return;
      }
      draw(clock / 1000, now);
      c.classList.add("on");
      if (seen && !still) id = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (seen && !id && any()) {
        last = performance.now();
        id = requestAnimationFrame(tick);
      }
    };
    const keep = ({ data: { name: mesh, p, i } }) => {
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, p, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, i, gl.STATIC_DRAW);
      [0, 1].forEach((n) => {
        gl.enableVertexAttribArray(n);
        gl.vertexAttribPointer(n, 3, gl.FLOAT, false, 24, n * 12);
      });
      ready[mesh] = { vao, n: i.length, born: performance.now() };
      busy = false;
      send();
      wake();
    };
    const send = () => {
      if (!busy && queue.length) {
        busy = true;
        worker.postMessage(queue.shift());
      }
    };
    const build = (list, first) => {
      if (!worker) {
        worker = new Worker(me);
        worker.onmessage = keep;
      }
      // The tooth comes first. Bone and gum take longest, so they join a moment later.
      const heavy = (p) => /bone|gum|jaw/i.test(p.mesh);
      const names = [...list].sort((a, b) => heavy(a) - heavy(b)).map((p) => p.mesh);
      if (first) {
        const wait = queue.filter((m) => names.includes(m)),
          rest = queue.filter((m) => !names.includes(m));
        queue.splice(0, queue.length, ...wait, ...rest);
      }
      if (first) names.reverse(); // each one goes to the front of the line, so the tooth must be last
      names.forEach((m) => {
        if (!asked[m]) {
          asked[m] = 1;
          if (first) queue.unshift(m);
          else queue.push(m);
        }
      });
      send();
    };
    new IntersectionObserver(
      (e) => {
        seen = e[0].isIntersecting;
        if (seen) {
          if (c.closest(".look, .walk")) Object.keys(scenes).forEach((s) => s !== "tooth" && build(parts(s)));
        }
        wake();
      },
      { rootMargin: "500px" },
    ).observe(c);
    if (document.readyState === "complete") build(items);
    else addEventListener("load", () => build(items));
    new ResizeObserver(wake).observe(c);
    c.addEventListener("scene", (e) => {
      want = e.detail === name ? null : e.detail;
      since = performance.now();
      // "quick" is for phones, where the drawing moves to another box and starts fresh there
      quick = !!e.quick;
      if (quick && want) c.classList.remove("on");
      build(parts(e.detail), true);
      wake();
    });

    // Drag left or right to turn it all the way round. On Treatments the words lie over the drawing,
    // so there the empty space around the words can be dragged too. Up and down still scrolls.
    const pad = c.closest("[data-walk]") || c;
    pad.addEventListener("pointerdown", (e) => {
      if (held || e.button || !e.target.matches("canvas, section")) return;
      held = { id: e.pointerId, x: e.clientX, at: e.timeStamp };
      fling = 0;
      from = null;
      pad.setPointerCapture(e.pointerId);
      pad.classList.add("held");
      if (e.pointerType === "mouse") e.preventDefault();
    });
    pad.addEventListener("pointermove", (e) => {
      if (!held || e.pointerId !== held.id) return;
      const by = ((e.clientX - held.x) / c.clientWidth) * 2 * PI,
        ms = max(1, e.timeStamp - held.at);
      grab += by;
      from = null;
      fling = mix(fling, by / ms, 0.5);
      held.x = e.clientX;
      held.at = e.timeStamp;
      wake();
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach((k) =>
      pad.addEventListener(k, (e) => {
        if (!held || e.pointerId !== held.id) return;
        // Holding still before letting go means stop here
        if (k !== "pointerup" || e.timeStamp - held.at > 80) fling = 0;
        held = null;
        pad.classList.remove("held");
        wake();
      }),
    );

    // Treatments: change the drawing when a new treatment reaches the middle of the screen
    const walk = c.closest("[data-walk]");
    if (walk) {
      const phone = matchMedia("(max-width:900px)"),
        stage = c.parentNode,
        steps = [...walk.querySelectorAll("section")];
      let now = steps[0];
      const go = () => {
        const home = phone.matches ? now.querySelector(".spot") : stage;
        if (c.parentNode !== home) home.append(c);
        const e = new CustomEvent("scene", { detail: now.dataset.scene });
        e.quick = phone.matches;
        c.dispatchEvent(e);
      };
      const eye = new IntersectionObserver(
        (list) =>
          list.forEach((x) => {
            if (x.isIntersecting) {
              now = x.target;
              go();
            }
          }),
        { rootMargin: "-50% 0px -49.9% 0px" },
      );
      steps.forEach((x) => eye.observe(x));
      phone.addEventListener("change", go);
      go();
    }
  });
})();
