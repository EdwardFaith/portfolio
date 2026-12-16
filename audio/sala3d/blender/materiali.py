"""I materiali del teatro abbandonato: l'intonaco verde che si stacca, la pietra crepata del palco,
il legno, l'ottone, i vestiti neri, gli occhi. Tutti procedurali (poi si cuociono nelle texture)."""
import bpy

_CACHE = {}


def _sock(nodo, nome, uscita=False):
    lst = nodo.outputs if uscita else nodo.inputs
    for s in lst:
        if s.identifier == nome:
            return s
    return lst[nome]


class N:
    """Un piccolo costruttore di alberi di nodi."""

    def __init__(self, nome):
        self.m = bpy.data.materials.new(nome)
        self.m.use_nodes = True
        self.t = self.m.node_tree
        self.t.nodes.clear()
        self.out = self.t.nodes.new('ShaderNodeOutputMaterial')
        self.x = 0

    def n(self, tipo, **prop):
        nd = self.t.nodes.new(tipo)
        for k, v in prop.items():
            if k.startswith('i_'):
                nd.inputs[k[2:].replace('_', ' ')].default_value = v
            else:
                setattr(nd, k, v)
        return nd

    def l(self, a, b):
        self.t.links.new(a, b)

    # ---- scorciatoie ----
    def coord(self, tipo='Object'):
        return self.n('ShaderNodeTexCoord').outputs[tipo]

    def rumore(self, vec, scala, dettaglio=4.0, rug=0.55, dist=0.0, d4=False):
        nd = self.n('ShaderNodeTexNoise', i_Scale=scala, i_Detail=dettaglio, i_Roughness=rug, i_Distortion=dist)
        if vec is not None:
            self.l(vec, nd.inputs['Vector'])
        return nd

    def rampa(self, fac, stop):
        """stop: lista di (pos, (r,g,b,a))"""
        nd = self.n('ShaderNodeValToRGB')
        el = nd.color_ramp.elements
        while len(el) > 1:
            el.remove(el[-1])
        el[0].position, el[0].color = stop[0]
        for p, c in stop[1:]:
            e = el.new(p); e.color = c
        self.l(fac, nd.inputs['Fac'])
        return nd.outputs['Color']

    def mix(self, fac, a, b, modo='MIX'):
        nd = self.n('ShaderNodeMix', data_type='RGBA', blend_type=modo)
        for s, v in ((_sock(nd, 'Factor_Float'), fac), (_sock(nd, 'A_Color'), a), (_sock(nd, 'B_Color'), b)):
            if isinstance(v, (int, float, tuple, list)):
                s.default_value = v
            else:
                self.l(v, s)
        return _sock(nd, 'Result_Color', True)

    def math(self, op, a, b=0.0):
        nd = self.n('ShaderNodeMath', operation=op)
        for i, v in enumerate((a, b)):
            if isinstance(v, (int, float)):
                nd.inputs[i].default_value = v
            else:
                self.l(v, nd.inputs[i])
        return nd.outputs[0]

    def bsdf(self, colore=None, rug=0.5, met=0.0, **altro):
        b = self.n('ShaderNodeBsdfPrincipled')
        if colore is not None:
            if isinstance(colore, tuple):
                b.inputs['Base Color'].default_value = colore
            else:
                self.l(colore, b.inputs['Base Color'])
        if isinstance(rug, (int, float)):
            b.inputs['Roughness'].default_value = rug
        else:
            self.l(rug, b.inputs['Roughness'])
        b.inputs['Metallic'].default_value = met
        for k, v in altro.items():
            nome = k.replace('_', ' ')
            if isinstance(v, (int, float, tuple)):
                b.inputs[nome].default_value = v
            else:
                self.l(v, b.inputs[nome])
        return b

    def rilievo(self, altezza, forza=0.3, dist=0.02, bsdf=None):
        nd = self.n('ShaderNodeBump', i_Strength=forza, i_Distance=dist)
        self.l(altezza, nd.inputs['Height'])
        if bsdf is not None:
            self.l(nd.outputs['Normal'], bsdf.inputs['Normal'])
        return nd

    def fine(self, shader):
        self.l(shader.outputs[0], self.out.inputs['Surface'])
        return self.m


