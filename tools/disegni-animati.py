# ============================================================
#  I DISEGNI ANIMATI DEGLI SCHERMI
#  Cinque cicli a inchiostro, 16 fotogrammi l'uno, in una immagine sola
#  (museo/disegni.webp). Li usano i televisori dell'inferno
#  (liminal/inferno.js) e i monitor del sito 2D (museo/monitor.js).
#    riga 0  i corridori         riga 1  la lumaca che striscia
#    riga 2  il ragno che avanza riga 3  il carro armato che avanza
#    riga 4  la fuga: il ragno dietro, loro davanti
#  Il segno trema apposta (quattro ripassate che girano), come nei
#  disegni animati fatti a mano.
#
#  python tools/disegni-animati.py [uscita.webp] [prova.gif]
# ============================================================
import math, random, sys, os
from PIL import Image, ImageDraw

W, H, N, SS = 192, 144, 16, 5      # si disegna in 192 x 144, cinque volte piu' grande
LF, AF = 160, 120                  # e si salva cosi': un fotogramma
TAU = math.tau
NERO, CARTA, ROSSO, VERDE = (8, 5, 8), (240, 230, 216), (214, 26, 34), (58, 120, 78)


class Foglio:
    def __init__(s, fondo, seme):
        s.im = Image.new('RGB', (W * SS, H * SS), fondo); s.d = ImageDraw.Draw(s.im); s.r = random.Random(seme)

    def trema(s, p, q): return [(x + (s.r.random() - .5) * q, y + (s.r.random() - .5) * q) for x, y in p]

    def linea(s, p, w, col, q=.35):   # un tratto: w e' un numero, o una coppia (inizio, fine), o una funzione di u
        p = s.trema(p, q); L = []
        for i in range(len(p) - 1):
            (x0, y0), (x1, y1) = p[i], p[i + 1]; n = max(1, int(math.hypot(x1 - x0, y1 - y0) * 2.2))
            L += [(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n) for k in range(n)]
        L.append(p[-1]); m = max(1, len(L) - 1)
        for i, (x, y) in enumerate(L):
            u = i / m; r = (w(u) if callable(w) else w[0] + (w[1] - w[0]) * u if isinstance(w, tuple) else w) / 2
            s.d.ellipse([(x - r) * SS, (y - r) * SS, (x + r) * SS, (y + r) * SS], fill=col)

    def forma(s, p, col, q=.5, liscia=True):
        p = s.trema(p, q)
        if liscia:
            o, n = [], len(p)
            for i in range(n):
                a, b, c, e = p[i - 1], p[i], p[(i + 1) % n], p[(i + 2) % n]
                for k in range(8):
                    t = k / 8; t2, t3 = t * t, t * t * t
                    o.append(tuple(.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * t3) for j in (0, 1)))
            p = o
        s.d.polygon([(x * SS, y * SS) for x, y in p], fill=col)

    def tondo(s, x, y, rx, ry, col, q=.3): s.forma([(x + math.cos(i / 14 * TAU) * rx, y + math.sin(i / 14 * TAU) * ry) for i in range(14)], col, q)
    def fine(s): return s.im.resize((LF, AF), Image.LANCZOS)


def ruota(x, y, a): return x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a)


def tratteggio(f, x0, y0, x1, y1, passo, incl, w, col, seme, caso=.25):
    r = random.Random(seme); x = x0
    while x < x1:
        if r.random() > caso: a = r.random() * .3; b = .7 + r.random() * .3; f.linea([(x + incl * a, y0 + (y1 - y0) * a), (x + incl * b, y0 + (y1 - y0) * b)], (w, w * .3), col, .5)
        x += passo


