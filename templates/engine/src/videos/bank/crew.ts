// Bug in the Machine fixed cast (2026-11-24): six flat bean cards in the fable look (LostClips-style:
// dark brown ink, nose circle, blush). Draw a card with bodyFront / bodySide, then stickerize(canvas) for the cream ring.
// One silhouette per character, one face trait, one signature colour. Sheets and rules: references/cast/README.md.
import { Outfit, INK0 } from "./toon";
const F = (o: Outfit): Outfit => ({ ...o, fable: true });
/** the lead: flame quiff, ring eyes, orange hoodie */
export const OLLIE = F({ build: "rick", skin: "#f6dcc4", hat: "hair", hairdo: "flame", hair: "#2b2340", hairCut: 0.36, eyes: "ring", headH: 1.06,
  jacket: "#f08a3c", hoodie: true, pants: "#3b4a6b", boots: "#f4f0e6" });
/** the expert: afro, pencil, red square specs, teal jumpsuit */
export const BEA = F({ build: "adult", skin: "#8a5a3c", hat: "hair", hairdo: "afro", hair: "#2a1c16", hairCut: 0.3, pencil: true, specs: "square", specCol: "#d64a3a",
  headW: 0.94, headH: 1.04, jacket: "#2f8a84", pants: "#2f8a84", boots: "#f2c240" });
/** the boss: wide head, comb-over, bulb nose, maroon suit, gold tie */
export const GUS = F({ build: "stout", skin: "#f2c2a8", hat: null, hairdo: "comb", hair: "#7a6a5a", nose: "bulb", headW: 1.18, headH: 0.9, jaw: 3.0,
  jacket: "#f4efe4", vest: "#7a2433", sleeve: "#7a2433", tie: "#e0b040", pants: "#5a1a26", boots: INK0 });
/** the elder: lilac beehive, cat-eye specs, pearls, plum dress */
export const PEARL = F({ build: "stout", skin: "#f3d8c6", hat: "hair", hairdo: "beehive", hair: "#c8c2d8", hairCut: 0.34, specs: "cat", specCol: "#2f6f6a", pearls: true,
  headW: 0.92, jacket: "#e07a5a", dress: "#7a4a6a", pants: "#7a4a6a", boots: "#5a3a2a" });
/** the kid: ginger mop, ears, freckles, blue tee, shorts */
export const KIP = F({ build: "kid", skin: "#e8b48a", hat: "hair", hair: "#b8401e", hairCut: 0.45, ears: true, freckles: true, headW: 1.08,
  jacket: "#3f7fd0", pants: "#5a4a3a", shorts: true, boots: "#e05a4a" });
/** the worker: tall, green beanie with a pom, beard, olive vest */
export const TAZ = F({ build: "adult", skin: "#d9a27a", hat: "beanie", cap: "#3f8a5a", pom: "#f2c240", beard: "#8a5a34", headH: 1.12, headW: 0.88,
  jacket: "#d85a3a", vest: "#6e6a3a", sleeve: "#d85a3a", pants: "#3a3a48", boots: "#5a3a2a" });
export const CREW: Record<string, Outfit> = { OLLIE, BEA, GUS, PEARL, KIP, TAZ };
