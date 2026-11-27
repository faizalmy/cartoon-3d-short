# PRIVATE remake test, seconds 10-20 of the reference (exec'd by remake.py). Never to publish.
# Keys are written in film frames counted from ROAD0; the Blender frame is that + 1 (the camera is keyed at row + 1), so every
# helper adds OFF. Keying a cut one frame early shows as a one-frame pop: the old shot with the new shot's props.
OFF = 1
def hold(o, keys, chans=("location",)):  # keys: (frame, {channel: value}); LINEAR between keys
    for f, kv in keys:
        for c_, v in kv.items(): setattr(o, c_, v)
        for c_ in kv: o.keyframe_insert(c_, frame=f + OFF)
    act_ = o.animation_data.action
    for fc in (act_.fcurves if hasattr(act_, "fcurves") else []):
        for kp in fc.keyframe_points: kp.interpolation = "LINEAR"

def group(name, parts, at=(0, 0, 0)):
    bpy.ops.object.empty_add(location=V(*at)); g = bpy.context.object; g.name = name
    for p_ in parts: p_.parent = g; p_.matrix_parent_inverse = g.matrix_world.inverted()
    return g

def text(name, body, size, at, yaw, m, parent=None):  # upright text facing the film direction (sin yaw, cos yaw); centred on `at`
    bpy.ops.object.text_add(location=V(*at)); o = bpy.context.object; o.name = name; d = o.data
    d.body = body; d.size = size; d.align_x = "CENTER"; d.align_y = "CENTER"; d.extrude = 0.004; d.space_line = 0.85
    o.rotation_euler = (math.pi / 2, 0, math.radians(yaw)); d.materials.append(m); return o

def car(name, col, L=4.2):  # our own boxy car: front bumper at the origin, pointing film +z
    m = mat(name, col, 0.35); lamp = mat(name + "_lamp", "#fff3c4", 0.3, emit=0.0); tail = mat(name + "_tail", "#d8201c", 0.4, emit=0.0)
    ps = [box("body", -0.86, 0.86, 0.32, 0.98, -L, 0, m), box("cabin", -0.78, 0.78, 0.98, 1.5, -L * 0.78, -L * 0.3, m),
          box("glass_f", -0.72, 0.72, 1.03, 1.45, -L * 0.3 - 0.02, -L * 0.3 + 0.02, GLASS), box("glass_b", -0.72, 0.72, 1.03, 1.45, -L * 0.78 - 0.02, -L * 0.78 + 0.02, GLASS),
          box("glass_l", -0.8, -0.76, 1.05, 1.44, -L * 0.74, -L * 0.34, GLASS), box("glass_r", 0.76, 0.8, 1.05, 1.44, -L * 0.74, -L * 0.34, GLASS),
          box("lamp_l", -0.78, -0.45, 0.62, 0.8, -0.03, 0.02, lamp), box("lamp_r", 0.45, 0.78, 0.62, 0.8, -0.03, 0.02, lamp),
          box("tail_l", -0.8, -0.4, 0.66, 0.84, -L - 0.02, -L + 0.03, tail), box("tail_r", 0.4, 0.8, 0.66, 0.84, -L - 0.02, -L + 0.03, tail)]
    for x in (-0.88, 0.88):
        for z in (-0.75, -L + 0.8): ps.append(limb("wheel", (x - 0.1, 0.34, z), (x + 0.1, 0.34, z), 0.34, 0.34, TYRE, 18))
    return group(name, ps), lamp, tail

