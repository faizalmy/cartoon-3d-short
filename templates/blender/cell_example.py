# Blender world example (2026-11-26, references/blender-world.md): a prison cell in EEVEE, camera from story.ts (cam.json), look matched to the reference by measured colours.
# Run: Blender -b --factory-startup --python-exit-code 1 -P blender/cell_example.py     env: FRAMES="1,61,120" or "all", OUT=dir, REG=1, PCT=50
# Coordinates: the film's room metres (x right, y up, z to the camera) -> Blender (x, -z, y). Film frame CELL0 = Blender frame 1.
import bpy, json, math, os, random
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get("OUT", os.path.join(HERE, "..", "out", "bl"))
REG = os.environ.get("REG") == "1"
E = lambda k, d: float(os.environ.get(k, d))
sc = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
V = lambda x, y, z: Vector((x, -z, y))
random.seed(4)

def lin(hexc):
    c = [int(hexc[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in c]

def mat(name, hexc, rough=0.6, emit=0.0, blocks="", scuff=False, speck=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"); c = lin(hexc)
    b.inputs["Base Color"].default_value = (*c, 1); b.inputs["Roughness"].default_value = rough
    if emit: b.inputs["Emission Color"].default_value = (*c, 1); b.inputs["Emission Strength"].default_value = emit
    ge = nt.nodes.new("ShaderNodeNewGeometry")
    if blocks:  # "xz" (back wall) or "yz" (side walls): the world axes the 0.4 x 0.2 m blocks run along. Soft joints, as painted block
        se = nt.nodes.new("ShaderNodeSeparateXYZ"); cb = nt.nodes.new("ShaderNodeCombineXYZ")
        nt.links.new(ge.outputs["Position"], se.inputs[0]); nt.links.new(se.outputs["X" if blocks == "xz" else "Y"], cb.inputs["X"]); nt.links.new(se.outputs["Z"], cb.inputs["Y"])
        br = nt.nodes.new("ShaderNodeTexBrick"); br.inputs["Scale"].default_value = 1; br.inputs["Mortar Size"].default_value = 0.006; br.inputs["Mortar Smooth"].default_value = 0.6
        br.inputs["Brick Width"].default_value = 0.42; br.inputs["Row Height"].default_value = 0.21; br.inputs["Color1"].default_value = br.inputs["Color2"].default_value = (*c, 1)
        br.inputs["Mortar"].default_value = (*[v * 0.84 for v in c], 1); nt.links.new(cb.outputs[0], br.inputs["Vector"]); nt.links.new(br.outputs["Color"], b.inputs["Base Color"])
        bu = nt.nodes.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = 0.35; bu.inputs["Distance"].default_value = 0.008; bu.invert = True
        nt.links.new(br.outputs["Fac"], bu.inputs["Height"]); nt.links.new(bu.outputs["Normal"], b.inputs["Normal"])
    if scuff:  # dark streaks along one diagonal, as on a worn painted floor
        mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Rotation"].default_value = (0, 0, 0.6); mp.inputs["Scale"].default_value = (1.6, 11, 1)
        no = nt.nodes.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 1.3; no.inputs["Detail"].default_value = 3
        rp = nt.nodes.new("ShaderNodeValToRGB"); rp.color_ramp.elements[0].position = 0.57; rp.color_ramp.elements[1].position = 0.66
        mx = nt.nodes.new("ShaderNodeMixRGB"); mx.inputs[1].default_value = (*c, 1); mx.inputs[2].default_value = (*[v * 0.55 for v in c], 1)
        nt.links.new(ge.outputs["Position"], mp.inputs["Vector"]); nt.links.new(mp.outputs[0], no.inputs["Vector"]); nt.links.new(no.outputs["Fac"], rp.inputs[0])
        nt.links.new(rp.outputs["Color"], mx.inputs[0]); nt.links.new(mx.outputs[0], b.inputs["Base Color"])
    if speck:  # pebbles or grit: cells of lighter and darker tone
        vo = nt.nodes.new("ShaderNodeTexVoronoi"); vo.inputs["Scale"].default_value = speck
        mx = nt.nodes.new("ShaderNodeMixRGB"); mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = 0.45; mx.inputs[1].default_value = (*c, 1)
        nt.links.new(ge.outputs["Position"], vo.inputs["Vector"]); nt.links.new(vo.outputs["Distance"], mx.inputs[2]); nt.links.new(mx.outputs[0], b.inputs["Base Color"])
    return m

def box(name, x0, x1, y0, y1, z0, z1, m, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=V((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
    o = bpy.context.object; o.name = name; o.scale = (abs(x1 - x0), abs(z1 - z0), abs(y1 - y0)); o.data.materials.append(m)
    bpy.ops.object.transform_apply(scale=True)
    if bevel: md = o.modifiers.new("b", "BEVEL"); md.width = bevel; md.segments = 3
    return o

def rod(name, a, b, r, m):  # a cylinder between two film-space points
    a, b = V(*a), V(*b); d = b - a
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=d.length, vertices=12, location=(a + b) / 2)
    o = bpy.context.object; o.name = name; o.rotation_euler = d.to_track_quat("Z", "Y").to_euler(); o.data.materials.append(m)
    bpy.ops.object.shade_smooth(); return o

def show_from(o, f):  # hidden until Blender frame f
    for fr, h in ((1, True), (f - 1, True), (f, False)): o.hide_render = h; o.hide_viewport = h; o.keyframe_insert("hide_render", frame=fr); o.keyframe_insert("hide_viewport", frame=fr)
def hide_from(o, f):
    for fr, h in ((1, False), (f - 1, False), (f, True)): o.hide_render = h; o.hide_viewport = h; o.keyframe_insert("hide_render", frame=fr); o.keyframe_insert("hide_viewport", frame=fr)

# colours: albedo picked so the render lands near the reference's measured wall d6d3d2, blue 6789ac, floor 5d3443, bed 78869d
WHITE = mat("wall_white", "#d9d5d1", 0.7, blocks="xz"); WHITE_S = mat("wall_white_s", "#d9d5d1", 0.7, blocks="yz")
BLUE = mat("wall_blue", "#7397bb", 0.6, blocks="xz"); BLUE_S = mat("wall_blue_s", "#7397bb", 0.6, blocks="yz"); STRIPE = mat("stripe", "#24506e", 0.5)
FLOOR = mat("floor", "#4f2c3b", 0.75, scuff=True); CEIL = mat("ceil", "#dcd8d2", 0.9); FRAME = mat("bed_paint", "#8796ad", 0.5); FRAME_D = mat("bed_dark", "#5c6b83", 0.5)
MATT = mat("mattress", "#6c87aa", 0.9); GREEN = mat("mat_edge", "#6fae7a", 0.8); DARK = mat("dark", "#1d2430", 0.6); NAVY = mat("win_frame", "#2b3a55", 0.5); VENT = mat("vent", "#5f7fa3", 0.5)
CONC = mat("concrete", "#aaa49c", 0.9, speck=38); DIRT = mat("dirt", "#c9752c", 0.9, speck=9); DIRT_D = mat("dirt_dark", "#8a4a1c", 0.9, speck=7); PEB = mat("pebble", "#8f8c92", 0.8); CRACK = mat("crack", "#160a10", 0.9)
X0, X1, Z0, Z1, H = -1.5, 2.6, -2.0, 5.0, 3.2
WX0, WX1, WY0, WY1 = 0.5, 0.8, 1.35, 2.95   # a tall narrow window in the back wall

def wall_band(name, x0, x1, z0, z1):
    box(name + "_lo", x0, x1, 0, 1.12, z0, z1, BLUE_S); box(name + "_st", x0 - 0.001, x1 + 0.001, 1.12, 1.17, z0, z1, STRIPE); box(name + "_hi", x0, x1, 1.17, H, z0, z1, WHITE_S)

box("ceiling", X0 - 0.2, X1 + 0.2, H, H + 0.1, Z0 - 0.2, Z1, CEIL)
wall_band("left", X0 - 0.15, X0, Z0, Z1); wall_band("right", X1, X1 + 0.15, Z0, Z1)
box("back_lo", X0, X1, 0, 1.12, Z0 - 0.15, Z0, BLUE); box("back_st", X0, X1, 1.12, 1.17, Z0 - 0.15, Z0 + 0.001, STRIPE); box("back_mid", X0, X1, 1.17, WY0, Z0 - 0.15, Z0, WHITE)
box("back_l", X0, WX0, WY0, WY1, Z0 - 0.06, Z0, WHITE); box("back_r", WX1, X1, WY0, WY1, Z0 - 0.06, Z0, WHITE); box("back_top", X0, X1, WY1, H, Z0 - 0.06, Z0, WHITE)
# window: a dark frame proud of the wall and one mullion
for nm, (a, b, c, d) in {"l": (WX0 - 0.04, WX0, WY0 - 0.04, WY1 + 0.04), "r": (WX1, WX1 + 0.04, WY0 - 0.04, WY1 + 0.04), "b": (WX0, WX1, WY0 - 0.04, WY0), "t": (WX0, WX1, WY1, WY1 + 0.04), "m": ((WX0 + WX1) / 2 - 0.012, (WX0 + WX1) / 2 + 0.012, WY0, WY1)}.items():
    box("win_" + nm, a, b, c, d, Z0 - 0.02, Z0 + 0.03, NAVY)
box("sky", WX0 - 1.5, WX1 + 1.5, 0.5, 6, Z0 - 3.05, Z0 - 3, mat("sky", "#eef3ff", 1, emit=5.0))
# vent: a frame and slats
box("vent_back", -0.62, -0.18, 2.62, 2.96, Z0 - 0.01, Z0 + 0.005, DARK)
for nm, (a, b, c, d) in {"l": (-0.64, -0.61, 2.6, 2.98), "r": (-0.19, -0.16, 2.6, 2.98), "b": (-0.64, -0.16, 2.6, 2.63), "t": (-0.64, -0.16, 2.95, 2.98)}.items(): box("vent_" + nm, a, b, c, d, Z0, Z0 + 0.03, VENT)
for i in range(6): box(f"slat{i}", -0.61, -0.19, 2.655 + i * 0.05, 2.675 + i * 0.05, Z0, Z0 + 0.025, VENT).rotation_euler = (0.5, 0, 0)

# bunk bed along the left wall: painted flat steel, thin mattresses with a green edge
BX0, BX1, BZ0, BZ1 = X0 + 0.05, X0 + 0.85, Z0 + 0.06, Z0 + 2.0
for x in (BX0, BX1 - 0.07):
    for z in (BZ0, BZ1 - 0.03): box("post", x, x + 0.07, 0, 2.0, z, z + 0.03, FRAME); box("foot", x - 0.02, x + 0.09, 0, 0.02, z - 0.03, z + 0.06, FRAME_D)
for y in (0.45, 1.42):
    box("side_f", BX0, BX1, y - 0.09, y, BZ1 - 0.035, BZ1 - 0.005, FRAME); box("side_b", BX0, BX1, y - 0.09, y, BZ0, BZ0 + 0.03, FRAME)
    box("side_o", BX1 - 0.03, BX1, y - 0.09, y, BZ0, BZ1, FRAME); box("deck", BX0, BX1, y - 0.015, y, BZ0, BZ1, FRAME_D)
    box("mattress", BX0 + 0.02, BX1 - 0.03, y, y + 0.1, BZ0 + 0.03, BZ1 - 0.04, MATT, 0.02); box("mat_edge", BX1 - 0.035, BX1 - 0.028, y + 0.005, y + 0.03, BZ0 + 0.03, BZ1 - 0.04, GREEN)
for i in range(4): box("rung", BX1 - 0.06, BX1 + 0.22, 0.62 + i * 0.26, 0.645 + i * 0.26, BZ1 - 0.035, BZ1 - 0.01, FRAME)   # stubs that stick out as a ladder
# lamp on a curved arm from the top of the front post
arc = [(BX1 - 0.03 + 0.34 * (1 - math.cos(t)), 2.0 + 0.3 * math.sin(t), BZ1 - 0.02) for t in [i * math.pi / 2 / 6 for i in range(7)]]
for a, b in zip(arc, arc[1:]): rod("lamp_arm", a, b, 0.013, DARK)
box("lamp_head", arc[-1][0] - 0.02, arc[-1][0] + 0.09, arc[-1][1] - 0.05, arc[-1][1] + 0.01, BZ1 - 0.06, BZ1 + 0.02, DARK)
# right side: a shelf and a stool, out of the main view
box("shelf", X1 - 0.3, X1, 1.45, 1.49, -1.6, -0.7, FRAME); rod("stool", (1.9, 0, -1.4), (1.9, 0.45, -1.4), 0.17, FRAME_D)

# ---- the floor and the pit. Film frames from CELL0: cracks at 120, the pit opens at 150 (Blender frames 121 and 151)
HX, HZ, HR = 0.2, -0.4, 0.44
poly = [(HX + (HR + random.uniform(-0.07, 0.07)) * math.cos(i * math.tau / 17), HZ + (HR + random.uniform(-0.07, 0.07)) * math.sin(i * math.tau / 17)) for i in range(17)]
full = box("floor_full", X0 - 0.2, X1 + 0.2, -0.2, 0, Z0 - 0.2, Z1, FLOOR); hide_from(full, 151)
holed = box("floor_holed", X0 - 0.2, X1 + 0.2, -0.2, 0, Z0 - 0.2, Z1, FLOOR)
n = len(poly); me = bpy.data.meshes.new("cut"); me.from_pydata([V(x, 0.3, z) for x, z in poly] + [V(x, -0.3, z) for x, z in poly], [], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)])
cut = bpy.data.objects.new("cut", me); sc.collection.objects.link(cut); cut.data.materials.append(CONC)
bpy.ops.object.select_all(action="DESELECT"); bpy.context.view_layer.objects.active = cut; cut.select_set(True); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode="OBJECT"); cut.select_set(False)
md = holed.modifiers.new("hole", "BOOLEAN"); md.operation = "DIFFERENCE"; md.object = cut; md.solver = "EXACT"; md.material_mode = "TRANSFER"
bpy.context.view_layer.objects.active = holed; holed.select_set(True); bpy.ops.object.modifier_apply(modifier="hole"); bpy.data.objects.remove(cut); show_from(holed, 151)
print("HOLED floor polys", len(holed.data.polygons), "materials", [m.name for m in holed.data.materials])
# the pit under the floor: dirt walls that widen a little, a darker bottom, a warm light inside
D = 1.25; wide = [(HX + (x - HX) * 1.12, HZ + (z - HZ) * 1.12) for x, z in poly]
me = bpy.data.meshes.new("pit"); me.from_pydata([V(x, -0.2, z) for x, z in poly] + [V(x, -D, z) for x, z in wide], [], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n, 2 * n))])
pit = bpy.data.objects.new("pit", me); sc.collection.objects.link(pit); pit.data.materials.append(DIRT); pit.data.materials.append(DIRT_D); pit.data.polygons[-1].material_index = 1; show_from(pit, 151)
WOOD = mat("wood", "#d9a55c", 0.8)
for nm, (a0, y0, y1) in {"prop_a": (0.9, -1.2, -0.25), "prop_b": (2.4, -1.2, -0.25)}.items():  # two timber props against the pit wall: our own tunnel detail
    x, z = HX + HR * 0.95 * math.cos(a0), HZ + HR * 0.95 * math.sin(a0); show_from(box(nm, x - 0.04, x + 0.04, y0, y1, z - 0.04, z + 0.04, WOOD), 151)
