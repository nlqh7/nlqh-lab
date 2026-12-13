// Coordinates follow the composition of the two aligned 1672 × 941 panoramas.
const W = 1672,
  H = 941;
const sin = Math.sin,
  cos = Math.cos;
const mix = (a, b, t) => a + (b - a) * t;
const bound = (n) => Math.max(0, Math.min(1, n));
function shade(day, night, t) {
  return 'rgb(' + day.map((v, i) => Math.round(mix(v, night[i], t))).join(',') + ')';
}

// A small cloud behind the sleeve hides the stationary silhouette as the tube lifts.
const cloud = new Path2D(
  'M1100 278 Q1109 266 1116 267 Q1119 258 1130 261 Q1139 253 1146 255 Q1153 244 1168 245 Q1177 233 1190 237 Q1201 226 1216 229 L1234 230 L1234 268 Q1220 271 1215 266 Q1203 273 1193 268 Q1180 276 1167 272 Q1157 279 1145 277 Q1138 284 1124 277 Q1110 274 1100 278Z',
);
function sleeve(ctx, t, gust, night) {
  ctx.save();
  const haze = ctx.createLinearGradient(1130, 246, 1144, 276);
  haze.addColorStop(0, shade([255, 241, 205], [83, 119, 183], night));
  haze.addColorStop(0.66, shade([255, 245, 215], [76, 106, 167], night));
  haze.addColorStop(1, shade([249, 233, 201], [66, 100, 160], night));
  ctx.fillStyle = haze;
  ctx.fill(cloud);
  ctx.save();
  ctx.clip(cloud);
  // Broken angled brush strokes in the sunlit edge of the cloud.
  for (let i = 0; i < 150; i++) {
    const x = 1100 + ((i * 91.37) % 139),
      y = 230 + ((i * 33.47) % 53);
    ctx.fillStyle = i % 2 ? '#ffffee18' : '#b68e8414';
    ctx.beginPath();
    ctx.ellipse(x, y, 3 + (i % 8), 1.4 + (i % 2), -0.63, 0, 6.29);
    ctx.fill();
  }
  ctx.restore();
  const count = 48;
  const ribs = [];
  // Project rings from mouth to tail. The broad mouth stays on its two tension lines.
  let x = 1236,
    y = 248.5;
  for (let i = 0; i <= count; i++) {
    const u = i / count;
    const phase = t * 1.7 - 7.8 * u;
    const theta =
      0.105 +
      0.19 * u +
      u * (0.34 * sin(phase) + 0.22 * sin(t * 1.17 - 4 * u) + 0.13 * sin(phase * 1.96)) +
      0.095 * sin(t * 1.31 - u * 2) -
      0.11 * gust;
    if (i) {
      x -= (134 / count) * cos(theta);
      y += (134 / count) * sin(theta);
    }
    const r = 14.6 * (1 - u ** 1.24) + 1.1 + sin(phase * 2) * 0.48;
    ribs.push({ x, y, r, s: sin(theta) * u, c: cos(theta) });
  }
  const point = ({ x, y, r, s, c }, v) => [x + r * s * v, y + r * c * v];
  const colors = [
    shade([248, 115, 50], [222, 102, 99], night),
    shade([240, 56, 15], [200, 28, 33], night),
    shade([186, 18, 8], [105, 9, 21], night),
    shade([227, 47, 12], [155, 22, 26], night),
  ];
  // Continuous curved fabric strips. Changes in normal carry the fold highlights.
  ctx.lineWidth = 1;
  for (let i = 1; i <= count; i++) {
    const a = ribs[i - 1],
      b = ribs[i];
    const grad = ctx.createLinearGradient(...point(a, -1), ...point(a, 1));
    grad.addColorStop(0, colors[0]);
    grad.addColorStop(0.28 + 0.09 * sin(t * 2 - i * 0.23), colors[1]);
    grad.addColorStop(0.78, colors[2]);
    grad.addColorStop(1, colors[3]);
    ctx.beginPath();
    ctx.moveTo(...point(a, -1));
    ctx.lineTo(...point(b, -1));
    ctx.lineTo(...point(b, 1));
    ctx.lineTo(...point(a, 1));
    ctx.closePath();
    ctx.fillStyle = ctx.strokeStyle = grad;
    ctx.stroke();
    ctx.fill();
  }
  for (let i = 1; i < count; i++) {
    const b = ribs[i];
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(...point(b, -0.95));
    ctx.lineTo(...point(ribs[i + 1], -0.91));
    ctx.strokeStyle = '#ffdf9b88';
    ctx.stroke();
    if (i % 8 === 0) {
      ctx.beginPath();
      ctx.moveTo(...point(b, -1));
      ctx.quadraticCurveTo(b.x - 3, b.y, ...point(b, 1));
      ctx.strokeStyle = i === 8 ? '#912340c9' : '#670f23ad';
      ctx.lineWidth = 1.55;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(...point(b, -0.98));
      ctx.lineTo(b.x - 1, b.y - b.r * 0.33);
      ctx.strokeStyle = '#fff1bec5';
      ctx.stroke();
      ctx.lineWidth = 1;
    }
  }
  ctx.beginPath();
  ctx.ellipse(1236, 248.5, 4.8, 15.3, 0.04, 0, Math.PI * 2);
  ctx.fillStyle = shade([180, 16, 8], [91, 9, 16], night);
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = shade([119, 34, 23], [46, 31, 55], night);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(1236.6, 251, 2.85, 2, -0.4, 0, Math.PI * 2);
  ctx.fillStyle = '#ff643780';
  ctx.fill();
  ctx.restore();
}