RED = mat("sign_red", "#c8222a", 0.5); BOARD = mat("sign_white", "#f2f0ea", 0.6); DARKP = mat("sign_dark", "#22252b", 0.6); TXT = mat("sign_txt", "#f7f5ee", 0.6, emit=0.15); STEEL = mat("steel", "#8d949c", 0.4)
SX, SZ = 0.1, -1.8   # the crash counter, facing the road (+x): must match SIGN in scenes/example.ts
for dz in (-0.33, 0.33): box("cs_post", SX - 0.03, SX + 0.03, 0, 1.0, SZ + dz - 0.03, SZ + dz + 0.03, STEEL)
box("cs_board", SX - 0.02, SX + 0.02, 0.95, 2.3, SZ - 0.48, SZ + 0.48, BOARD); box("cs_head", SX + 0.02, SX + 0.035, 1.84, 2.26, SZ - 0.44, SZ + 0.44, RED); box("cs_num", SX + 0.02, SX + 0.035, 1.0, 1.8, SZ - 0.36, SZ + 0.36, DARKP)
text("cs_title", "COUNTER\nTITLE", 0.125, (SX + 0.04, 2.05, SZ), 90, TXT)
n7 = text("cs_7", "7", 0.78, (SX + 0.04, 1.4, SZ), 90, TXT); n0 = text("cs_0", "0", 0.78, (SX + 0.04, 1.4, SZ), 90, TXT)
hold(n7, ((1, {"scale": (1, 1, 1)}), (337, {"scale": (1, 1, 1)}), (340, {"scale": (1, 0.02, 1)}), (341, {"scale": (0, 0, 0)})))   # the number flips as the push lands
hold(n0, ((1, {"scale": (0, 0, 0)}), (339, {"scale": (0, 0, 0)}), (340, {"scale": (1, 0.02, 1)}), (343, {"scale": (1, 1.1, 1)}), (345, {"scale": (1, 1, 1)})))

# the blue car: in from the far end along the verge edge, into the trunk at 316, the rear kicks up and drops
blue, _, _ = car("blue", "#2f63c9")
P_ = math.radians
hold(blue, ((1, {"location": V(0.35, 0, -150)}), (283, {"location": V(0.35, 0, -16.5)}), (309, {"location": V(0.35, 0, -7.0)}), (316, {"location": V(0.35, 0, -4.45), "rotation_euler": (0, 0, 0), "scale": (1, 1, 1)}),
            (320, {"location": V(0.35, 0, -4.4), "rotation_euler": (P_(15), 0, P_(-4)), "scale": (1, 0.9, 1)}), (324, {"location": V(0.35, 0, -4.4), "rotation_euler": (P_(11), 0, P_(-5))}),
            (329, {"location": V(0.35, 0, -4.4), "rotation_euler": (P_(2), 0, P_(-6)), "scale": (1, 0.9, 1)}), (362, {"location": V(0.35, 0, -4.4)}), (363, {"location": V(0.35, -40, -4.4)})))
puff(0.1, 0.4, -4.6, 317, n=9, spread=1.3, size=0.5); puff(0.6, 0.3, -5.6, 328, n=5, spread=0.8, size=0.35)
tyre = limb("tyre_b", (-0.11, 0, 0), (0.11, 0, 0), 0.34, 0.34, TYRE, 20); hb = limb("hub_b", (-0.12, 0, 0), (0.12, 0, 0), 0.19, 0.19, STEEL, 12); hb.parent = tyre; hb.matrix_parent_inverse = tyre.matrix_world.inverted()
for f, x, y, z, flat in ((1, 1.0, -40, -4.6, 0), (317, 1.0, -40, -4.6, 0), (318, 1.1, 0.34, -4.9, 0), (334, 1.0, 0.34, -3.2, 0), (345, 0.95, 0.34, -2.05, 0), (351, 0.95, 0.11, -1.85, 1), (362, 0.95, 0.11, -1.85, 1), (363, 0.95, -40, -1.85, 1)):
    tyre.location = V(x, y, z); tyre.delta_rotation_euler = (0, flat * math.pi / 2, 0); tyre.keyframe_insert("location", frame=f + OFF); tyre.keyframe_insert("delta_rotation_euler", frame=f + OFF)
sc.frame_set(283)
for o in [o for o in bpy.data.objects if o.name.startswith("bit")]:  # the first crash's debris is gone too
    l_ = o.location.copy(); o.keyframe_insert("location", frame=283); o.location = (l_.x, l_.y, -40); o.keyframe_insert("location", frame=284)
sc.frame_set(1)
counter = group("counter", [o for o in bpy.data.objects if o.name.startswith("cs_")])
hold(counter, ((362, {"location": V(0, 0, 0)}), (363, {"location": V(0, -40, 0)})))

# ---- the arrow sign (363-518): built flat facing film +z, then turned to face the road and the camera side (+x, -z)
AX, AY, AZ, AYAW = 0.64, 3.35, -3.87, 137
ARED = mat("arrow_red", "#d5262c", 0.45, emit=0.25); CREAM = mat("arrow_cream", "#f6ead0", 0.5, emit=0.35); PANEL = mat("panel", "#f3e6c8", 0.6, emit=0.2); TRED = mat("txt_red", "#b81d24", 0.5, emit=0.25)
def bulb_mat(name):
    m = mat(name, "#fff2b8", 0.3, emit=2.0); b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"); return m, b.inputs["Emission Strength"]