def hx(h, a=1.0):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    c = [(v / 12.92) if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c]
    return (c[0], c[1], c[2], a)


def _una(nome, fz):
    if nome not in _CACHE:
        _CACHE[nome] = fz(nome)
    return _CACHE[nome]


# =========================== IL TEATRO ===========================
def intonaco(nome='intonaco', scala=1.0, verde=1.0):
    """Muro: intonaco verde-grigio macchiato, che si stacca e lascia vedere il mattone; sporco nelle pieghe."""
    def f(nome):
        m = N(nome)
        co = m.coord('Object')
        # tre strati: la PITTURA verde (macchiata d'umido), sotto l'INTONACO grigio chiaro, sotto ancora il MATTONE
        macchie = m.rumore(co, 0.35 * scala, 6, 0.6, 0.4)
        grana = m.rumore(co, 9 * scala, 8, 0.7)
        pittura = m.rampa(macchie.outputs['Fac'], [(0.25, hx('#26322a')), (0.48, hx('#4a5d4e')), (0.66, hx('#6b806d')), (0.85, hx('#8a9c8a'))])
        pittura = m.mix(0.3, pittura, grana.outputs['Color'], 'OVERLAY')
        sotto = m.rampa(grana.outputs['Fac'], [(0.3, hx('#5e655c')), (0.7, hx('#7e8478'))])
        stacco = m.rumore(co, 0.75 * scala, 12, 0.66, 0.6)
        f_ = stacco.outputs['Fac']
        pelata = m.rampa(f_, [(0.595, (0, 0, 0, 1)), (0.605, (1, 1, 1, 1))])           # dove la pittura e' venuta via
        bordo = m.rampa(f_, [(0.58, (1, 1, 1, 1)), (0.595, hx('#262c26')), (0.605, hx('#262c26')), (0.618, (1, 1, 1, 1))])  # l'orlo scuro della scaglia
        nudo = m.rampa(f_, [(0.665, (0, 0, 0, 1)), (0.675, (1, 1, 1, 1))])             # dove manca anche l'intonaco
        mat = m.n('ShaderNodeTexBrick', i_Scale=2.2 * scala, i_Mortar_Size=0.015, i_Bias=0.0, i_Brick_Width=0.5, i_Row_Height=0.25)
        m.l(co, mat.inputs['Vector'])
        mat.inputs['Color1'].default_value = hx('#5a4436'); mat.inputs['Color2'].default_value = hx('#3e342c'); mat.inputs['Mortar'].default_value = hx('#2a2a24')
        col = m.mix(pelata, pittura, sotto)
        col = m.mix(nudo, col, mat.outputs['Color'])
        col = m.mix(1.0, col, bordo, 'MULTIPLY')
        # le crepe
        vc = m.n('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE', i_Scale=1.3 * scala)
        m.l(co, vc.inputs['Vector'])
        crepa = m.rampa(vc.outputs['Distance'], [(0.0, hx('#141814')), (0.012, (1, 1, 1, 1))])
        dove = m.rumore(co, 0.5 * scala, 2, 0.5)
        crepa = m.mix(m.rampa(dove.outputs['Fac'], [(0.5, (1, 1, 1, 1)), (0.56, (0, 0, 0, 1))]), crepa, (1, 1, 1, 1))
        col = m.mix(1.0, col, crepa, 'MULTIPLY')
        maschera = m.math('SUBTRACT', 1.0, pelata)
        # le colature scure dall'alto (righe verticali)
        go = m.n('ShaderNodeMapping'); go.inputs['Scale'].default_value = (6 * scala, 6 * scala, 0.25 * scala)
        m.l(co, go.inputs['Vector'])
        col_n = m.rumore(go.outputs['Vector'], 1.0, 3, 0.5)
        colat = m.rampa(col_n.outputs['Fac'], [(0.55, (1, 1, 1, 1)), (0.75, hx('#3a4038'))])
        col = m.mix(0.85, col, colat, 'MULTIPLY')
        # l'ombra nelle pieghe
        ao = m.n('ShaderNodeAmbientOcclusion', samples=8, i_Distance=0.6)
        aoc = m.rampa(ao.outputs['AO'], [(0.0, hx('#101410')), (0.8, (1, 1, 1, 1))])
        col = m.mix(1.0, col, aoc, 'MULTIPLY')
        b = m.bsdf(col, 0.92)
        alt = m.mix(0.25, m.math('ADD', maschera, m.math('MULTIPLY', m.math('SUBTRACT', 1.0, nudo), 0.5)), grana.outputs['Fac'], 'ADD')
        m.rilievo(alt, 0.45, 0.015, b)
        return m.fine(b)
    return _una(nome, f)


