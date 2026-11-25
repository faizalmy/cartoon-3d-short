// Per-shot grade fit for a remake (templates/remake/grade_fit.py): each fitted shot gets a clone of its light preset whose grade output is raised to
// a power (tone: > 1 darker, < 1 brighter), whose saturation is multiplied and whose tint (Cb, Cr) is shifted. Four numbers per shot, fitted by
// grade_fit.py from a draft's frames against the reference: a scene-level grade, not a per-frame colour match.
import { LIGHTS, LOOK, LIGHT_FX } from "../lights";
import { GRADES, GRADE_STRENGTH } from "../grade";
import type { Owner } from "../kit";
import { FIT } from "./grade_fit_data";

export const applyGradeFit = (owners: Owner[]) => {
  for (const o of owners)
    for (const s of o.shots) {
      const f = FIT[s.key];
      if (!f) continue;
      const b = s.light, n = `${b}__${s.key}`, g = GRADES[b] ?? GRADES.room;
      LIGHTS[n] = LIGHTS[b] ?? LIGHTS.room; LOOK[n] = LOOK[b] ?? LOOK.room; LIGHT_FX[n] = LIGHT_FX[b] ?? LIGHT_FX.room;
      const [cb, cr] = [f[2] ?? 0, f[3] ?? 0], add = (t: [number, number]): [number, number] => [t[0] + cb, t[1] + cr];
      GRADES[n] = { ...g, ky: g.ky.map((v) => Math.pow(v, f[0])), sat: g.sat.map((v) => v * f[1]) as [number, number, number],
        tintS: add(g.tintS), tintM: add(g.tintM), tintH: add(g.tintH) };
      GRADE_STRENGTH[n] = GRADE_STRENGTH[b] ?? GRADE_STRENGTH.room;
      s.light = n;
    }
};
