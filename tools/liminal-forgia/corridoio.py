"""IL CORRIDOIO di liminal.exe: un pezzo lungo 8 metri che si ripete, con la luce calcolata davvero (Cycles) e messa in una tavola.
Uso, dalla cartella del sito, col Python che ha dentro Blender:   python tools/liminal-forgia/corridoio.py forma | luce 0|1|2 | unisci
  forma   costruisce il pezzo e scrive liminal/corridoio.bin
  luce N  calcola una delle tre luci: 0 neon bianco, 1 i rossi (neon rotto e fessure delle porte), 2 le lampade dei quadri
  unisci  mette le tre luci nei tre colori di liminal/corridoio-luce.webp: cosi' nel sito ognuna sfarfalla per conto suo
In Blender: x a destra, y lungo il corridoio (0..8), z in su, pavimento a z = 0. Nel sito y diventa -z."""
import tempfile, os
import sys, math, struct, os, random, gzip
import bpy, numpy as np
from mathutils import Vector as V, Matrix, noise
COSA = [a for a in sys.argv if a in ('forma', 'luce', 'unisci')][0]; TMP = os.environ.get('LIMINAL_TMP') or os.path.join(tempfile.gettempdir(), 'liminal'); os.makedirs(TMP, exist_ok=True)
LX, H, P = 1.5, 2.7, 8.0; LATO = 1536
random.seed(4); vs, fs, mat = [], [], []        # mat: indice del materiale di ogni faccia
# nome: (colore, trama 0 niente 1 carta 2 pavimento 3 legno, quanto emette, quale luce)
MAT = [('carta', (.50, .43, .36), 1, 0, 0), ('pavimento', (.30, .27, .25), 2, 0, 0), ('soffitto', (.46, .42, .37), 3, 0, 0), ('legno', (.150, .072, .050), 3, 0, 0), ('porta', (.105, .050, .040), 3, 0, 0), ('ottone', (.52, .33, .14), 0, 0, 0), ('ferro', (.13, .12, .115), 0, 0, 0),
       ('neon', (1, .95, .86), 0, 1, 0), ('rosso', (1, .10, .055), 0, 1, 1), ('lampadina', (1, .80, .55), 0, 1, 2), ('cavo', (.040, .036, .034), 0, 0, 0), ('buio', (.006, .004, .004), 0, 0, 0), ('cornice', (.20, .115, .050), 3, 0, 0), ('stipite', (.085, .040, .034), 3, 0, 0)]
IX = {m[0]: i for i, m in enumerate(MAT)}
def faccia(pt, m): b = len(vs); vs.extend(V(p) for p in pt); fs.append(tuple(range(b, b + len(pt)))); mat.append(IX[m])
def scatola(c, d, m, sm=.0, rot=None, via=()):
    """una scatola smussata; via: le facce che non si vedono (-x +x -y +y -z +z)"""
    c = V(c); h = V(d) / 2; k = min(sm, min(h) * .9); X = [(-1, 0, 0), (1, 0, 0), (0, -1, 0), (0, 1, 0), (0, 0, -1), (0, 0, 1)]
    def w(p): p = V(p); return c + (rot @ p if rot else p)
    for i, n in enumerate(X):
        if '-x +x -y +y -z +z'.split()[i] in via: continue
        a = i // 2; u, v = (a + 1) % 3, (a + 2) % 3; s = n[a]; q = []
        for su, sv in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            p = [0, 0, 0]; p[a] = s * h[a]; p[u] = su * (h[u] - k); p[v] = sv * (h[v] - k); q.append(w(p))
        faccia(q if s > 0 else q[::-1], m)
    if k > 0:
        for a in range(3):                      # gli spigoli
            u, v = (a + 1) % 3, (a + 2) % 3
            for su in (-1, 1):
                for sv in (-1, 1):
                    nu, nv = '-+'[su > 0] + 'xyz'[u], '-+'[sv > 0] + 'xyz'[v]
                    if nu in via or nv in via: continue
                    q = []
                    for (du, dv), e in (((h[u], h[v] - k), -1), ((h[u], h[v] - k), 1), ((h[u] - k, h[v]), 1), ((h[u] - k, h[v]), -1)):
                        p = [0, 0, 0]; p[a] = e * (h[a] - k); p[u] = su * du; p[v] = sv * dv; q.append(w(p))
                    faccia(q if su * sv > 0 else q[::-1], m)
