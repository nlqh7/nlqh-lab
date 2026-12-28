// One free draw by default. 7% doubles, 1% triples; no within-pack duplicates.
export function drawCount(random = Math.random) { const n = random(); return n < .01 ? 3 : n < .08 ? 2 : 1; }
export function drawDeck(pool, previous, random = Math.random) {
  const count = Math.min(drawCount(random), pool.length);
  const available = [...new Map(pool.map(item => [item.id,item])).values()];
  const out = [];
  for(let i = 0; i < count && available.length; i++) {
    let candidates = available;
    if(i === 0 && previous && available.length > 1) candidates=available.filter(item=>item.id!==previous);
    const chosen=candidates[Math.floor(random()*candidates.length)];
    out.push(chosen);available.splice(available.indexOf(chosen),1);
  }
  return out;
}
