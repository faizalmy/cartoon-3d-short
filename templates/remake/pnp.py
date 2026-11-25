"""Solve a camera (pos, look, vertical fov) from 2D-3D point pairs read off a reference frame.
Usage: python3 pnp.py '[[u, v, x, y, z], ...]' [--size 540 960] [--fov 30 110]
  u, v   pixel position in the reference frame (at --size), x, y, z  the same point in the world (three.js, y up).
Use 6+ pairs spread over the frame (room corners, door corners, a table's corners; head tops and feet need known heights).
Scans the vertical fov in 2-degree steps and prints the best fit: paste pos/look/fov into a camera key. A remake's
reference lens can be far wider than the skill's usual 40-60 degrees (one wide room solved at about 100)."""
import json, sys
import numpy as np, cv2

pairs = json.loads(sys.argv[1])
W, H = (int(sys.argv[sys.argv.index("--size") + 1]), int(sys.argv[sys.argv.index("--size") + 2])) if "--size" in sys.argv else (540, 960)
lo, hi = (int(sys.argv[sys.argv.index("--fov") + 1]), int(sys.argv[sys.argv.index("--fov") + 2])) if "--fov" in sys.argv else (30, 110)
P2 = np.array([p[:2] for p in pairs], float); P3 = np.array([p[2:] for p in pairs], float)
best = None
for fov in range(lo, hi + 1, 2):
    fy = (H / 2) / np.tan(np.radians(fov / 2)); K = np.array([[fy, 0, W / 2], [0, fy, H / 2], [0, 0, 1.]])
    Wp = P3 * [1, -1, -1]  # three.js looks down -z with y up; OpenCV looks down +z with y down
    ok, r, t = cv2.solvePnP(Wp, P2, K, None, flags=cv2.SOLVEPNP_SQPNP)
    ok, r, t = cv2.solvePnP(Wp, P2, K, None, r, t, True, cv2.SOLVEPNP_ITERATIVE)
    e = np.linalg.norm(cv2.projectPoints(Wp, r, t, K, None)[0].reshape(-1, 2) - P2, axis=1).mean()
    R = cv2.Rodrigues(r)[0]; C = (-R.T @ t).ravel() * [1, -1, -1]; fw = (R.T @ [0, 0, 1]) * [1, -1, -1]
    if best is None or e < best[0]: best = (e, fov, C, C + fw * 2)
    print(f"fov {fov}: err {e:.1f}px pos {np.round(C, 2)} look {np.round(C + fw * 2, 2)}")
print("BEST fov", best[1], "pos", np.round(best[2], 2).tolist(), "look", np.round(best[3], 2).tolist(), "err px", round(best[0], 1))