def tubo(pt, r, m, lati=8, chiudi=False):
    b = len(vs); pt = [V(p) for p in pt]
    for i, p in enumerate(pt):
        t = (pt[min(i + 1, len(pt) - 1)] - pt[max(i - 1, 0)]).normalized(); u = t.cross(V((.31, .17, .93)) if abs(t.z) < .9 else V((1, 0, 0))).normalized(); w = t.cross(u); q = r(i / (len(pt) - 1)) if callable(r) else r
        for j in range(lati): a = j / lati * math.tau; vs.append(p + (u * math.cos(a) + w * math.sin(a)) * q)
    for i in range(len(pt) - 1):
        for j in range(lati): a, c = b + i * lati + j, b + i * lati + (j + 1) % lati; fs.append((a, c, c + lati, a + lati)); mat.append(IX[m])
    if chiudi: fs.append(tuple(b + j for j in reversed(range(lati)))); mat.append(IX[m]); fs.append(tuple(b + (len(pt) - 1) * lati + j for j in range(lati))); mat.append(IX[m])
PORTE, QUADRI = [(-1, 2.0), (1, 6.0)], [(-1, 6.0), (1, 2.0)]; PW, PH = .52, 2.06            # mezza larghezza e altezza della porta
# pavimento e soffitto, a strisce: la tavola della luce ci sta meglio
for i in range(4): faccia([(-LX, i * 2, 0), (LX, i * 2, 0), (LX, i * 2 + 2, 0), (-LX, i * 2 + 2, 0)], 'pavimento')
def buco(x, y): return (x, y) in ((0, 7), (1, 7), (1, 8))
nx, ny = 5, 13; dx, dy = 2 * LX / nx, P / ny                                          # il soffitto: pannelli su un reticolo; qualcuno manca
for i in range(nx):
    for j in range(ny):
        x0, y0 = -LX + i * dx, j * dy; g = .018; giu = random.choice([0, 0, 0, 0, .006, .012])
        if (i, j) in ((3, 5), (3, 6), (4, 6)): continue
        faccia([(x0 + g, y0 + dy - g, H - giu), (x0 + dx - g, y0 + dy - g, H - giu), (x0 + dx - g, y0 + g, H - giu), (x0 + g, y0 + g, H - giu)], 'soffitto')
for i in range(nx + 1): scatola((-LX + i * dx, P / 2, H + .006), (.036, P, .03), 'ferro', via=('+z', '-y', '+y'))
for j in range(ny): scatola((0, j * dy, H + .004), (2 * LX, .036, .03), 'ferro', via=('+z', '-x', '+x'))
bx0, bx1, by0, by1 = -LX + 3 * dx, LX, 5 * dy, 7 * dy                                # il buco nel soffitto: sopra c'e' il buio, e i cavi che pendono
faccia([(bx0, by1, H + .9), (bx1, by1, H + .9), (bx1, by0, H + .9), (bx0, by0, H + .9)], 'buio')
for a, b, c, d in ((bx0, by0, bx1, by0), (bx1, by0, bx1, by1), (bx1, by1, bx0, by1), (bx0, by1, bx0, by0)): faccia([(a, b, H), (c, d, H), (c, d, H + .9), (a, b, H + .9)], 'ferro')
for k in range(7):
    x, y = random.uniform(bx0 + .1, bx1 - .15), random.uniform(by0 + .1, by1 - .1); L = random.uniform(.25, 1.15); w = random.uniform(-.2, .2)
    tubo([(x, y, H + .8), (x + w * .2, y, H + .3), (x + w, y + w * .4, H - L * .55), (x + w * 1.5, y + w * .5, H - L)], random.choice([.007, .011, .016]), 'ferro', 6, True)
