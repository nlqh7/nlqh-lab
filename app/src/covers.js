// One small screen-print per topic. Parts can move independently on focus or hover.
const ink = '#192029';
const cream = '#fff9e8';
const repeat = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('');
const spark = (x, y, r, fill = ink) =>
  `<path transform="translate(${x} ${y}) scale(${r / 10})" fill="${fill}" stroke="none" d="M0-12Q1-1 10 0 1 1 0 12-1 1-10 0-1-1 0-12"/>`;
const sun = (x, y, r, fill, arms = 12) =>
  `<g transform="translate(${x} ${y})" stroke="${fill}" stroke-width="${r * 0.25}" stroke-linecap="butt">
    ${repeat(arms / 2, (i) => `<path transform="rotate(${(360 * i) / arms})" d="M0 -${r}V${r}"/>`)}
  </g>`;
const cursor = (x, y, angle) => `<g transform="translate(${x} ${y}) rotate(${angle})">
  <g class="art-cursor"><path fill="${ink}" d="M3 4v49l12-12 10 20 9-5-10-19h17Z"/>
  <path fill="white" d="M0 0v49l12-12 10 20 9-5-10-19h17Z"/></g></g>`;

function documents() {
  return `<g transform="rotate(-7 200 110)">
    <path fill="${ink}" d="M122 61h54l15 17h94v101q0 10-10 10H122q-10 0-10-10V71q0-10 10-10Z"/>
    <path fill="#ffb12b" d="M116 53h54l15 17h94v101q0 10-10 10H116q-10 0-10-10V63q0-10 10-10Z"/>
    <g class="art-pages">
      <g transform="rotate(-9 183 72)"><rect x="140" y="33" width="94" height="108" fill="#fffcf1"/><path d="M151 45h46m-46 7h60m-60 7h54" stroke-width="1.5"/></g>
      <g transform="rotate(14 217 80)"><path d="M175 22h67l25 25v95h-92Z" fill="${cream}"/>
      <path fill="#cadcf5" d="M242 22v25h25Z"/><path d="M187 38h34m-34 8h34m-34 11h64m-64 8h54m-54 8h64" stroke-width="1.6"/></g>
    </g>
    <path fill="#ffd051" d="M106 94q0-9 9-9h62l11 11h101q8 0 7 9l-11 68q-2 10-11 10H116q-10 0-10-10Z"/>
    <path d="M115 100v68q0 5 5 5h105" opacity=".72" fill="none" stroke="#fff6bb"/>
    <rect x="131" y="113" width="74" height="39" rx="4" fill="${cream}"/>
    <text x="168" y="142" font-family="Arial,sans-serif" font-weight="900" font-size="27" text-anchor="middle" stroke-width=".75" fill="${ink}">PDF</text>
    <path d="M257 107h25m-26 6h15"/>
  </g>${cursor(252, 135, -13)}
  <path d="m83 78-15-4m19-6L73 56m22 5-5-14" fill="none"/>
  ${spark(316, 71, 12)}${spark(331, 57, 6)}${spark(76, 149, 6, cream)}`;
}

function motion() {
  return `<g transform="rotate(-20 200 105)">
    <g class="art-orbits" fill="none" stroke-width="1.7">
      ${repeat(10, (i) => `<ellipse cx="${140 + i * 13}" cy="108" rx="45" ry="68" transform="rotate(${i * 7 - 26} ${140 + i * 13} 108)"/>`)}
    </g>
    <circle cx="110" cy="53" r="12" fill="${cream}"/><circle cx="303" cy="116" r="6" fill="${ink}"/>
  </g>
  <g class="art-spin">${sun(201, 106, 60, ink, 16)}${sun(197, 101, 60, '#ff5327', 16)}
  <circle cx="197" cy="101" r="13" fill="${cream}"/></g>
  ${spark(90, 78, 12)}${spark(300, 153, 15)}${spark(318, 139, 7)}
  <path d="M55 138h39m-56 10h53m199-88h58m-38 8h54" stroke-width="1.7"/>`;
}

function pack() {
  const card = (i, fill, accent) => `<g transform="translate(200 174) rotate(${i * 24})">
    <g class="art-card art-card--${i}">
      <rect x="-42" y="-129" width="94" height="136" rx="9" fill="#0e1330"/>
      <rect x="-47" y="-136" width="94" height="136" rx="8" fill="${fill}"/>
      <rect x="-40" y="-129" width="80" height="122" rx="5" fill="none" stroke="${accent}" stroke-width="1.5"/>
      <g fill="none" stroke="${accent}" stroke-width=".9">
        ${repeat(7, (j) => `<ellipse cx="0" cy="-68" rx="${13 + j * 3.8}" ry="${30 + j * 3.8}" transform="rotate(${j * 11 - 33} 0 -68)"/>`)}
      </g>${spark(0, -68, 28, accent)}${spark(-30, -118, 5, accent)}${spark(30, -18, 5, accent)}
    </g></g>`;
  return `${card(-1, '#ffd561', ink)}${card(1, '#c4b6ff', ink)}${card(0, '#3054de', cream)}
    ${spark(77, 120, 14, '#ffda63')}${spark(93, 140, 5, cream)}${spark(307, 46, 11, cream)}
    ${spark(324, 62, 5, cream)}${spark(123, 38, 7, cream)}${spark(299, 155, 7, '#ffda63')}
    <path d="M69 56l18 10m-2-23 9 14m227 57 19-7m-17 17 12 2" stroke="${cream}"/>`;
}

