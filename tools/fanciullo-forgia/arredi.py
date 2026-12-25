"""GLI ARREDI DELLA STANZA DEL FANCIULLO: la casa di bambola con la facciata aperta, il letto di ferro col lenzuolo che
striscia per terra, la sedia. Fatti con Blender, spigolo per spigolo; il lenzuolo e' stoffa simulata.
   python tools/fanciullo-forgia/arredi.py [prova] [stendi]     -> kaoss3d/stanze/arredi.bin  (lo legge stanze/rovina.js)
Misure in metri, nel mondo del sito: y in su. Ogni pezzo ha i suoi numeri di materia: li veste rovina.js (ARREDI).
CASETTA  0 vernice · 1 legno scuro · 2 tegole · 3 mattoncini · 4 stoffa rossa · 5 ceramica · 6 ferro · 7 lino · 8 verde
         10-13 le luci di camera, salotto, cucina, bagno · 14 la finestra rossa
LETTO    0 ferro · 1 materasso · 2 lenzuolo rosso · SEDIA 0 legno"""
import sys, os, math, random
sys.argv_ = sys.argv; import bpy, bmesh, numpy as np
from mathutils import Vector as V, Euler, Matrix, noise
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from bambino import buio, scrivi, TMP
random.seed(9); PI = math.pi; sin, cos = math.sin, math.cos; bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
class Pezzo:
    """un mucchio di facce, ognuna con la sua materia"""
    def __init__(s): s.P, s.F, s.M = [], [], []; s.X = Matrix.Identity(4); s.pila = []
    def dentro(s, x=0, y=0, z=0, rx=0, ry=0, rz=0): s.pila.append(s.X.copy()); s.X = s.X @ (Matrix.Translation((x, y, z)) @ Euler((rx, ry, rz)).to_matrix().to_4x4()); return s
    def fuori(s): s.X = s.pila.pop(); return s
    def met(s, vs, fs, m):
        b = len(s.P); s.P += [s.X @ V(v) for v in vs]; s.F += [tuple(b + i for i in f) for f in fs]; s.M += [m] * len(fs)
    def bm(s, b, m, T=None):
        bmesh.ops.recalc_face_normals(b, faces=b.faces); T = T or Matrix.Identity(4); b.verts.index_update(); s.met([T @ v.co for v in b.verts], [[v.index for v in f.verts] for f in b.faces], m); b.free()
    def box(s, w, h, d, m, x=0, y=0, z=0, r=.002, rx=0, ry=0, rz=0, seg=1):
        b = bmesh.new(); bmesh.ops.create_cube(b, size=1); bmesh.ops.scale(b, vec=(w, h, d), verts=b.verts); r = min(r, w * .45, h * .45, d * .45)
        if r > 0: bmesh.ops.bevel(b, geom=b.edges[:], offset=r, segments=seg, profile=.5, affect='EDGES')
        s.bm(b, m, Matrix.Translation((x, y, z)) @ Euler((rx, ry, rz)).to_matrix().to_4x4()); return s
    def torn(s, prof, m, x=0, y=0, z=0, n=14, rx=0, ry=0, rz=0, sx=1, sz=1):      # tornito attorno a y
        T = Matrix.Translation((x, y, z)) @ Euler((rx, ry, rz)).to_matrix().to_4x4(); vs = [T @ V((r * cos(a / n * 2 * PI) * sx, h, r * sin(a / n * 2 * PI) * sz)) for r, h in prof for a in range(n)]; k = len(prof)
        fs = [(i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n) for i in range(k - 1) for j in range(n)]
        if prof[0][0] > .0003: fs.append(tuple(range(n)))
        if prof[-1][0] > .0003: fs.append(tuple(reversed(range((k - 1) * n, k * n))))
        s.met(vs, fs, m); return s
    def tubo(s, pt, r, m, n=8, su=None):
        pt = [V(p) for p in pt]; vs, fs = [], []; k = len(pt)
        for i, p in enumerate(pt):
            t = (pt[min(i + 1, k - 1)] - pt[max(i - 1, 0)]).normalized(); su = V(su) if su is not None else (V((0, 1, 0)) if abs(t.y) < .9 else V((1, 0, 0))); u = t.cross(su).normalized(); su = u.cross(t); q = r(i / (k - 1)) if callable(r) else r
            vs += [p + (u * cos(a / n * 2 * PI) + su * sin(a / n * 2 * PI)) * q for a in range(n)]
        fs = [(i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n) for i in range(k - 1) for j in range(n)] + [tuple(range(n)), tuple(reversed(range((k - 1) * n, k * n)))]; s.met(vs, fs, m); return s
    def lastra(s, P, d, m, x=0, y=0, z=0, r=0, **k):                              # una sagoma (x, y) con lo spessore
        b = bmesh.new(); f = b.faces.new([b.verts.new((p[0], p[1], 0)) for p in P]); q = bmesh.ops.extrude_face_region(b, geom=[f]); bmesh.ops.translate(b, vec=(0, 0, d), verts=[v for v in q['geom'] if isinstance(v, bmesh.types.BMVert)])
        if r: bmesh.ops.bevel(b, geom=[e for e in b.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6], offset=r, segments=1, affect='EDGES')
        bmesh.ops.triangulate(b, faces=[f for f in b.faces if len(f.verts) > 4]); s.bm(b, m, Matrix.Translation((x, y, z)) @ Euler((k.get('rx', 0), k.get('ry', 0), k.get('rz', 0))).to_matrix().to_4x4()); return s
    def morbido(s, w, h, d, m, x=0, y=0, z=0, e=.35, nx=14, ny=6, f=None, rx=0, ry=0, rz=0):     # un cuscino: superellissoide
        T = Matrix.Translation((x, y, z)) @ Euler((rx, ry, rz)).to_matrix().to_4x4(); po = lambda v, k: math.copysign(abs(v) ** k, v); vs = []
        for i in range(ny + 1):
            for j in range(nx): a, b = -PI / 2 + PI * i / ny, 2 * PI * j / nx; p = V((po(cos(a), e) * po(cos(b), e) * w / 2, po(sin(a), e * 1.6) * h / 2, po(cos(a), e) * po(sin(b), e) * d / 2)); vs.append(T @ (f(p) if f else p))
        s.met(vs, [(i * nx + j, (i + 1) * nx + j, (i + 1) * nx + (j + 1) % nx, i * nx + (j + 1) % nx) for i in range(ny) for j in range(nx)], m); return s
    def cuscino(s, w, h, d, m, x=0, y=0, z=0, e=5, n=30, f=None, **k):              # come morbido, ma a griglia: liscio anche in mezzo
        T = Matrix.Translation((x, y, z)) @ Euler((k.get('rx', 0), k.get('ry', 0), k.get('rz', 0))).to_matrix().to_4x4(); b = bmesh.new(); t = lambda i: sin((i / n - .5) * PI)
        for su in (1, -1):
            g = []
            for i in range(n + 1):
                r = []
                for j in range(n + 1): a, c = t(i), t(j); u, v = a * (1 - .5 * c * c * abs(a) ** (e - 2)) ** 1, c * (1 - .5 * a * a * abs(c) ** (e - 2)); al = max(0, (1 - abs(a) ** e) * (1 - abs(c) ** e)) ** .5; p = V((u * w / 2 * 1.0, su * al * h / 2, v * d / 2)); r.append(b.verts.new(f(p) if f else p))
                g.append(r)
            for i in range(n):
                for j in range(n): b.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
        bmesh.ops.remove_doubles(b, verts=b.verts[:], dist=1e-5); s.bm(b, m, T); return s
    def dati(s, spigolo=34):
        me = bpy.data.meshes.new('p'); me.from_pydata([tuple(p) for p in s.P], [], s.F); ms = sorted(set(s.M)); [me.materials.append(bpy.data.materials.new(str(m))) for m in ms]; me.polygons.foreach_set('material_index', [ms.index(m) for m in s.M]); me.validate(); b = bmesh.new(); b.from_mesh(me); bmesh.ops.triangulate(b, faces=b.faces)
        for f in b.faces: f.smooth = True
        bmesh.ops.split_edges(b, edges=[e for e in b.edges if len(e.link_faces) == 2 and (e.calc_face_angle(0) > math.radians(spigolo) or e.link_faces[0].material_index != e.link_faces[1].material_index)]); b.normal_update(); b.verts.index_update(); P = np.array([tuple(v.co) for v in b.verts]); N = np.array([tuple(v.normal) for v in b.verts]); F = np.array([[v.index for v in f.verts] for f in b.faces]); M = np.zeros(len(P), int)
        for f in b.faces:
            for v in f.verts: M[v.index] = ms[f.material_index]
        b.free(); return P, N, F, M
