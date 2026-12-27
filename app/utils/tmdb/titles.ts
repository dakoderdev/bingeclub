// Spanish uses TMDB's Latin American titles ("Dr. House", "Merlina"). For the shows below, those translate a name
// that people here say in English ("La Oficina", "Chica Indiscreta"), so they keep the original one.
// To add a show, use the number in its address: /shows/2316.
const KEEP_ORIGINAL_NAME = new Set([
  1418, // The Big Bang Theory
  60735, // The Flash
  2316, // The Office
  2996, // The Office (UK)
  34524, // Teen Wolf
  1421, // Modern Family
  34307, // Shameless
  19614, // It
  79460, // Legacies
  1438, // The Wire
  58841, // Chicago P.D.
  44006, // Chicago Fire
  62710, // Blindspot
  62643, // DC's Legends of Tomorrow
  68421, // Altered Carbon
  1395, // Gossip Girl
  66573, // The Good Place
  63333, // The Last Kingdom
  136315, // The Bear
  8592, // Parks and Recreation
  75758, // Lost in Space
  1973, // 24
  253, // Star Trek
  655, // Star Trek: The Next Generation
  79696, // Manifest
  61056, // How to Get Away with Murder
  46639, // American Gods
  8358, // Lie to Me
  64432, // The Magicians
  86430, // Your Honor
  65708, // Taboo
  47665, // Black Sails
  71738, // The Orville
  2710, // It's Always Sunny in Philadelphia
  89905, // Normal People
  95403, // The Peripheral
  247718, // MobLand
]);

/** Gives a show its original name when its Latin American title is one nobody uses. */
export function withFamiliarName<T extends { id: number; name: string; original_name?: string }>(show: T): T {
  return show.original_name && KEEP_ORIGINAL_NAME.has(show.id) ? { ...show, name: show.original_name } : show;
}
