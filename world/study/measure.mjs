export const game = "mystery";

export function measure({ capacity, memory, photos }, { number, rows, assert, round, tick }) {
  const used = [];
  tick(memory, 1);
  return rows(photos, 1, tick(capacity, 1)).map(({ tick: at, x, y, roses, mark }, i) => {
    assert(typeof roses === "boolean" && typeof mark === "string" && mark.length);
    const radius = Math.hypot(number(x), number(y));
    let outcome = "accepted";
    if (roses) outcome = "burn";
    else if (radius >= 0.73) outcome = "outside";
    else if (used.slice(-memory).includes(mark)) outcome = "repeat";
    used.push(outcome === "accepted" ? mark : null);
    return { tick: tick(at), radius: round(radius, 3), outcome, remaining: capacity - i - 1 };
  });
}