BULB = [bulb_mat("bulb_a"), bulb_mat("bulb_b")]
def ring(name, r0, r1, a0, a1, z, m, n=48):  # a flat arc from angle a0 to a1 (degrees, 0 = right, counter-clockwise), facing +z
    t = np.radians(np.linspace(a0, a1, n + 1)); co = np.zeros((2 * (n + 1), 3))
    co[0::2] = np.stack([r0 * np.cos(t), r0 * np.sin(t), np.full(n + 1, z)], 1); co[1::2] = np.stack([r1 * np.cos(t), r1 * np.sin(t), np.full(n + 1, z)], 1)
    q = np.array([[2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2] for i in range(n)]); bl = np.stack([co[:, 0], -co[:, 2], co[:, 1]], 1)
    return mesh_from(name, bl, q, np.zeros((n * 4, 2)), m)
def tri(name, pts, z, m):
    bl = np.array([[x, -z, y] for x, y in pts] + [[pts[2][0], -z, pts[2][1]]]); return mesh_from(name, bl, np.array([[0, 1, 2, 3]]), np.zeros((4, 2)), m)
A0, A1 = 62, 296; e = math.radians(A1); ex, ey = 1.42 * math.cos(e), 1.42 * math.sin(e); tx_, ty_ = math.sin(e), -math.cos(e)  # the arrowhead sits at the lower end, pointing along the arc
aparts = [ring("ar_back", 1.02, 1.82, A0, A1, 0.0, ARED), ring("ar_stripe", 1.2, 1.64, A0 + 2, A1, 0.02, CREAM),
          tri("ar_head", [(ex - 0.78 * ty_, ey + 0.78 * tx_), (ex + 0.78 * ty_, ey - 0.78 * tx_), (ex + 1.15 * tx_, ey + 1.15 * ty_)], 0.0, ARED),
          tri("ar_head_in", [(ex - 0.5 * ty_, ey + 0.5 * tx_), (ex + 0.5 * ty_, ey - 0.5 * tx_), (ex + 0.78 * tx_, ey + 0.78 * ty_)], 0.02, CREAM)]
for i, a_ in enumerate(np.radians(np.arange(A0 + 4, A1 - 2, 7.5))):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=6, radius=0.075, location=V(1.42 * math.cos(a_), 1.42 * math.sin(a_), 0.06)); o = bpy.context.object; o.name = "ar_bulb"; o.data.materials.append(BULB[i % 2][0]); aparts.append(o)
for a_, b_ in (((-0.5, -1.2, -0.75), (-0.5, 1.0, -0.75)), ((0.9, -1.0, -0.75), (0.9, 1.2, -0.75))): aparts.append(limb("ar_strut", a_, b_, 0.04, 0.04, STEEL, 8))   # struts back to the trunk
aparts.append(limb("ar_arm", (0.3, 0, -0.06), (0.9, 0, -0.75), 0.05, 0.05, STEEL, 8))
arrow = group("arrow", aparts); arrow.location = V(AX, AY, AZ); arrow.rotation_euler = (0, 0, math.radians(AYAW))
hold(arrow, ((1, {"scale": (0, 0, 0)}), (383, {"scale": (0, 0, 0)}), (388, {"scale": (1.1, 1.1, 1.1)}), (391, {"scale": (1, 1, 1)}), (517, {"scale": (1, 1, 1)}), (518, {"scale": (1, 1, 1)})), ())
pparts = [box("pn_board", -0.42, 0.92, -0.95, 0.75, 0.05, 0.09, PANEL), box("pn_rim_t", -0.46, 0.96, 0.75, 0.81, 0.05, 0.1, ARED), box("pn_rim_b", -0.46, 0.96, -1.01, -0.95, 0.05, 0.1, ARED),
          box("pn_rim_l", -0.48, -0.42, -1.01, 0.81, 0.05, 0.1, ARED), box("pn_rim_r", 0.92, 0.98, -1.01, 0.81, 0.05, 0.1, ARED), text("pn_txt", "SIGN\nLINE\nHERE", 0.36, (0.25, -0.12, 0.1), 0, TRED)]
