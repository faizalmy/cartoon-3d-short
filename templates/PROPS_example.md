# Hero object: the bomber (look-flow step 1)

Reference board: scratchpad crops of the reference film's bomber (tyre 2.6 s, wing underside 5.2 s, engine 3.0 s,
fuselage 12 s). We take the materials and part count, never the shot.

| part | reference shows | ours had | build |
|---|---|---|---|
| main tyre | deep block tread around the whole sidewall rim, rubber sheen, dusty | plain torus, flat map | tread blocks as geometry ring + sidewall ring groove, rubber roughness .7 |
| hub | yellow/brass hub cap, ring of bolts, axle nut, valve | grey disc, 8 tiny balls | hub cap `_paint` yellow, 10 bolts, big hex axle nut, valve stem |
| strut | chrome oleo with bright edge highlight, torque links, brake line | two plain grey cylinders | chrome `_alu` oleo, torque-link scissor, brake hose |
| engine cowl | thick chrome ring, smooth sky gradient | thin olive torus | wider cowl ring `_alu` chrome, lip highlight |
| engine inside | cylinder heads in a ring, orange ignition wiring ring, crankcase | 6 small grey sticks, cone | 9 finned cylinders, orange wiring harness ring, crankcase dome, pushrods |
| wing underside | chrome-blue skin, varied panel sizes, darker inset plates, bright white rivet dots in single rows, star | uniform grid, double rivet rows | varied panel layout, single rivet rows of bright dots, 6-8 darker inset plates |
| fuselage | olive with sheen, yellow-white rivet dots in long rows, torn holes with curled metal lips | olive, dark rivets | brighter rivet dots on olive, lit seam lip already |
| edges | bright highlight line on every edge (bevel catches light) | hard edges, no highlight | small bevels/rounded geometry on cowl, strut, hub (geometry, not paint) |

Materials: tyre `tyreTread` rubber (rough .7, no metal); hub cap `hubCap_paint` (yellow lacquer); oleo/cowl `_alu`
(chrome mirror of the sky); wiring `wire_paint` orange; cylinders `steelCyl` (steel class).
Gate: crop_gate.py per part vs the reference crop, every number 90-130 % of the reference.