gamba = lambda h, r: [(r * .55, 0), (r * .75, h * .04), (r * .55, h * .10), (r * .62, h * .30), (r * .95, h * .48), (r * 1.0, h * .56), (r * .6, h * .66), (r * .9, h * .70), (r * .6, h * .74), (r * .95, h * .80), (r * .95, h)]     # una gamba tornita

# ================================================================ LA CASA DI BAMBOLA
def casetta():
    p = Pezzo(); W, H, D, y0 = 1.62, .70, .58, .10; TAV, SCU, TEG, MAT, ROS, CER, FER, LIN, VER = range(9); an = .74; AP = W / 2 * math.tan(an); yt = y0 + 2 * H; rj = random.uniform
    def doghe(x0, x1, ya, yb, buchi=(), h=.0495, m=TAV):   # le assi della facciata, una sopra l'altra; si fermano alle finestre
        y = ya
        while y < yb - .004:
            hh = min(h, yb - y); sg = [(x0, x1)]
            for a, b, c, d in buchi:
                if y + hh > c + .002 and y < d - .002: sg = [q for u, v in sg for q in ((u, min(v, a)), (max(u, b), v)) if q[1] - q[0] > .004]
            for u, v in sg: p.box(v - u, hh + .006, .008, m, (u + v) / 2 + rj(-.0008, .0008), y + hh / 2, .003, 0, rx=.10)
            y += h
    def finestra(cx, cy, w, h, persiane=True, m=TAV):      # la cornice, le stecche in croce, il davanzale, due persiane storte
        for k in (-1, 1): p.box(.016, h + .032, .020, m, cx + k * (w / 2 + .006), cy, .006).box(w + .044, .018, .024, m, cx, cy + k * (h / 2 + .006), .008)
        p.box(w + .064, .012, .038, m, cx, cy - h / 2 - .018, .012).box(w + .058, .014, .030, m, cx, cy + h / 2 + .022, .010); p.box(.006, h, .008, m, cx, cy, .002, .001).box(w, .006, .008, m, cx, cy + h * .08, .002, .001)
        if persiane:
            for k in (-1, 1):
                sw = w * .46; p.dentro(cx + k * (w / 2 + .016), cy, .016, ry=-k * rj(.10, .5), rz=(rj(-.12, .12) if random.random() < .3 else 0))
                for q in (0, 1): p.box(.010, h + .01, .009, VER, k * (.005 + q * (sw - .010)), 0, 0, .001)
                for q in (-1, 0, 1): p.box(sw, .011, .009, VER, k * sw / 2, q * h * .49, 0, .001)
                for q in range(8): p.lastra([(-sw / 2 + .008, 0), (sw / 2 - .008, 0), (sw / 2 - .008, .015), (-sw / 2 + .008, .015)], .001, VER, k * sw / 2, -h * .45 + q * h * .115, .001, rx=-.5)
                p.fuori()
    # lo zoccolo, coi gradini
    p.box(W + .22, .030, D + .26, SCU, 0, .015, .02, .004).box(W + .16, .034, D + .19, TAV, 0, .046, .015, .006).box(W + .09, .040, D + .11, TAV, 0, .081, .005, .010)
    for i in range(3): p.box(.26 - i * .02, .022, .07 - i * .018, SCU, 0, .011 + i * .022, D / 2 + .185 - i * .012, .003)
    # i fianchi, con le assi e due finestre per parte; il fondo
    for k in (-1, 1):
        p.box(.016, H * 2 + .02, D, SCU, k * (W / 2 - .004), y0 + H, 0, .001); p.dentro(k * (W / 2 + .004), 0, 0, ry=k * PI / 2); bu = [(-.075, .075, y0 + .22, y0 + .48), (-.075, .075, y0 + H + .22, y0 + H + .48)]; doghe(-D / 2, D / 2, y0, yt, bu)
        for q in bu: p.box(.15, .26, .003, FER, 0, (q[2] + q[3]) / 2, -.002, 0); finestra(0, (q[2] + q[3]) / 2, .15, .26)
        p.fuori()
        for z in (-D / 2, D / 2): p.box(.030, H * 2, .030, TAV, k * (W / 2 + .004), y0 + H, z, .004)
        # le colonnine davanti
        for f in (0, 1): p.torn([(.020, 0), (.021, .012), (.015, .020), (.017, .030), (.0125, .045), (.0145, H * .5), (.0120, H - .085), (.017, H - .070), (.013, H - .062), (.020, H - .046), (.021, H - .030)], TAV, k * (W / 2 - .004), y0 + f * H + .016, D / 2 + .012, 12)
    p.box(W, H * 2, .014, SCU, 0, y0 + H, -D / 2 - .010, .001)
    # i solai: il bordo sagomato, e i dentelli sotto
    for f in (0, 1, 2):
        y = y0 + f * H; p.box(W + .01, .022, D, SCU, 0, y, 0, .001).box(W + .050, .018, .030, TAV, 0, y + .006, D / 2 + .012, .004).box(W + .034, .014, .020, TAV, 0, y - .009, D / 2 + .008, .003)
        if f:
            for i in range(41): p.box(.016, .014, .012, TAV, -W / 2 + .012 + i * (W - .024) / 40, y - .023, D / 2 + .006, 0)
    p.box(.018, H * 2, D - .01, SCU, 0, y0 + H, 0, .001).torn([(.018, 0), (.018, .02), (.012, .03), (.012, H * 2 - .06), (.018, H * 2 - .05), (.018, H * 2 - .02)], TAV, 0, y0 + .01, D / 2 + .010, 12)
    # il timpano: scaglie, la finestra rossa rotonda, il merletto lungo le falde
    for z in (-D / 2, D / 2 - .03): p.lastra([(-W / 2, 0), (W / 2, 0), (0, AP)], .022, SCU, 0, yt, z)
    fy = yt + .30; r_ = .092
    for i in range(15):
        y = yt + .018 + i * .046; me = (AP - (y - yt)) / math.tan(an) - .012; n = int(me * 2 / .050)
        for j in range(n):
            x = -me + (j + .5 + (i % 2) * .5 - .25) * me * 2 / n
            if math.hypot(x, y - fy) < r_ + .016 or abs(x) > me - .014 or random.random() < .02: continue
            w = me * 2 / n * .94; p.lastra([(-w / 2, .052), (-w / 2, .012), (-w * .30, .002), (0, -.002), (w * .30, .002), (w / 2, .012), (w / 2, .052)], .0045, TAV, x, y - .010, D / 2 - .007 + .002, rx=.055, rz=rj(-.03, .03))
    ann = lambda a, b, z, m, n=30: p.torn([(a, 0), (b, 0), (b, .012), ((a + b) / 2, .020), (a, .012), (a, 0)], m, 0, fy, z, n, rx=PI / 2)
    p.torn([(.0001, 0), (.088, 0), (.088, .003), (.0001, .003)], 14, 0, fy, D / 2 - .002, 30, rx=PI / 2); ann(.082, .108, D / 2 - .002, SCU)
    for a in (0, PI / 2): p.box(.175, .008, .010, SCU, 0, fy, D / 2 + .006, .001, rz=a)
    p.torn([(.014, 0), (.014, .010), (.004, .012)], SCU, 0, fy, D / 2 + .002, 14, rx=PI / 2)
    fl = (W / 2 + .13) / cos(an)
    for k in (-1, 1):
        p.dentro(k * (W / 2 + .13), yt - .13 * math.tan(an), 0, rz=k * (PI - an) if k > 0 else an)      # x corre lungo la falda, verso il colmo
        q = -1 if k > 0 else 1
        p.box(fl, .012, D + .13, SCU, fl / 2, q * .002, 0, .001)
        # il merletto: tavola, e gli archetti con la goccia
        for z in (D / 2 + .072, -D / 2 - .072): p.box(fl, .050, .012, TAV, fl / 2, q * -.022, z, .002)
        for i in range(17):
            x = (i + .5) * fl / 17.4; p.torn([(.012, -.005), (.0185, -.005), (.0185, .005), (.012, .005)], TAV, x, q * -.060, D / 2 + .072, 10, rx=PI / 2); p.torn([(.0004, -.010), (.0055, -.002), (.0004, .010)], TAV, x + fl / 35, q * -.058, D / 2 + .072, 6)
        # le tegole a scaglia: qualcuna manca, qualcuna pende
        nx, nz = 13, 11; L = fl / nx
        for i in range(nx):
            for j in range(nz + i % 2):
                if random.random() < .045 or (k < 0 and i in (8, 9) and j in (3, 4)) or (k < 0 and i == 10 and j == 4): continue
                w = (D + .13) / nz; z = -(D + .13) / 2 + (j + .5 - (i % 2) * .5) * w; storta = rj(-.05, .05) if random.random() < .9 else rj(-.35, .35)
                if abs(z) > (D + .13) / 2 - .008 and i % 2: z *= .965
                p.dentro(i * L - .006, q * (.0125 + rj(0, .002)), z, ry=storta, rz=q * -.085); a = w * .47; p.lastra([(L * 1.35, -a), (L * 1.35, a), (.016, a), (.004, a * .66), (0, 0), (.004, -a * .66), (.016, -a)], .0062, TEG, 0, 0, 0, rx=-q * PI / 2); p.fuori()
        p.fuori()
    yc = yt + AP; p.box(.050, .020, D + .15, SCU, 0, yc + .016, 0, .005)
    for i in range(12): z = -(D + .10) / 2 + i * (D + .10) / 11; p.torn([(.0045, 0), (.0045, .012), (.010, .020), (.005, .030), (.0004, .052)], FER, 0, yc + .024, z, 8)
    p.torn([(.012, 0), (.012, .02), (.022, .035), (.010, .055), (.014, .075), (.0005, .15)], FER, 0, yc + .020, D / 2 + .072, 12)
    # il camino, mattone per mattone; il comignolo storto
    cx, cz = .43, -.10; yb = yt + .34
    for i in range(17):
        for lato in range(4):
            for j in (0, 1):
                if i > 14 and random.random() < .35: continue
                o = (-.034 if j == 0 else .034) + (.017 if i % 2 else -.017) * (1 if lato < 2 else -1) * .9; w = .066; b = .052; a = lato * PI / 2; x, z = o * cos(a) + b * sin(a), -o * sin(a) + b * cos(a); p.box(w, .0195, .034, MAT, cx + x, yb + i * .0225, cz + z, 0, ry=a + rj(-.04, .04))
    p.box(.10, .40, .10, FER, cx, yb + .17, cz, 0).torn([(.026, 0), (.030, .01), (.022, .03), (.026, .085), (.031, .095), (.024, .095), (.018, .03)], MAT, cx, yb + .37, cz, 14, rx=.12, rz=-.16)
    # LA FACCIATA: due ante sui cardini, spalancate. In quella di destra c'e' la porta
    for k in (-1, 1):
        w = W / 2 - .006; p.dentro(k * (W / 2 + .018), y0 + .010, D / 2 + .034, ry=k * -(PI - 1.18) if k > 0 else (PI - 1.18)); s = -k                     # il pannello parte dal cardine
        hh = H * 2 - .02; cw = s * w * .52; bu = [(cw - .095, cw + .095, H + .20, H + .50)]; po = k > 0; bu.append((cw - .085, cw + .085, .018, .43) if po else (cw - .095, cw + .095, .20, .50)); p.dentro(0, 0, 0, ry=PI)
        x0, x1 = sorted((0, -s * w)); bu2 = [(-b, -a, c, d) for a, b, c, d in bu]; doghe(x0, x1, .0, hh, bu2)
        for q in bu2:
            if not (po and q is bu2[1]): finestra((q[0] + q[1]) / 2, (q[2] + q[3]) / 2, q[1] - q[0], q[3] - q[2])
        p.fuori()
        for a in (0, s * w): p.box(.024, hh, .022, TAV, a, hh / 2, 0, .003)
        for y in (.008, H - .004, hh - .008): p.box(w, .022, .022, TAV, s * w / 2, y, 0, .003)
        for x0, x1, a, b in [(min(0, s * w), bu[0][0], .02, hh - .02), (bu[0][1], max(0, s * w), .02, hh - .02), (bu[0][0], bu[0][1], .50, H + .20), (bu[0][0], bu[0][1], H + .50, hh - .01)] + ([(bu[1][0] - .012, bu[1][0], .02, .5), (bu[1][1], bu[1][1] + .012, .02, .5), (bu[1][0], bu[1][1], .43, .50)] if po else [(bu[1][0], bu[1][1], .01, .20)]): p.box(x1 - x0, b - a, .006, SCU, (x0 + x1) / 2, (a + b) / 2, .006, 0)
        for y in (.16, H, hh - .16): p.torn([(.0065, -.022), (.0065, .022)], FER, 0, y, .012, 8)
        if po:                                              # la porta, socchiusa, coi riquadri e il pomello; sopra, una lunetta
            p.dentro(bu[1][0], .018, -.004, ry=.55); p.box(.166, .40, .012, VER, .084, .205, 0, .002)
            for a in (0, 1):
                for b in (0, 1, 2): p.box(.052, (.11, .11, .09)[b], .017, VER, .048 + a * .070, (.075, .205, .325)[b], 0, .005)
            for z in (-1, 1): p.torn([(.003, 0), (.003, .008), (.008, .012), (.006, .019), (.0005, .021)], FER, .150, .20, z * .006, 10, rx=z * PI / 2)
            p.fuori()
        p.fuori()

    fuori_ = p; p = Pezzo()
    # ---------------- DENTRO. x va da -.38 a .38, z da -.28 (fondo) a .27, y da 0 a .67
    def stanza(nx, su): p.dentro(nx * W / 4, y0 + su * H + .012, 0)
    def battiscopa():
        p.box(.756, .034, .008, SCU, 0, .017, -.277, .002)
        for k in (-1, 1): p.box(.008, .034, .54, SCU, k * .378, .017, -.005, .002)
        p.box(.756, .012, .010, SCU, 0, .652, -.276, .002)
    def quadretto(x, y, w, h, m=FER, z=-.277, rz=0): p.dentro(x, y, z, rz=rz); [p.box(w + .02, .012, .012, SCU, 0, k * h / 2, .004, .003).box(.012, h + .008, .012, SCU, k * w / 2, 0, .004, .003) for k in (-1, 1)]; p.box(w, h, .004, m, 0, 0, .002, 0).fuori()
    def seggiola(x, z, ry, s=1): p.dentro(x, 0, z, ry=ry); [p.torn(gamba(.105 * s, .0075), SCU, a * .036, 0, b * .036, 7) for a in (-1, 1) for b in (-1, 1)]; p.box(.092, .009, .090, SCU, 0, .108 * s, 0, .003); [p.torn([(.0045, 0), (.0045, .115)], SCU, a * .036, .108 * s, -.038, 7, rx=-.10) for a in (-1, 1)]; [p.torn([(.0025, 0), (.0025, .10)], SCU, a * .014, .110 * s, -.038, 6, rx=-.10) for a in (-1, 0, 1)]; p.box(.090, .024, .008, SCU, 0, .218 * s, -.049, .003, rx=-.10).fuori()
    def tavolo(x, z, w, d, h): [p.torn(gamba(h, .013), SCU, x + a * (w / 2 - .020), 0, z + b * (d / 2 - .020), 9) for a in (-1, 1) for b in (-1, 1)]; p.box(w - .02, .020, d - .02, SCU, x, h - .008, z, .002).box(w, .010, d, SCU, x, h + .006, z, .004)
    def libri(x0, x1, y, z, h=.05):
        x = x0
        while x < x1 - .006: w = rj(.006, .013); hh = h * rj(.75, 1); p.box(w * .92, hh, .040, random.choice((ROS, VER, LIN, SCU, FER)), x + w / 2, y + hh / 2, z, 0, rz=rj(-.02, .02)); x += w
    # --- la camera
    stanza(-1, 1); battiscopa(); p.dentro(-.175, 0, -.075)
    for z, h in ((-.180, .235), (.180, .130)):
        for a in (-1, 1): p.torn([(.009, 0), (.010, .03), (.007, .05), (.0085, h * .6), (.006, h * .8), (.010, h * .86), (.006, h * .90), (.012, h * .96), (.009, h), (.0005, h + .006)], SCU, a * .132, 0, z, 10)
        p.lastra([(-.128, .055), (.128, .055), (.128, h * .72), (.095, h * .80), (.05, h * .92), (0, h * .96), (-.05, h * .92), (-.095, h * .80), (-.128, h * .72)], .010, SCU, 0, 0, z - .005, .0015); p.torn([(.0005, 0), (.022, .0), (.018, .004), (.0005, .006)], SCU, 0, h * .66, z + .005, 16, rx=PI / 2)
    for a in (-1, 1): p.box(.010, .030, .36, SCU, a * .130, .078, 0, .002)
    p.morbido(.252, .050, .352, LIN, 0, .112, 0, .28, 20, 6).morbido(.150, .034, .080, LIN, .006, .150, -.125, .55, 16, 6, rx=.12, ry=.06)
    p.morbido(.274, .070, .245, ROS, 0, .108, .055, .26, 26, 8, lambda q: V((q.x + .004 * sin(q.z * 60), q.y + .0035 * sin(q.x * 48 + q.z * 30) + .003 * sin(q.z * 75), q.z))).morbido(.262, .016, .040, LIN, 0, .146, -.058, .4, 16, 4)
    # il coniglietto di pezza sul letto
    p.morbido(.030, .036, .026, LIN, -.070, .162, .02, .9, 10, 6).morbido(.022, .022, .022, LIN, -.070, .188, .02, .9, 10, 6); [p.morbido(.007, .034, .005, LIN, -.070 + a * .006, .208, .018, .8, 6, 5, rz=-a * .25) for a in (-1, 1)]; p.fuori()
    p.box(.092, .012, .082, SCU, .030, .128, -.222, .003).box(.080, .080, .070, SCU, .030, .082, -.222, .002).box(.066, .028, .006, SCU, .030, .100, -.186, .002).box(.066, .028, .006, SCU, .030, .064, -.186, .002); [p.torn([(.004, 0), (.006, .042)], SCU, .030 + a * .034, 0, -.222 + b * .028, 7) for a in (-1, 1) for b in (-1, 1)]; [p.torn([(.0005, .006), (.004, .003), (.002, 0)], FER, .030, y, -.183, 8, rx=PI / 2) for y in (.100, .064)]
    p.torn([(.018, 0), (.018, .004), (.006, .010), (.012, .028), (.005, .046), (.004, .056)], CER, .030, .134, -.222, 12).torn([(.034, 0), (.021, .040), (.020, .040), (.032, 0)], 10, .030, .180, -.222, 18)
    p.dentro(.235, 0, -.205); p.box(.190, .400, .120, SCU, 0, .225, 0, .003).box(.206, .020, .134, SCU, 0, .020, 0, .004).box(.210, .016, .138, SCU, 0, .430, 0, .005).lastra([(-.09, 0), (.09, 0), (.06, .018), (.02, .024), (0, .040), (-.02, .024), (-.06, .018)], .012, SCU, 0, .438, .050, .002)
    for a in (-1, 1): p.box(.088, .370, .010, SCU, a * .046, .225, .062, .002, ry=(.0 if a < 0 else -.0)); [p.box(.062, h, .014, SCU, a * .046, y, .063, .004) for y, h in ((.320, .150), (.130, .150))]; p.torn([(.002, 0), (.005, .006), (.0005, .010)], FER, a * .010, .225, .067, 8, rx=PI / 2)
    p.fuori(); quadretto(-.17, .43, .10, .13, FER, rz=.05); quadretto(.05, .42, .06, .06, ROS, rz=-.03); p.torn([(.0005, .004), (.10, .004), (.105, .002), (.105, 0)], ROS, .09, .0, .10, 26, sx=1.35, sz=.8); seggiola(.27, .10, -2.2); p.torn([(.0005, 0), (.012, 0), (.013, .004), (.010, .012), (.0005, .016)], ROS, .12, .004, .14, 10); p.fuori()
    # --- il salotto
    stanza(1, 1); battiscopa(); p.torn([(.0005, .004), (.13, .004), (.135, .002), (.135, 0)], ROS, .06, 0, .04, 28, sx=1.5, sz=.95); p.dentro(.10, 0, -.180)
    p.box(.40, .060, .150, ROS, 0, .062, .004, .010, seg=2); p.lastra([(-.200, 0), (.200, 0), (.200, .115), (.150, .150), (.07, .160), (0, .185), (-.07, .160), (-.150, .150), (-.200, .115)], .040, ROS, 0, .080, -.085, .008)
    for a in (-1, 0, 1): p.morbido(.126, .044, .128, ROS, a * .125, .108, .012, .30, 14, 6); [p.torn([(.0005, 0), (.004, 0), (.0005, .003)], SCU, a * .125 + b * .030, .178 + c * .034, -.044, 6, rx=PI / 2) for b in (-1, 1) for c in (0, 1)]
    for a in (-1, 1): p.box(.046, .100, .150, ROS, a * .214, .082, .004, .010, seg=2); p.torn([(.0005, -.080), (.026, -.080), (.030, -.074), (.030, .074), (.026, .080), (.0005, .080)], ROS, a * .218, .142, .004, 14, rx=PI / 2); p.torn([(.0005, .080), (.018, .080), (.0005, .086)], SCU, a * .218, .142, .004, 12, rx=PI / 2); [p.torn([(.005, 0), (.010, .014), (.007, .030)], SCU, a * .195, 0, z, 8) for z in (-.055, .060)]
    p.morbido(.070, .066, .026, LIN, -.150, .160, .012, .55, 12, 6, rx=-.35, rz=.25); p.fuori()
    tavolo(.10, .055, .220, .110, .082); p.torn([(.012, 0), (.014, .012), (.013, .024), (.011, .024), (.010, .003)], CER, .060, .093, .050, 12); libri(.120, .165, .093, .06, .020)
    p.dentro(-.255, 0, -.115, ry=.62); p.box(.150, .070, .096, SCU, 0, .062, 0, .004); [p.torn([(.004, 0), (.007, .030)], SCU, a * .060, 0, b * .034, 7) for a in (-1, 1) for b in (-1, 1)]; p.box(.142, .116, .096, SCU, 0, .160, 0, .008, seg=2).box(.108, .086, .010, FER, -.012, .162, .046, .006, seg=2).morbido(.092, .072, .014, 11, -.012, .162, .050, .30, 16, 6); [p.torn([(.006, 0), (.006, .006), (.0005, .007)], FER, .056, y, .047, 9, rx=PI / 2) for y in (.185, .162)]; p.tubo([(-.01, .216, 0), (-.050, .290, -.01)], .0014, FER, 5).tubo([(.01, .216, 0), (.052, .275, .01)], .0014, FER, 5).fuori()
    p.dentro(-.330, 0, -.225); p.fuori(); p.dentro(-.080, 0, -.245); [p.box(.008, .40, .062, SCU, a * .066, .20, 0, .001) for a in (-1, 1)]; [p.box(.140, .008, .062, SCU, 0, y, 0, .001) for y in (.03, .125, .22, .315, .40)]; [libri(-.060, rj(.02, .060), y + .004, .004, .072) for y in (.03, .125, .22, .315)]; p.fuori()
    p.torn([(.030, 0), (.032, .006), (.010, .012), (.0045, .020), (.0045, .330)], FER, .345, 0, -.215, 12).torn([(.044, 0), (.028, .055), (.026, .055), (.042, 0)], LIN, .345, .325, -.215, 18); quadretto(.10, .46, .17, .11, FER, rz=-.02); quadretto(.28, .47, .06, .09, ROS, rz=.04); p.fuori()
    # --- la cucina
    stanza(-1, 0); battiscopa(); p.dentro(-.215, 0, -.215)
    p.box(.300, .150, .110, VER, 0, .098, 0, .002).box(.290, .022, .100, SCU, 0, .012, -.004, .001).box(.316, .012, .126, CER, 0, .179, .003, .003)
    for a in (-1, 0, 1): p.box(.090, .092, .008, VER, a * .098, .082, .057, .002).box(.066, .066, .012, VER, a * .098, .082, .057, .004).box(.090, .030, .008, VER, a * .098, .150, .057, .002); p.torn([(.002, 0), (.004, .005), (.0005, .008)], FER, a * .098, .150, .060, 7, rx=PI / 2)
    p.box(.096, .006, .070, FER, -.05, .184, .006, .008).tubo([(-.05, .184, -.040), (-.05, .230, -.040), (-.05, .240, -.026), (-.05, .232, -.010)], .004, FER, 7); p.torn([(.020, 0), (.024, .004), (.026, .018), (.024, .018), (.018, .004)], CER, .065, .186, 0, 14)
    p.box(.300, .008, .060, SCU, 0, .400, -.030, .002); [p.torn([(.0005, 0), (.024, .002), (.025, .004), (.0005, .005)], CER, -.120 + i * .034, .430, -.040, 16, rx=PI / 2 - .2) for i in range(4)]; [p.torn([(.010, 0), (.011, .020), (.009, .026), (.0005, .028)], random.choice((CER, ROS, FER)), .040 + i * .028, .404, -.030, 10) for i in range(4)]
    for i in range(4): x = -.11 + i * .065; p.tubo([(x, .398, -.018), (x, .386, -.014), (x, .378, -.018)], .0018, FER, 5); p.torn([(.0005, 0), (.016 + .004 * (i % 2), .001), (.018 + .004 * (i % 2), .016), (.016 + .004 * (i % 2), .016)], FER, x, .352, -.020, 12, rx=PI / 2); p.box(.004, .034, .003, FER, x, .384, -.012, .001)
    p.fuori(); p.dentro(.035, 0, -.215); p.box(.150, .175, .118, CER, 0, .098, 0, .006, seg=2).box(.150, .055, .010, CER, 0, .212, -.056, .003).box(.116, .088, .008, FER, 0, .082, .060, .004); p.tubo([(-.050, .140, .064), (-.050, .140, .074), (.050, .140, .074), (.050, .140, .064)], .003, FER, 6)
    for a in (-1, 1):
        for b in (-1, 1): p.torn([(.014, 0), (.024, 0), (.024, .005), (.014, .005), (.014, 0)], FER, a * .036, .186, b * .028, 14)
        p.torn([(.007, 0), (.006, .008), (.0005, .009)], FER, a * .045, .168, .059, 9, rx=PI / 2).torn([(.007, 0), (.006, .008), (.0005, .009)], FER, a * .018, .168, .059, 9, rx=PI / 2)
    p.torn([(.022, 0), (.026, .008), (.024, .028), (.010, .036), (.004, .038), (.006, .044), (.0005, .047)], ROS, .036, .191, .028, 14).tubo([(.058, .206, .028), (.072, .222, .028)], .0035, ROS, 6); p.fuori()
    p.box(.128, .340, .120, CER, .295, .182, -.205, .020, seg=3).box(.120, .006, .006, FER, .295, .250, -.143, .001).box(.006, .070, .012, FER, .246, .190, -.140, .002).box(.006, .036, .012, FER, .246, .290, -.140, .002)
    tavolo(-.03, .08, .230, .150, .150); seggiola(-.200, .08, PI / 2, 1); seggiola(.135, .10, -PI / 2 - .3, 1); seggiola(-.05, -.045, .1, 1); p.torn([(.0005, .002), (.018, .003), (.026, .008), (.025, .009), (.0005, .004)], CER, -.080, .161, .075, 16).torn([(.0005, .002), (.018, .003), (.026, .008), (.025, .009), (.0005, .004)], CER, .030, .161, .10, 16).box(.003, .003, .045, FER, -.030, .163, .085, 0, ry=.5)
    p.tubo([(-.03, .655, .06), (-.03, .470, .06)], .002, FER, 5).torn([(.058, 0), (.040, .022), (.012, .036), (.005, .044), (.004, .040), (.036, .018), (.054, -.002)], FER, -.03, .432, .06, 20).torn([(.0005, -.016), (.012, -.010), (.016, .002), (.008, .018), (.0005, .020)], 12, -.03, .438, .06, 12); quadretto(.17, .44, .07, .09, FER, rz=.06); p.fuori()
    # --- il bagno
    stanza(1, 0); battiscopa(); p.dentro(-.130, 0, -.140, ry=.05)
    va = [(.0005, .052), (.050, .052), (.082, .064), (.094, .090), (.100, .148), (.108, .156), (.112, .152), (.110, .144), (.106, .140), (.099, .088), (.086, .058), (.052, .044), (.0005, .043)]; p.torn(va, CER, 0, 0, 0, 34, sx=1.62, sz=.74); p.torn([(.0005, 0), (.092, 0), (.092, .001)], FER, 0, .102, 0, 26, sx=1.62, sz=.74)
    for a in (-1, 1):
        for b in (-1, 1): p.tubo([(a * .094, .064, b * .040), (a * .112, .046, b * .050), (a * .108, .022, b * .048), (a * .118, .006, b * .054)], lambda u: .009 - .003 * u, FER, 8).morbido(.018, .012, .018, FER, a * .118, .006, b * .054, .8, 8, 5)
    p.tubo([(-.182, .0, 0), (-.182, .185, 0), (-.172, .198, 0), (-.152, .196, 0), (-.148, .184, 0)], .005, FER, 8); [p.torn([(.004, 0), (.004, .010), (.010, .012), (.0005, .016)], FER, -.182, .160, b * .012, 8, rx=b * PI / 2) for b in (-1, 1)]; p.fuori()
    p.dentro(.135, 0, -.190); p.torn([(.032, 0), (.030, .012), (.022, .050), (.030, .085), (.046, .100), (.048, .110), (.040, .112), (.030, .094), (.0005, .086)], CER, 0, 0, .020, 22, sz=1.25).torn([(.026, 0), (.049, 0), (.050, .006), (.026, .006), (.026, 0)], SCU, 0, .113, .020, 22, sz=1.25); p.torn([(.0005, 0), (.049, 0), (.048, .008), (.0005, .010)], SCU, 0, .170, -.038, 20, rx=PI / 2 - .12, sz=1.2); p.box(.100, .090, .042, CER, 0, .185, -.060, .008, seg=2).box(.108, .012, .050, CER, 0, .234, -.060, .004).fuori()
    p.dentro(.285, 0, -.205); p.torn([(.030, 0), (.031, .006), (.018, .020), (.014, .090), (.020, .140), (.030, .150)], CER, 0, 0, 0, 16).torn([(.024, .146), (.050, .160), (.062, .182), (.064, .190), (.058, .190), (.046, .172), (.0005, .164)], CER, 0, 0, .006, 24, sx=1.12, sz=.86); p.tubo([(0, .188, -.046), (0, .214, -.046), (0, .218, -.030), (0, .210, -.016)], .004, FER, 7); [p.torn([(.003, 0), (.003, .010), (.008, .012), (.0005, .015)], FER, a * .022, .188, -.044, 8) for a in (-1, 1)]; p.fuori()
    quadretto(.285, .385, .090, .130, FER); p.box(.150, .016, .018, CER, .285, .490, -.268, .004).torn([(.0065, -.066), (.0065, .066)], 13, .285, .478, -.262, 10, rz=PI / 2); p.tubo([(-.24, .335, -.262), (-.02, .335, -.262)], .003, FER, 6).lastra([(-.045, 0), (.045, 0), (.043, .12), (-.046, .12)], .006, LIN, -.11, .218, -.262, .002).box(.160, .006, .100, ROS, .06, .004, .06, .003).box(.054, .070, .040, SCU, .345, .035, .06, .003)
    p.torn([(.018, 0), (.022, .038), (.020, .038), (.016, .003)], FER, .215, 0, -.03, 12); p.fuori(); return fuori_, p