panel = group("panel", pparts); panel.parent = arrow
hold(panel, ((1, {"scale": (0, 0, 0)}), (402, {"scale": (0, 0, 0)}), (405, {"scale": (1.12, 1.12, 1.12)}), (408, {"scale": (1, 1, 1)})), ())
dparts = [box("dn_board", -0.3, 0.8, -0.2, 0.2, 0.1, 0.14, ARED), text("dn_txt", "WORD", 0.27, (0.25, 0.0, 0.15), 0, CREAM)]
dont = group("dont", dparts); dont.parent = arrow   # drops from above onto the top of the panel, one bounce
hold(dont, ((1, {"location": (0, 0, 9)}), (423, {"location": (0, 0, 9)}), (434, {"location": (0, 0, 0.56), "rotation_euler": (0, math.radians(-7), 0)}), (437, {"location": (0, 0, 0.76)}), (440, {"location": (0, 0, 0.6), "rotation_euler": (0, math.radians(-5), 0)})))
for i, (m_, sock) in enumerate(BULB):  # the bulbs chase: the two sets swap every 6 frames; brighter at night
    for f in range(384, 600, 6):
        night = min(1, max(0, (f - 440) / 28)) if f < 518 else 0
        sock.default_value = (5 + 22 * night) * (1.0 if (f // 6 + i) % 2 else 0.25); sock.keyframe_insert("default_value", frame=f + OFF)
    for fc in m_.node_tree.animation_data.action.fcurves if hasattr(m_.node_tree.animation_data.action, "fcurves") else []:
        for kp in fc.keyframe_points: kp.interpolation = "CONSTANT"
glow = bpy.data.lights.new("sign_glow", "POINT"); glow.color = (1.0, 0.72, 0.42); glow.shadow_soft_size = 1.2; go = bpy.data.objects.new("sign_glow", glow); sc.collection.objects.link(go)
fa = Vector((math.sin(math.radians(AYAW)), 0, math.cos(math.radians(AYAW)))); go.location = V(AX + fa.x * 1.6, AY - 0.6, AZ + fa.z * 1.6)
for f, e_ in ((1, 0), (389, 0), (390, 250), (440, 250), (468, 2600), (517, 2600), (518, 180)): glow.energy = e_; glow.keyframe_insert("energy", frame=f + OFF)

# the strap, the ladder and the switch box
bpy.ops.mesh.primitive_torus_add(major_radius=0.46, minor_radius=0.035, location=V(TX, 2.55, TZ)); st_ = bpy.context.object; st_.name = "strap"; st_.data.materials.append(mat("strap", "#d8cfb8", 0.8))
WOOD = mat("ladder", "#b9a57e", 0.8); lad = []
for dx in (-0.2, 0.2): lad.append(limb("lad_rail", (-1.95 + dx * 0.7, 0, -5.3 - dx * 0.7), (-1.05 + dx * 0.7, 3.3, -4.35 - dx * 0.7), 0.03, 0.03, WOOD, 8))
for i in range(1, 11): u_ = i / 11; lad.append(limb("lad_rung", (-1.95 + 0.9 * u_ - 0.14, 3.3 * u_, -5.3 + 0.95 * u_ + 0.14), (-1.95 + 0.9 * u_ + 0.14, 3.3 * u_, -5.3 + 0.95 * u_ - 0.14), 0.02, 0.02, WOOD, 6))
BOXM = mat("switchbox", "#3a3f46", 0.5)
work = group("work", lad + [st_, box("sw_post", 0.02, 0.1, 0, 1.0, -1.72, -1.64, POST), box("sw_box", -0.08, 0.2, 1.0, 1.42, -1.82, -1.54, BOXM), limb("sw_lever", (0.06, 1.2, -1.52), (0.06, 1.42, -1.36), 0.02, 0.02, STEEL, 6)])
hold(work, ((1, {"location": V(0, -40, 0)}), (362, {"location": V(0, -40, 0)}), (363, {"location": V(0, 0, 0)}), (517, {"location": V(0, 0, 0)}), (518, {"location": V(0, 0, 0)})))

# ---- night (440-468) and back to day at the cut (518): the sun, the sky, the haze colour and the clouds all go down together
def key(sock_or_obj, prop, pairs, const=False):
    for f, v in pairs: setattr(sock_or_obj, prop, v); sock_or_obj.keyframe_insert(prop, frame=f + OFF)
NIGHT = ((1, 0), (440, 0), (468, 1), (517, 1), (518, 0))
mixc = lambda a_, b_, t: tuple(a_[i] + (b_[i] - a_[i]) * t for i in range(len(a_)))
key(sun, "energy", [(f, 5.0 * (1 - t) + 0.9 * t) for f, t in NIGHT]); key(sun, "color", [(f, mixc((1.0, 0.96, 0.88), (0.5, 0.62, 1.0), t)) for f, t in NIGHT])
key(bg.inputs["Strength"], "default_value", [(f, 2.2 * (1 - t) + 0.5 * t) for f, t in NIGHT])
for s_ in FADES: key(s_, "default_value", [(f, mixc((*lin(HORIZON), 1), (*lin("#1d2738"), 1), t)) for f, t in NIGHT])
cb = next(n for n in CLOUD.node_tree.nodes if n.type == "BSDF_PRINCIPLED"); key(cb.inputs["Emission Strength"], "default_value", [(f, 0.9 * (1 - t) + 0.03 * t) for f, t in NIGHT])

# the two night crashes: yellow along the verge edge into the sign (487), teal across from the near lane into it (500)
def lit(c, lamp, tail, f0, f1):  # headlights and tail lights on between f0 and f1, with one warm light thrown ahead
    for m_, v in ((lamp, 14.0), (tail, 5.0)):
        s_ = next(n for n in m_.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Emission Strength"]; key(s_, "default_value", ((1, 0), (f0 - 1, 0), (f0, v), (f1, v), (f1 + 1, 0)))
    L_ = bpy.data.lights.new(c.name + "_beam", "SPOT"); L_.spot_size = math.radians(70); L_.color = (1.0, 0.9, 0.7); lo = bpy.data.objects.new(c.name + "_beam", L_); sc.collection.objects.link(lo)
    lo.parent = c; lo.location = (0, -0.2, 0.75); lo.rotation_euler = (math.radians(80), 0, math.radians(180)); key(L_, "energy", ((1, 0), (f0 - 1, 0), (f0, 6000), (f1, 6000), (f1 + 1, 0)))
yel, yl, yt = car("yellow", "#e8a81e"); lit(yel, yl, yt, 440, 517)
hold(yel, ((1, {"location": V(0.55, -40, -60)}), (468, {"location": V(0.55, -40, -60)}), (469, {"location": V(0.55, 0, -26)}), (487, {"location": V(0.55, 0, -5.3), "rotation_euler": (0, 0, 0)}), (490, {"location": V(0.5, 0, -5.2), "rotation_euler": (P_(12), 0, P_(5))}),
           (495, {"location": V(0.5, 0, -5.2), "rotation_euler": (P_(2), 0, P_(7))}), (500, {"rotation_euler": (P_(2), 0, P_(7))}), (502, {"rotation_euler": (P_(4), 0, P_(16))}), (517, {"location": V(0.5, 0, -5.2)}), (518, {"location": V(0.5, -40, -5.2)})))
teal, tl, tt = car("teal", "#2f9c96"); lit(teal, tl, tt, 440, 517)
hold(teal, ((1, {"location": V(6.5, -40, -40), "rotation_euler": (0, 0, P_(-24))}), (484, {"location": V(6.5, -40, -40)}), (485, {"location": V(6.6, 0, -24)}), (500, {"location": V(2.0, 0, -8.6), "rotation_euler": (0, 0, P_(-24))}),
            (503, {"location": V(1.9, 0, -8.4), "rotation_euler": (P_(9), 0, P_(-38))}), (508, {"location": V(1.9, 0, -8.4), "rotation_euler": (P_(1), 0, P_(-42))}), (517, {"location": V(1.9, 0, -8.4)}), (518, {"location": V(1.9, -40, -8.4)})))
puff(0.3, 0.5, -5.0, 488, n=9, spread=1.4, size=0.5); puff(1.4, 0.5, -8.0, 501, n=9, spread=1.4, size=0.5)

# ---- the tow truck (518-600): parked on the verge short of the tree, nose toward it; built with its front bumper at the origin
TRK = mat("truck_red", "#c9302c", 0.4); TWH = mat("truck_white", "#ecebe6", 0.5); TDK = mat("truck_dark", "#2a2c30", 0.6); GRN = mat("txt_green", "#2f7d3a", 0.6, emit=0.1)
tp = [box("tk_chassis", -0.95, 0.95, 0.42, 0.82, -6.0, 0, TDK), box("tk_hood", -1.0, 1.0, 0.82, 1.4, -1.25, 0.05, TRK), box("tk_grille", -0.7, 0.7, 0.9, 1.3, 0.05, 0.08, TDK),
      box("tk_floor", -1.0, 1.0, 0.8, 0.86, -2.8, -1.25, TDK), box("tk_dash", -1.0, 1.0, 0.86, 1.45, -1.33, -1.25, TRK), box("tk_back", -1.0, 1.0, 0.86, 2.3, -2.8, -2.72, TRK), box("tk_side", -1.0, -0.94, 0.86, 1.45, -2.8, -1.25, TRK),
      box("tk_roof", -1.02, 1.02, 2.3, 2.4, -2.82, -1.2, TRK), box("tk_bed", -1.0, 1.0, 0.82, 1.55, -6.0, -2.9, TWH), box("tk_rail", -1.0, 1.0, 1.55, 1.62, -6.0, -2.9, TDK),
      limb("tk_boom", (0, 1.55, -4.2), (0, 2.9, -5.9), 0.07, 0.05, STEEL, 8), limb("tk_wheel_s", (0.66, 1.18, -1.5), (0.6, 1.3, -1.36), 0.2, 0.2, TDK, 14)]
for x in (-0.94, 0.94):
    for z in (-1.32, -2.76): tp.append(box("tk_pillar", x - 0.05, x + 0.05, 1.45, 2.3, z - 0.05, z + 0.05, TRK))
    for z in (-0.95, -4.9): tp.append(limb("tk_wheel", (x - 0.14, 0.46, z), (x + 0.14, 0.46, z), 0.46, 0.46, TYRE, 20))
for z in (-2.7, -1.3): tp.append(box("tk_signpost", 0.9, 0.96, 2.4, 2.7, z - 0.03, z + 0.03, STEEL))
tp += [box("tk_sign", 0.9, 0.96, 2.65, 3.5, -3.1, -0.9, PANEL), text("tk_sign_a", "SIGN LINE A", 0.3, (0.97, 3.24, -2.0), 90, TRED), text("tk_sign_b", "SIGN LINE B", 0.24, (0.97, 2.88, -2.0), 90, GRN)]
truck = group("truck", tp)
door = group("tk_door", [box("tk_door_p", 0.94, 1.0, 0.86, 1.47, -2.72, -1.33, TRK), text("tk_door_t", "DOOR\nTEXT", 0.17, (1.005, 1.17, -2.02), 90, TWH)], at=(0.97, 0.86, -1.33)); door.parent = truck
hold(door, ((1, {"rotation_euler": (0, 0, 0)}), (544, {"rotation_euler": (0, 0, 0)}), (550, {"rotation_euler": (0, 0, P_(-116))}), (600, {"rotation_euler": (0, 0, P_(-116))})))
hold(truck, ((1, {"location": V(-2.2, -40, -9.5)}), (517, {"location": V(-2.2, -40, -9.5)}), (518, {"location": V(-2.2, 0, -9.5)}), (600, {"location": V(-2.2, 0, -9.5)})))
hold(blue, ((517, {"location": V(1.5, -40, -0.6)}), (518, {"location": V(1.5, 0, -0.6), "rotation_euler": (P_(3), 0, P_(-24)), "scale": (1, 0.9, 1)}), (600, {"location": V(1.5, 0, -0.6)})))   # one wreck still by the sign in the last shot
# the lawn chair: carried at his side (560-588), then on the ground under him
CH = mat("chair", "#3fae6a", 0.7)
chair = group("chair", [box("ch_seat", -0.27, 0.27, 0.4, 0.44, -0.25, 0.25, CH), box("ch_back", -0.27, 0.27, 0.44, 1.0, -0.29, -0.25, CH)] + [limb("ch_leg", (x, 0, z), (x, 0.42, z), 0.018, 0.018, STEEL, 6) for x in (-0.25, 0.25) for z in (-0.22, 0.22)])
for i, k_ in enumerate(K):
    f = i + 1; l_ = i; cx, cz = k_["chr"]
    if l_ < 558: chair.location = V(-1.3, -40, -11.5); chair.rotation_euler = (0, 0, 0)
    elif l_ < 588: chair.location = V(cx - 0.45, 0.45, cz + 0.1); chair.rotation_euler = (0, P_(80), 0)     # held flat against his side
    else: chair.location = V(cx, 0, cz + 0.1); chair.rotation_euler = (0, 0, P_(180))                       # set down facing the camera (-z)
    if l_ in (0, 557, 558, 587, 588, 599) or 558 <= l_ < 588: chair.keyframe_insert("location", frame=f); chair.keyframe_insert("rotation_euler", frame=f)