# i muri
def muro(s):
    x = s * LX; ap = [y for q, y in PORTE if q == s][0]; tagli = sorted({0, 2, 4, 6, 8, ap - PW - .07, ap + PW + .07}); LS = .92
    def pezzo(y0, y1, z0, z1, m='carta', xx=x):
        q = [(xx, y0, z0), (xx, y1, z0), (xx, y1, z1), (xx, y0, z1)]; faccia(q if s < 0 else q[::-1], m)
    for a, b in zip(tagli, tagli[1:]):
        if a >= ap - PW - .08 and b <= ap + PW + .08: pezzo(a, b, PH + .07, H); continue
        pezzo(a, b, LS, H); pezzo(a, b, 0, LS, 'legno')
        # la boiserie: zoccolo, corrimano, riquadri
        L = b - a; scatola((x - s * .016, (a + b) / 2, .075), (.034, L, .15), 'legno', .008, via=(('-x' if s < 0 else '+x'), '-y', '+y', '-z')); scatola((x - s * .026, (a + b) / 2, LS), (.055, L, .055), 'legno', .012, via=(('-x' if s < 0 else '+x'), '-y', '+y'))
        n = max(1, round(L / .55)); w = L / n
        for i in range(n):
            c = a + w * (i + .5); hw, z0, z1 = w / 2 - .055, .205, LS - .085
            if hw < .05: continue
            for yy, zz, ly, lz in ((c, z0, 2 * hw, .022), (c, z1, 2 * hw, .022), (c - hw, (z0 + z1) / 2, .022, z1 - z0), (c + hw, (z0 + z1) / 2, .022, z1 - z0)): scatola((x - s * .008, yy, zz), (.018, ly, lz), 'legno', .006, via=('-x' if s < 0 else '+x',))
    scatola((x - s * .02, P / 2, H - .045), (.045, P, .09), 'stipite', .015, via=(('-x' if s < 0 else '+x'), '-y', '+y', '+z'))
    # la porta: lo stipite, l'incavo, l'anta appena scostata, e dietro il rosso
    pr = .20; X = x + s * pr
    for yy, d in ((ap - PW - .035, -1), (ap + PW + .035, 1)): scatola((x - s * .012, yy, (PH + .07) / 2), (.05, .10, PH + .07), 'stipite', .012, via=(('-x' if s < 0 else '+x'), '-z'))
    scatola((x - s * .012, ap, PH + .035), (.05, 2 * PW + .17, .10), 'stipite', .012, via=('-x' if s < 0 else '+x',))
    for y0, d in ((ap - PW, 1), (ap + PW, -1)):
        q = [(x, y0, 0), (X, y0, 0), (X, y0, PH), (x, y0, PH)]; faccia(q if (d > 0) == (s > 0) else q[::-1], 'stipite')
    q = [(x, ap - PW, PH), (X, ap - PW, PH), (X, ap + PW, PH), (x, ap + PW, PH)]; faccia(q if s > 0 else q[::-1], 'stipite')
    q = [(x, ap - PW, 0.001), (X, ap - PW, .001), (X, ap + PW, .001), (x, ap + PW, .001)]; faccia(q[::-1] if s > 0 else q, 'buio')
    q = [(X, ap - PW, 0), (X, ap + PW, 0), (X, ap + PW, PH), (X, ap - PW, PH)]; faccia(q if s < 0 else q[::-1], 'rosso')
    ang = .10 if s < 0 else .16; cer = V((x + s * .10, ap + PW * (1 if s < 0 else -1), 0)); R = Matrix.Rotation(ang * (1 if s < 0 else 1), 3, 'Z'); dr = -1 if s < 0 else 1
    def anta(px, py, pz, lx, ly, lz, m, sm=.004): scatola(cer + R @ V((px, py * dr, pz)), (lx, ly, lz), m, sm, rot=R)
    W = 2 * PW - .035; anta(0, W / 2, PH / 2 + .006, .042, W, PH - .03, 'porta')
    for z0, z1 in ((.18, .88), (1.04, 1.90)):
        for q in (.27, .73): 
            zc, hz, hw = (z0 + z1) / 2, (z1 - z0) / 2, W * .19
            for ly, lz, oy, oz in ((2 * hw, .025, 0, -hz), (2 * hw, .025, 0, hz), (.025, 2 * hz, -hw, 0), (.025, 2 * hz, hw, 0)): anta(-s * .026, W * q + oy, zc + oz, .018, ly, lz, 'porta', .006)
    p = cer + R @ V((-s * .055, (W - .07) * dr, 1.0)); 
    tubo([p + V((s * .03, 0, 0)), p + V((-s * .012, 0, 0)), p + V((-s * .02, 0, 0)), p + V((-s * .045, 0, 0)), p + V((-s * .058, 0, 0))], lambda u: [.030, .012, .026, .032, .012][round(u * 4)], 'ottone', 12, True)