function games() {
  return `<path fill="none" d="M196 80c-14-67 108-62 89-32-12 19-46-11-8-33 13-8 29-12 54-17" stroke-width="5"/>
  <g transform="rotate(-12 200 105)">
    <g class="art-pad">
      <path fill="${ink}" d="M149 60h106c36 0 48 44 54 95 4 43-33 40-55 16l-19-21h-65l-23 23c-21 22-52 16-49-18 4-57 16-95 51-95Z"/>
      <path fill="${cream}" d="M143 51h106c36 0 48 44 54 95 4 43-33 40-55 16l-19-21h-65l-23 23c-21 22-52 16-49-18 4-57 16-95 51-95Z"/>
      <circle cx="141" cy="99" r="34" fill="#dfdfd3" stroke-width="1.6"/>
      <path fill="${ink}" d="M134 77h14v15h15v14h-15v15h-14v-15h-15V92h15Z"/>
      <circle cx="264" cy="91" r="12" fill="#fb644c"/><circle cx="236" cy="111" r="12" fill="#ffbf34"/>
      <path d="m184 118 10-5m8 5 10-5" stroke-width="5"/>
      <path d="M184 78h25m-25 7h25" stroke-width="2"/>
    </g>
  </g>${spark(88, 61, 11)}${spark(106, 42, 6)}${spark(327, 120, 12, cream)}
  <path d="m319 87 17-8m-14 18 13-1M67 141l-13 7m20 2-10 11"/>`;
}

function study() {
  return `<g transform="rotate(7 200 106)">
    <g class="art-phones">
      <path d="M114 134C89-17 302-17 286 134" fill="none" stroke-width="20"/>
      <path d="M114 134C89-17 302-17 286 134" fill="none" stroke-width="13" stroke="#fc6036"/>
      <path d="M115 102q-1-19 9-35m154 6 5 13" fill="none" stroke="${cream}" stroke-width="3"/>
      ${[1, -1]
        .map(
          (side) => `<g transform="translate(200 0) scale(${side} 1) rotate(-14 -76 139)">
        <rect x="-112" y="111" width="45" height="62" rx="19" fill="#ff6b38"/>
        <rect x="-87" y="103" width="34" height="77" rx="15" fill="${ink}"/>
        <path d="M-80 159v-38q0-10 9-10m-32 23v-6q0-6 6-8" fill="none" stroke="${cream}" stroke-width="2"/>
      </g>`,
        )
        .join('')}
    </g>
    <g transform="rotate(-18 198 126)">
      <path d="M154 92h87v69h-34l-21 17v-17h-32Z" fill="${ink}"/>
      <path d="M149 87h87v69h-34l-21 17v-17h-32Z" fill="${cream}"/>
      <text x="192" y="137" font-size="48" fill="${ink}" stroke="none" font-weight="bold" text-anchor="middle" font-family="Georgia,serif">Aa</text>
    </g>
  </g>${spark(316, 59, 10)}${spark(330, 76, 5)}${spark(95, 159, 9, cream)}
  <path d="M49 88v14m8-27v40m8-32v24m8-18v13m248 17v10m8-23v34m8-24v15" stroke-width="4"/>`;
}

function desktop(symbol) {
  return `<g transform="rotate(-5 203 116)">
    <path d="M135 31h138l18 17v130H151l-16-14Z" fill="${ink}"/>
    <rect x="124" y="24" width="151" height="143" rx="11" fill="#efe9d9"/>
    <rect x="136" y="36" width="127" height="97" rx="12" fill="#b9b8a9"/>
    <rect x="142" y="42" width="116" height="86" rx="11" fill="#1d2942"/>
    <g class="art-screen">${symbol}</g>
    <path d="M220 150h38" stroke-width="5"/><circle cx="143" cy="150" r="4" fill="#ff6435"/>
    <path d="M126 167h149l15 18v8H105v-8Z" fill="#efe9d9"/>
    <path d="M105 185h185m-153-11h126m-135 6h143" stroke-width="3" stroke-dasharray="7 5"/>
    <path d="M105 185h185"/>
  </g>${cursor(247, 114, -10)}${spark(86, 67, 14)}${spark(311, 102, 10)}${spark(323, 87, 5)}`;
}

const posters = {
  documents: documents(),
  interfaces: motion(),
  discover: pack(),
  games: games(),
  light: `<circle cx="242" cy="69" r="44" fill="#fff4b2" stroke="none"/>
    <path fill="#385790" stroke="none" d="M0 92 Q88 60 227 155 Q309 78 400 84V210H0Z"/>
    <path fill="#112441" stroke="none" d="M0 141 Q120 104 206 171 Q310 97 400 155V210H0Z"/>
    ${repeat(18, (i) => spark(40 + i * 19, 20 + ((i * 97) % 152), i % 3 ? 3 : 9, cream))}`,
  ielts: study(),
  downloads: desktop(
    '<path stroke="#a1ffd3" stroke-width="7" fill="none" d="M200 58v38m-17-16 17 17 17-17m-40 29h46"/>',
  ),
  fire: desktop(
    '<path fill="#ff7945" d="M191 114c-32-20-4-37-5-47l7 13c7-12 4-21 3-27 28 18 42 49 11 61l-7-20Z"/>',
  ),
  radio: desktop(
    repeat(
      11,
      (i) =>
        `<path stroke="#a1ffd3" stroke-width="5" d="M${160 + i * 8} ${85 - ((i * 17) % 27)}V${85 + ((i * 17) % 27)}"/>`,
    ),
  ),
};

export function cover(id) {
  if (!Object.hasOwn(posters, id)) id = 'interfaces';
  return `<span class="cover cover--${id}" aria-hidden="true">
    <svg viewBox="0 0 400 210" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${posters[id]}</svg>
  </span>`;
}