# ---------------------------------------------------------------- chi corre
def corridore(f, x, y, h, fase, testa, col=NERO, sciarpa=None):
    """un passo di corsa vero: la coscia va, il ginocchio si chiude quando la gamba torna avanti, il corpo sta in aria due volte"""
    su = abs(math.sin(fase)) * h * .075; ax, ay = x, y - h * .48 - su; inc = .24
    sx, sy = ax + math.sin(inc) * h * .30, ay - math.cos(inc) * h * .30

    def gamba(fi, w):
        a = .82 * math.sin(fi) + .20; k = .28 + 1.55 * max(0, math.cos(fi)) ** 1.4 + .25 * max(0, -math.sin(fi))
        kx, ky = ax + math.sin(a) * h * .25, ay + math.cos(a) * h * .25; b = a - k; px, py = kx + math.sin(b) * h * .25, ky + math.cos(b) * h * .25
        py = min(py, y); f.linea([(ax, ay), (kx, ky)], (w * 1.25, w * .95), col, .2); f.linea([(kx, ky), (px, py)], (w * .95, w * .6), col, .2)
        f.linea([(px, py), (px + math.cos(b * .7) * h * .085, min(y, py - math.sin(b * .7) * h * .06 + h * .01))], (w * .7, w * .5), col, .2)

    def braccio(fi, w):
        a = -.95 * math.sin(fi) - .05; ex, ey = sx + math.sin(a) * h * .16, sy + math.cos(a) * h * .16; b = a + 1.45
        f.linea([(sx, sy), (ex, ey)], (w, w * .85), col, .2); f.linea([(ex, ey), (ex + math.sin(b) * h * .15, ey + math.cos(b) * h * .15)], (w * .85, w * .6), col, .2)

    w = h * .095; gamba(fase + math.pi, w * .9); braccio(fase + math.pi, w * .75)
    f.linea([(ax, ay), ((ax + sx) / 2 + h * .012, (ay + sy) / 2), (sx, sy)], lambda u: h * (.125 + .05 * u), col, .2)
    gamba(fase, w); braccio(fase, w * .8)
    if sciarpa:   # la sciarpa rossa che resta indietro
        f.linea([(sx - h * .01, sy - h * .05)] + [(sx - h * (.06 + .09 * i), sy - h * .05 + math.sin(fase * 2 - i * 1.1) * h * .035 * (i + 1) * .6) for i in range(5)], (h * .07, h * .025), sciarpa, .3)
    cx, cy = sx + h * .055, sy - h * .125; f.linea([(sx, sy), (cx, cy)], h * .06, col, .1)
    if testa == 'margherita':
        cy -= h * .05
        for i in range(11): a = i / 11 * TAU + fase * .25; f.linea([(cx + math.cos(a) * h * .05, cy + math.sin(a) * h * .05), (cx + math.cos(a) * h * .155, cy + math.sin(a) * h * .155)], (h * .035, h * .062), col, .2)
        f.tondo(cx, cy, h * .062, h * .062, (236, 170, 30))
    elif testa == 'lampadina':
        cy -= h * .055; f.tondo(cx, cy, h * .115, h * .12, (255, 206, 92)); f.linea([(cx - h * .04, cy + h * .115), (cx + h * .04, cy + h * .115)], h * .06, col, .1)
        f.linea([(cx + h * .05 * math.cos(i / 10 * TAU + 1.9) * (.55 if i in (0, 10) else 1), cy + h * .012 + h * .04 * math.sin(i / 10 * TAU + 1.9)) for i in range(10)], h * .016, (196, 84, 20), .1)
        for i in range(7): a = -2.9 + i * .43; f.linea([(cx + math.cos(a) * h * .15, cy + math.sin(a) * h * .15), (cx + math.cos(a) * h * .21, cy + math.sin(a) * h * .21)], (h * .022, h * .006), (214, 120, 20), .3)
    elif testa == 'coniglio':
        f.tondo(cx, cy, h * .085, h * .09, col)
        for i, a in enumerate((-.55, -.2)): b = a - .45 - .22 * math.sin(fase * 2 + i); f.linea([(cx - h * .02, cy - h * .05), (cx + math.sin(b) * h * .13, cy - math.cos(b) * h * .13), (cx + math.sin(b - .3) * h * .25, cy - math.cos(b - .3) * h * .24)], (h * .055, h * .035), col, .2)
    else:
        f.tondo(cx, cy, h * .085, h * .098, col)
        for i in range(5): f.linea([(cx - h * .03, cy - h * (.07 - i * .018)), (cx - h * (.15 + .02 * math.sin(fase * 2 + i)), cy - h * (.075 - i * .03 + .02 * math.sin(fase * 2 + i * .7)))], (h * .04, h * .008), col, .3)