for s in (-1, 1): muro(s)
# le cornici dei quadri, storte di poco, con la loro lampada
for s, y in QUADRI:
    x = s * LX; hw, hh, z = .80, .495, 1.62; b = .075; v = '-x' if s < 0 else '+x'
    for yy, zz, ly, lz in ((y, z - hh - b / 2, 2 * hw + 2 * b, b), (y, z + hh + b / 2, 2 * hw + 2 * b, b), (y - hw - b / 2, z, b, 2 * hh), (y + hw + b / 2, z, b, 2 * hh)): scatola((x - s * .030, yy, zz), (.062, ly, lz), 'cornice', .018, via=(v,))
    for yy, zz, ly, lz in ((y, z - hh, 2 * hw, .012), (y, z + hh, 2 * hw, .012), (y - hw, z, .012, 2 * hh), (y + hw, z, .012, 2 * hh)): scatola((x - s * .036, yy, zz), (.054, ly, lz), 'ottone', .003, via=(v,))
    q = [(x - s * .012, y - hw, z - hh), (x - s * .012, y + hw, z - hh), (x - s * .012, y + hw, z + hh), (x - s * .012, y - hw, z + hh)]; faccia(q if s < 0 else q[::-1], 'buio')
    lz = z + hh + .19; tubo([(x, y, lz - .05), (x - s * .10, y, lz + .02), (x - s * .19, y, lz)], .009, 'ottone', 6)
    n = 9; tubo([(x - s * .19, y - .26 + .52 * i / (n - 1), lz) for i in range(n)], .026, 'ottone', 10, True); tubo([(x - s * .183, y - .23 + .46 * i / 2, lz - .021) for i in range(3)], .012, 'lampadina', 6)
# i neon: uno bianco, dritto; uno rosso, che pende da un filo solo
def neon(y, m, rot, giu):
    c = V((0, y, H - .06 - giu)); 
    def s2(o, d, mm, sm=.0): scatola(c + rot @ V(o), d, mm, sm, rot=rot)
    s2((0, 0, .012), (.20, 1.36, .055), 'ferro', .012)
    for q in (-.045, .045): 
        n = 3; tubo([c + rot @ V((q, -.62 + 1.24 * i / (n - 1), -.036)) for i in range(n)], .019, m, 8, True)
    for q in (-.66, .66): s2((0, q, -.03), (.17, .03, .05), 'ferro', .006)
neon(2.0, 'neon', Matrix.Identity(3), 0); neon(6.0, 'rosso', Matrix.Rotation(-.10, 3, 'X') @ Matrix.Rotation(.05, 3, 'Z'), .115)
for yy, zz in ((5.4, H - .10), (6.6, H - .24)): tubo([(.02, yy, H), (.02, yy, zz)], .006, 'ferro', 5)
# i tubi lungo il soffitto, a sinistra, coi collari; e i cavi: neri, a festoni fra una staffa e l'altra, uguali a 0 e a 8 metri
for x, z, r in ((-1.34, 2.50, .042), (-1.235, 2.545, .026), (-1.385, 2.40, .020)):
    tubo([(x, P * i / 8, z) for i in range(9)], r, 'ferro', 10)
    for y in (.6, 3.3, 5.1, 7.4): tubo([(x, y - .03, z), (x, y + .03, z)], r + .009, 'ferro', 10, True)
STAFFE = 5                                       # una staffa ogni 1.6 metri
def cavo(x0, r, cala, seme, m=80):
    pt = []
    for i in range(m + 1):
        u = i / m; k = u * STAFFE; q = k - math.floor(k); c = cala[int(k) % STAFFE] if i < m else 0; a = u * math.tau
        pt.append((x0 + .020 * math.sin(a * 2 + seme) + .05 * c * math.sin(math.pi * q) * math.sin(seme * 3), u * P, H - .050 - r - c * (1 - (2 * q - 1) ** 2)))
    tubo(pt, r, 'cavo', 7)
