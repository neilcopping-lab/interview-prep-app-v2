// The welcome card's saved place in its run of 100 lines (Neil, 11 Dec 2026).
// Only a tidy list of whole numbers is kept: anything else comes back as null,
// and the card simply starts a fresh shuffle.
function clean(b) {
  if (!b || typeof b !== "object") return null;
  const isInt = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
  if (!Array.isArray(b.order) || b.order.length < 1 || b.order.length > 500) return null;
  if (!b.order.every((n) => isInt(n, 0, 499)) || !isInt(b.pos, 0, b.order.length)) return null;
  return { v: isInt(b.v, 1, 1000) ? b.v : 1, order: b.order.slice(), pos: b.pos, round: isInt(b.round, 1, 1e6) ? b.round : 1 };
}
module.exports = { clean };
