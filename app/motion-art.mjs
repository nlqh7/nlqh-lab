// Art direction for NLQH's standalone browser modules. The shared Atlas stays intact.
function svg(body, viewBox = '0 0 100 100') {
  return (
    'url("data:image/svg+xml,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + viewBox + '">' + body + '</svg>',
    ) +
    '")'
  );
}
const flower = svg(
  Array.from(
    { length: 12 },
    (_, i) =>
      '<ellipse cx="50" cy="25" rx="12.8" ry="24" fill="#ff5929" transform="rotate(' + i * 30 + ' 50 50)"/>',
  ).join('') +
    '<circle cx="50" cy="50" r="27.5" fill="#fff6d1"/><g fill="#191923"><ellipse cx="42" cy="44" rx="3" ry="6"/><ellipse cx="58" cy="44" rx="3" ry="6"/></g><path d="M36 56Q49 73 64 56" fill="none" stroke="#191923" stroke-width="3" stroke-linecap="round"/>',
);
const cloud = svg(
  '<path d="M-5 75Q12 63 28 64Q30 49 49 45C50 17 82 3 103 28C119 17 141 26 149 46Q178 34 184 67L210 86V100H-5Z" fill="#fffef7"/><path d="M-5 96Q25 70 68 79Q115 31 144 74Q165 60 205 88V100H-5Z" fill="#e7f2ff"/>',
  '0 0 200 100',
);
const vine = svg(
  '<g fill="#c1d896"><path d="M4 100Q8 56 98 2Q24 62 9 100M14 78Q2 66 7 38Q20 51 14 78M24 65Q40 65 60 53Q43 74 24 65M37 49Q23 30 37 13Q43 30 37 49M54 33Q69 25 93 29Q77 39 54 33M65 24Q63 5 88 0Q73 13 65 24M6 98Q15 82 45 82Q32 95 6 98"/></g>',
);
const art = {
  harmonic: `
   section{background:radial-gradient(ellipse at 68% 68%,#122747,transparent 58%),#090c17}
   section:before{content:"";position:absolute;inset:0;background:radial-gradient(#fff3 1px,transparent 1px) center/27px 27px;opacity:.48;mask-image:linear-gradient(165deg,transparent 20%,black)}
   canvas{mix-blend-mode:screen}
   section:after{content:"Waves";position:absolute;left:4.8%;bottom:6%;font:italic clamp(54px,11cqw,116px)/1 Georgia,serif;letter-spacing:-.082em;color:#fff9e9;pointer-events:none;text-shadow:0 3px 20px #060d2990}
 `,
  spring: `
   section{background:#ffda44;color:#191923;padding-top:18px}
   .track{width:min(68cqw,490px);height:3px;background:#292119}
   .track:before{inset:-7px -6px;background:radial-gradient(circle,#241e16 4px,#ffda44 4.6px 6px,transparent 6.1px) 0 50%/calc(25% - 3px) 18px repeat-x;background-position:calc(6px - (100% - 12px)/6) 50%}
   .track .ticks{position:absolute;display:flex;justify-content:space-between;top:clamp(54px,15cqw,88px);font:600 14px monospace;inset-inline:-.5ch;pointer-events:none}
   .handle{font-size:0;color:transparent;width:clamp(80px,25cqw,142px);background:${flower} center/contain no-repeat;box-shadow:none;rotate:var(--turn);filter:drop-shadow(0 5px 0 #9d3e1b18)}
   .handle:active{scale:.94}
 `,
  counter: `
   section{background:#f45326;padding-top:30px;color:#fff8e9}
   output{font:bold clamp(48px,17cqw,102px)/1.15 'Arial',sans-serif;letter-spacing:0;gap:.06em;padding:.11em;background:#1c1a18;border-radius:.15em;box-shadow:0 .07em 0 #872309,0 .2em .4em #8f1b1645}
   span{width:.77em;text-align:center;background:linear-gradient(#464640,#2b2b2b 49%,#161616 51%,#30302e);box-shadow:inset 0 0 0 1px #fff2;border-radius:.075em;position:relative}
   span:after{content:"";position:absolute;top:50%;width:100%;height:2px;background:#181817;left:0}
   nav{margin-top:22px} nav button{min-height:34px;color:#fff;background:#97270855;font:600 13px monospace}
   nav [aria-pressed=true]{background:#fff4d6}
 `,
  dock: `
   section{background:linear-gradient(#4993ef,#9edbff 70%);isolation:isolate;padding-top:26px}
   section:before,section:after{content:"";position:absolute;bottom:-4%;background:${cloud} center/100% 100% no-repeat;width:72%;aspect-ratio:2;z-index:-1;max-height:92%}
   section:before{left:-25%;bottom:0}section:after{right:-16%;transform:scaleX(-1)}
   div{background:#ecf7ffa8;border-color:#fffc;box-shadow:0 12px 26px #1e4c8730,inset 0 -4px 6px #fff6;gap:3px;padding:10px}
   output{font:600 14px system-ui;color:#17304e;margin-bottom:39px;background:#fffef9;padding:6px 18px;border-radius:20px;box-shadow:0 4px 12px #184e8f22}
   button{width:clamp(40px,13.8cqw,73px)}span{box-shadow:inset 0 3px 4px #fffa,inset 0 -7px 9px #191e423b,0 4px 6px #25275938}
 `,
  fusion: `
   section{background:#ffafcc}
   section:after{content:"";inset:0;position:absolute;background:radial-gradient(#65124b33 .85px,transparent 1px) 50%/6px 6px;pointer-events:none;mix-blend-mode:multiply}
 `,
  orbit: `
   section{background-color:#171912;background-image:linear-gradient(#c4ff4910 1px,transparent 1px),linear-gradient(90deg,#c4ff4910 1px,transparent 1px);background-size:22px 22px}
   canvas{filter:drop-shadow(0 0 6px #a8ff4980);transform:translateY(7%)}
   nav{bottom:10%;gap:6px}
   nav button{border-radius:4px;color:#dffaaf;background:#2f381f;font:13px monospace;min-height:35px}
   nav [aria-pressed=true]{background:#cdff58}
 `,
  reveal: `
   section{background:#194f3c;isolation:isolate}
   section:before,section:after{content:"";position:absolute;width:38%;aspect-ratio:1;background:${vine} center/contain;z-index:-1;opacity:.76}
   section:before{left:-9%;bottom:-13%;transform:rotate(-18deg)}
   section:after{right:-10%;top:-16%;transform:rotate(169deg)}
   button{color:#fff3c0;font-size:clamp(34px,13.8cqw,105px)}
 `,
  mist: `
   section:after{content:"Nebula";color:#f7f5ffd9;position:absolute;inset:0;display:grid;place-items:center;font:italic clamp(42px,16cqw,130px)/1 Georgia,serif;letter-spacing:-.07em;mix-blend-mode:overlay;pointer-events:none}
 `,
  edge: `
   section{background:repeating-linear-gradient(90deg,#4145ce 0 28px,#464bd4 28px 56px)}
   .track{border-color:#ffffff80;height:63%;top:9%}
   .handle{rotate:var(--tilt);background:#ffeacb;color:#293bb8;font:italic bold 65px Georgia;box-shadow:0 14px 30px #1014675e;outline:1px solid #2538a5;outline-offset:-7px;top:48%;width:clamp(95px,26cqw,136px)}
   .handle:before{content:"";position:absolute;inset:10% 13% auto;height:12%;background:repeating-linear-gradient(90deg,#2431b1 0 1px,transparent 1px 3px,#2431b1 3px 5px,transparent 5px 6px)}
   .handle:after{content:"↔";font:bold 22px Georgia;bottom:7%}
   .handle:focus-visible{outline:3px solid #ff782e}
 `,
  flip: `
   section{background:#e1d6ff;color:#231939;padding:40px 0 0}
   nav{gap:3px;margin-bottom:4px}
   nav button{font-size:12px;min-height:31px} nav [aria-pressed=true]{background:#42256e}
   li{border:1px solid #51368a28;box-shadow:0 2px 0 #5d3a9418;padding:5px 12px;margin:4px 0;background:#fffcf6;font:bold 17px Georgia}
   i{border:0;box-shadow:inset 0 0 0 6px #211b2d,inset 0 0 0 8px #554c67}
 `,
  scramble: `
   section{background:repeating-linear-gradient(0deg,#28160d 0 2px,#1d100c 2px 4px)}
   button{color:#ffb94c;font-family:monospace;text-shadow:0 0 18px #ff681e9c}
   button:after{content:"";display:inline-block;width:.46em;height:.97em;margin-left:.08em;background:#ffa850;vertical-align:bottom;animation:blink .86s step-end infinite}
   @keyframes blink{50%{opacity:0}}
 `,
  indicator: `
   section{background:radial-gradient(#524d4040 .8px,transparent 1px) 50%/11px 11px,#fff2d6}
   div{border-radius:50px;padding:5px;background:#fffbf4;border:2px solid #231a15;box-shadow:0 5px #211c14}
   button{color:#171618;font-weight:650;min-height:44px}
   i{border-radius:32px;background:#a4eec4;box-shadow:inset 0 0 0 2px #1b1914}
 `,
};