FASCIO = [(.80, .017, (.05, .09, .04, .30, .06), 1.0), (.845, .012, (.07, .06, .05, .12, .10), 2.2), (.88, .020, (.03, .05, .03, .06, .04), 3.1), (.925, .010, (.10, .16, .07, .09, .22), 4.4), (.955, .014, (.05, .05, .09, .05, .06), 5.3), (.765, .009, (.13, .06, .11, .42, .07), 6.6)]
for x, r, c, s in FASCIO: cavo(x, r, c, s)
for k in range(STAFFE):                          # le staffe: una lama di ferro avvitata al soffitto
    y = k * P / STAFFE + .001; scatola((.86, y + .012, H - .092), (.27, .022, .010), 'ferro', .003)
    for q in (.728, .992): scatola((q, y + .012, H - .046), (.010, .022, .092), 'ferro', .002, via=('+z',))
def festone(a, b, cala, r, m=18): a, b = V(a), V(b); tubo([a.lerp(b, i / m) - V((0, 0, cala * (1 - (2 * i / m - 1) ** 2))) for i in range(m + 1)], r, 'cavo', 6)
festone((-1.30, 3.55, H - .10), (.80, 3.20, H - .07), .20, .010); festone((-1.30, 3.62, H - .12), (.88, 3.20, H - .08), .31, .007); festone((-1.36, 7.15, H - .20), (.93, 6.42, H - .08), .16, .011)
# qualcuno e' strappato, e pende
for x, y, L, w, r in ((.93, 1.62, .46, .10, .009), (.80, 4.83, .72, -.07, .011), (-1.10, 5.75, .55, .06, .008)):
    tubo([(x, y, H - .07), (x + w * .2, y + .02, H - .07 - L * .30), (x + w * .75, y + .04, H - .07 - L * .66), (x + w, y + .03, H - .07 - L)], r, 'cavo', 6, True)
