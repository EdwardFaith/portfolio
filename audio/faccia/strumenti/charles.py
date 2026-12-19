# =====================================================================================
#  CHARLES: rifa' modelli/charles_scan.glb dalla scansione originale e dalla foto.
#    python charles.py scansione.glb foto.png uscita.glb [--allinea]
#  scansione.glb: le due mesh 'viso' (con le forme in charles_forme.bin) e 'resto' (cappuccio, felpa, spalle),
#                 la texture TRELLIS a pezzetti. foto.png: sorgenti/testa_charles.png (sfondo verde).
#  Cosa fa, in ordine (vertici del viso: stessi indici, le forme restano valide; in coda se ne aggiungono, vedi 4):
#    1. la foto sul modello: scala e spostamento misurati (correlazione 0.881 su un render frontale di Blender);
#       con --allinea li ricalcola qui in numpy (viene un poco peggio: 0.876)
#    2. le facce: orientamento coerente (normali in fuori) e normali levigate (la scansione e' grumosa)
#    2b. i buchi del viso chiusi: i buchini (in fronte si vedeva il nero) e gli occhi (l'apertura a mandorla la fa faccia.js); la bocca resta aperta
#    2c. la bocca: il taglio fra le labbra (a zig-zag nella scansione) portato sulla linea delle labbra della foto
#    3. via dal 'resto' il guscio interno che sta dietro al viso e spunta dalle cavita'
#    3b. il resto alleggerito con Blender (Decimate): ~60k facce invece di ~260k (CHARLES_PIENO=1 per non farlo)
#    4. le facce del resto con le uv stirate su tutto l'atlante (pescavano colori a caso: puntini neri, chiazze):
#       vertici propri, in coda, con l'uv del loro vertice meglio cotto
#    5. resto: la foto proiettata di fronte e cotta nell'atlante (dove si vede da davanti; sui texel condivisi vince
#       la superficie in vista), bordi allargati
#    5b. viso: una texture sua 2048, la foto stessa, uv = proiezione frontale (niente atlante: li' si pestava)
#    5c. gli occhi della foto (sorgenti/charles_occhi_foto.json, MediaPipe sulla foto) negli extras del nodo 'viso':
#        il contorno delle palpebre (in uv e nel modello) e le iridi
#    6. il glb: viso (materiale 1, la foto) e resto (materiale 0, l'atlante), texture in JPEG
#  Prove: CHARLES_DEBUG=1 colora di magenta quanto la foto non copre; =2 anche le facce stirate in verde.
#  Serve: numpy, Pillow. Nessun Blender.
# =====================================================================================
import os, sys, io, json, struct, numpy as np
from PIL import Image, ImageFilter, ImageDraw

def leggi(path):
    d = open(path, 'rb').read(); L = struct.unpack('<I', d[12:16])[0]; js = json.loads(d[20:20 + L]); b0 = 20 + L + 8
    T = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}; C = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
    def acc(i):
        a = js['accessors'][i]; bv = js['bufferViews'][a['bufferView']]; o = b0 + bv.get('byteOffset', 0) + a.get('byteOffset', 0); n = a['count'] * C[a['type']]
        x = np.frombuffer(d, T[a['componentType']], n, o).copy(); return x.reshape(a['count'], -1) if C[a['type']] > 1 else x
    M = {}
    for m in js['meshes']:
        p = m['primitives'][0]['attributes']; M[m['name']] = dict(pos=acc(p['POSITION']), uv=acc(p['TEXCOORD_0']), nor=acc(p['NORMAL']), idx=acc(m['primitives'][0]['indices']).reshape(-1, 3).astype(np.int64))
    bv = js['bufferViews'][js['images'][0]['bufferView']]
    tex = np.asarray(Image.open(io.BytesIO(d[b0 + bv.get('byteOffset', 0):b0 + bv.get('byteOffset', 0) + bv['byteLength']])).convert('RGB')).astype(np.float32)
    return M, js, tex