# ================================================================ IL LETTO DI FERRO
def letto():
    p = Pezzo(); FER, MAT = 0, 1
    ric = lambda cx, cy, r, g, z, verso: [(cx + verso * r * (1 - .72 * t) * cos(t * g * 2 * PI + PI), cy + r * (1 - .72 * t) * sin(t * g * 2 * PI + PI), z) for t in [i / 26 for i in range(27)]]
    for z, h in ((-1.0, .86), (1.0, 1.20)):
        for k in (-1, 1):
            p.torn([(.024, 0), (.020, .02), (.016, .05), (.016, .34), (.025, .36), (.025, .40), (.016, .42), (.016, h - .10), (.024, h - .085), (.018, h - .07), (.018, h - .02), (.026, h - .008), (.026, h - .002), (.013, h + .008), (.018, h + .014), (.027, h + .024), (.0325, h + .038), (.034, h + .052), (.031, h + .066), (.024, h + .078), (.013, h + .086), (.0005, h + .089)], FER, k * .47, 0, z, 16)
            p.torn([(.012, 0), (.022, .008), (.022, .024), (.012, .032)], FER, k * .47, -.012, z, 12)
        arco = [(-.47 + .94 * i / 26, h - .10 + .17 * max(0, sin(PI * i / 26)) ** .8, z) for i in range(27)]; p.tubo(arco, .0125, FER, 10, (0, 0, 1)).tubo([(-.47, h - .22, z), (.47, h - .22, z)], .0085, FER, 8).tubo([(-.47, .40, z), (.47, .40, z)], .0125, FER, 10)
        for i in range(1, 8): x = -.47 + i * .1175; p.tubo([(x, .40, z), (x, h - .22, z)], .0065, FER, 7).torn([(.0065, -.018), (.013, -.008), (.013, .008), (.0065, .018)], FER, x, .40 + (h - .62) * .55, z, 10)
        for k in (-1, 1): p.tubo(ric(k * .165, h - .112, .104, 1.35, z, k), .0060, FER, 7, (0, 0, 1)); p.tubo(ric(k * .345, h - .152, .066, 1.25, z, -k), .0055, FER, 7, (0, 0, 1))
        p.torn([(.0005, -.030), (.018, -.012), (.024, 0), (.018, .012), (.0005, .030)], FER, 0, h - .075, z, 14)
    for k in (-1, 1): p.box(.028, .052, 1.98, FER, k * .465, .350, 0, .003)
    for i in range(9): p.box(.92, .008, .030, FER, 0, .368, -.88 + i * .22, .001)
    # il materasso: molle stanche, la conca in mezzo, i bottoni, il bordino cucito
    BOT = [((i - 1) * .27, (j - 3) * .27) for i in range(3) for j in range(7)]
    def giu(q):
        su = q.y > 0; f = -.034 * math.exp(-((q.x * 3) ** 2 + ((q.z - .05) * 1.5) ** 2)) - .012 * sin(q.x * 3 + 1) * sin(q.z * 2.2); b = sum(-.030 * math.exp(-((q.x - a) ** 2 + (q.z - c) ** 2) / .0022) for a, c in BOT) if su else 0; return V((q.x + .006 * sin(q.z * 7), q.y + (f + b + .005 * noise.noise(q * 9)) * (1 if su else .5), q.z))
    b = bmesh.new(); nx, nz = 28, 56; w, h, d = .92, .165, 1.92; T = lambda u, e: math.copysign(1 - (1 - abs(u)) ** e, u)
    def sup(su):
        g = [[None] * (nz + 1) for _ in range(nx + 1)]
        for i in range(nx + 1):
            for j in range(nz + 1): u, v = i / nx * 2 - 1, j / nz * 2 - 1; bo = max(abs(u) ** 9, abs(v) ** 18); y = su * h / 2 * (1 - .32 * bo); g[i][j] = b.verts.new(giu(V((u * w / 2 * (1 - .02 * abs(v) ** 14), y, v * d / 2 * (1 - .012 * abs(u) ** 8)))))
        for i in range(nx):
            for j in range(nz): b.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
        return [g[i][0] for i in range(nx + 1)] + [g[nx][j] for j in range(1, nz + 1)] + [g[i][nz] for i in range(nx - 1, -1, -1)] + [g[0][j] for j in range(nz - 1, 0, -1)]
    A, B = sup(1), sup(-1); n = len(A)
    for i in range(n): b.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]))
    b.verts.index_update(); bordi = [[v.co.copy() + V((0, .455, 0)) for v in L[::2]] for L in (A, B)]; p.bm(b, MAT, Matrix.Translation((0, .455, 0)))
    for L in bordi: p.tubo(L + [L[0]], .0055, MAT, 6)
    for a, c in BOT: p.torn([(.0005, .006), (.009, .003), (.010, 0)], FER, a, .455 + giu(V((a, h / 2, c))).y, c, 10)
    # il cuscino, con gli angoli tirati e la testa ancora disegnata dentro
    def cus(q): k = max(0, 1 - abs(q.x) / .30) * 1; a = abs(q.x) / .29 * abs(q.z) / .19; return V((q.x * (1 + .10 * a ** 3), (q.y * (1 - .62 * a ** 2)) - (.034 * math.exp(-((q.x + .03) ** 2 / .010 + q.z ** 2 / .008)) if q.y > 0 else 0) + .005 * sin(q.x * 40 + q.z * 15) * (1 - a) + .004 * noise.noise(q * 22), q.z * (1 + .10 * a ** 3)))
    p.cuscino(.62, .150, .42, MAT, .03, .605, .715, 6, 26, cus, rx=-.10, ry=.10); return p