print('punti', len(vs), 'facce', len(fs))
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
me = bpy.data.meshes.new('c'); me.from_pydata([v[:] for v in vs], [], fs); 
for i, m in enumerate(MAT): me.materials.append(bpy.data.materials.new(m[0]))
me.polygons.foreach_set('material_index', mat); me.update(); o = bpy.data.objects.new('c', me); sc.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
# la tavola della luce: tutte le facce stese senza sovrapporsi
me.uv_layers.new(name='luce'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=.0016, area_weight=0, margin_method='FRACTION', rotate_method='AXIS_ALIGNED'); bpy.ops.object.mode_set(mode='OBJECT')
if COSA == 'forma':
    me.calc_loop_triangles(); uv = me.uv_layers[0].data; ns = me.corner_normals; punti, ind, chi = [], [], {}
    secco = None
    for t in sorted(me.loop_triangles, key=lambda t: t.material_index == IX['pavimento']):      # il pavimento per ultimo: si disegna a parte, bagnato
        if t.material_index == IX['pavimento'] and secco is None: secco = len(ind)
        for l, vi in zip(t.loops, t.vertices):
            p = me.vertices[vi].co; n = t.normal; a = 0 if abs(n.x) > max(abs(n.y), abs(n.z)) else 1 if abs(n.z) > abs(n.y) else 2; m = MAT[t.material_index]; q = uv[l].uv
            k = (round(p.x * 4000), round(p.z * 4000), round(-p.y * 4000), round(q.x * 65535), round(q.y * 65535), t.material_index, a)
            if k not in chi:
                chi[k] = len(punti); punti.append(k)
            ind.append(chi[k])
    assert len(punti) < 65536; F = gzip.open('liminal/corridoio.bin', 'wb', 9); F.write(struct.pack('<4sIII', b'CORR', len(punti), len(ind), secco))
    B = np.zeros(len(punti), dtype=[('p', '<i2', 3), ('t', 'u1'), ('a', 'u1'), ('uv', '<u2', 2), ('c', 'u1', 4)])
    pp = np.array(punti); B['p'] = pp[:, :3]; B['uv'] = np.clip(pp[:, 3:5], 0, 65535); B['a'] = pp[:, 6]
    cm = np.array([[round(255 * c ** .5) for c in m[1]] + [m[3] * (m[4] + 1) * 60 if m[3] else (1 if m[0] == 'cavo' else 2 if m[0] in ('ottone', 'cornice', 'porta', 'legno', 'stipite') else 0)] for m in MAT]); B['c'] = cm[pp[:, 5]]; B['t'] = np.array([m[2] for m in MAT])[pp[:, 5]]
    F.write(B.tobytes()); F.write(np.array(ind, '<u2').tobytes()); F.close(); print('punti', len(punti), 'triangoli', len(ind) // 3, os.path.getsize('liminal/corridoio.bin')); bpy.ops.wm.save_as_mainfile(filepath=TMP + '/forma.blend')
elif COSA == 'luce':
    # la luce si calcola sul pezzo salvato da «forma»: cosi' la tavola combacia di sicuro
    bpy.ops.wm.open_mainfile(filepath=TMP + '/forma.blend'); sc = bpy.context.scene; o = bpy.data.objects['c']; me = o.data
    Q = int(sys.argv[-1]); im = bpy.data.images.new('l', LATO, LATO, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
    for i, m in enumerate(MAT):
        M = me.materials[i]; M.use_nodes = True; nt = M.node_tree; nt.nodes.clear(); out = nt.nodes.new('ShaderNodeOutputMaterial'); g = sum(m[1]) / 3
        if m[3]:
            e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (1, 1, 1, 1); f = {'neon': 13, 'lampadina': 26, 'rosso': 4.2}[m[0]]; e.inputs[1].default_value = f if m[4] == Q else 0; nt.links.new(e.outputs[0], out.inputs[0])
            if m[0] == 'rosso':          # il fondo delle porte e' grande: brilla meno del neon
                geo = nt.nodes.new('ShaderNodeNewGeometry'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); ab = nt.nodes.new('ShaderNodeMath'); ab.operation = 'ABSOLUTE'; gt = nt.nodes.new('ShaderNodeMath'); gt.operation = 'LESS_THAN'; gt.inputs[1].default_value = 1; mu = nt.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY_ADD'; mu.inputs[1].default_value = 6.5 * (Q == 1); mu.inputs[2].default_value = 3.2 * (Q == 1)
                nt.links.new(geo.outputs['Position'], sp.inputs[0]); nt.links.new(sp.outputs[0], ab.inputs[0]); nt.links.new(ab.outputs[0], gt.inputs[0]); nt.links.new(gt.outputs[0], mu.inputs[0]); nt.links.new(mu.outputs[0], e.inputs[1])
        else: d = nt.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (g, g, g, 1); nt.links.new(d.outputs[0], out.inputs[0])
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; nt.nodes.active = t
    for k in (-2, -1, 1, 2): c = bpy.data.objects.new('v', me); c.location.y = k * P; sc.collection.objects.link(c)          # i vicini: la luce non sa dove finisce il pezzo
    bpy.context.view_layer.objects.active = o; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = int(os.environ.get('CAMP', 160)); sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 5; sc.cycles.sample_clamp_indirect = 4
    W = bpy.data.worlds.new('w'); sc.world = W; W.color = (0, 0, 0)
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=6, margin_type='EXTEND', use_clear=True); a = np.empty(LATO * LATO * 4, 'f'); im.pixels.foreach_get(a); np.save(f'{TMP}/luce{Q}.npy', a.reshape(LATO, LATO, 4)[:, :, 0]); print('luce', Q, a[::4].mean(), np.percentile(a[::4], 99.5))
else:
    from PIL import Image, ImageFilter
    can = []
    for q in (0, 1, 2):
        a = np.load(f'{TMP}/luce{q}.npy')[::-1]; mx = [.62, .62, .62][q]; print(q, a.mean(), np.percentile(a, [50, 90, 99, 99.8])); a = np.clip(a / mx, 0, 1) ** .5; I = Image.fromarray((a * 255).astype('u1')).filter(ImageFilter.MedianFilter(3)); can.append(I)
    Image.merge('RGB', can).save('liminal/corridoio-luce.webp', quality=86, method=6); print(os.path.getsize('liminal/corridoio-luce.webp'))
