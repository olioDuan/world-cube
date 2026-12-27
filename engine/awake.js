// Is anybody there? A page that is open but left alone for two minutes needs no moving pictures. The next movement brings them back.
const LONG = 120000,
  SIGNS = ['pointermove', 'pointerdown', 'wheel', 'scroll', 'keydown', 'touchstart'],
  waiting = new Set();
let last = 0,
  away = false,
  timer = 0;
const sign = () => {
  last = performance.now();
  if (away) {
    away = false;
    look();
    for (const f of waiting) f();
  }
};
function look() {
  clearTimeout(timer);
  const left = last + LONG - performance.now();
  if (left > 0) timer = setTimeout(look, left + 50);
  else {
    away = true;
    for (const f of waiting) f();
  }
}

export const alone = () => away;
export function attend(f) {
  if (!waiting.size) {
    last = performance.now();
    away = false;
    for (const s of SIGNS) window.addEventListener(s, sign, { passive: true, capture: true });
    look();
  }
  waiting.add(f);
  return () => {
    waiting.delete(f);
    if (!waiting.size) {
      clearTimeout(timer);
      for (const s of SIGNS) window.removeEventListener(s, sign, { capture: true });
    }
  };
}
