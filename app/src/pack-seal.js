// Spring, torn edges and articulated seal adapted from PRISM by SimpleMkt.
// MIT license and upstream source in /THIRD_PARTY_NOTICES.txt.
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const rand = (min, max) => min + Math.random() * (max - min);
class SpringValue {
  constructor(initial = 0, response = 0.5, bounce = 0) {
    this.x = initial;
    this.to = initial;
    this.v = 0;
    this.configure(response, bounce);
  }
  configure(response, bounce = 0) {
    const omega = (2 * Math.PI) / response;
    this.k = omega * omega;
    this.c = (4 * Math.PI * (1 - bounce)) / response;
    return this;
  }
  step(dt) {
    this.v += (this.k * (this.to - this.x) - this.c * this.v) * dt;
    this.x += this.v * dt;
  }
}

const polyFromPoints = (pts) =>
  `polygon(${pts.map(([x, y]) => `${(+x).toFixed(2)}% ${(+y).toFixed(2)}%`).join(',')})`;
const mirrorPointsX = (pts) => pts.map(([x, y]) => [100 - x, y]);
export function makeSeal(opener, sound, quiet, onBreak) {
  const isCoarsePointer = matchMedia('(pointer:coarse)').matches;
  const tearFlap = opener.querySelector('.tear-flap');
  const body = opener.querySelector('[data-wrapper]');
  const bodyLip = opener.querySelector('.foil-lip');
  const jet = opener.querySelector('.foil-jet');
  let clockSec = 0,
    packWidth,
    last,
    frame,
    gesture,
    moved = false,
    done = false;
  const tearState = { dir: 1, p: new SpringValue(0, 0.078) };
  const spring = tearState.p;
  const TEAR_SEGMENTS = 96;
  const STRIP_SLICES = isCoarsePointer ? 8 : 12;
  const TEAR_MIN_Y = 11.5;
  const TEAR_MAX_Y = 16.5;

  const stripSegments = Array.from({ length: STRIP_SLICES }, () => {
    const el = document.createElement('div');
    el.className = 'strip-segment';
    el.hidden = true;
    el.innerHTML =
      `<div class="pouch-face front"><span class="tear-label">撕开 ⟶</span><i class="foil-lip"></i><i class="curl-shade"></i></div>` +
      `<div class="pouch-face foil-lining"><i class="curl-shade"></i></div>`;
    tearFlap.append(el);
    const [frontEl, liningEl] = el.children;
    return {
      el,
      frontEl,
      liningEl,
      lipEl: frontEl.querySelector('.foil-lip'),
      frontShade: frontEl.querySelector('.curl-shade'),
      backShade: liningEl.querySelector('.curl-shade'),
      locked: false,
    };
  });

  let tearVertices = [];
  let curlTightness = 1;

  function applyVertexBend(vert, bendOffset) {
    vert[5] = bendOffset;
    vert[1] = clamp(vert[2] + bendOffset, TEAR_MIN_Y, TEAR_MAX_Y) + vert[3];
  }

  function generateTearLine() {
    curlTightness = rand(0.7, 1.38);
    const slope = rand(-1.8, 1.8);
    const arch = rand(-2.8, 2.8);
    const waveFreq = rand(1.6, 3.4);
    const wavePhase = rand(0, Math.PI * 2);
    const waveAmp = rand(0.3, 1.05);
    const startY = rand(13, 14);
    let drift = 0;

    tearVertices = Array.from({ length: TEAR_SEGMENTS + 1 }, (_, i) => {
      const x = (i / TEAR_SEGMENTS) * 100;
      const normX = x / 50 - 1;
      drift = clamp(drift + rand(-0.24, 0.24) + (Math.random() < 0.05 ? rand(-1.4, 1.4) : 0), -2.1, 2.1);
      const px = i > 0 && i < TEAR_SEGMENTS ? x + rand(-0.28, 0.28) : x;
      const baseY =
        startY +
        slope * normX +
        arch * (1 - normX * normX) +
        waveAmp * Math.sin(normX * waveFreq * Math.PI + wavePhase) +
        drift;
      const microTooth = rand(-0.4, 0.4) + (Math.random() < 0.14 ? rand(-1.15, 1.15) : 0);
      const lipWidth = Math.random() < 0.12 ? rand(1.2, 2.05) : rand(0.36, 1.08);
      const v = [px, 0, baseY, microTooth, lipWidth, 0];
      applyVertexBend(v, 0);
      return v;
    });
  }

  function tearYAt(xPercent) {
    const f = (clamp(xPercent, 0, 100) / 100) * TEAR_SEGMENTS;
    const idx = Math.min(TEAR_SEGMENTS - 1, Math.floor(f));
    return tearVertices[idx][1] + (tearVertices[idx + 1][1] - tearVertices[idx][1]) * (f - idx);
  }

  function steerRemainingTear(steerSlope, progress, dir) {
    const pivotIdx = clamp(Math.round((dir > 0 ? progress : 1 - progress) * TEAR_SEGMENTS), 0, TEAR_SEGMENTS);
    for (let i = pivotIdx + dir; i >= 0 && i <= TEAR_SEGMENTS; i += dir) {
      const dist = (Math.abs(i - pivotIdx) * 100) / TEAR_SEGMENTS;
      applyVertexBend(tearVertices[i], tearVertices[pivotIdx][5] + steerSlope * dist);
    }
  }

  const buildLipBand = (pts, dirSign) => [
    ...pts,
    ...pts
      .slice()
      .reverse()
      .map((q) => [q[0], q[1] + dirSign * q[4]]),
  ];
  function updateTearClips(p) {
    const d = tearState.dir;
    const tipX = d > 0 ? p * 100 : 100 - p * 100;
    const tipY = tearYAt(tipX);
    const tipVert = [tipX, tipY, 0, 0, 0];

    const tornPart = tearVertices.filter(([x]) => (d > 0 ? x < tipX : x > tipX));
    const bodyPoly =
      d > 0
        ? [[tipX, 0], [100, 0], [100, 100], [0, 100], ...tornPart, [tipX, tipY]]
        : [[0, 0], [tipX, 0], [tipX, tipY], ...tornPart, [100, 100], [0, 100]];

    body.style.clipPath = polyFromPoints(bodyPoly);
    bodyLip.style.clipPath = polyFromPoints(
      buildLipBand(d > 0 ? [...tornPart, tipVert] : [tipVert, ...tornPart], 1),
    );

    tearFlap.style.transformOrigin = `${tipX}% ${tipY}%`;
    const sliceW = 100 / STRIP_SLICES;
    const seamOverlap = 0.25;

    stripSegments.forEach((seg, idx) => {
      const lo = d > 0 ? idx * sliceW : Math.max(idx * sliceW, tipX);
      const hi = d > 0 ? Math.min((idx + 1) * sliceW, tipX) : (idx + 1) * sliceW;
      if (hi <= lo) {
        seg.locked = false;
        seg.el.hidden = true;
        return;
      }
      seg.el.hidden = false;
      if (!seg.locked || spring.v < 0) {
        const leftEdge = d < 0 && lo === tipX ? lo : Math.max(0, lo - seamOverlap);
        const rightEdge = d > 0 && hi === tipX ? hi : Math.min(100, hi + seamOverlap);
        const span = [
          [leftEdge, tearYAt(leftEdge), 0, 0, 0.8],
          ...tearVertices.filter((q) => q[0] > leftEdge && q[0] < rightEdge),
          [rightEdge, tearYAt(rightEdge), 0, 0, 0.8],
        ];
        const flapPoly = [[leftEdge, 0], [rightEdge, 0], ...span.slice().reverse()];
        seg.frontEl.style.clipPath = polyFromPoints(flapPoly);
        seg.liningEl.style.clipPath = polyFromPoints(mirrorPointsX(flapPoly));
        seg.lipEl.style.clipPath = polyFromPoints(buildLipBand(span, -1));
        seg.locked = d > 0 ? hi < tipX || tipX >= 100 : lo > tipX || tipX <= 0;
      }
    });

    const activeSlice = clamp(Math.floor((d > 0 ? tipX - 1e-6 : tipX) / sliceW), 0, STRIP_SLICES - 1);
    const curlBase = (2.6 + 2.6 * p) * curlTightness;
    const flutter = Math.min(1, Math.abs(tearState.p.v) * 0.4) * 1.6;
    let matrixChain = '';
    let totalAngle = 0;

    for (let n = 0, k = activeSlice; k >= 0 && k < STRIP_SLICES; n++, k -= d) {
      const hingePx = (((n ? (d > 0 ? k + 1 : k) * sliceW : tipX) / 100) * packWidth).toFixed(2);
      const degY = d * (curlBase * (0.4 + 0.3 * n) + Math.sin(clockSec * 16 + n * 0.9) * flutter);
      const degZ = (d * 0.9 * n) / 4;
      totalAngle += degY;
      matrixChain += `translateX(${hingePx}px) rotateY(${degY.toFixed(2)}deg) rotateZ(${degZ.toFixed(2)}deg) translateX(-${hingePx}px) `;

      const seg = stripSegments[k];
      seg.el.style.transform = matrixChain;
      seg.frontShade.style.opacity = Math.min(0.5, Math.abs(totalAngle) / 200).toFixed(2);
      seg.backShade.style.opacity = Math.max(0, 0.34 - Math.abs(totalAngle) / 420).toFixed(2);
    }
  }

  const ribbons = ['#23d6bc', '#43b9ff', '#8a82ff', '#e878ff', '#ff477c', '#ffab3d', '#ffed7a'].map(
    (color) => {
      const path = document.createElementNS(jet.namespaceURI, 'path');
      path.setAttribute('fill', color);
      path.setAttribute('stroke', '#fff9');
      path.setAttribute('stroke-width', '.28');
      jet.append(path);
      return path;
    },
  );

  // Each band starts just behind the torn edge. Reuse seams so they stay joined.
  function stream(p) {
    const d = tearState.dir;
    const length = Math.min(195, p * 340);
    const edges = Array.from({ length: ribbons.length + 1 }, (_, i) => {
      const x = (d > 0 ? 0 : 100) + d * p * (5 + i * 12.5);
      const y = tearYAt(x) * 1.44 + 1;
      return Array.from({ length: 30 }, (_, j) => {
        const t = j / 29;
        const wave = t * 3 * Math.sin(t * 29 - clockSec * 7);
        const drag = d * length * (0.44 * t + 0.12 * Math.sin(t * 2)) * (1 - i * 0.04);
        return (x - drag + wave).toFixed(1) + ',' + (y - t * length).toFixed(1);
      });
    });
    ribbons.forEach((band, i) =>
      band.setAttribute('d', 'M' + edges[i].join('L') + 'L' + edges[i + 1].slice().reverse().join('L') + 'Z'),
    );
  }
  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    done = false;
    gesture = null;
    moved = false;
    spring.x = spring.to = spring.v = 0;
    generateTearLine();
    for (const seg of stripSegments) {
      seg.el.hidden = true;
      seg.locked = false;
    }
    body.style.clipPath = '';
    bodyLip.style.clipPath = '';
    jet.style.visibility = 'hidden';
    opener.removeAttribute('style');
    delete opener.dataset.tension;
  }
  function tick(now) {
    frame = 0;
    clockSec = now / 1000;
    let dt = clamp((now - last) / 1000, 1 / 240, 1 / 20);
    last = now;
    const steps = Math.ceil(dt * 240);
    for (let i = 0; i < steps; i++) spring.step(dt / steps);
    const p = clamp(spring.x, 0, 1);
    if (!gesture && spring.to === 0 && p < 0.001) {
      sound.play('setRip', 0);
      reset();
      return;
    }
    updateTearClips(p);
    const d = tearState.dir;
    tearFlap.style.transform = `rotateZ(${d * (9 + 9 * p)}deg) rotateX(${-12 * p}deg)`;
    opener.style.setProperty('--pull', p);
    opener.style.setProperty('--lean', `${-d * p * 5}deg`);
    jet.style.visibility = p > 0.015 && !quiet.matches ? 'visible' : 'hidden';
    if (!quiet.matches) stream(p);
    sound.play('setRip', clamp(spring.v * 0.32, 0, 1));
    if (p > 0.986 && spring.to === 1) {
      done = true;
      gesture = null;
      sound.play('setRip', 0);
      opener.style.setProperty('--dir', d);
      onBreak();
      return;
    }
    if (Math.abs(spring.v) > 0.001 || Math.abs(p - spring.to) > 0.0002 || gesture)
      frame = requestAnimationFrame(tick);
  }
  function run() {
    if (frame) return;
    last = performance.now();
    packWidth = opener.offsetWidth;
    frame = requestAnimationFrame(tick);
  }
  function complete() {
    if (done || spring.to === 1) return;
    gesture = null;
    opener.dataset.tension = 'high';
    if (quiet.matches) {
      done = true;
      onBreak();
      return;
    }
    spring.configure(spring.x > 0.12 ? 0.16 : 0.43, 0.04);
    spring.to = 1;
    run();
  }
  opener.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || done || spring.to === 1) return;
    reset();
    sound.play('grab');
    const rect = opener.getBoundingClientRect();
    gesture = { x: e.clientX, y: e.clientY, left: rect.left, width: rect.width };
    opener.setPointerCapture(e.pointerId);
    spring.configure(0.085);
  };
  opener.onpointermove = (e) => {
    if (done || spring.to === 1 || !e.isPrimary) return;
    const rect = opener.getBoundingClientRect();
    if (!quiet.matches) {
      const x = clamp((e.clientX - rect.left) / rect.width - 0.5, -0.6, 0.6);
      const y = clamp((e.clientY - rect.top) / rect.height - 0.5, -0.6, 0.6);
      opener.style.setProperty('--tilt', x * 15 + 'deg');
      opener.style.setProperty('--pitch', y * -13 + 'deg');
      opener.style.setProperty('--glint-x', x * 4);
    }
    if (!gesture) return;
    const dx = e.clientX - gesture.x;
    if (!moved) {
      if (Math.abs(dx) < 6) return;
      moved = true;
      tearState.dir = dx < 0 ? -1 : 1;
      opener.dataset.tension = 'high';
      sound.play('ouch');
    }
    const d = tearState.dir;
    const x = (e.clientX - gesture.left) / gesture.width;
    const fromEdge = d > 0 ? x : 1 - x;
    const progress = clamp(Math.min(fromEdge, ((dx * d) / gesture.width) * 2.4), 0, 0.995);
    steerRemainingTear(clamp((e.clientY - gesture.y) / gesture.width, -0.18, 0.18), spring.x, d);
    spring.to = progress;
    if (progress > 0.933) complete();
    else run();
  };
  function release(e) {
    if (!gesture) return;
    gesture = null;
    if (!moved) return;
    if (e.type === 'pointerup' && spring.to > 0.62) {
      complete();
      return;
    }
    sound.play('relief');
    spring.to = 0;
    spring.configure(0.26, 0.12);
    run();
  }
  opener.onpointerup = opener.onpointercancel = opener.onlostpointercapture = release;
  opener.onpointerleave = () => {
    if (gesture) return;
    for (const name of ['--tilt', '--pitch', '--glint-x']) opener.style.removeProperty(name);
  };
  opener.onclick = (e) => {
    if (!moved || !e.detail) complete();
  };
  reset();
  return {
    reset,
    destroy() {
      cancelAnimationFrame(frame);
    },
  };
}