def keyed_light(name, y, color, watts, soft):
    l = bpy.data.lights.new(name, "POINT"); l.color = color; l.shadow_soft_size = soft; o = bpy.data.objects.new(name, l); sc.collection.objects.link(o); o.location = V(HX, y, HZ)
    for f in range(1, 302): l.energy = 0 if f < 151 else watts * min(1, (f - 150) / 6) * (1 + 0.05 * math.sin(f * 0.9) * math.sin(f * 0.37)); l.keyframe_insert("energy", frame=f)
keyed_light("pit_in", -0.55, (1.0, 0.72, 0.36), E("PITIN", 22), 0.25); keyed_light("pit_halo", 0.3, (1.0, 0.86, 0.66), E("PITHALO", 14), 0.4)
# cracks: thin dark lines that run out from where the pit will be, in two bent pieces
for i in range(8):
    a = i * math.tau / 8 + random.uniform(-0.25, 0.25); r0, r1, r2 = HR * 0.6, HR + random.uniform(0.15, 0.3), HR + random.uniform(0.45, 0.85); a2 = a + random.uniform(-0.35, 0.35)
    p = [(HX + r * math.cos(t), 0.002, HZ + r * math.sin(t)) for r, t in ((r0, a), (r1, a), (r2, a2))]
    for q0, q1, w in ((p[0], p[1], 0.006), (p[1], p[2], 0.004)): show_from(rod("crack", q0, q1, w, CRACK), 121)