def pietra_crepata(nome='palco_pietra'):
    """Il pavimento del palco: lastre di pietra grigio-verde, crepe nere, polvere."""
    def f(nome):
        m = N(nome)
        co = m.coord('Object')
        vor = m.n('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE', i_Scale=0.9)
        dist = m.n('ShaderNodeVectorMath', operation='ADD')
        dn = m.rumore(co, 2.0, 4, 0.5)
        sc = m.n('ShaderNodeVectorMath', operation='SCALE'); sc.inputs[3].default_value = 0.35
        m.l(dn.outputs['Color'], sc.inputs[0]); m.l(co, dist.inputs[0]); m.l(sc.outputs[0], dist.inputs[1])
        m.l(dist.outputs[0], vor.inputs['Vector'])
        crepe = m.rampa(vor.outputs['Distance'], [(0.0, (0, 0, 0, 1)), (0.018, (1, 1, 1, 1))])
        lastre = m.rumore(co, 0.6, 5, 0.6)
        base = m.rampa(lastre.outputs['Fac'], [(0.3, hx('#2f3530')), (0.55, hx('#4c5550')), (0.75, hx('#68716a'))])
        grana = m.rumore(co, 14, 6, 0.7)
        base = m.mix(0.3, base, grana.outputs['Color'], 'OVERLAY')
        col = m.mix(1.0, base, crepe, 'MULTIPLY')
        b = m.bsdf(col, 0.85)
        m.rilievo(m.mix(0.4, crepe, grana.outputs['Fac'], 'MULTIPLY'), 0.5, 0.03, b)
        return m.fine(b)
    return _una(nome, f)


def pavimento_sala(nome='pavimento_sala'):
    def f(nome):
        m = N(nome)
        co = m.coord('Object')
        mp = m.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.0, 6.0, 1.0); m.l(co, mp.inputs['Vector'])
        assi = m.n('ShaderNodeTexWave', wave_type='BANDS', i_Scale=2.0, i_Distortion=2.0, i_Detail=3)
        m.l(mp.outputs['Vector'], assi.inputs['Vector'])
        base = m.rampa(assi.outputs['Fac'], [(0.0, hx('#1d1a16')), (0.6, hx('#34302a')), (1.0, hx('#423b31'))])
        sporco = m.rumore(co, 0.5, 6, 0.6)
        col = m.mix(m.rampa(sporco.outputs['Fac'], [(0.4, (0, 0, 0, 1)), (0.7, (1, 1, 1, 1))]), base, hx('#3d453d'))
        b = m.bsdf(col, 0.9)
        return m.fine(b)
    return _una(nome, f)


def semplice(nome, colore, rug=0.5, met=0.0, **altro):
    def f(nome):
        m = N(nome)
        return m.fine(m.bsdf(hx(colore) if isinstance(colore, str) else colore, rug, met, **altro))
    return _una(nome, f)


def sporco(nome, colore, rug=0.6, met=0.0, polvere='#5d665c', quanta=0.5):
    """Un colore con la polvere sopra (dove la superficie guarda in alto) e un po' di macchie."""
    def f(nome):
        m = N(nome)
        geo = m.n('ShaderNodeNewGeometry')
        sep = m.n('ShaderNodeSeparateXYZ'); m.l(geo.outputs['Normal'], sep.inputs[0])
        su = m.math('MULTIPLY', m.math('MAXIMUM', sep.outputs['Z'], 0.0), quanta)
        rn = m.rumore(m.coord('Object'), 3.0, 5, 0.6)
        mac = m.math('MULTIPLY', su, rn.outputs['Fac'])
        col = m.mix(mac, hx(colore), hx(polvere))
        b = m.bsdf(col, m.math('ADD', rug, m.math('MULTIPLY', mac, 0.4)), met)
        return m.fine(b)
    return _una(nome, f)