def corridori(k, boil):
    t = k / N; f = Foglio(CARTA, 100 + boil); y = 112
    # il profilo grigio che sta a guardare, enorme, sullo sfondo (come in «Passaggio»): scorre piano
    for j in range(2):
        ox = 150 - t * 192 + j * 192
        f.forma([(ox + a, b) for a, b in ((60, -6), (4, 4), (-6, 22), (8, 34), (0, 46), (-14, 58), (-2, 64), (-6, 72), (4, 78), (-2, 90), (14, 102), (60, 118))], (188, 176, 166), .8)
        for i in range(9): f.linea([(ox + 14 + i * 5, 10 + i * 3), (ox + 22 + i * 4, 70 + i * 4)], (1.2, .4), (120, 108, 104), .8)
    # la corda tesa, e quello che c'e' sotto
    f.forma([(-4, y)] + [(x, y + 1.5 * math.sin(x * .07)) for x in range(0, 200, 16)] + [(200, y), (200, 150), (-4, 150)], NERO, .3, False)
    for j in range(16): x = (j * 24 - t * 96) % 384 - 20; h = 2 + (j * 7 % 5) * 1.6; f.linea([(x, y + 1), (x + 1.5, y - h)], (2.2, .6), NERO, .4)
    tratteggio(f, -10, y + 6, 200, y + 26, 7, -8, 1.3, (120, 20, 26), 5)
    for i in range(7): yy = 18 + i * 12; x = (i * 61 - t * 192 * (1 + i % 2)) % 230 - 30; f.linea([(x, yy), (x + 22 + i % 3 * 8, yy)], (.5, 1.5), (90, 78, 76), .4)   # le righe della velocita'
    fi = t * TAU * 2
    corridore(f, 32, y, 66, fi + 2.1, 'coniglio'); corridore(f, 148, y, 70, fi + 4.0, 'lampadina'); corridore(f, 90, y, 82, fi, 'uomo', sciarpa=ROSSO)
    return f.fine()