# pebbles: thrown out of the pit as it opens, on short arcs
for i in range(16):
    a = random.uniform(0, math.tau); r = random.uniform(HR + 0.1, HR + 1.0); s = random.uniform(0.018, 0.045); f0 = 151 + i % 3; land = V(HX + r * math.cos(a), s * 0.7, HZ + r * math.sin(a))
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=s, location=land); o = bpy.context.object; o.name = f"peb{i}"; o.scale = (1, random.uniform(0.7, 1.2), random.uniform(0.6, 0.9)); o.data.materials.append(PEB)
    o.rotation_euler = (random.uniform(0, 3), random.uniform(0, 3), 0); show_from(o, f0)
    for f, k, up in ((f0, 0.0, 0.1), (f0 + 5, 0.55, 0.25 + 0.5 * r), (f0 + 10, 1.0, 0.0)):
        o.location = V(HX, 0, HZ).lerp(land, k) + Vector((0, 0, up)); o.keyframe_insert("location", frame=f)

# ---- light: a sun through the window (the film's CELL_SUN), soft room light so shadows stay gentle, as in the reference
SUN_FILM = Vector((0.2, 0.8, -0.55))  # the direction TO the light, film axes
sun = bpy.data.lights.new("sun", "SUN"); sun.energy = E("SUN", 14); sun.angle = math.radians(2.5); sun.color = (1.0, 0.97, 0.9)
so = bpy.data.objects.new("sun", sun); sc.collection.objects.link(so); so.rotation_euler = Vector((SUN_FILM.x, -SUN_FILM.z, SUN_FILM.y)).normalized().to_track_quat("Z", "Y").to_euler()
ar = bpy.data.lights.new("panel", "AREA"); ar.energy = E("PANEL", 520); ar.size = 2.4; ar.color = (1.0, 0.99, 0.97)
ao = bpy.data.objects.new("panel", ar); sc.collection.objects.link(ao); ao.location = V(0.5, H - 0.05, 0.6)
fl = bpy.data.lights.new("fill", "AREA"); fl.energy = E("FILL", 520); fl.size = 4; fl.color = (1.0, 0.99, 0.97)  # stands in for the open camera side
fo = bpy.data.objects.new("fill", fl); sc.collection.objects.link(fo); fo.location = V(0.6, 1.7, Z1 - 0.5); fo.rotation_euler = (math.radians(90), 0, 0)
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
bg = next(nn for nn in w.node_tree.nodes if nn.type == "BACKGROUND"); bg.inputs["Color"].default_value = (0.9, 0.92, 1.0, 1); bg.inputs["Strength"].default_value = E("WORLD", 0.45)
# the sun beam as a drawn shape: a faint glowing prism from the window down the light direction to the floor
d = -SUN_FILM; top = [(WX0, WY0), (WX1, WY0), (WX1, WY1), (WX0, WY1)]
me = bpy.data.meshes.new("beam"); me.from_pydata([V(x, y, Z0) for x, y in top] + [V(x + d.x * y / 0.8, 0.0, Z0 + d.z * y / 0.8) for x, y in top], [], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])
bo = bpy.data.objects.new("beam", me); sc.collection.objects.link(bo); bm = bpy.data.materials.new("beam"); bm.use_nodes = True; nt = bm.node_tree
for nn in list(nt.nodes):
    if nn.type != "OUTPUT_MATERIAL": nt.nodes.remove(nn)