export function dress(id, source) {
  const slot = '      ${css}';
  if (!art[id] || !source.includes(slot)) throw Error('Unexpected view for ' + id);
  let code = source.replace(slot, () => slot + '\n      /* NLQH Lab */' + art[id]);
  if (id === 'spring' || id === 'edge') {
    code = code.replace(
      "handle.style.left = x * 100 + '%';",
      (m) =>
        m +
        "\n    handle.style.setProperty('--turn', (x-.5)*86+'deg');\n    handle.style.setProperty('--tilt', clamp((x-.5)*16 + v*3,-18,18)+'deg');",
    );
  }
  if (id === 'spring') {
    code = code.replace(
      '<div class="track">',
      '<div class="track"><span class="ticks" aria-hidden="true"><b>1</b><b>2</b><b>3</b><b>4</b><b>5</b></span>',
    );
  }
  if (id === 'fusion') {
    code = code.replace(
      /out\[k\] = 14[^]*?out\[k \+ 3\] = 255;/,
      `
        const rim = clamp(1.4 / (1+a*a), 0, 1);
        out[k] = 255*(1-l) + (40 + 68*rim)*l;
        out[k + 1] = 173*(1-l) + (23 + 90*rim + 52*v)*l;
        out[k + 2] = 204*(1-l) + (231 + 23*rim)*l;
        out[k + 3] = 255;`,
    );
  }
  if (id === 'orbit') code = code.replace('#e9f1ff', '#d0ff5a');
  return code;
}