def lenzuolo():                          # stoffa: meta' sul letto, meta' trascinata per terra verso il mare
    fc = f'{TMP}/lenzuolo.npz'
    if os.path.exists(fc) and 'stendi' not in sys.argv: z = np.load(fc); P, F = z['P'], z['F']
    else:
        def ost(w, h, d, x, y, z): b = bmesh.new(); bmesh.ops.create_cube(b, size=1); bmesh.ops.scale(b, vec=(w, d, h), verts=b.verts); bmesh.ops.bevel(b, geom=b.edges[:], offset=min(.05, h * .4), segments=3, affect='EDGES'); me = bpy.data.meshes.new('o'); b.to_mesh(me); o = bpy.data.objects.new('o', me); o.location = (x, -z, y); sc.collection.objects.link(o); o.modifiers.new('c', 'COLLISION'); o.collision.cloth_friction = 22; o.collision.thickness_outer = .008; return o
        ost(.94, .55, 1.95, 0, .265, 0); ost(5, .2, 5, 0, -.10, 0); nu, nv = 44, 92; Lu, Lv = 1.25, 2.55; vs = []
        for j in range(nv + 1):
            for i in range(nu + 1): u, v = (i / nu - .5) * Lu, j / nv * Lv; a = -.35; x = -.40 + v * .97; vs.append((x + .02 * sin(u * 9), -(-.25 + u * (1 - .10 * v) - .22 * v), .63 + .07 * sin(u * 16 + v * 5) * (v > .75) + .02 * sin(u * 31 + v * 11) + (.10 if v > .9 else 0)))
        me = bpy.data.meshes.new('l'); me.from_pydata(vs, [], [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)]); o = bpy.data.objects.new('l', me); sc.collection.objects.link(o); g = o.vertex_groups.new(name='su'); [g.add([i], 1, 'REPLACE') for i, v in enumerate(vs) if v[0] < -.24]
        c = o.modifiers.new('s', 'CLOTH'); q = c.settings; q.vertex_group_mass = 'su'; q.quality = 5; q.mass = .22; q.tension_stiffness = q.compression_stiffness = 14; q.shear_stiffness = 5; q.bending_stiffness = .9; q.air_damping = 1.2; k = c.collision_settings; k.distance_min = .006; k.use_self_collision = True; k.self_distance_min = .008; k.collision_quality = 2; c.point_cache.frame_end = 60; sc.frame_end = 60
        for f in range(1, 61): sc.frame_set(f)
        a = o.modifiers.new('l', 'SMOOTH'); a.factor = .5; a.iterations = 4; a = o.modifiers.new('d', 'SUBSURF'); a.levels = a.render_levels = 1; a = o.modifiers.new('f', 'DECIMATE'); a.ratio = .34
        m = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); P = np.array([(v.co.x, v.co.z, -v.co.y) for v in m.vertices]); m.calc_loop_triangles(); F = np.array([f.vertices for f in m.loop_triangles]); np.savez(fc, P=P, F=F)
        for x in list(sc.objects): bpy.data.objects.remove(x)
    p = Pezzo(); p.met([V(v) for v in P], [tuple(map(int, f)) for f in F], 2); return p