em = nt.nodes.new("ShaderNodeEmission"); em.inputs["Color"].default_value = (1, 0.98, 0.94, 1); em.inputs["Strength"].default_value = 1.6
tr = nt.nodes.new("ShaderNodeBsdfTransparent"); mx = nt.nodes.new("ShaderNodeMixShader"); mx.inputs[0].default_value = E("BEAMA", 0.3)
nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], next(nn for nn in nt.nodes if nn.type == "OUTPUT_MATERIAL").inputs["Surface"])
bm.surface_render_method = "BLENDED"; bm.use_backface_culling = os.environ.get("CULL", "1") == "1";  # one layer of the prism only, so no box edges show
bo.data.materials.append(bm); bo.visible_shadow = False

# shadow casters where the character stands: seen by the light, hidden from the camera
CX, CZ = -0.4, -1.15
for nm, y, sx, sy, sz in (("head", 1.5, 0.27, 0.25, 0.27), ("body", 0.95, 0.2, 0.3, 0.17)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=V(CX, y, CZ)); o = bpy.context.object; o.name = "px_" + nm; o.scale = (sx, sz, sy); o.visible_camera = False
for dx in (-0.07, 0.07): rod("px_leg", (CX + dx, 0, CZ), (CX + dx, 0.7, CZ), 0.022, DARK).visible_camera = False
# the stand-ins drop with his two crouches (film frames 126-148 and 205-246), so the shadow follows the pose
for nm, drop in (("px_head", 0.45), ("px_body", 0.3)):
    o = bpy.data.objects[nm]; z0 = o.location.z
    for f, k in ((1, 0), (127, 0), (135, 1), (145, 1), (151, 0), (206, 0), (216, 1), (247, 1), (255, 0)): o.location.z = z0 - drop * k; o.keyframe_insert("location", frame=f)

