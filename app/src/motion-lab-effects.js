export function revealText(lines) {
  return Array.from(lines, (line, index) => line.animate([
    { opacity: 0, transform: 'translateY(12px)', filter: 'blur(4px)' },
    { opacity: 1, transform: 'translateY(0)', filter: 'blur(0px)' },
  ], {
    duration: 450, delay: index * 90, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'backwards',
  }));
}

export function staggerCards(cards, preset) {
  const start = {
    fade: 'none',
    slide: 'translateY(16px)',
    scale: 'scale(.92)',
  }[preset];

  return Array.from(cards, (card, index) => card.animate([
    { opacity: 0, transform: start },
    { opacity: 1, transform: 'none' },
  ], {
    duration: 320, delay: index * 70, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'backwards',
  }));
}