// Meadow contours on each side of the trail, leaving the building and water clear.
function meadow() {
  let seed = 86431;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const tufts = [];
  for (let i = 0; i < 660; i++) {
    const x = random() * W;
    const ridge = x < 1020 ? 892 - 0.245 * x : 686 - 0.156 * (x - 1020);
    const y = mix(ridge, H + 40, random());
    if ((x > 1180 - (y - 645) * 1.65 && x < 1250 - (y - 645) * 0.81) || (y < 630 && x < 1470)) continue;
    const depth = bound((y - 610) / 335);
    const length = (9 + depth * 44) * (0.48 + 0.77 * random());
    const tone = Math.floor(random() * 4);
    const blades = Array.from({ length: 3 + Math.floor(random() * 4) }, () => ({
      lean: random() * 0.64 - 0.23,
      scale: random() * 0.69 + 0.48,
      offset: (random() - 0.5) * length * 0.48,
      seed: random() < 0.045 && length > 26,
    }));
    tufts.push({ x, y, length, tone, blades, phase: random() * 6.28 });
  }
  // Two narrow bands in front of the fence. Use the actual contour of the
  // path rather than a rectangular particle field across the middle distance.
  const banks = [
    [
      [530, 765],
      [620, 732],
      [715, 711],
      [850, 678],
      [915, 692],
      [1010, 695],
      [1080, 677],
      [1155, 654],
    ],
    [
      [1090, 752],
      [1170, 701],
      [1230, 671],
      [1320, 633],
      [1450, 609],
      [1570, 588],
      [1665, 575],
    ],
  ];
  for (const bank of banks) {
    for (let i = 1; i < bank.length; i++) {
      const [ax, ay] = bank[i - 1],
        [bx, by] = bank[i];
      for (let j = 0; j < (bx - ax) * 0.51; j++) {
        const k = random(),
          x = mix(ax, bx, k),
          d = random() ** 1.38,
          y = mix(ay, by, k) + d * 68;
        if (bank === banks[0] && x > 1178 - (y - 651) * 1.68) continue;
        const tall = random() < 0.14;
        const length = (tall ? 34 : 17) + d * 11 + random() * 10;
        const blades = Array.from({ length: tall ? 2 : 5 }, (_, n) => ({
          lean: random() * 0.5 - 0.26,
          scale: n === 0 ? 1 : random() * 0.57 + 0.44,
          offset: (random() - 0.5) * length * 0.68,
          seed: tall && n === 0,
        }));
        tufts.push({
          x,
          y,
          length,
          blades,
          phase: random() * 6.28,
          tone: tall ? 3 : Math.floor(random() * 3),
          bank: true,
        });
      }
    }
  }
  return tufts.sort((a, b) => a.y - b.y);
}
const pigments = [
  [
    [71, 112, 22],
    [10, 48, 53],
  ],
  [
    [179, 193, 47],
    [15, 80, 86],
  ],
  [
    [235, 219, 87],
    [54, 109, 114],
  ],
  [
    [255, 239, 149],
    [106, 150, 145],
  ],
];
function grass(ctx, tufts, t, night, left, right) {
  const colors = pigments.map((pair) => shade(...pair, night));
  ctx.save();
  ctx.globalAlpha = 0.64;
  for (const tuft of tufts) {
    const { x, y, phase, length, tone, blades } = tuft;
    if (x < left - 80 || x > right + 80) continue;
    const swell = sin(t * 1.31 + (x - 1236) * 0.005 + (y - 690) * 0.009);
    const ripple = sin(t * 1.68 + x * 0.016 + y * 0.022 + 0.45 * sin(y * 0.12));
    const breeze = tuft.bank
      ? 0.74 + 0.32 * swell + 0.19 * ripple + 0.064 * sin(t * 2.7 + phase)
      : 0.74 + 0.17 * swell + 0.08 * ripple + 0.04 * sin(t * 2.7 + phase);
    ctx.globalAlpha = tuft.bank ? 0.59 + 0.12 * ripple : 0.47;
    ctx.beginPath();
    for (const blade of blades) {
      const base = x + blade.offset,
        h = length * blade.scale;
      const angle = Math.min(1.32, breeze + blade.lean);
      const dx = h * sin(angle),
        dy = h * cos(angle);
      const tipX = base + dx,
        tipY = y - dy;
      ctx.moveTo(base, y);
      ctx.quadraticCurveTo(base + dx * 0.17, y - h * 0.48, tipX, tipY);
      ctx.quadraticCurveTo(
        base + dx * 0.24 + h * (tuft.bank ? 0.082 : 0.05),
        y - h * 0.46,
        base + h * 0.036,
        y,
      );
      if (blade.seed) {
        ctx.moveTo(tipX, tipY);
        ctx.ellipse(tipX, tipY, 1.35, h * 0.1, angle, 0, 6.284);
      }
    }
    ctx.fillStyle = colors[tuft.bank && tone === 2 && swell + 0.6 * ripple > 0.92 ? 3 : tone];
    ctx.fill();
  }
  ctx.restore();
}

export function coastalWind(ctx, image) {
  const tufts = meadow();
  let scale, x, y, viewWidth;
  function fit() {
    const [px, py] = getComputedStyle(image)
      .objectPosition.split(' ')
      .map((n) => parseFloat(n) / 100);
    viewWidth = image.clientWidth;
    scale = Math.max(viewWidth / W, image.clientHeight / H);
    x = (viewWidth - scale * W) * px;
    y = image.offsetTop + (image.clientHeight - scale * H) * py;
  }
  function draw(t, night) {
    if (!scale || !image.naturalWidth) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    sleeve(ctx, t, sin(t * 1.31), night);
    grass(ctx, tufts, t, night, -x / scale, (viewWidth - x) / scale);
    ctx.restore();
  }
  return { fit, draw };
}