# ================================================================ LA SEDIA
def sedia():
    p = Pezzo(); g = lambda h, r: [(r * .60, 0), (r * .82, .012), (r * .62, .030), (r * .80, h * .26), (r * .55, h * .30), (r * .9, h * .33), (r * .9, h * .37), (r * .55, h * .40), (r * .95, h * .62), (r * .60, h * .72), (r * 1.0, h * .76), (r * .7, h * .80), (r * .75, h)]
    for a in (-1, 1):
        for b in (-1, 1): p.torn(g(.435, .021), 0, a * .190, 0, b * .180, 14, rx=-b * .075, rz=a * .085)
        p.tubo([(a * .178, .165, -.168), (a * .178, .165, .168)], lambda u: .0085 + .005 * sin(u * PI), 0, 9)
    for b, y in ((-.166, .215), (.166, .215), (.158, .130)): p.tubo([(-.178, y, b), (.178, y, b)], lambda u: .0085 + .005 * sin(u * PI), 0, 9)
    p.cuscino(.45, .040, .43, 0, 0, .442, 0, 7, 26, lambda q: V((q.x, q.y - (.013 * math.exp(-((abs(q.x) - .075) ** 2 / .008 + (q.z + .02) ** 2 / .016)) if q.y > 0 else 0), q.z)))
    top = lambda t: V((-.205 + .41 * t, .945 + .028 * sin(PI * t), -.255 - .035 * sin(PI * t)))
    for i in range(7):
        t = (i + .5) / 7; a = V((-.150 + .30 * t, .455, -.165 - .018 * sin(PI * t))); b = top(.06 + .88 * t) - V((0, .02, 0))
        if i == 4: b = a.lerp(b, .46)                       # una stecca e' spezzata
        p.tubo([a.lerp(b, j / 8) for j in range(9)], (lambda u: .011 if False else .0062 + .0042 * math.exp(-((u - .42) / .16) ** 2)) if i not in (0, 6) else (lambda u: .010 + .005 * math.exp(-((u - .5) / .2) ** 2)), 0, 9)
    n = 20; vs, fs = [], []
    for i in range(n + 1):
        t = i / n; c = top(t); h = .034 + .014 * max(0, sin(PI * t)) ** .6; e = .5 + .5 * min(1, min(t, 1 - t) * 9)
        for y, z in ((-h * e, -.009), (-h * e, .009), (0, .012), (h * e, .008), (h * e + .004, 0), (h * e, -.008), (0, -.012)): vs.append(c + V((0, y, z)))
    for i in range(n):
        for j in range(7): fs.append((i * 7 + j, i * 7 + (j + 1) % 7, (i + 1) * 7 + (j + 1) % 7, (i + 1) * 7 + j))
    p.met(vs, fs + [tuple(range(7)), tuple(n * 7 + j for j in range(7))], 0); return p

if __name__ == '__main__':
    import time; t0 = time.time(); L = letto(); q = lenzuolo(); L.met(q.P, q.F, 2); out = []; cf, ci = casetta()
    for nome, p, d, s in (('casetta', cf, .16, 50), ('interni', ci, .12, 50), ('letto', L, .22, 45), ('sedia', sedia(), .16, 45)):
        D = p.dati(s); print(nome, len(D[0]), len(D[2]), round(time.time() - t0, 1), flush=True); out.append((nome, D, buio(D[0], D[1], D[2], d, 14)))
    np.savez(f'{TMP}/arredi.npz', **{f'{n}{i}': a for n, D, ao in out for i, a in enumerate((*D, ao))}); scrivi('kaoss3d/stanze/arredi.bin' if 'prova' not in sys.argv else f'{TMP}/arredi.bin', out); print(time.time() - t0)
