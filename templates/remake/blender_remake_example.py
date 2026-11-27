# PRIVATE remake test of a reference Short's first 10 s (2026-11-27), never to publish. Outdoor: a straight road through flat fields, a tall-grass verge, one big tree. EEVEE, camera from story.ts.
# Run: Blender -b --factory-startup --python-exit-code 1 -P blender/road.py    env: FRAMES="1,90,220" or "all", OUT=dir, FG=1 (foreground pass), REG=1, PCT=50
# Film metres (x right, y up, z to the camera) -> Blender (x, -z, y). Film frame ROAD0 = Blender frame 1.
# FG=1 renders only what is NEARER than the character (far clip keyed to his depth, transparent film): it goes over him in the join.
import bpy, json, math, os, random
import numpy as np
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get("OUT", os.path.join(HERE, "..", "out", "bl"))
REG = os.environ.get("REG") == "1"; FG = os.environ.get("FG") == "1"
E = lambda k, d: float(os.environ.get(k, d))
sc = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
V = lambda x, y, z: Vector((x, -z, y))
random.seed(7)
K = json.load(open(os.path.join(HERE, os.environ.get("CAM", "cam_remake.json"))))
HORIZON = "#cfd6de"; FADES = []  # the haze colour sockets, so night can key them

def lin(hexc):
    c = [int(hexc[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in c]

def fade(nt, col_socket, b, d0=120.0, d1=1500.0):
    """mix a colour toward the horizon colour with distance from the camera (EEVEE haze made no usable fog), then into the BSDF"""
    cd = nt.nodes.new("ShaderNodeCameraData"); mr = nt.nodes.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = d0; mr.inputs["From Max"].default_value = d1
    mx = nt.nodes.new("ShaderNodeMixRGB"); mx.inputs[2].default_value = (*lin(HORIZON), 1); FADES.append(mx.inputs[2])
    nt.links.new(cd.outputs["View Distance"], mr.inputs["Value"]); nt.links.new(mr.outputs["Result"], mx.inputs[0]); nt.links.new(col_socket, mx.inputs[1]); nt.links.new(mx.outputs[0], b.inputs["Base Color"])

def mat(name, hexc, rough=0.7, emit=0.0, far=False, speck=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"); c = lin(hexc)
    b.inputs["Base Color"].default_value = (*c, 1); b.inputs["Roughness"].default_value = rough
    if emit: b.inputs["Emission Color"].default_value = (*c, 1); b.inputs["Emission Strength"].default_value = emit
    rgb = nt.nodes.new("ShaderNodeRGB"); rgb.outputs[0].default_value = (*c, 1); src = rgb.outputs[0]
    if speck:
        ge = nt.nodes.new("ShaderNodeNewGeometry"); no = nt.nodes.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = speck; no.inputs["Detail"].default_value = 4
        mx = nt.nodes.new("ShaderNodeMixRGB"); mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = 0.5
        nt.links.new(ge.outputs["Position"], no.inputs["Vector"]); nt.links.new(src, mx.inputs[1]); nt.links.new(no.outputs["Fac"], mx.inputs[2]); src = mx.outputs[0]
    if far: fade(nt, src, b)
    elif speck: nt.links.new(src, b.inputs["Base Color"])
    return m

def box(name, x0, x1, y0, y1, z0, z1, m):
    bpy.ops.mesh.primitive_cube_add(size=1, location=V((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
    o = bpy.context.object; o.name = name; o.scale = (abs(x1 - x0), abs(z1 - z0), abs(y1 - y0)); o.data.materials.append(m); bpy.ops.object.transform_apply(scale=True); return o

def limb(name, a, b, r0, r1, m, verts=14):  # a tapered cylinder between two film points
    a, b = V(*a), V(*b); d = b - a
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r0, radius2=r1, depth=d.length, location=(a + b) / 2)
    o = bpy.context.object; o.name = name; o.rotation_euler = d.to_track_quat("Z", "Y").to_euler(); o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o

def mesh_from(name, co, quads, uv, m):  # one mesh from numpy arrays: co (n,3) in Blender axes, quads (q,4), uv per corner (q*4,2)
    me = bpy.data.meshes.new(name); nq = len(quads)
    me.vertices.add(len(co)); me.vertices.foreach_set("co", co.astype(np.float32).ravel())
    me.loops.add(nq * 4); me.loops.foreach_set("vertex_index", quads.astype(np.int32).ravel())
    me.polygons.add(nq); me.polygons.foreach_set("loop_start", np.arange(0, nq * 4, 4, dtype=np.int32)); me.polygons.foreach_set("loop_total", np.full(nq, 4, dtype=np.int32))
    me.uv_layers.new(name="uv").data.foreach_set("uv", uv.astype(np.float32).ravel()); me.update()
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); o.data.materials.append(m); return o

# ---- ground: fields in long strips with crop rows, the verges, the shoulder, the road
RX0, RX1 = 1.2, 8.2      # asphalt
def field_mat():
    m = bpy.data.materials.new("fields"); m.use_nodes = True; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"); b.inputs["Roughness"].default_value = 0.9
    ge = nt.nodes.new("ShaderNodeNewGeometry"); se = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(ge.outputs["Position"], se.inputs[0])
    st = nt.nodes.new("ShaderNodeMath"); st.operation = "DIVIDE"; st.inputs[1].default_value = 46.0; fl = nt.nodes.new("ShaderNodeMath"); fl.operation = "FLOOR"
    wn = nt.nodes.new("ShaderNodeTexWhiteNoise"); wn.noise_dimensions = "1D"; rp = nt.nodes.new("ShaderNodeValToRGB"); rp.color_ramp.interpolation = "CONSTANT"
    els = rp.color_ramp.elements; els[0].position = 0; els[0].color = (*lin("#dcb65c"), 1); els[1].position = 0.38; els[1].color = (*lin("#a3904a"), 1)
    for pos, hx in ((0.6, "#5f8a36"), (0.8, "#d4b968")): e = els.new(pos); e.color = (*lin(hx), 1)
    rows = nt.nodes.new("ShaderNodeMath"); rows.operation = "SINE"; sc_ = nt.nodes.new("ShaderNodeMath"); sc_.operation = "MULTIPLY"; sc_.inputs[1].default_value = 4.2
    mr = nt.nodes.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = -1; mr.inputs["From Max"].default_value = 1; mr.inputs["To Min"].default_value = 0.8; mr.inputs["To Max"].default_value = 1.0
    mx = nt.nodes.new("ShaderNodeMixRGB"); mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = 1
    nt.links.new(se.outputs["X"], st.inputs[0]); nt.links.new(st.outputs[0], fl.inputs[0]); nt.links.new(fl.outputs[0], wn.inputs["W"]); nt.links.new(wn.outputs["Value"], rp.inputs[0])
    nt.links.new(se.outputs["X"], sc_.inputs[0]); nt.links.new(sc_.outputs[0], rows.inputs[0]); nt.links.new(rows.outputs[0], mr.inputs["Value"]); nt.links.new(rp.outputs["Color"], mx.inputs[1]); nt.links.new(mr.outputs["Result"], mx.inputs[2])
    fade(nt, mx.outputs[0], b, 250, 2600); return m
ASPH = mat("asphalt", "#9a9690", 0.85, far=True, speck=3.0); SHOULDER = mat("shoulder", "#b9b3ac", 0.95, far=True, speck=14.0); VERGE = mat("verge", "#4f8f2c", 0.9, far=True, speck=1.2)
WHITE = mat("line_white", "#eef0f2", 0.7, far=True); YELLOW = mat("line_yellow", "#e6b62e", 0.7, far=True); POST = mat("post", "#3a3330", 0.9); WIRE = mat("wire", "#2a2a2c", 0.6)
ZF, ZN = -3000.0, 260.0
box("fields", -3000, 3000, -0.3, -0.03, ZF, ZN, field_mat())
for nm, x0, x1 in (("verge_l", -6.4, 0.4), ("verge_r", 9.0, 12.5)): box(nm, x0, x1, -0.3, -0.01, ZF, ZN, VERGE)
for nm, x0, x1 in (("sh_l", 0.4, RX0), ("sh_r", RX1, 9.0)): box(nm, x0, x1, -0.3, 0.0, ZF, ZN, SHOULDER)
box("road", RX0, RX1, -0.3, 0.012, ZF, ZN, ASPH)
for nm, x in (("edge_l", RX0 + 0.22), ("edge_r", RX1 - 0.22)): box(nm, x - 0.07, x + 0.07, 0.012, 0.016, ZF, ZN, WHITE)
for nm, x in (("mid_a", 4.62), ("mid_b", 4.78)): box(nm, x - 0.05, x + 0.05, 0.012, 0.016, ZF, ZN, YELLOW)
# fence along the far side of the left verge
for i in range(90): box("fpost", -6.45, -6.35, 0, 1.15, -320 + i * 4 - 0.05, -320 + i * 4 + 0.05, POST)
for y in (0.4, 0.75, 1.05): box("fwire", -6.41, -6.39, y - 0.006, y + 0.006, -320, 40, WIRE)

# ---- grass: every blade is two quads in ONE mesh, built with numpy (a particle system needed tuning runs; this is the same every time)
def grass(name, x0, x1, z0, z1, n, h0, h1, seed, m):
    r = np.random.default_rng(seed); nt_ = max(1, n // 6); tx = r.uniform(x0, x1, nt_); tz = r.uniform(z0, z1, nt_); t = r.integers(0, nt_, n)
    bx = tx[t] + r.normal(0, 0.05, n); bz = tz[t] + r.normal(0, 0.05, n); a = r.uniform(0, math.tau, n); h = r.uniform(h0, h1, n) * (0.75 + 0.5 * r.random(nt_)[t]); w = r.uniform(0.018, 0.034, n)
    h *= np.where(np.hypot(bx + 1.8, bz + 3.6) < 3.4, 0.16, 1.0)  # a trodden path where the character walks: tall grass hides the legs and the walk reads as gliding
    lean = r.uniform(0.05, 0.3, n) * h; la = r.uniform(0, math.tau, n); dx, dz = np.cos(a) * w / 2, np.sin(a) * w / 2; lx, lz = np.cos(la) * lean, np.sin(la) * lean
    P = np.empty((n, 6, 3))  # film x, y, z
    for i, (s, yy, k, wk) in enumerate(((-1, 0, 0, 1), (1, 0, 0, 1), (-1, 0.5, 0.3, 0.7), (1, 0.5, 0.3, 0.7), (-1, 1, 1, 0.12), (1, 1, 1, 0.12))):
        P[:, i, 0] = bx + s * dx * wk + lx * k; P[:, i, 1] = h * yy; P[:, i, 2] = bz + s * dz * wk + lz * k
    co = np.stack([P[..., 0], -P[..., 2], P[..., 1]], -1).reshape(-1, 3); base = np.arange(n)[:, None] * 6
    quads = np.concatenate([base + np.array([0, 1, 3, 2]), base + np.array([2, 3, 5, 4])], 1).reshape(-1, 4)
    u = r.random(n)[:, None]; vq = np.array([0, 0, 0.5, 0.5, 0.5, 0.5, 1, 1])[None, :]; uv = np.stack([np.broadcast_to(u, (n, 8)), np.broadcast_to(vq, (n, 8))], -1).reshape(-1, 2)
    return mesh_from(name, co, quads, uv, m)
def two_tone(name, lo, hi, tint, rough=0.6):  # colour runs dark to light along UV v (root to tip), with a random tint per blade or leaf from UV u
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"); b.inputs["Roughness"].default_value = rough
    uvn = nt.nodes.new("ShaderNodeUVMap"); se = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(uvn.outputs[0], se.inputs[0])
    rp = nt.nodes.new("ShaderNodeValToRGB"); rp.color_ramp.elements[0].color = (*lin(lo), 1); rp.color_ramp.elements[1].color = (*lin(hi), 1); nt.links.new(se.outputs["Y"], rp.inputs[0])
    mx = nt.nodes.new("ShaderNodeMixRGB"); mx.inputs[2].default_value = (*lin(tint), 1); mr = nt.nodes.new("ShaderNodeMapRange"); mr.inputs["To Max"].default_value = 0.45
    nt.links.new(se.outputs["X"], mr.inputs["Value"]); nt.links.new(mr.outputs["Result"], mx.inputs[0]); nt.links.new(rp.outputs["Color"], mx.inputs[1]); nt.links.new(mx.outputs[0], b.inputs["Base Color"])
    m.use_backface_culling = False; return m
GRASS = two_tone("grass", "#2c6a1a", "#a8d84a", "#d8e060")
G = E("GRASS", 1.0)
grass("grass_near", -6.2, 0.35, -9, 7, int(150000 * G), 0.3, 0.62, 1, GRASS); grass("grass_far", -6.2, 0.35, -70, -9, int(110000 * G), 0.28, 0.55, 2, GRASS)
grass("grass_right", 9.1, 12.3, -45, 7, int(45000 * G), 0.28, 0.55, 3, GRASS)

# ---- the tree: tapered limbs, dark crown cores, and leaves as one mesh of small quads
TX, TZ = -0.6, -4.0
BARK = mat("bark", "#7a6a5c", 0.95, speck=22.0); CORE = mat("crown_core", "#2f4a1c", 0.95)
trunk = [(TX, 0, TZ), (TX + 0.08, 1.4, TZ - 0.05), (TX - 0.05, 2.8, TZ + 0.05), (TX + 0.05, 4.0, TZ)]
for i, (a, b) in enumerate(zip(trunk, trunk[1:])): limb("trunk", a, b, 0.5 - i * 0.09, 0.41 - i * 0.09, BARK)
limb("root", (TX, -0.1, TZ), (TX, 0.25, TZ), 0.75, 0.5, BARK)
blobs = [(0.0, 6.6, 0.0, 2.3), (-2.2, 5.6, 0.3, 1.9), (2.3, 5.8, -0.2, 2.0), (0.4, 5.4, 2.1, 1.8), (-0.3, 5.5, -2.2, 1.9), (-1.6, 7.4, -1.0, 1.6), (1.5, 7.6, 0.8, 1.6), (-3.4, 4.6, -0.8, 1.3), (3.5, 4.8, 1.0, 1.3), (0.2, 8.3, 0.0, 1.4), (-1.5, 4.4, 2.2, 1.2), (1.9, 4.3, -2.0, 1.2)]
for i, (bx_, by_, bz_, br_) in enumerate(blobs):
    limb("branch", (TX, 3.2 + 0.07 * i, TZ), (TX + bx_ * 0.8, by_ - 0.3, TZ + bz_ * 0.8), 0.17, 0.05, BARK, 8)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=br_ * 0.36, location=V(TX + bx_, by_, TZ + bz_)); o = bpy.context.object; o.name = "core"; o.scale = (1, 1, 0.8); o.data.materials.append(CORE)
rb = np.random.default_rng(9); subs = []  # five leaf clumps per blob: a round blob reads as broccoli, clumps read as a tree
for bx_, by_, bz_, br_ in blobs:
    for j in range(5):
        dd = rb.normal(0, 1, 3); dd /= np.linalg.norm(dd); subs.append((bx_ + dd[0] * br_ * 0.8, by_ + (abs(dd[1]) * 0.8 - 0.25) * br_ * 0.7, bz_ + dd[2] * br_ * 0.8, br_ * rb.uniform(0.36, 0.6)))
def leaves(n, seed, m):
    r = np.random.default_rng(seed); B = np.array(subs); w = B[:, 3] ** 2; bi = r.choice(len(B), n, p=w / w.sum())
    d = r.normal(0, 1, (n, 3)); d /= np.linalg.norm(d, axis=1)[:, None]
    c = B[bi, :3] + d * (B[bi, 3] * r.uniform(0.5, 1.1, n))[:, None] * np.array([1, 0.8, 1]) + np.array([TX, 0, TZ])
    t1 = np.cross(d, r.normal(0, 1, (n, 3))); t1 /= np.linalg.norm(t1, axis=1)[:, None]; t2 = np.cross(d, t1) + d * r.uniform(-0.6, 0.6, n)[:, None]; t2 /= np.linalg.norm(t2, axis=1)[:, None]
    s = r.uniform(0.045, 0.08, n)[:, None]; P = np.stack([c - t1 * s - t2 * s * 2.2, c + t1 * s - t2 * s * 2.2, c + t1 * s * 0.3 + t2 * s * 2.2, c - t1 * s * 0.3 + t2 * s * 2.2], 1)
    co = np.stack([P[..., 0], -P[..., 2], P[..., 1]], -1).reshape(-1, 3); quads = np.arange(n * 4).reshape(-1, 4)
    u = np.clip((d[:, 1] + 0.4) * 0.6 + r.uniform(-0.25, 0.25, n), 0, 1)  # leaves facing up are lighter
    uv = np.stack([np.repeat(r.random(n), 4), np.repeat(u, 4)], -1); return mesh_from("leaves", co, quads, uv, m)
lv = leaves(int(140000 * E("LEAVES", 1.0)), 5, two_tone("leaf", "#1e3a12", "#86b436", "#b4cf45", 0.55))
# the crown sways a little: the world moves (house rule). Pivot at the top of the trunk
bpy.context.scene.cursor.location = V(TX, 4.0, TZ); bpy.ops.object.select_all(action="DESELECT"); lv.select_set(True); bpy.context.view_layer.objects.active = lv; bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
for f in range(1, len(K) + 2, 6): lv.rotation_euler = (0.012 * math.sin(f * 0.11), 0.012 * math.sin(f * 0.083 + 1), 0.01 * math.sin(f * 0.05)); lv.keyframe_insert("rotation_euler", frame=f)

box("dirt", TX - 0.9, TX + 0.9, -0.02, 0.02, TZ - 0.8, TZ + 0.8, mat("dirt", "#6b4a32", 0.95, speck=9.0))
bpy.ops.object.empty_add(location=V(TX, 0, TZ)); tree = bpy.context.object; tree.name = "tree"
for o in list(bpy.data.objects):
    if o.name.split(".")[0] in ("trunk", "root", "branch", "core", "leaves"): o.parent = tree; o.matrix_parent_inverse = tree.matrix_world.inverted()
for f, k, kz in ((1, 0.001, 0.001), (17, 0.05, 0.001), (21, 0.5, 0.7), (25, 0.8, 1.08), (30, 1.05, 1.04), (36, 1.0, 1.0)): tree.scale = (k, k, kz); tree.keyframe_insert("scale", frame=f)  # the trunk shoots up first, the width follows

# ---- dust puffs and the seed: world events on the film's frame numbers
PUFF = bpy.data.materials.new("puff"); PUFF.use_nodes = True; PUFF.surface_render_method = "BLENDED"
_b = next(n for n in PUFF.node_tree.nodes if n.type == "BSDF_PRINCIPLED"); _b.inputs["Base Color"].default_value = (*lin("#c9b48e"), 1); _b.inputs["Alpha"].default_value = 0.22; _b.inputs["Roughness"].default_value = 1.0
def puff(x, y, z, f0, n=7, spread=0.9, size=0.45, life=22):  # a burst of soft balls that swell, drift out and shrink away
    for i in range(n):
        a_ = random.uniform(0, math.tau); r_ = random.uniform(0.3, 1.0) * spread; s_ = size * random.uniform(0.6, 1.2)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1, location=V(x, -3, z)); o = bpy.context.object; o.name = "puff"; o.data.materials.append(PUFF); bpy.ops.object.shade_smooth(); o.visible_shadow = False
        for f, k, sc_ in ((1, 0, 0.001), (f0 - 1, 0, 0.001), (f0, 0.15, s_ * 0.4), (f0 + life * 0.4, 0.8, s_), (f0 + life, 1.0, 0.001)):
            o.location = V(x + r_ * k * math.cos(a_), (y + 0.25 * k) if f >= f0 else -3, z + r_ * k * math.sin(a_)); o.scale = (sc_, sc_, sc_ * 0.8); o.keyframe_insert("location", frame=f); o.keyframe_insert("scale", frame=f)
puff(TX, 0.2, TZ, 17, 14, 1.6, 0.34, 26); puff(-2.6, 0.15, -3.3, 33, 7, 0.7, 0.2, 16); puff(0.2, 0.6, -4.6, 108, 16, 1.9, 0.38, 30)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.07, segments=12, ring_count=8, location=V(0, 0, 0)); seed = bpy.context.object; seed.name = "seed"; seed.data.materials.append(mat("seed", "#6a4a2a", 0.8))
for f, x, y, z in ((1, -1.32, 1.02, -3.6), (6, -1.32, 1.02, -3.6), (10, TX - 0.25, 0.03, TZ + 0.25), (16, TX - 0.25, 0.03, TZ + 0.25), (17, TX, -1, TZ)): seed.location = V(x, y, z); seed.keyframe_insert("location", frame=f)

# ---- clouds: flattened sphere clusters far away, drifting
CLOUD = mat("cloud", "#ffffff", 1.0, emit=0.9)
for i in range(11):
    a = -1.2 + i * 0.24 + random.uniform(-0.08, 0.08); dist = random.uniform(700, 1800); cy = random.uniform(150, 420); cx, cz = 4.7 + dist * math.sin(a), -dist * math.cos(a); S = random.uniform(55, 120)
    bpy.ops.object.empty_add(location=V(cx, cy, cz)); em = bpy.context.object; em.name = f"cloud{i}"
    for j in range(random.randint(5, 8)):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=10, radius=S * random.uniform(0.35, 0.75), location=V(cx + S * random.uniform(-1.3, 1.3), cy + S * random.uniform(-0.05, 0.3), cz + S * random.uniform(-0.3, 0.3)))
        o = bpy.context.object; o.scale = (2.1, 1, 0.3); o.data.materials.append(CLOUD); bpy.ops.object.shade_smooth(); o.parent = em; o.matrix_parent_inverse = em.matrix_world.inverted()
    for f, k in ((1, 0), (len(K), 1)): em.location = V(cx + 30 * k, cy, cz); em.keyframe_insert("location", frame=f)
    for fc in em.animation_data.action.fcurves if hasattr(em.animation_data.action, "fcurves") else []:
        for kp in fc.keyframe_points: kp.interpolation = "LINEAR"

# ---- our own vehicle: a small yellow van on the far lane, passing from frame 60 to 200
VAN = mat("van", "#e3b530", 0.4); GLASS = mat("van_glass", "#22303c", 0.2); TYRE = mat("tyre", "#1a1a1c", 0.8)
bpy.ops.object.empty_add(location=V(6.4, 0, 0)); van = bpy.context.object; van.name = "van"
parts = [box("van_body", 5.5, 7.3, 0.35, 1.25, -2.2, 2.2, VAN), box("van_top", 5.6, 7.2, 1.25, 1.95, -2.2, 1.1, VAN), box("van_wind", 5.68, 7.12, 1.3, 1.85, 1.08, 1.14, GLASS), box("van_side_l", 5.585, 5.6, 1.35, 1.8, -1.9, 0.8, GLASS), box("van_side_r", 7.2, 7.215, 1.35, 1.8, -1.9, 0.8, GLASS)]
for x in (5.55, 7.25):
    for z in (-1.4, 1.4): parts.append(limb("wheel", (x - 0.11, 0.36, z), (x + 0.11, 0.36, z), 0.36, 0.36, TYRE, 20))
for p in parts: p.parent = van; p.matrix_parent_inverse = van.matrix_world.inverted()
for f, x, z, rz, sy in ((1, 3.0, -110, 0, 1), (36, 3.0, -110, 0, 1), (98, 3.0, -15, 0, 1), (108, 1.0, -5.9, -0.7, 1), (111, 1.0, -5.8, -0.7, 0.86), (min(len(K), 283), 1.0, -5.8, -0.7, 0.86)):
    van.location = V(x, 0, z); van.rotation_euler = (0, 0, rz); van.scale = (1, sy, 1)
    for ch_ in ("location", "rotation_euler", "scale"): van.keyframe_insert(ch_, frame=f)
if len(K) > 283:
    van.location = V(1.0, -40, -5.8); van.keyframe_insert("location", frame=284)
for fc in (van.animation_data.action.fcurves if hasattr(van.animation_data.action, "fcurves") else []):
    for kp in fc.keyframe_points: kp.interpolation = "LINEAR"
wheel = limb("loose_wheel", (0, 0, -0.11), (0, 0, 0.11), 0.36, 0.36, TYRE, 20); hub = limb("hub", (0, 0, -0.12), (0, 0, 0.12), 0.2, 0.2, mat("hub", "#b9c0c8", 0.3), 12); hub.parent = wheel; hub.matrix_parent_inverse = wheel.matrix_world.inverted()
for f, x, y, z, flat in ((1, 1.0, -2, -5.9, 0), (107, 1.0, -2, -5.9, 0), (108, 0.4, 0.36, -4.6, 0), (128, -0.9, 0.36, -3.0, 0), (148, -1.6, 0.36, -2.4, 0), (156, -1.7, 0.12, -2.3, 1), (283, -1.7, 0.12, -2.3, 1), (284, -1.7, -40, -2.3, 1)):
    wheel.location = V(x, y, z); wheel.delta_rotation_euler = (flat * math.pi / 2, 0, 0); wheel.keyframe_insert("location", frame=f); wheel.keyframe_insert("delta_rotation_euler", frame=f)
for i in range(7):
    d = box("bit", -0.09, 0.09, -0.05, 0.05, -0.12, 0.12, VAN if i % 2 else GLASS); a_ = random.uniform(0, math.tau); r_ = random.uniform(1.0, 3.2)
    for f, x, y, z in ((1, 0, -2, TZ), (107, 0, -2, TZ), (108, TX + 0.6, 0.9, TZ - 0.4), (114, TX + 0.6 + r_ * 0.5 * math.cos(a_), 1.4 + random.random(), TZ - 0.4 + r_ * 0.5 * math.sin(a_)), (122, TX + 0.6 + r_ * math.cos(a_), 0.05, TZ - 0.4 + r_ * math.sin(a_))):
        d.location = V(x, y, z); d.rotation_euler = (f * 0.4 * i, f * 0.3, 0) if f < 122 else (0, 0, i); d.keyframe_insert("location", frame=f); d.keyframe_insert("rotation_euler", frame=f)

# ---- light: one sun (the film's ROAD_SUN) and a sky that fills the shadows blue
SUN_FILM = Vector((-0.55, 0.75, 0.3))
sun = bpy.data.lights.new("sun", "SUN"); sun.energy = E("SUN", 5.0); sun.angle = math.radians(2.0); sun.color = (1.0, 0.96, 0.88)
so = bpy.data.objects.new("sun", sun); sc.collection.objects.link(so); so.rotation_euler = Vector((SUN_FILM.x, -SUN_FILM.z, SUN_FILM.y)).normalized().to_track_quat("Z", "Y").to_euler()
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = next(n for n in nt.nodes if n.type == "BACKGROUND")
tc = nt.nodes.new("ShaderNodeTexCoord"); se = nt.nodes.new("ShaderNodeSeparateXYZ"); rp = nt.nodes.new("ShaderNodeValToRGB")
rp.color_ramp.elements[0].position = 0.0; rp.color_ramp.elements[0].color = (*lin("#b4b8bc"), 1); rp.color_ramp.elements[1].position = 0.6; rp.color_ramp.elements[1].color = (*lin("#486d9b"), 1); rp.color_ramp.interpolation = "EASE"
nt.links.new(tc.outputs["Generated"], se.inputs[0]); nt.links.new(se.outputs["Z"], rp.inputs[0]); nt.links.new(rp.outputs["Color"], bg.inputs["Color"]); bg.inputs["Strength"].default_value = E("WORLD", 2.2)

if len(K) > 283: exec(open(os.path.join(HERE, "blender_remake_b_example.py")).read())  # seconds 10-20

# ---- shadow casters that follow the character (cam json "chr": x, z per frame; "sit" from frame SIT)
SIT = int(E("SIT", 34)); STAND = int(E("STAND", 146)); DARK = mat("px", "#111111")
px = []
for nm, y, sx, sy, sz in (("head", 1.5, 0.27, 0.25, 0.27), ("hat", 1.68, 0.42, 0.04, 0.42), ("body", 0.95, 0.2, 0.3, 0.17)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(0, 0, 0)); o = bpy.context.object; o.name = "px_" + nm; o.scale = (sx, sz, sy); o.visible_camera = False; px.append((o, y))
for i, k in enumerate(K):
    for o, y in px: o.location = V(k["chr"][0], y - (0.75 if SIT <= i + 1 < STAND else 0), k["chr"][1]); o.keyframe_insert("location", frame=i + 1)

if REG:
    mg = mat("reg", "#ff00ff", 1, emit=5.0)
    o = box("reg_cube", -0.5, 0.5, 0, 1, -0.5, 0.5, mg); md = o.modifiers.new("w", "WIREFRAME"); md.thickness = 0.015

# ---- camera from the film; in the foreground pass the far clip follows the character
cam = bpy.data.cameras.new("cam"); co = bpy.data.objects.new("cam", cam); sc.collection.objects.link(co); sc.camera = co
cam.sensor_fit = "VERTICAL"; cam.clip_start = 0.05; cam.clip_end = 8000
for i, k in enumerate(K):
    p, l = V(*k["pos"]), V(*k["look"]); co.location = p; co.rotation_euler = (l - p).to_track_quat("-Z", "Y").to_euler()
    cam.angle_y = math.radians(k["fov"]); co.keyframe_insert("location", frame=i + 1); co.keyframe_insert("rotation_euler", frame=i + 1); cam.keyframe_insert("lens", frame=i + 1)
    if FG: cam.clip_end = max(0.2, k["depth"] - E("MARGIN", 0.22)); cam.keyframe_insert("clip_end", frame=i + 1)
sc.frame_start, sc.frame_end = 1, len(K)

sc.render.engine = "BLENDER_EEVEE"; e = sc.eevee
e.taa_render_samples = int(os.environ.get("SAMPLES", "16")); e.use_raytracing = True; e.ray_tracing_method = "SCREEN"; e.use_fast_gi = True
e.use_shadows = True; e.shadow_ray_count = 2; e.shadow_step_count = 6
sc.view_settings.view_transform = "Khronos PBR Neutral"; sc.view_settings.look = "None"; sc.view_settings.exposure = E("EXPO", -0.5)
sc.render.resolution_x, sc.render.resolution_y = 1080, 1920; sc.render.resolution_percentage = int(os.environ.get("PCT", "50")); sc.render.fps = 30
sc.render.image_settings.file_format = "PNG"; sc.render.film_transparent = FG
if FG: sc.render.image_settings.color_mode = "RGBA"

os.makedirs(OUT, exist_ok=True)
fr = os.environ.get("FRAMES", "1,90,220")
if fr == "all":
    sc.render.filepath = os.path.join(OUT, "f_"); bpy.ops.render.render(animation=True)
else:
    for f in map(int, fr.split(",")):
        sc.frame_set(f); sc.render.filepath = os.path.join(OUT, f"s_{f:04d}.png"); bpy.ops.render.render(write_still=True)