def scrivi(path, M, js, tex, tex_viso, extras=None, qualita=92):
    pezzi, bvs, accs, off = [], [], [], 0
    def metti(arr, tipo, comp, target=None, minmax=False):
        nonlocal off
        b = np.ascontiguousarray(arr).tobytes(); pad = (-off) % 4; pezzi.append(b'\0' * pad); off += pad
        bv = {'buffer': 0, 'byteOffset': off, 'byteLength': len(b)}
        if target: bv['target'] = target
        bvs.append(bv); pezzi.append(b); off += len(b)
        a = {'bufferView': len(bvs) - 1, 'componentType': comp, 'count': int(arr.shape[0]), 'type': tipo}
        if minmax: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
        accs.append(a); return len(accs) - 1
    meshes = []
    for nome in ('viso', 'resto'):
        m = M[nome]
        at = {'POSITION': metti(m['pos'].astype(np.float32), 'VEC3', 5126, 34962, True), 'NORMAL': metti(m['nor'].astype(np.float32), 'VEC3', 5126, 34962),
              'TEXCOORD_0': metti(m['uv'].astype(np.float32), 'VEC2', 5126, 34962)}
        if 'sorgente' in m: at['_SORGENTE'] = metti(m['sorgente'].astype(np.float32), 'SCALAR', 5126, 34962)
        ix = metti(m['idx'].astype(np.uint32).ravel(), 'SCALAR', 5125, 34963)
        meshes.append({'name': nome, 'primitives': [{'attributes': at, 'indices': ix, 'mode': 4, 'material': 1 if nome == 'viso' else 0}]})
    imgs = []
    for t_ in (tex, tex_viso):   # immagine 0: l'atlante del resto; 1: la foto del viso
        buf = io.BytesIO(); Image.fromarray(np.clip(t_, 0, 255).astype(np.uint8)).save(buf, 'JPEG', quality=qualita, subsampling=0, optimize=True)
        b = buf.getvalue(); pad = (-off) % 4; pezzi.append(b'\0' * pad); off += pad; bvs.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(b)}); pezzi.append(b); off += len(b)
        imgs.append({'bufferView': len(bvs) - 1, 'mimeType': 'image/jpeg'})
    mats = [dict(js['materials'][0]), json.loads(json.dumps(js['materials'][0]))]; mats[1]['pbrMetallicRoughness']['baseColorTexture'] = {'index': 1}
    nb = b''.join(pezzi); nb += b'\0' * ((-len(nb)) % 4)
    out = {'asset': {'version': '2.0', 'generator': 'charles.py'}, 'scene': 0, 'scenes': [{'nodes': [0, 1]}],
           'nodes': [dict({'name': 'viso', 'mesh': 0}, **({'extras': extras} if extras else {})), {'name': 'resto', 'mesh': 1}], 'meshes': meshes, 'accessors': accs, 'bufferViews': bvs,
           'buffers': [{'byteLength': len(nb)}], 'images': imgs, 'textures': [{'source': 0}, {'source': 1}],
           'materials': mats}
    jb = json.dumps(out, separators=(',', ':')).encode(); jb += b' ' * ((-len(jb)) % 4)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(jb) + len(nb)) + struct.pack('<II', len(jb), 0x4E4F534A) + jb + struct.pack('<II', len(nb), 0x004E4942) + nb)

def bil(img, x, y):
    x = np.clip(x, 0, img.shape[1] - 1.001); y = np.clip(y, 0, img.shape[0] - 1.001); x0 = x.astype(int); y0 = y.astype(int); fx = x - x0; fy = y - y0
    if img.ndim == 3: fx = fx[:, None]; fy = fy[:, None]
    return img[y0, x0] * (1 - fx) * (1 - fy) + img[y0, x0 + 1] * fx * (1 - fy) + img[y0 + 1, x0] * (1 - fx) * fy + img[y0 + 1, x0 + 1] * fx * fy
def griglia(K): return np.array([(i / K, j / K, 1 - i / K - j / K) for i in range(K + 1) for j in range(K + 1 - i)], np.float32)
def salda(P): return np.unique(np.round(P / 2e-6).astype(np.int64), axis=0, return_inverse=True)[1].ravel()

# ---------- il render frontale (per allineare e per sapere cosa si vede da davanti) ----------
def zbuffer(meshes, proietta, W, H):
    Z = np.full((H, W), -9.0, np.float32); C = np.zeros((H, W, 3), np.float32)
    for m, tex in meshes:
        P = m['pos'][m['idx']]; UV = m['uv'][m['idx']]
        u, v = proietta(P.reshape(-1, 3)); u = u.reshape(-1, 3); v = v.reshape(-1, 3)
        KK = np.clip(np.ceil(np.maximum(np.ptp(u, 1), np.ptp(v, 1)) * 1.5), 1, 64).astype(int)
        for K in np.unique(KK):
            s = KK == K; w = griglia(K); pp = np.einsum('sk,fkc->fsc', w, P[s]).reshape(-1, 3); x, y = proietta(pp); xi = np.round(x).astype(int); yi = np.round(y).astype(int)
            ok = (xi >= 0) & (xi < W) & (yi >= 0) & (yi < H); xi, yi, pp = xi[ok], yi[ok], pp[ok]
            if tex is not None:
                uu = np.einsum('sk,fkc->fsc', w, UV[s]).reshape(-1, 2)[ok]; col = tex[np.clip((uu[:, 1] * tex.shape[0]).astype(int), 0, tex.shape[0] - 1), np.clip((uu[:, 0] * tex.shape[1]).astype(int), 0, tex.shape[1] - 1)]
                o = np.lexsort((pp[:, 2], yi, xi)); xi, yi, pp, col = xi[o], yi[o], pp[o], col[o]   # l'ultimo scritto e' il piu' vicino
                piu = pp[:, 2] > Z[yi, xi]; Z[yi[piu], xi[piu]] = pp[piu, 2]; C[yi[piu], xi[piu]] = col[piu]
            else: np.maximum.at(Z, (yi, xi), pp[:, 2])
    return Z, C

