// wardrobe self-check (no browser): node_modules/.bin/esbuild scripts/wardrobe_check.ts --bundle --platform=node | node
import { ROLES, Role, roleRicks } from "../src/videos/bank/toon3d/designs3d";
import { markCount, browY, HAT_EDGE, HatKind } from "../src/videos/bank/toon3d/wardrobe3d";
const fail: string[] = [], roles = Object.keys(ROLES) as Role[];
for (const role of roles) {
  const seen = new Set<string>();
  for (let seed = 0; seed < 20; seed++) {
    const r = roleRicks(role, seed), j = JSON.stringify(r); seen.add(j);
    if (j !== JSON.stringify(roleRicks(role, seed))) fail.push(`${role} ${seed}: not the same spec twice`);
    if (markCount(r) > 5) fail.push(`${role}: ${markCount(r)} marks on the body (the reference shows at most 5)`);
    if (r.outfit?.kind === "overalls" && r.detail?.includes("patch") && r.hat?.kind === "cap") fail.push(`${role}: overalls + patch + cap is the reference's own character`);
    if (r.build === "slim" && r.outfit?.kind === "suit") fail.push(`${role}: a slim figure in an open jacket is too close to the reference's rival; use another build or outfit`);
  }
  if (seen.size < 8) fail.push(`${role}: only ${seen.size} different people in 20 seeds`);
}
// the brow line (0.05 R thick) must sit under every hat's front edge, or the hat hides the acting
for (const kind of Object.keys(HAT_EDGE) as HatKind[]) { const top = -browY({ kind, color: "#000" }) + 0.05; if (top >= HAT_EDGE[kind]) fail.push(`${kind}: brows at ${top.toFixed(2)} R reach the hat edge at ${HAT_EDGE[kind]} R`); }
console.log(fail.length ? "FAIL\n" + fail.join("\n") : `wardrobe check OK: ${roles.length} roles x 20 seeds, ${Object.keys(HAT_EDGE).length} hats`);
process.exit(fail.length ? 1 : 0);