# ---------------------------------------------------------------- la lumaca
def lumaca(k, boil):
    t = k / N; f = Foglio((10, 6, 10), 200 + boil); y = 116
    f.tondo(146, 40, 34, 34, (214, 200, 178)); tratteggio(f, 118, 16, 170, 64, 6, 10, 1, (150, 132, 118), 8, .35)   # la luna
    for j in range(8):   # le rovine, che scorrono
        for g in range(2): x = j * 27 + g * 216 - t * 216; h = 14 + (j * 37 % 29); f.forma([(x, y), (x, y - h), (x + 6, y - h - 5 * (j % 2)), (x + 13, y - h + 3), (x + 19, y - h * .8), (x + 19, y)], (46, 14, 24), .5, False)
    f.forma([(-4, y), (200, y), (200, 150), (-4, 150)], (24, 7, 12), .2, False)
    for j in range(12): x = (j * 36 - t * 72) % 432 - 40; f.linea([(x, y + 6 + j * 7 % 20), (x + 16, y + 6 + j * 7 % 20)], (.6, 1.6), (150, 30, 44), .4)
    on = math.sin(t * TAU); al = 1 + .06 * on; gx = 84
    f.linea([(-4, y + 1), (gx - 40, y + 1)], (1, 3.4), (190, 214, 220), .6)   # la bava
    corpo = [(gx - 62 * al, y + 1), (gx - 36, y - 11 - on), (gx + 10, y - 16), (gx + 44 * al, y - 19 + on), (gx + 60 * al, y - 36 + on * 1.5), (gx + 74 * al, y - 40 + on * 2), (gx + 83 * al, y - 31 + on * 2), (gx + 80 * al, y - 16), (gx + 66 * al, y - 3), (gx + 58 * al, y + 1.5)]
    f.forma([(a - .8, b - 2.4) for a, b in corpo], (226, 236, 214), .5); f.forma(corpo, VERDE, .5)
    for i in range(12): x = gx - 48 + i * 10 + ((t * 2 + .5) % 1) * 5; f.linea([(x, y - 1), (x + 3, y - 7 - 2 * math.sin(i + t * TAU))], (1.8, .7), (16, 40, 30), .4)   # l'onda del piede
    for s, dx in ((1, 0), (-1, -10)):   # le corna
        bx, by = gx + (72 + dx) * al, y - 37 + on * 2; tx, ty = bx + 9 + 3 * math.sin(t * TAU + s), by - 25 + 2 * math.cos(t * TAU * 2 + s); f.linea([(bx, by), (bx + 3, by - 13), (tx, ty)], (5, 2.8), VERDE, .3); f.tondo(tx, ty, 3.6, 3.6, CARTA); f.tondo(tx + 1, ty, 1.7, 1.7, NERO)
    f.linea([(gx + 74 * al, y - 21 + on), (gx + 81 * al, y - 22 + on)], 1.4, NERO, .2)
    cx, cy, R = gx - 2, y - 47 - on * 1.2, 40   # il guscio: rosso, la spirale a pennello
    f.tondo(cx - 1, cy - 1.6, R + 2.4, R * .94 + 2.4, (250, 226, 214)); f.tondo(cx, cy, R, R * .94, ROSSO); f.forma([(cx - R, cy + 4), (cx - R * .7, cy + R * .68), (cx, cy + R * .93), (cx + R * .7, cy + R * .66), (cx + R * .97, cy + 8), (cx + R * .45, cy + R * .5), (cx - R * .3, cy + R * .56)], (116, 8, 20), .5)
    sp = [(cx + 3 + math.cos(a * .16 + 2.6) * R * .93 * (1 - a / 118), cy + 1 + math.sin(a * .16 + 2.6) * R * .87 * (1 - a / 118)) for a in range(112)]; f.linea(sp, (5.2, 1.6), NERO, .5)
    for a in range(4, 88, 4): (x0, y0) = sp[a]; q = .80; f.linea([(x0, y0), (cx + (x0 - cx) * q, cy + (y0 - cy) * q)], (1.7, .4), NERO, .5)
    return f.fine()