ALLINEA = (1.186, -82.81, 8.05)   # foto_px = s * render_px + t; render frontale 1000 px = 0.5 m, centro y = -0.05

BLENDER = r'C:/Program Files/Blender Foundation/Blender 5.1/blender.exe'
def decima(m, quanto):
    """meno facce con il Decimate di Blender (collapse): i vertici saldati, le uv per angolo (le cuciture restano); torna pos, uv, nor, idx"""
    import subprocess, tempfile
    P = m['pos'].astype(np.float64); w = salda(P); rep = np.zeros(w.max() + 1, np.int64); rep[w] = np.arange(len(w)); I = m['idx']
    d = tempfile.mkdtemp(); fi, fo, sc = os.path.join(d, 'in.obj'), os.path.join(d, 'out.obj'), os.path.join(d, 'dec.py')
    with open(fi, 'w') as f:
        f.write(''.join('v %.6f %.6f %.6f\n' % tuple(p) for p in P[rep]))
        f.write(''.join('vt %.6f %.6f\n' % (u, 1 - v) for u, v in m['uv']))
        W = w[I] + 1; T = I + 1; f.write(''.join('f %d/%d %d/%d %d/%d\n' % (a[0], b[0], a[1], b[1], a[2], b[2]) for a, b in zip(W, T)))
    open(sc, 'w').write("""import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.wm.obj_import(filepath=r'%s')
o = bpy.context.selected_objects[0]; bpy.context.view_layer.objects.active = o
md = o.modifiers.new('d', 'DECIMATE'); md.ratio = %f; md.use_collapse_triangulate = True
bpy.ops.object.modifier_apply(modifier='d')
bpy.ops.wm.obj_export(filepath=r'%s', export_selected_objects=True, export_uv=True, export_normals=False, export_materials=False, export_triangulated_mesh=True)
""" % (fi, quanto, fo))
    subprocess.run([BLENDER, '--background', '--factory-startup', '--python', sc], check=True, capture_output=True)
    V, VT, F = [], [], []
    for l in open(fo):
        if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('vt '): VT.append([float(x) for x in l.split()[1:3]])
        elif l.startswith('f '): F.append([tuple(int(x) - 1 for x in c.split('/')[:2]) for c in l.split()[1:4]])
    V = np.array(V); VT = np.array(VT); chiavi = {}; idx = []
    for f in F:
        for c in f: idx.append(chiavi.setdefault(c, len(chiavi)))
    K = np.array(list(chiavi.keys())); pos = V[K[:, 0]].astype(np.float32); uv = VT[K[:, 1]].copy(); uv[:, 1] = 1 - uv[:, 1]
    idx = np.array(idx, np.int64).reshape(-1, 3)
    # le normali: dalle facce, sulle posizioni saldate, un poco levigate
    w2 = salda(pos); nf = np.cross(pos[idx[:, 1]] - pos[idx[:, 0]], pos[idx[:, 2]] - pos[idx[:, 0]]).astype(np.float64); NW = np.zeros((w2.max() + 1, 3))
    for k in range(3): np.add.at(NW, w2[idx[:, k]], nf)
    J = w2[idx]; E2 = np.unique(np.sort(np.concatenate([J[:, [0, 1]], J[:, [1, 2]], J[:, [2, 0]]]), 1), axis=0); NW /= np.linalg.norm(NW, axis=1, keepdims=True) + 1e-12
    for it in range(4):
        A = NW.copy(); np.add.at(A, E2[:, 0], NW[E2[:, 1]]); np.add.at(A, E2[:, 1], NW[E2[:, 0]]); NW = A / (np.linalg.norm(A, axis=1, keepdims=True) + 1e-12)
    return dict(pos=pos, uv=uv.astype(np.float32), nor=NW[w2].astype(np.float32), idx=idx)

