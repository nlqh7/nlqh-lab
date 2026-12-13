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
  if (id === 'fire') return `<div class="poster ember" aria-hidden="true"><em>Spark!</em>${spark}</div>`;
  if (id === 'radio')
    return `<div class="poster sound" aria-hidden="true"><i class="lp-disc"></i><em>Aurora</em></div>`;
  return `<div class="poster listen" aria-hidden="true">${cover(id)}</div>`;
}