# ---------------------------------------------------------------- il ragno
def ragno(f, cx, y, s, t, col=NERO, orlo=(250, 232, 220), passi=2, verso=1):
    """otto zampe, quattro e quattro alla volta: il piede sta fermo per terra mentre il corpo gli passa sopra"""
    by = y - s * (.52 + .03 * math.sin(t * TAU * passi * 2)); A = []
    for lato in (0, 1):
        for i in range(4):
            p = (t * passi + (.5 if (i + lato) % 2 else 0) + i * .06) % 1; base = (-.92 + i * .62) + (.07 if lato else 0); am = .30
            if p < .6: px, py = base + am * (.5 - p / .6), 0
            else: q = (p - .6) / .4; px, py = base + am * (-.5 + q), -.20 * math.sin(q * math.pi)
            an = (-.10 + i * .11, .0); gi = (an[0] + (px - an[0]) * .50, -.52 - .16 * (1 - abs(i - 1.5) / 1.5) + py * .5 - (.06 if lato == 0 else 0))
            A.append((lato, [(cx + verso * a * s, b) for a, b in ((an[0], by), (gi[0], by + gi[1] * s * .78), (an[0] + (px - an[0]) * .90, y + py * s - s * .24), (px, y + py * s))]))
    def zampe(l):
        for la, P in A:
            if la != l: continue
            if l: f.linea([(a - .6, b - 1.2) for a, b in P], lambda u: s * (.095 - .055 * u) + 1.8, orlo, .2)
            f.linea(P, lambda u: s * (.095 - .06 * u), col, .3)
            for q in (1, 2): f.tondo(P[q][0], P[q][1], s * .045, s * .045, col)
    zampe(0); v = verso
    f.tondo(cx - v * s * .46 - .5, by - s * .12 - 1.2, s * .43 + 1.5, s * .34 + 1.5, orlo); f.tondo(cx - v * s * .46, by - s * .12, s * .43, s * .34, col)
    f.tondo(cx + v * s * .14 - .4, by - .9, s * .25 + 1.2, s * .19 + 1.2, orlo); f.tondo(cx + v * s * .14, by, s * .25, s * .19, col)
    f.forma([(cx - v * s * .60, by - s * .30), (cx - v * s * .34, by - s * .30), (cx - v * s * .45, by - s * .14), (cx - v * s * .32, by + s * .04), (cx - v * s * .62, by + s * .04), (cx - v * s * .50, by - s * .14)], ROSSO, .3, False)
    for i in range(6): a = 2.4 + i * .28; f.linea([(cx - v * s * (.46 - math.cos(a) * .40), by - s * (.12 + math.sin(a) * .30)), (cx - v * s * (.46 - math.cos(a) * .30), by - s * (.12 + math.sin(a) * .21))], (1.3, .4), orlo, .3)
    zampe(1)
    for i, (dx, dy, q) in enumerate(((.27, -.06, .042), (.33, -.01, .034), (.22, -.11, .028), (.30, -.11, .024))): f.tondo(cx + v * s * dx, by + s * dy, s * q + .5, s * q + .5, (255, 60, 50) if i % 2 == 0 else (255, 214, 120), .1)
    for i in (0, 1): m = .05 * math.sin(t * TAU * 4 + i * 2); f.linea([(cx + v * s * .34, by + s * .06), (cx + v * s * (.44 + m), by + s * .12), (cx + v * s * (.40 + m), by + s * .24)], (s * .06, s * .02), col, .2)


def ragni(k, boil):
    t = k / N; f = Foglio((126, 10, 24), 300 + boil); y = 120
    f.tondo(92, 62, 112, 84, (196, 26, 38), 1); f.tondo(92, 64, 88, 62, (236, 92, 70), 1); f.tondo(92, 66, 66, 46, (252, 178, 128), 1)   # la luce dietro: scritto in lettere, nero su rosso scuro non si legge
    for i in range(9): a = i / 9 * math.pi; f.linea([(170, -6), (170 - math.cos(a) * 220, -6 + math.sin(a) * 190)], .9, (250, 214, 200), .4)   # la tela
    for j in range(1, 6): f.linea([(170 - math.cos(i / 9 * math.pi) * j * 34, -6 + math.sin(i / 9 * math.pi) * j * 30 + (3 if i % 2 else 0)) for i in range(10)], .8, (250, 214, 200), .4)
    f.forma([(-4, y), (200, y), (200, 150), (-4, 150)], NERO, .2, False)
    for j in range(14): x = (j * 32 - t * 64) % 448 - 40; f.linea([(x, y + 1), (x + 3, y - 3 - j * 5 % 6)], (2.4, .6), NERO, .4); f.linea([(x + 9, y + 7 + j * 5 % 14), (x + 22, y + 7 + j * 5 % 14)], (.5, 1.3), (190, 30, 40), .4)
    ragno(f, 98, y, 74, t)
    return f.fine()