def main(SCAN, FOTO, OUT, ricalcola=False):
    M, js, TEX = leggi(SCAN); TH, TW = TEX.shape[:2]
    foto = Image.open(FOTO).convert('RGB'); FW, FH = foto.size; FA = np.asarray(foto).astype(np.float32) / 255
    # ---- 1. l'allineamento: render frontale 1000x1000 (0.5 m), poi scala e spostamento della foto che correlano meglio
    s, tx, ty = ALLINEA
    if ricalcola:
      R = lambda p: (500 + 2000 * p[:, 0], 500 - 2000 * (p[:, 1] + 0.05))
      _, REN = zbuffer([(M['viso'], TEX), (M['resto'], TEX)], R, 1000, 1000)
      g = lambda a: a @ np.array([.3, .59, .11], np.float32)
      gR = g(REN / 255); gP = g(FA); ys, xs = np.mgrid[220:600:3, 330:680:3]; a = gR[ys, xs].ravel(); a = (a - a.mean()) / a.std()
      def corr(s, tx, ty): b = bil(gP, s * xs + tx, s * ys + ty).ravel(); b = (b - b.mean()) / (b.std() + 1e-6); return (a * b).mean()
      best = (-1, 0, 0, 0)
      for s in np.arange(1.0, 1.4, 0.01):
          for dx in range(-60, 61, 4):
              for dy in range(-60, 61, 4):
                  tx = FW / 2 + dx - s * 500; ty = FH * 0.345 + dy - s * 355; c = corr(s, tx, ty)
                  if c > best[0]: best = (c, s, tx, ty)
      c, s, tx, ty = best
      for st, sp in ((0.004, 3), (0.002, 1.5), (0.001, 0.5)):
          for s2 in np.arange(s - 3 * st, s + 3 * st + 1e-9, st):
              for tx2 in np.arange(tx - 3 * sp, tx + 3 * sp + 1e-9, sp):
                  for ty2 in np.arange(ty - 3 * sp, ty + 3 * sp + 1e-9, sp):
                      cc = corr(s2, tx2, ty2)
                      if cc > best[0]: best = (cc, s2, tx2, ty2)
          c, s, tx, ty = best
      print('1. allineata: correlazione %.3f, scala %.4f, spostamento %.1f %.1f' % best)
    FP = lambda p: (s * (500 + 2000 * p[:, 0]) + tx, s * (500 - 2000 * (p[:, 1] + 0.05)) + ty); AL = (s, tx, ty)
    # ---- 2. orientamento e normali
    for nome, passate in (('viso', 2), ('resto', 8)):
        m = M[nome]; P = m['pos'].astype(np.float64); I = m['idx']; w = salda(P); J = w[I]; nF = len(I)
        E = {}; vic = [[] for _ in range(nF)]
        for f in range(nF):
            a0, b0, c0 = J[f]
            for x, y in ((a0, b0), (b0, c0), (c0, a0)): E.setdefault((min(x, y), max(x, y)), []).append((f, x < y))
        for l in E.values():
            if len(l) == 2: (f1, d1), (f2, d2) = l; vic[f1].append((f2, d1 == d2)); vic[f2].append((f1, d1 == d2))
        flip = np.zeros(nF, bool); fatto = np.zeros(nF, bool); comp = np.zeros(nF, int); nc = 0
        for f0 in range(nF):
            if fatto[f0]: continue
            st_ = [f0]; fatto[f0] = True; comp[f0] = nc
            while st_:
                f = st_.pop()
                for g2, stesso in vic[f]:
                    if not fatto[g2]: fatto[g2] = True; flip[g2] = flip[f] ^ stesso; comp[g2] = nc; st_.append(g2)
            nc += 1
        nf = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]) * np.where(flip, -1, 1)[:, None]
        voto = np.einsum('ij,ij->i', nf, P[I].mean(1) - np.array([0, -0.02, -0.03])); flip ^= np.bincount(comp, voto, nc)[comp] < 0
        I = I.copy(); I[flip] = I[flip][:, [0, 2, 1]]; m['idx'] = I
        nf = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); NW = np.zeros((w.max() + 1, 3))
        for k in range(3): np.add.at(NW, w[I[:, k]], nf)
        NW /= np.linalg.norm(NW, axis=1, keepdims=True) + 1e-12; J = w[I]
        E2 = np.unique(np.sort(np.concatenate([J[:, [0, 1]], J[:, [1, 2]], J[:, [2, 0]]]), 1), axis=0)
        for it in range(passate):
            A = NW.copy(); np.add.at(A, E2[:, 0], NW[E2[:, 1]]); np.add.at(A, E2[:, 1], NW[E2[:, 0]]); NW = A / (np.linalg.norm(A, axis=1, keepdims=True) + 1e-12)
        m['nor'] = NW[w].astype(np.float32)
        print('2.', nome, 'facce girate', int(flip.sum()), 'di', nF)
    # ---- 2b. i buchi del viso chiusi con i vertici che ci sono gia' (ear clipping nel piano del buco):
    #      i buchini (in fronte: dietro c'era il guscio interno, che il passo 3 toglie, e si vedeva il nero) e i buchi degli occhi
    #      (frastagliati e piu' larghi della mandorla: ora l'apertura la fa faccia.js, esatta, dal contorno delle palpebre della foto).
    #      La bocca e il contorno restano aperti.
    m = M['viso']; w = salda(m['pos']); FW_ = w[m['idx']]; rep = np.zeros(w.max() + 1, np.int64); rep[w] = np.arange(len(w))
    E = np.concatenate([FW_[:, [0, 1]], FW_[:, [1, 2]], FW_[:, [2, 0]]]); _, inv, cnt = np.unique(np.sort(E, 1), axis=0, return_inverse=True, return_counts=True)
    nxt = {}
    for a_, b_ in E[cnt[inv.ravel()] == 1]: nxt.setdefault(int(a_), []).append(int(b_))
    occhiM = []; O = {}
    fo = os.path.join(os.path.dirname(FOTO), 'charles_occhi_foto.json')
    if os.path.exists(fo):
        O = json.load(open(fo, encoding='utf-8'))
        for k in ('dx', 'sx'): c = np.array(O[k]).mean(0); occhiM.append([((c[0] - AL[1]) / AL[0] - 500) / 2000, -(((c[1] - AL[2]) / AL[0]) - 500) / 2000 - 0.05])
    def orecchie(Q):   # Q: poligono 2D (n, 2) -> triangoli (i, j, k) nello stesso verso del poligono
        idx_ = list(range(len(Q))); area = 0.5 * np.sum(Q[:, 0] * np.roll(Q[:, 1], -1) - np.roll(Q[:, 0], -1) * Q[:, 1]); sg = 1 if area > 0 else -1; tri = []
        while len(idx_) > 3:
            fatto = False
            for i in range(len(idx_)):
                i0, i1, i2 = idx_[i - 1], idx_[i], idx_[(i + 1) % len(idx_)]; a, b, c = Q[i0], Q[i1], Q[i2]
                if sg * ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) <= 1e-14: continue
                ok = True
                for j in idx_:
                    if j in (i0, i1, i2): continue
                    pp = Q[j]; d1 = (b[0] - a[0]) * (pp[1] - a[1]) - (b[1] - a[1]) * (pp[0] - a[0]); d2 = (c[0] - b[0]) * (pp[1] - b[1]) - (c[1] - b[1]) * (pp[0] - b[0]); d3 = (a[0] - c[0]) * (pp[1] - c[1]) - (a[1] - c[1]) * (pp[0] - c[0])
                    if sg * d1 >= 0 and sg * d2 >= 0 and sg * d3 >= 0: ok = False; break
                if ok: tri.append((i0, i1, i2)); idx_.pop(i); fatto = True; break
            if not fatto: tri.append((idx_[0], idx_[1], idx_[2])); idx_.pop(1)   # poligono storto: si va avanti a ventaglio
        tri.append(tuple(idx_)); return tri
    usati, nuove, nOcchi = set(), [], 0
    for a_ in list(nxt):
        for b_ in nxt[a_]:
            if (a_, b_) in usati: continue
            L = [a_]; cur = b_; usati.add((a_, b_))
            while cur != a_ and len(L) < 400:
                n_ = [x for x in nxt.get(cur, []) if (cur, x) not in usati]
                if not n_: break
                L.append(cur); usati.add((cur, n_[0])); cur = n_[0]
            if cur != a_ or len(L) < 3: continue
            P_ = m['pos'][rep[L]]; per = np.linalg.norm(np.roll(P_, -1, 0) - P_, axis=1).sum(); c_ = P_.mean(0)
            occhio = per < 0.12 and any(np.hypot(c_[0] - o[0], c_[1] - o[1]) < 0.01 for o in occhiM)
            if per > 0.03 and not occhio: continue
            nOcchi += occhio
            C_ = P_ - c_; ax = np.linalg.svd(C_, full_matrices=False)[2][:2]; Q = C_ @ ax.T
            nuove += [(rep[L[k]], rep[L[j]], rep[L[i]]) for i, j, k in orecchie(Q)]   # al contrario del bordo: come le facce accanto
    if nuove: m['idx'] = np.concatenate([m['idx'], np.array(nuove, np.int64)])
    print('2b. viso: buchi chiusi con', len(nuove), 'facce (occhi:', nOcchi, ')')
    # ---- 2c. la bocca: il taglio fra le labbra (vertici doppi: quello di sopra sta fermo, quello di sotto scende con jawOpen)
    #      nella scansione va a zig-zag (fino a 4 mm su e giu': la bocca aperta aveva il bordo seghettato). Si porta sulla linea
    #      delle labbra della foto, e la pelle intorno lo segue piano. Le coppie (sopra, sotto) vanno negli extras: faccia.js ci
    #      attacca il dentro delle labbra.
    bocca = None; fj = os.path.join(os.path.dirname(OUT), 'charles_viso.json')
    if os.path.exists(fj) and os.path.exists(fo) and 'bocca' in O:
        dj = json.load(open(fj)); BB = open(fj.replace('_viso.json', '_forme.bin'), 'rb').read(); of_ = 0; JW = None
        for nome, n in dj['forme']:
            ix = np.frombuffer(BB, np.uint32, n, of_); of_ += 4 * n; dv = np.frombuffer(BB, np.int16, 3 * n, of_).reshape(-1, 3) * dj['q']; of_ += 6 * n
            if nome == 'jawOpen': JW = np.zeros(len(m['pos'])); JW[ix[ix < len(JW)]] = dv[ix < len(JW), 1]
        P = m['pos'].astype(np.float64); w = salda(P); gr = {}
        for i, g in enumerate(w): gr.setdefault(g, []).append(i)
        cop = [sorted(v, key=lambda i: -JW[i]) for v in gr.values() if len(v) > 1 and np.ptp(JW[v]) > 0.005]
        cop.sort(key=lambda v: P[v[0], 0])
        modM = lambda q: np.array([((q[0] - AL[1]) / AL[0] - 500) / 2000, -(((q[1] - AL[2]) / AL[0]) - 500) / 2000 - 0.05])
        Bf = O['bocca']; lin = (np.array([modM(q) for q in Bf['dentroSopra']]) + np.array([modM(q) for q in Bf['dentroSotto']])[::-1]) / 2
        lin = np.vstack([modM(Bf['fuoriSopra'][0]), lin, modM(Bf['fuoriSopra'][-1])])
        C = np.array([P[v[0]] for v in cop]); dy = np.interp(C[:, 0], lin[:, 0], lin[:, 1]) - C[:, 1]
        # agli angoli la foto porterebbe il taglio troppo giu' (la pelle si piegava): li' basta la curva liscia della scansione stessa
        fine = np.clip(np.minimum(C[:, 0] - C[0, 0], C[-1, 0] - C[:, 0]) / 0.008, 0, 1); fine = fine * fine * (3 - 2 * fine)
        liscia = np.polyval(np.polyfit(C[:, 0], C[:, 1], 4), C[:, 0]) - C[:, 1]; dy = dy * fine + liscia * (1 - fine)
        # la pelle vicina segue: peso gaussiano dalla cucitura, largo quanto lo spostamento (niente pieghe)
        vic = np.where((np.abs(P[:, 1] + 0.052) < 0.012) & (np.abs(P[:, 0]) < 0.045))[0]
        D = np.linalg.norm(P[vic][:, None, :] - C[None, :, :], axis=2)
        wv = np.exp(-(D / 0.0012) ** 2); spost = (wv * dy[None]).sum(1) / (wv.sum(1) + 1e-12)
        sig = 0.0015 + 1.5 * np.abs(spost); spost *= np.exp(-(D.min(1) / sig) ** 2)
        P[vic, 1] += spost
        for v, d_ in zip(cop, dy): P[v, 1] = C[cop.index(v), 1] + d_
        m['pos'] = P.astype(np.float32)
        bocca = {'su': [int(v[0]) for v in cop], 'giu': [int(v[-1]) for v in cop]}
        print('2c. bocca: %d punti sulla linea delle labbra della foto (spostati fino a %.1f mm)' % (len(cop), np.abs(dy).max() * 1000))
    # ---- 3. via il guscio interno dietro al viso
    ZV, _ = zbuffer([(M['viso'], None)], FP, FW, FH); ZR, _ = zbuffer([(M['resto'], None)], FP, FW, FH)
    im = Image.fromarray((((ZV > -8) & (ZV > ZR - 0.003)) * 255).astype(np.uint8)); ImageDraw.floodfill(im, (0, 0), 128); piena = np.asarray(im) != 128
    I = M['resto']['idx']; c = M['resto']['pos'][I].mean(1); x, y = FP(c); xi = np.clip(np.round(x).astype(int), 0, FW - 1); yi = np.clip(np.round(y).astype(int), 0, FH - 1)
    via = piena[yi, xi] & (ZV[yi, xi] > -8) & (c[:, 2] > ZV[yi, xi] - 0.05); M['resto']['idx'] = I[~via]
    print('3. via dal resto', int(via.sum()), 'facce del guscio')
    # ---- 3b. il resto alleggerito con Blender (decimate, le cuciture delle uv restano): da ~260k a ~60k facce
    if BLENDER and os.path.exists(BLENDER) and not os.environ.get('CHARLES_PIENO'):
        n0 = len(M['resto']['idx']); M['resto'] = decima(M['resto'], 60000 / n0); print('3b. resto alleggerito: %d -> %d facce' % (n0, len(M['resto']['idx'])))
    # ---- 4. le facce del resto con le uv stirate: vertici propri in coda, con l'uv di un loro vertice (un colore giusto, vicino)
    for nome in ('resto',):
        m = M[nome]; I = m['idx']; UV = m['uv'][I]; e = np.maximum(np.ptp(UV[..., 0], 1), np.ptp(UV[..., 1], 1))
        st_ = np.where(e > 0.03)[0]; n0 = len(m['pos']); src = I[st_].ravel()
        m['pos'] = np.concatenate([m['pos'], m['pos'][src]]); m['nor'] = np.concatenate([m['nor'], m['nor'][src]])
        m['uv'] = np.concatenate([m['uv'], np.repeat(m['uv'][I[st_, 0]], 3, axis=0)])
        m['uv_cand'] = m['uv'][I[st_]].copy(); m['n0'] = n0
        I = I.copy(); I[st_] = (n0 + np.arange(len(src))).reshape(-1, 3); m['idx'] = I; m['stirate'] = st_
        print('4.', nome, 'facce stirate separate', len(st_))
    # ---- 5. la foto cotta nella texture
    SU = 2; fg = foto.resize((FW * SU, FH * SU), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=2.2, percent=70, threshold=2))
    a_ = np.asarray(foto).astype(np.float32) / 255; verde = (a_[..., 1] > a_[..., 0] + 0.08) & (a_[..., 1] > a_[..., 2] + 0.08)
    # lo sfondo e' solo il verde attaccato ai bordi: il grigio verdastro del trucco sotto gli occhi non e' sfondo
    vm = Image.fromarray((verde * 255).astype(np.uint8))
    for p0 in ((0, 0), (FW - 1, 0), (0, FH // 2), (FW - 1, FH // 2), (FW // 2, 0)):
        if vm.getpixel(p0) == 255: ImageDraw.floodfill(vm, p0, 128)
    verde = np.asarray(vm) == 128
    al = Image.fromarray(((~verde) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.GaussianBlur(3)).resize((FW * SU, FH * SU), Image.BILINEAR)
    F = np.concatenate([np.asarray(fg).astype(np.float32) / 255, np.asarray(al).astype(np.float32)[..., None] / 255], -1)
    ZV, _ = zbuffer([(M['viso'], None)], FP, FW, FH); ZR, _ = zbuffer([(M['resto'], None)], FP, FW, FH); ZB = np.maximum(ZV, ZR)
    NUOVA = TEX.copy(); scritto = np.zeros((TH, TW), bool); WB = np.full((TH, TW), -1.0, np.float32); WP = np.full((TH, TW), -9.0, np.float32)   # WB: il peso di chi ha scritto il texel (le uv a volte si sovrappongono: vince chi si vede meglio)
    for nome in ('resto',):   # il viso ha la sua texture (5b)
        m = M[nome]; buone = np.setdiff1d(np.arange(len(m['idx'])), m['stirate']); I = m['idx'][buone]; P = m['pos'][I]; UV = m['uv'][I]; NN = m['nor'][I]
        e = np.maximum(np.ptp(UV[..., 0], 1) * TW, np.ptp(UV[..., 1], 1) * TH); KK = np.clip(np.ceil(e * 1.6), 1, 200).astype(int)
        for K in np.unique(KK):
            sel = KK == K; w = griglia(K)
            pp = np.einsum('sk,fkc->fsc', w, P[sel]).reshape(-1, 3); uu = np.einsum('sk,fkc->fsc', w, UV[sel]).reshape(-1, 2); nn = np.einsum('sk,fkc->fsc', w, NN[sel]).reshape(-1, 3)
            nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9
            ti = np.clip((uu[:, 0] * TW).astype(int), 0, TW - 1); tj = np.clip((uu[:, 1] * TH).astype(int), 0, TH - 1)
            x, y = FP(pp); xi = np.clip(np.round(x).astype(int), 0, FW - 1); yi = np.clip(np.round(y).astype(int), 0, FH - 1)
            vis = np.clip((pp[:, 2] - (ZB[yi, xi] - 0.004)) / 0.003 + 1, 0, 1)
            fr = np.clip((nn[:, 2] - 0.2) / 0.4, 0, 1); fr = fr * fr * (3 - 2 * fr)
            col = bil(F, x * SU + (SU - 1) * 0.5, y * SU + (SU - 1) * 0.5); wgt = (fr * vis * col[:, 3])[:, None]
            # chi ha la precedenza su un texel condiviso: il peso, meno quanto sta sotto la pelle vista da davanti
            # (l'atlante TRELLIS mette pezzi diversi sugli stessi texel: senza questo quelli nascosti sporcavano quelli in vista)
            prio = wgt[:, 0] - np.clip(ZB[yi, xi] - pp[:, 2], 0, None) * 80
            o = np.argsort(prio, kind='stable'); tj, ti, wgt, col, prio = tj[o], ti[o], wgt[o], col[o], prio[o]   # a parita' di texel scrive per ultimo chi ha piu' precedenza
            ok = prio >= WP[tj, ti]; tj, ti, wgt, col, prio = tj[ok], ti[ok], wgt[ok], col[ok], prio[ok]
            NUOVA[tj, ti] = TEX[tj, ti] * (1 - wgt) + col[:, :3] * 255 * wgt; scritto[tj, ti] = True; WB[tj, ti] = wgt[:, 0]; WP[tj, ti] = prio
    for nome in ('resto',):   # le stirate: tra i tre uv dei loro vertici, quello dove la foto e' cotta meglio
        m = M[nome]; C = m['uv_cand']
        ti = np.clip((C[..., 0] * TW).astype(int), 0, TW - 1); tj = np.clip((C[..., 1] * TH).astype(int), 0, TH - 1)
        best = np.argmax(WB[tj, ti], 1); u = C[np.arange(len(C)), best]
        m['uv'][m['n0']:] = np.repeat(u, 3, axis=0)
        print('5.', nome, 'stirate con un uv cotto:', int((WB[tj, ti].max(1) > 0.5).sum()), 'di', len(C))
    if os.environ.get('CHARLES_DEBUG'):   # prova: in magenta quanto la foto non copre
        q = np.clip(WB, 0, 1)[..., None]; NUOVA = NUOVA * q + np.array([255, 0, 255], np.float32) * (1 - q)
        if os.environ.get('CHARLES_DEBUG') == '2':   # e in verde le facce stirate
            NUOVA[-8:, -8:] = (0, 255, 0); scritto[-8:, -8:] = True
            for nome in ('resto',): M[nome]['uv'][M[nome]['n0']:] = (1 - 4 / TW, 1 - 4 / TH)
    for it in range(10):   # i bordi delle isole: i colori nuovi allargati di 10 texel (niente cuciture col mipmap)
        som = np.zeros_like(NUOVA); cnt = np.zeros((TH, TW), np.float32); W8 = scritto.astype(np.float32)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                if dx or dy: som += np.roll(np.roll(NUOVA * W8[..., None], dy, 0), dx, 1); cnt += np.roll(np.roll(W8, dy, 0), dx, 1)
        n_ = (~scritto) & (cnt > 0); NUOVA[n_] = som[n_] / cnt[n_][:, None]; scritto |= n_
    print('5. foto cotta nel resto')
    # ---- 5b. il viso: una texture sua, la foto stessa vista di fronte (uv = la proiezione frontale)
    #      nell'atlante il viso si pestava con le sue pareti nascoste (macchie sotto l'occhio, chiazze all'angolo della bocca)
    m = M['viso']; x, y = FP(m['pos']); pad = 24
    x0, x1, y0, y1 = x.min() - pad, x.max() + pad, y.min() - pad, y.max() + pad; L = max(x1 - x0, y1 - y0); x0, y0 = (x0 + x1 - L) / 2, (y0 + y1 - L) / 2
    m['uv'] = np.stack([(x - x0) / L, (y - y0) / L], 1).astype(np.float32)
    TV = 2048; gx, gy = np.meshgrid(x0 + (np.arange(TV) + 0.5) / TV * L, y0 + (np.arange(TV) + 0.5) / TV * L)
    VT = bil(F, (gx * SU + (SU - 1) * 0.5).ravel(), (gy * SU + (SU - 1) * 0.5).ravel()).reshape(TV, TV, 4)
    A = VT[..., 3:]; PA = VT[..., :3] * A; fill = np.zeros_like(PA)
    for k in (256, 128, 64, 32, 16, 8, 4):   # fuori dalla sagoma (lo sfondo verde): la media dei dintorni, dal grosso al fine
        n = TV // k; ps = PA.reshape(n, k, n, k, 3).mean((1, 3)); as_ = A.reshape(n, k, n, k, 1).mean((1, 3))
        up = lambda a: np.repeat(np.repeat(a, k, 0), k, 1); ok = up(as_ > 0.02)[..., 0]; fill[ok] = up(ps / (as_ + 1e-6))[ok]
    VT = (PA + (1 - A) * fill) * 255
    if os.environ.get('CHARLES_DEBUG'): VT = VT * A + np.array([255, 0, 255], np.float32) * (1 - A)
    print('5b. viso: texture %dx%d dalla foto (%.0f px di foto)' % (TV, TV, L))
    # ---- 5c. gli occhi della foto (sorgenti/charles_occhi_foto.json, MediaPipe sulla foto): il contorno delle palpebre in uv
    #      (il viso li' si buca a mandorla, faccia.js) e il centro e il raggio delle iridi nel modello (i bulbi vanno li')
    x0, y0, L = float(x0), float(y0), float(L); extras = None; fo = os.path.join(os.path.dirname(FOTO), 'charles_occhi_foto.json')
    if os.path.exists(fo):
        O = json.load(open(fo, encoding='utf-8')); s, tx, ty = AL
        modello = lambda q: [float(((q[0] - tx) / s - 500) / 2000), float(-(((q[1] - ty) / s) - 500) / 2000 - 0.05)]
        ir = lambda I: modello(I[0]) + [float(np.mean([np.hypot(q[0] - I[0][0], q[1] - I[0][1]) for q in I[1:]])) / s / 2000]
        extras = {'occhi': {'dx': [[(q[0] - x0) / L, (q[1] - y0) / L] for q in O['dx']], 'sx': [[(q[0] - x0) / L, (q[1] - y0) / L] for q in O['sx']],
                            'dxM': [modello(q) for q in O['dx']], 'sxM': [modello(q) for q in O['sx']],
                            'iride': [ir(O['irideDx']), ir(O['irideSx'])], 'pxUv': 1 / L}}
        if bocca: extras['bocca'] = bocca
        if 'sopracciglia' in O: extras['sopracciglia'] = {k: {e: [modello(q) for q in O['sopracciglia'][k][e]] for e in ('su', 'giu')} for k in ('dx', 'sx')}
        print('5c. occhi: iridi', [[round(v, 4) for v in i] for i in extras['occhi']['iride']])
    if NUOVA.shape[0] > 2048:   # l'atlante del resto a 2048 (con il VHS non si vede la differenza, e pesa un quarto)
        NUOVA = np.asarray(Image.fromarray(np.clip(NUOVA, 0, 255).astype(np.uint8)).resize((2048, 2048), Image.LANCZOS)).astype(np.float32)
    scrivi(OUT, M, js, NUOVA, VT, extras, qualita=88); print('6. scritto', OUT)

if __name__ == '__main__':
    main(*sys.argv[1:4], ricalcola='--allinea' in sys.argv)
