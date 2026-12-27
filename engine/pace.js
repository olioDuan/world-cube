// How often to draw. The screen has a beat of its own, 60 times a second or 120 or more, and pictures look smooth only if they keep to it.
// So a new one comes with every beat, or with every second or third, always the same: about 120 a second while something is going on and about 60 when it is quiet.
// A machine that cannot keep up gets a slower beat first, because even steps look better than uneven ones, and after that fewer pixels.
const RUNGS = [
    { busy: 120, quiet: 60, dots: 1 },
    { busy: 60, quiet: 30, dots: 1 },
    { busy: 60, quiet: 30, dots: 0.75 },
    { busy: 60, quiet: 30, dots: 0.55 },
  ],
  ROUND = 60, // judged after so many pictures
  SLOWEST = 1000 / 60; // no screen is slower than that; longer gaps are the machine's

export function createPace(onChange) {
  let rung = 0,
    beat = SLOWEST, // of the screen, in milliseconds: the shortest time between two calls
    called = 0,
    last = 0,
    drawn = 0,
    late = 0,
    judge = true;

  // one picture for so many beats. Halfway between two numbers it takes the larger one: at 180 beats a second that makes an even 90
  const every = (rate) => Math.max(1, Math.ceil(1000 / rate / beat - 0.46));

  function lookBack(since, wanted) {
    if (since > wanted * 1.5) late++;
    if (++drawn < ROUND) return;
    const fast = beat < 12,
      bad = late > ROUND * (fast && !rung ? 1 / 3 : 2 / 3);
    drawn = late = 0;
    if (!bad) return;
    if (rung === RUNGS.length - 1) {
      rung = 1; // no better with the fewest pixels: it is not the pixels, so they come back
      judge = false;
    } else rung += fast || rung ? 1 : 2; // a slow screen has no slower beat to go to
    onChange();
  }

  return {
    get rung() {
      return rung;
    },
    get dots() {
      return RUNGS[rung].dots;
    },
    // after a rest: the time in between does not count
    again() {
      called = last = drawn = late = 0;
    },
    // called with every beat of the screen. Says how many seconds have passed since the last picture, or null if it is too early for another
    due(now, lively) {
      if (called && now - called > 2) beat = Math.min(beat * 1.01, now - called, SLOWEST);
      called = now;
      const rate = RUNGS[rung][lively ? 'busy' : 'quiet'],
        wanted = 1000 / rate,
        since = last ? now - last : wanted;
      if (last && since < (every(rate) - 0.5) * beat) return null;
      last = now;
      if (lively && judge) lookBack(since, Math.max(wanted, beat));
      else drawn = late = 0;
      return Math.min(since / 1000, 0.05);
    },
  };
}