# ---------------------------------------------------------------- il carro armato
def carro(k, boil):
    t = k / N; f = Foglio((236, 128, 74), 400 + boil); y = 118; botto = k in (6, 7, 8); rin = {6: 7, 7: 5, 8: 3, 9: 1.5}.get(k, 0)
    f.forma([(-4, 60), (200, 60), (200, 130), (-4, 130)], (214, 64, 56), 1, False); f.tondo(52, 52, 22, 22, (252, 226, 178))
    for j in range(7):
        for g in range(2): x = j * 31 + g * 217 - t * 217; h = 26 + (j * 53 % 38); f.forma([(x, y), (x, y - h), (x + 7, y - h + 6), (x + 11, y - h - 4), (x + 22, y - h + 2), (x + 22, y)], (112, 20, 38), .5, False); f.linea([(x + 6, y - h + 12), (x + 6, y - 8)], (1.6, .6), (236, 128, 74), .5)
    f.forma([(-4, y), (200, y), (200, 150), (-4, 150)], (26, 8, 12), .2, False)
    for j in range(12): x = (j * 36 - t * 72) % 432 - 40; f.linea([(x, y + 8 + j * 7 % 18), (x + 18, y + 8 + j * 7 % 18)], (.5, 1.5), (190, 66, 50), .4)
    b = math.sin(t * TAU * 2) * 1.1; x = 84 - rin; O = (255, 222, 190)
    def pezzo(P, c=NERO, q=.4, l=False): f.forma([(a - .8, d - 2) for a, d in P], O, q, l); f.forma(P, c, q, l)
    ang = -.10 + .02 * math.sin(t * TAU); gx, gy = x + 26, y - 66 + b   # il cannone
    P = [ruota(a, d, ang) for a, d in ((0, -4), (62 - rin, -3), (62 - rin, -5.5), (72 - rin, -5.5), (72 - rin, 5.5), (62 - rin, 5.5), (62 - rin, 3), (0, 5))]; pezzo([(gx + a, gy + d) for a, d in P])
    pezzo([(x - 40, y - 52 + b), (x - 33, y - 76 + b), (x + 12, y - 80 + b), (x + 32, y - 68 + b), (x + 36, y - 52 + b)]); pezzo([(x - 20, y - 78 + b), (x - 18, y - 87 + b), (x + 2, y - 88 + b), (x + 4, y - 79 + b)])
    f.linea([(x - 30, y - 76 + b), (x - 38, y - 116 + b + math.sin(t * TAU * 2) * 2)], (1.8, .8), NERO); f.linea([(x - 38, y - 114 + b), (x - 58, y - 110 + b + 3 * math.sin(t * TAU * 2)), (x - 62, y - 103 + b)], (9, 5), ROSSO, .6)
    pezzo([(x - 74, y - 34 + b), (x - 62, y - 54 + b), (x + 56, y - 54 + b), (x + 78, y - 36 + b), (x + 70, y - 24), (x - 70, y - 24)])
    for i in range(12): f.linea([(x - 58 + i * 10, y - 50 + b), (x - 62 + i * 10, y - 38 + b)], (1.2, .3), (236, 150, 120), .5)
    f.tondo(x - 8, y - 66 + b, 6, 6, (236, 128, 74)); f.linea([(x - 11, y - 69 + b), (x - 5, y - 63 + b)], 1.5, NERO); f.linea([(x - 5, y - 69 + b), (x - 11, y - 63 + b)], 1.5, NERO)
    L = 122; cing = []   # il cingolo: i denti scorrono lungo il giro
    f.forma([(x - 76, y - 17), (x - 68, y - 33), (x + 66, y - 33), (x + 77, y - 18), (x + 62, y + 1), (x - 60, y + 1)], O, .3, False); f.forma([(x - 74, y - 16), (x - 67, y - 31), (x + 65, y - 31), (x + 75, y - 17), (x + 61, y), (x - 59, y)], NERO, .3, False)
    for i in range(16): q = (i + t * 4) % 16 / 16; f.linea([(x + 61 - q * L, y - 1), (x + 61 - q * L, y + 3.5)], 3.6, NERO, .2); f.linea([(x - 66 + q * 132, y - 31), (x - 66 + q * 132, y - 34.5)], 3.4, NERO, .2)
    for i in range(6):
        wx, wy, wr = x - 54 + i * 21.6, y - 13, 9; f.tondo(wx, wy, wr, wr, (236, 206, 180), .2); f.tondo(wx, wy, wr - 2, wr - 2, (60, 16, 24), .2)
        for g in range(3): a = t * TAU * 1 + g * TAU / 3 + i; f.linea([(wx, wy), (wx + math.cos(a) * (wr - 2.5), wy + math.sin(a) * (wr - 2.5))], 1.7, (236, 206, 180), .1)
    for i in range(4): q = (t + i / 4) % 1; f.tondo(x - 78 - q * 34, y - 30 - q * 30, 3 + q * 10, 3 + q * 9, (92, 34, 44), .8)   # il fumo dietro
    if botto:
        mx, my = ruota(76 - rin, 0, ang); mx += gx; my += gy; g = {6: 1, 7: 1.35, 8: .7}[k]
        for c, q in (((255, 90, 40), 1), ((255, 226, 130), .62), ((255, 255, 244), .32)): f.forma([(mx + math.cos(i / 14 * TAU) * (22 if i % 2 else 10) * g * q * (1.25 if i in (0, 1, 13) else 1), my + math.sin(i / 14 * TAU) * (18 if i % 2 else 8) * g * q) for i in range(14)], c, 1, False)
    return f.fine()