def schermo(nome='schermo'):
    """Lo schermo: emette (la luce del montaggio). Nell'anteprima e' il verde del chroma."""
    def f(nome):
        m = N(nome)
        em = m.n('ShaderNodeEmission', i_Strength=1.3)
        em.inputs['Color'].default_value = hx('#2ef02a')
        return m.fine(em)
    return _una(nome, f)


def velluto(nome='velluto'):
    def f(nome):
        m = N(nome)
        rn = m.rumore(m.coord('Object'), 4, 5, 0.6)
        col = m.rampa(rn.outputs['Fac'], [(0.3, hx('#1c1512')), (0.7, hx('#3a2a22'))])
        b = m.bsdf(col, 0.95, Sheen_Weight=0.6, Sheen_Tint=hx('#6a5a4c'))
        return m.fine(b)
    return _una(nome, f)


def foglie(nome='rampicante'):
    def f(nome):
        m = N(nome)
        rn = m.rumore(m.coord('Object'), 6, 3, 0.5)
        col = m.rampa(rn.outputs['Fac'], [(0.3, hx('#2a2a16')), (0.6, hx('#4d4520')), (0.8, hx('#5c3a18'))])
        return m.fine(m.bsdf(col, 0.8))
    return _una(nome, f)


# =========================== L'ORCHESTRA ===========================
def abito(nome='abito'):
    """Il nero dei vestiti: lana, un filo di lucido sulle pieghe."""
    def f(nome):
        m = N(nome)
        rn = m.rumore(m.coord('Object'), 40, 3, 0.5)
        col = m.rampa(rn.outputs['Fac'], [(0.3, hx('#0a0b0a')), (0.7, hx('#141614'))])
        b = m.bsdf(col, 0.62, Sheen_Weight=0.4, Sheen_Tint=hx('#4a524a'))
        return m.fine(b)
    return _una(nome, f)


def pelle(nome='pelle'):
    def f(nome):
        m = N(nome)
        b = m.bsdf(hx('#b7a69a'), 0.5, Subsurface_Weight=0.3, Subsurface_Radius=(0.3, 0.12, 0.08), Subsurface_Scale=0.02)
        return m.fine(b)
    return _una(nome, f)


def occhio(nome='occhio'):
    """Il bulbo: bianco rosato, le vene rosse che vengono da dietro, l'iride verde-nocciola, la pupilla, lucido e bagnato.
    L'iride guarda lungo -Y locale (gli occhi si orientano girando l'oggetto)."""
    def f(nome):
        m = N(nome)
        co = m.coord('Object')
        nrm = m.n('ShaderNodeVectorMath', operation='NORMALIZE'); m.l(co, nrm.inputs[0])
        dot = m.n('ShaderNodeVectorMath', operation='DOT_PRODUCT'); dot.inputs[1].default_value = (0, -1, 0)
        m.l(nrm.outputs[0], dot.inputs[0])
        d = dot.outputs['Value']                 # 1 davanti (iride), -1 dietro
        # sclera: bianco caldo che diventa rosa verso dietro
        sclera = m.rampa(d, [(0.0, hx('#c98f88')), (0.5, hx('#e8d6cc')), (0.8, hx('#efe6dc'))])
        # vene: un rumore distorto preso solo nelle sue "creste" sottili
        v1 = m.rumore(co, 7.0, 6, 0.55, 1.2)
        creste = m.math('ABSOLUTE', m.math('SUBTRACT', v1.outputs['Fac'], 0.5))
        vene = m.math('LESS_THAN', creste, 0.009)
        quanto = m.rampa(d, [(0.0, (1, 1, 1, 1)), (0.55, (0.6, 0.6, 0.6, 1)), (0.86, (0, 0, 0, 1))])
        vena = m.math('MULTIPLY', vene, quanto)
        col = m.mix(vena, sclera, hx('#8a1410'))
        # iride: anelli e raggi
        iride_c = m.rampa(d, [(0.9, hx('#3b4a2a')), (0.935, hx('#6f7d3c')), (0.955, hx('#8a7a3a')), (0.972, hx('#3a2a14'))])
        raggi = m.rumore(co, 60, 2, 0.5)
        iride_c = m.mix(0.35, iride_c, raggi.outputs['Color'], 'OVERLAY')
        in_iride = m.math('GREATER_THAN', d, 0.905)
        col = m.mix(in_iride, col, iride_c)
        bordo = m.math('MULTIPLY', m.math('GREATER_THAN', d, 0.895), m.math('LESS_THAN', d, 0.912))
        col = m.mix(bordo, col, hx('#141a10'))
        pupilla = m.math('GREATER_THAN', d, 0.972)
        col = m.mix(pupilla, col, hx('#030303'))
        b = m.bsdf(col, 0.12, Coat_Weight=1.0, Coat_Roughness=0.03, Subsurface_Weight=0.15, Subsurface_Radius=(0.5, 0.2, 0.15), Subsurface_Scale=0.01)
        rl = m.rilievo(m.math('MULTIPLY', vene, quanto), 0.15, 0.002, b)
        return m.fine(b)
    return _una(nome, f)


