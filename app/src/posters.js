import { cover } from './covers.js';

const spark = `<svg class="spark" viewBox="0 0 320 250" aria-hidden="true">
 <g fill="#ffe88a">
 <path d="M56 28q2 20 20 25-18 2-20 24-4-22-23-24 19-4 23-25M248 138q4 23 22 26-18 4-22 26-4-22-23-26 19-3 23-26"/>
 <circle cx="227" cy="44" r="7"/><circle cx="38" cy="140" r="5"/></g>
 <g class="blaze">
 <path d="M140 221C29 210 82 91 112 85q-2 23 9 30 38-44 14-95 72 18 65 109 16-14 17-36 68 110-47 129Z" fill="#ffcf2f" stroke="#442014" stroke-width="5" stroke-linejoin="round"/>
 <path d="M113 203q-14-19 13-52l4 19q26-32 27-56 55 69 28 91-34 26-72-2" fill="#fff6cc"/>
 <g fill="#371a11"><ellipse cx="124" cy="143" rx="6" ry="12"/><ellipse cx="179" cy="143" rx="6" ry="12"/></g>
 <path d="M141 157q10 12 20 0" fill="none" stroke="#371a11" stroke-width="5" stroke-linecap="round"/>
 </g></svg>`;

export function poster(id) {
  if (id === 'video') return `<div class="poster poster-film" aria-hidden="true"><em>Video</em><svg class="film-art" viewBox="0 0 340 260"><g class="film-frames"><rect x="75" y="20" width="225" height="190" rx="14" fill="#f9c960" stroke="#192f58" stroke-width="4"/><rect x="94" y="40" width="186" height="150" rx="7" fill="#153770"/><path d="M101 177 150 110 195 161 231 101 275 177Z" fill="#83b6e5"/><circle cx="245" cy="81" r="18" fill="#ffdd8a"/><g fill="#153770">${Array.from({length:8},(_,i)=>`<rect x="${91+i*25}" y="26" width="13" height="8" rx="2"/><rect x="${91+i*25}" y="196" width="13" height="8" rx="2"/>`).join('')}</g><circle cx="187" cy="115" r="30" fill="#fff8df" stroke="#153770" stroke-width="3"/><path d="m180 99 23 16-23 16z" fill="#153770"/></g></svg></div>`;
  if (id === 'audio') return `<div class="poster poster-wave" aria-hidden="true"><em>MP3</em><svg class="wave-art" viewBox="0 0 340 260"><g transform="translate(22 24)"><rect x="64" y="16" width="228" height="190" rx="18" fill="#e7edbb" stroke="#263a35" stroke-width="4"/><rect x="82" y="40" width="192" height="104" rx="8" fill="#234e47"/><g fill="#e7edbb">${Array.from({length:17},(_,i)=>`<rect class="wave-bar" style="--delay:${i*-.09}s" x="${91+i*10.2}" y="${92-(12+36*Math.abs(Math.sin(i*1.74)))/2}" width="5.8" height="${12+36*Math.abs(Math.sin(i*1.74))}" rx="3"/>`).join('')}</g><circle cx="115" cy="173" r="13" fill="#234e47"/><path d="m111 166 10 7-10 7z" fill="#e7edbb"/><path d="M149 173h94" stroke="#234e47" stroke-width="4" stroke-linecap="round"/><circle cx="205" cy="173" r="6" fill="#234e47"/></g></svg></div>`;
  if (id === 'fire') return `<div class="poster ember" aria-hidden="true"><em>Spark!</em>${spark}</div>`;
  if (id === 'radio')
    return `<div class="poster sound" aria-hidden="true"><i class="lp-disc"></i><em>Aurora</em></div>`;
  return `<div class="poster listen" aria-hidden="true">${cover(id)}</div>`;
}