# ---------------------------------------------------------------- la fuga
def fuga(k, boil):
    t = k / N; f = Foglio((206, 200, 190), 500 + boil); y = 122
    tratteggio(f, -30, 0, 210, 60, 5, 26, 1.5, (120, 112, 112), 12, .2); tratteggio(f, -30, 40, 210, 116, 9, -16, 1.1, (150, 140, 138), 13, .3)
    for j in range(5):   # gli alberi neri del bosco
        for g in range(2):
            x = j * 48 + g * 240 - t * 240; f.linea([(x, y), (x + 2, 60), (x - 3, -4)], (7, 4), (64, 54, 60), .8)
            for r in range(3): f.linea([(x, 66 - r * 20), (x + (14 if r % 2 else -15), 50 - r * 20), (x + (22 if r % 2 else -20), 34 - r * 20)], (2.6, .7), (64, 54, 60), .6)
    f.forma([(-4, y), (200, y), (200, 150), (-4, 150)], NERO, .2, False); tratteggio(f, -10, y + 5, 200, y + 20, 8, -7, 1.2, (150, 24, 32), 6)
    ragno(f, 42, y, 88, t, orlo=(250, 246, 238)); fi = t * TAU * 2
    corridore(f, 126, y, 50, fi, 'margherita'); corridore(f, 162, y, 58, fi + 2.4, 'uomo', sciarpa=ROSSO)
    return f.fine()


if __name__ == '__main__':
    qui = os.path.dirname(os.path.abspath(__file__)); fuori = sys.argv[1] if len(sys.argv) > 1 else os.path.join(qui, '..', 'museo', 'disegni.webp')
    righe = (corridori, lumaca, ragni, carro, fuga); A = Image.new('RGB', (LF * N, AF * len(righe))); quadri = []
    for r, fn in enumerate(righe):
        for k in range(N): im = fn(k, k // 2 % 4); A.paste(im, (k * LF, r * AF)); quadri.append(im)
    A.save(fuori, quality=62, method=6); print(fuori, A.size, os.path.getsize(fuori) // 1024, 'KB')
    if len(sys.argv) > 2:
        P = []
        for k in range(N): q = Image.new('RGB', (LF * 3 + 8, AF * 2 + 4)); [q.paste(quadri[r * N + k], (r % 3 * (LF + 4), r // 3 * (AF + 4))) for r in range(len(righe))]; P.append(q)
        P[0].save(sys.argv[2], save_all=True, append_images=P[1:], duration=80, loop=0)