if REG:
    mg = mat("reg", "#ff00ff", 1, emit=5.0)
    for nm, (wd, hh, dd, yy) in {"cube": (1, 1, 1, 0.5), "flr": (3, 0.002, 4, 0)}.items():
        o = box("reg_" + nm, -wd / 2, wd / 2, yy - hh / 2, yy + hh / 2, -dd / 2, dd / 2, mg); md = o.modifiers.new("w", "WIREFRAME"); md.thickness = 0.012

# camera from the film
cam = bpy.data.cameras.new("cam"); co = bpy.data.objects.new("cam", cam); sc.collection.objects.link(co); sc.camera = co
cam.sensor_fit = "VERTICAL"; cam.clip_start = 0.05; cam.clip_end = 200
K = json.load(open(os.path.join(HERE, "cam.json")))
for i, k in enumerate(K):
    p, l = V(*k["pos"]), V(*k["look"]); co.location = p; co.rotation_euler = (l - p).to_track_quat("-Z", "Y").to_euler()
    cam.angle_y = math.radians(k["fov"]); co.keyframe_insert("location", frame=i + 1); co.keyframe_insert("rotation_euler", frame=i + 1); cam.keyframe_insert("lens", frame=i + 1)
sc.frame_start, sc.frame_end = 1, len(K)

# EEVEE, as in the Knox test (knox10-blender/eevee.py)
sc.render.engine = "BLENDER_EEVEE"; e = sc.eevee
e.taa_render_samples = int(os.environ.get("SAMPLES", "16")); e.use_raytracing = True; e.ray_tracing_method = "SCREEN"; e.use_fast_gi = True
e.use_shadows = True; e.shadow_ray_count = 2; e.shadow_step_count = 6
sc.view_settings.view_transform = "Khronos PBR Neutral"; sc.view_settings.look = "None"; sc.view_settings.exposure = E("EXPO", -1.7)
sc.render.resolution_x, sc.render.resolution_y = 1080, 1920; sc.render.resolution_percentage = int(os.environ.get("PCT", "50")); sc.render.fps = 30
sc.render.image_settings.file_format = "PNG"

os.makedirs(OUT, exist_ok=True)
fr = os.environ.get("FRAMES", "1,61,120")
if fr == "all":
    sc.render.filepath = os.path.join(OUT, "f_"); bpy.ops.render.render(animation=True)
else:
    for f in map(int, fr.split(",")):
        sc.frame_set(f); sc.render.filepath = os.path.join(OUT, f"s_{f:04d}.png"); bpy.ops.render.render(write_still=True)