def legno_strumento(nome='legno_strumento', colore='#5a2a12'):
    def f(nome):
        m = N(nome)
        co = m.coord('Object')
        mp = m.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (30, 2, 30); m.l(co, mp.inputs['Vector'])
        ven = m.n('ShaderNodeTexWave', wave_type='RINGS', i_Scale=1.5, i_Distortion=4, i_Detail=2)
        m.l(mp.outputs['Vector'], ven.inputs['Vector'])
        col = m.mix(0.25, hx(colore), ven.outputs['Color'], 'MULTIPLY')
        b = m.bsdf(col, 0.25, Coat_Weight=0.8, Coat_Roughness=0.08)
        return m.fine(b)
    return _una(nome, f)


def ottone(nome='ottone'):
    def f(nome):
        m = N(nome)
        rn = m.rumore(m.coord('Object'), 12, 4, 0.6)
        col = m.rampa(rn.outputs['Fac'], [(0.35, hx('#8a6a24')), (0.65, hx('#c9a24a'))])
        rug = m.rampa(rn.outputs['Fac'], [(0.3, (0.18, 0.18, 0.18, 1)), (0.7, (0.38, 0.38, 0.38, 1))])
        b = m.bsdf(col, rug, 1.0)
        return m.fine(b)
    return _una(nome, f)


def rame(nome='rame'):
    return semplice(nome, '#8a4a28', 0.3, 1.0)


def bronzo(nome='bronzo'):
    def f(nome):
        m = N(nome)
        co = m.coord('Object')
        gen = m.n('ShaderNodeTexGradient', gradient_type='SPHERICAL')
        mp = m.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.4, 1.4, 1.4); m.l(co, mp.inputs['Vector']); m.l(mp.outputs['Vector'], gen.inputs['Vector'])
        col = m.rampa(gen.outputs['Fac'], [(0.0, hx('#3a2c12')), (0.4, hx('#9a7a34')), (0.7, hx('#c8a456')), (0.9, hx('#6a5020'))])
        return m.fine(m.bsdf(col, 0.3, 1.0))
    return _una(nome, f)


def lacca_nera(nome='lacca_nera'):
    return semplice(nome, '#050505', 0.08, 0.0, Coat_Weight=1.0, Coat_Roughness=0.02)


def metallo_nero(nome='metallo_nero'):
    return sporco(nome, '#0c0d0c', 0.45, 0.8, '#3a403a', 0.3)


def cromo(nome='cromo'):
    return semplice(nome, '#c8c8c8', 0.15, 1.0)


def pelle_tamburo(nome='pelle_tamburo'):
    return sporco(nome, '#d8d0bc', 0.55, 0.0, '#8a8a7a', 0.4)


def carta(nome='carta'):
    return semplice(nome, '#cfc6b0', 0.8)
