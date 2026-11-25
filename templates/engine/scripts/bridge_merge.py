# Merge the set-owner sandboxes back into main, by owned files only; or refresh/create the sandboxes from main.
#   python3 scripts/bridge_merge.py [owner,owner,...]        merge: copy each sandbox's OWN files into src/videos/bank
#   python3 scripts/bridge_merge.py sync [owner,owner,...]   sync: copy main into each sandbox, except that owner's OWN
#                                                            files (creates src/videos/bank_<owner> and its sandbox entry)
# Merge backs main up first (backup/bank_<time>/) and reports owned files that are missing or unchanged.
# Run `npx tsc --noEmit -p .` after a merge. See src/videos/bank/OWNERS.md.
import os, shutil, sys, time, filecmp

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAIN = os.path.join(ROOT, "src/videos/bank")
# each owner's files (relative to src/videos/bank); _art.ts is optional (create it if you need it)
# owners = every scenes/<owner>.ts with a scenes/<owner>_set.ts beside it
_SC = os.path.join(MAIN, "scenes")
OWN = {o: [f"scenes/{o}.ts", f"scenes/{o}_set.ts", f"scenes/{o}_art.ts"] for o in sorted(f[:-7] for f in os.listdir(_SC) if f.endswith("_set.ts") and os.path.exists(os.path.join(_SC, f[:-7] + ".ts")))}
ENTRY = """import React from "react";
import {{ Composition, registerRoot }} from "remotion";
import {{ BridgeShort, BRIDGE_FRAMES }} from "../../videos/bank_{o}/Bridge";

// sandbox for the {o} owner: renders src/videos/bank_{o} (stills: BRIDGE_ENTRY=src/sandboxes/{o}/index.tsx)
const Root: React.FC = () => (
  <Composition id="{comp}" component={{BridgeShort}} durationInFrames={{BRIDGE_FRAMES}} fps={{30}} width={{1080}} height={{1920}} />
);
registerRoot(Root);
"""

def box(o):
    return os.path.join(ROOT, f"src/videos/bank_{o}")

def merge(which):
    bak = os.path.join(ROOT, "backup", time.strftime("bank_%Y%m%d_%H%M%S"))
    shutil.copytree(MAIN, bak)
    print("backup ->", bak)
    for o in which:
        for f in OWN[o]:
            a, b = os.path.join(box(o), f), os.path.join(MAIN, f)
            if not os.path.exists(a):
                if not f.endswith("_art.ts"): print(f"  {o}: {f} not in sandbox (skipped)")
                continue
            if os.path.exists(b) and filecmp.cmp(a, b, shallow=False):
                print(f"  {o}: {f} unchanged")
                continue
            shutil.copy2(a, b)
            print(f"  {o}: {f} -> main")

def sync(which):
    for o in which:
        dst, own = box(o), set(OWN[o])
        for dp, _, files in os.walk(MAIN):
            for n in files:
                rel = os.path.relpath(os.path.join(dp, n), MAIN)
                if rel in own and os.path.exists(os.path.join(dst, rel)):
                    continue  # never overwrite the owner's work
                os.makedirs(os.path.join(dst, os.path.dirname(rel)), exist_ok=True)
                shutil.copy2(os.path.join(dp, n), os.path.join(dst, rel))
        ent = os.path.join(ROOT, f"src/sandboxes/{o}/index.tsx")
        os.makedirs(os.path.dirname(ent), exist_ok=True)
        with open(ent, "w") as fh:
            fh.write(ENTRY.format(o=o, comp=os.environ.get("COMP", "Example")))
        print(f"  {o}: main -> {os.path.relpath(dst, ROOT)} (own files kept), entry {os.path.relpath(ent, ROOT)}")

args = sys.argv[1:]
if args and args[0] == "sync":
    sync(args[1].split(",") if len(args) > 1 else list(OWN))
else:
    merge(args[0].split(",") if args else list(OWN))
