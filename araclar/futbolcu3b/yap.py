# 3B futbolcu: blender -b --python yap.py -- <rocketbox klasörü> <çıktı.glb> <cmu klasörü> <rocketbox figürleri klasörü> [önizleme.png]
# Gövde MakeHuman/MPFB (CC0), forma-şort-çorap gövdeden türetilir, hareketler Microsoft Rocketbox'tan (MIT) ve CMU kayıtlarından aktarılır.
# Kafalar da Rocketbox'tandır (beş yüz ve saç kesimi, dokusu kafa_doku.py ile kafa.webp); gövdenin kendi kafası kullanılmaz.
# Kafa vuruşu, uçuş, kayma gibi kaydı olmayan hareketler aşağıda POZ tablosunda elle yazılıdır. uv.x = bölge * 2 + u: oyun renkleri bölgeye göre verir.
import bpy, sys, math, os
from mathutils import Matrix, Vector, Quaternion
A = sys.argv[sys.argv.index('--') + 1:]
# ---- ikili mücadele: omuz omuza koşu, top saklama, arkadan baskı, omuz yiyip sendeleme. Bitmiş GLB'ye en sona eklenir, öteki hareketler olduğu gibi kalır.
# Yalnızca bunları yenilemek için: blender -b --python yap.py -- ikili <girdi.glb> <çıktı.glb>. Eksen GLB'nin eksenidir: +z öne, +x sola, y yukarı. Rakip hep soldadır (ad L ile biter); sağ hali sahne3b.js aynalayarak kurar.
# Ayaklar yere iki kemikli çözümle bağlanır: basan ayak, oyuncu o hızla giderken yerinde kalır (ADIM: omuzO 2.4, omuzH 3.98, saklaY ve baskiY .6, savrul 2.4 m).
def ikili(gir, cik):
    import json, struct
    b = open(gir, 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; J = json.loads(b[20:20 + n]); BIN = bytearray(b[28 + n:28 + n + J['buffers'][0]['byteLength']]); AD = ('omuzOL', 'omuzHL', 'saklaL', 'saklaYL', 'baskiL', 'baskiYL', 'savrulL', 'savrulYL')
    es = [i for i, a in enumerate(J['animations']) if a['name'] in AD]
    if es:   # önceki ekleme sondadır, kesilip atılır
        a0 = min(s[k] for i in es for s in J['animations'][i]['samplers'] for k in ('input', 'output')); v0 = J['accessors'][a0]['bufferView']; del BIN[J['bufferViews'][v0]['byteOffset']:]; del J['accessors'][a0:], J['bufferViews'][v0:], J['animations'][es[0]:]
    ND = J['nodes']; IX = {x.get('name'): i for i, x in enumerate(ND)}; PR = {ND[c]['name']: x['name'] for x in ND for c in x.get('children', [])}; TY = {x['name']: Vector(x.get('translation', (0, 0, 0))) for x in ND}; q_ = lambda v: Quaternion((v[3], *v[:3])); R0 = {x['name']: q_(x.get('rotation', (0, 0, 0, 1))) for x in ND}
    SI = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head'] + [k + s for s in ('_l', '_r') for k in ('clavicle', 'upperarm', 'lowerarm', 'hand', 'thigh', 'calf', 'foot')]; KQ = R0['Root']; KT = TY['Root']
    def al(i): a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; m = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); d = struct.unpack_from('<%df' % (m * a['count']), BIN, o); return [d[k:k + m] for k in range(0, len(d), m)]
    def klip(ad):   # t -> (kemiklerin dünya dönüşü, kalçanın yeri)
        a = [x for x in J['animations'] if x['name'] == ad][0]; Y = {}
        for c in a['channels']: s = a['samplers'][c['sampler']]; Y[ND[c['target']['node']]['name'], c['target']['path']] = ([x[0] for x in al(s['input'])], al(s['output']))
        sn = max(x[0][-1] for x in Y.values())
        def f(t):
            def o(k, p):
                X, V = Y[k, p]; i = max([0] + [j for j, x in enumerate(X) if x <= t]); j = min(i + 1, len(X) - 1); w = max(0, min(1, (t - X[i]) / (X[j] - X[i]))) if j > i else 0
                if p == 'translation': return Vector(V[i]).lerp(Vector(V[j]), w)
                A_, B_ = q_(V[i]), q_(V[j]); return A_.slerp(-B_ if A_.dot(B_) < 0 else B_, w)
            D = {}
            for k in SI: D[k] = (D.get(PR[k]) or KQ) @ o(k, 'rotation')
            return D, KT + KQ @ o('pelvis', 'translation')
        return f, sn
    def yer(D, p):
        W = {'pelvis': p.copy()}
        for k in SI[1:]: W[k] = W[PR[k]] + D[PR[k]] @ TY[k]
        for s in 'lr': W['ball_' + s] = W['foot_' + s] + D['foot_' + s] @ TY['ball_' + s]
        return W
    def eul(a): X, Y, Z_ = [math.radians(v) for v in a]; return Quaternion((0, 1, 0), Z_) @ Quaternion((0, 0, -1), Y) @ Quaternion((1, 0, 0), X)   # derece: öne eğilme, sola yatma, sola dönme
    T0, p0 = klip('dur')[0](0); W0 = yer(T0, p0); YT_ = min(W0['foot_l'].y, W0['foot_r'].y); BY = min(W0['ball_l'].y, W0['ball_r'].y); FN = {}
    for s in 'lr': d = W0['ball_' + s] - W0['foot_' + s]; FN[s] = Quaternion((0, 1, 0), -math.atan2(d.x, d.z)) @ T0['foot_' + s]
    def cat(a, p): a = a.normalized(); p = (p - a * p.dot(a)).normalized(); return Matrix((a, p, a.cross(p))).transposed().to_quaternion()
    def bacak(D, W, s, bil, kut):   # kalçadan bileğe: dizin baktığı yön kut
        A, B_, C_ = 'thigh_' + s, 'calf_' + s, 'foot_' + s; h = W[A]; d = bil - h; a, c = TY[B_].length, TY[C_].length; l = min(d.length, (a + c) * .992); u = d.normalized(); ca = (a * a + l * l - c * c) / (2 * a * l); k = (kut - u * kut.dot(u)).normalized(); dz = h + u * a * ca + k * a * math.sqrt(max(0, 1 - ca * ca)); on = Vector((0, 0, 1))
        for t, y in ((A, dz - h), (B_, h + u * l - dz)): e = T0[t] @ Vector((0, 1, 0)); D[t] = cat(y, kut) @ cat(e, on).inverted() @ T0[t]
        return d.length - l
    def ayak(x, z, yaw, kal=0, yuk=0):   # tarağın yeri, ayağın açısı, topuğun kalkışı (derece), yerden yükseklik
        def f(s): D = eul((kal, 0, yaw)) @ FN[s]; o = D @ TY['ball_' + s]; return D, Vector((x, BY + yuk + max(0, math.sin(math.radians(kal))) * .01, z)) - o, Vector((math.sin(math.radians(yaw)), 0, math.cos(math.radians(yaw))))
        return f
    UZ = {'spine_01': 'pelvis', 'spine_02': 'spine_01', 'spine_03': 'spine_02', 'neck_01': 'spine_03', 'head': 'neck_01'}; ADK = {'bel': 'spine_01', 'sirt': 'spine_03', 'boyun': 'neck_01', 'bas': 'head'}
    def kollar(D, a):
        g = D['spine_03'] @ T0['spine_03'].inverted()
        for s, S in (('l', 'L'), ('r', 'R')):
            o = g @ eul(a.get('om' + S, (0, 0, 0))); D['clavicle_' + s] = o @ T0['clavicle_' + s]; k = g @ eul(a['kol' + S]); D['upperarm_' + s] = k @ T0['upperarm_' + s]; e = k @ eul(a['dir' + S]); D['lowerarm_' + s] = e @ T0['lowerarm_' + s]; D['hand_' + s] = e @ eul(a.get('el' + S, (0, 0, 0))) @ T0['hand_' + s]
    def durus(a, p, L, R):   # gövde açıları + iki ayağın yeri
        G = {'pelvis': eul(a['ust'])}; ek = {ADK[k]: eul(v) for k, v in a.items() if k in ADK}
        for k in SI[1:6]: G[k] = G[UZ[k]] @ ek.get(k, Quaternion())
        D = {k: G[k] @ T0[k] for k in SI[:6]}; kollar(D, a); W = yer({**T0, **D}, Vector(p)); en = 0
        for s, f in (('l', L), ('r', R)): q, bil, kut = f(s); en = max(en, bacak(D, W, s, bil, kut)); D['foot_' + s] = q
        return D, Vector(p), en
    KAY = []
    def yaz(ad, sn, f, adim=1):
        n = round(sn * 30); F = sorted({*range(0, n, adim), n}); X = [sn * i / n for i in F]; K = {k: [] for k in SI}; P_ = []; en = 0
        for i, t in zip(F, X):
            D, p, e = f(i / n); en = max(en, e); P_.append(KQ.inverted() @ (p - KT))
            for k in SI:
                q = (D[PR[k]].inverted() if k != 'pelvis' else KQ.inverted()) @ D[k]; q.normalize()
                if K[k] and K[k][-1].dot(q) < 0: q.negate()
                K[k].append(q)
        def ac(d, tip, ct, kac, **e):
            while len(BIN) % 4: BIN.append(0)
            J['bufferViews'].append({'buffer': 0, 'byteOffset': len(BIN), 'byteLength': len(d)}); BIN.extend(d); J['accessors'].append({'bufferView': len(J['bufferViews']) - 1, 'componentType': ct, 'count': kac, 'type': tip, **e}); return len(J['accessors']) - 1
        g = ac(struct.pack('<%df' % len(X), *X), 'SCALAR', 5126, len(X), min=[0], max=[X[-1]]); S_, C_ = [], []
        def kn(o, k, y): S_.append({'input': g, 'output': o}); C_.append({'sampler': len(S_) - 1, 'target': {'node': IX[k], 'path': y}})
        kn(ac(struct.pack('<%df' % (3 * len(P_)), *[v for p in P_ for v in p]), 'VEC3', 5126, len(P_)), 'pelvis', 'translation')
        for k in SI: Q_ = K[k] if max(1 - abs(K[k][0].dot(q)) for q in K[k]) > 1e-7 else None; Q_ = Q_ or [K[k][0]] * len(X); kn(ac(struct.pack('<%dh' % (4 * len(Q_)), *[round(max(-1, min(1, v)) * 32767) for q in Q_ for v in (q.x, q.y, q.z, q.w)]), 'VEC4', 5122, len(Q_), normalized=True), k, 'rotation')
        J['animations'].append({'name': ad, 'channels': C_, 'samplers': S_}); print('IKILI', ad, 'süre', round(X[-1], 3), 'kare', len(X), 'yetişmeyen bacak m', round(en, 3))
    ss = lambda v: (lambda x: x * x * (3 - 2 * x))(max(0, min(1, v))); C2 = lambda f, k=0: math.cos(2 * math.pi * (f - k))
    # koşudan türeyenler: ayaklar koşu kaydının bastığı yerde kalır, gövde ve kollar değişir
    def kosu(D, p, dp, a, kay, kw=1, en_=None):   # a: gövdeye eklenen açılar, kay: ayakların yana kayması (sol, sağ), kw: kolların yazılı duruşa uyma payı, en_: sol omuzun ya da dirseğin dış yüzü hep bu kadar yanda kalır
        W = yer(D, p); E = dict(D); g = Quaternion()
        for k in SI[:6]: g = g @ eul(a.get({'pelvis': 'ust', **{v: u for u, v in ADK.items()}}.get(k, '-'), (0, 0, 0))); E[k] = g @ D[k]
        o = E['spine_03'] @ D['spine_03'].inverted(); Y = {k: o @ D[k] for k in SI if k.split('_')[0] in ('clavicle', 'upperarm', 'lowerarm', 'hand')}; kollar(E, a)
        for k in Y: q = E[k]; E[k] = Y[k].slerp(-q if Y[k].dot(q) < 0 else q, kw)
        p2 = p + Vector(dp); W2 = yer(E, p2); en = 0
        if en_: p2.x += en_ - max(W2['upperarm_l'].x + .066, W2['lowerarm_l'].x + .048); W2 = yer(E, p2)
        for s, x in zip('lr', kay): h, k_, f_ = W['thigh_' + s], W['calf_' + s], W['foot_' + s]; u = (f_ - h).normalized(); kt = (k_ - h) - u * (k_ - h).dot(u) + Vector((0, 0, .02)); en = max(en, bacak(E, W2, s, f_ + Vector((x, 0, 0)), kt))
        return E, p2, en
    for ad, kay, eg in (('omuzOL', 'kosO', 5), ('omuzHL', 'kosH', 3)):
        f, sn = klip(kay)
        def g(w, f=f, sn=sn, eg=eg, h=ad == 'omuzHL'):
            D, p = f(w % 1 * sn); s = 24 if h else 19
            return kosu(D, p, (.045, -.014, 0), {'ust': (1, 9, 0), 'bel': (eg, 5, -4), 'sirt': (2, 4, -5), 'boyun': (-3, -7, 5), 'bas': (-2, -6, 3), 'omL': (0, -8, -8), 'kolL': (-14 + s * .55 * C2(w, .02), 4, 0), 'dirL': (-78 - 8 * C2(w, .02), 0, -30), 'kolR': (-4 - s * C2(w, .02), 40, 0), 'dirR': (-58 + 12 * C2(w, .02), 0, 8)}, (-.05, -.08), 1, .3)
        yaz(ad, sn, g)
    # top saklama: rakip arkadadır (-z), gövde yarım döner, sol omuz ve kalça rakibe dayanır; top öndeki sağ ayaktadır (z .55)
    def sak(w, yu=0):
        c, d = C2(w), C2(w, .25); return {'ust': (9, 7 + 1.5 * c, 52 + 2 * d), 'bel': (15 + 1.5 * d, 2, -4), 'sirt': (9, 0, -6), 'boyun': (6, 0, -18), 'bas': (8, 0, -14), 'omL': (0, -4, 0), 'kolL': (4 + 3 * d, -66 - 3 * c, 0), 'dirL': (-34 - 4 * c, 0, 0), 'kolR': (-20 - 4 * c, 44 + 3 * d, 0), 'dirR': (-52 + 4 * d, 0, 0)}
    yaz('saklaL', 2.4, lambda w: durus(sak(w), (-.02 + .008 * C2(w, .25), .815 + .008 * C2(2 * w), -.05 + .022 * C2(w)), ayak(-.13, -.27, 66), ayak(.06, .35, 38, 4 + 4 * C2(w, .5))), 4)
    def basan(w, o, x, yaw, S=.6, du=.62, yk=.055):   # o: adımın orta yeri; basarken geriye S hızıyla akar, sonra öne taşınır
        w %= 1; y = S * du / 2
        if w < du: return ayak(x, o + y - S * w, yaw, 20 * ss((w / du - .72) / .28))
        u = (w - du) / (1 - du); v = 2 * y / (1 - du); sl = -S * (1 - du); H = (2 * u ** 3 - 3 * u * u + 1) * -y + (u ** 3 - 2 * u * u + u) * sl + (3 * u * u - 2 * u ** 3) * y + (u ** 3 - u * u) * sl; return ayak(x, o + H, yaw, 20 * (1 - ss(u / .6)), yk * math.sin(math.pi * u))
    yaz('saklaYL', 16 / 30, lambda w: durus(sak(w, 1), (-.02, .825 + .01 * C2(2 * w, .1), -.04 + .012 * C2(w)), basan(w, -.21, -.09, 50), basan(w + .5, .25, .07, 38)))
    # arkadan baskı: yüzü rakibe, hafif çömelik, sol ön kolu rakibin sırtında, sağ ayak araya girmeye hazır
    def bas_(w): c, d = C2(w), C2(w, .25); return {'ust': (8, -2 + 1.5 * c, 6), 'bel': (13 + 1.5 * d, 0, -4), 'sirt': (7, 0, -8), 'boyun': (-9, 0, 4), 'bas': (-3, 0, 2), 'omL': (0, 0, -6), 'kolL': (-34 + 2 * d, -20, 0), 'dirL': (-86 - 3 * d, 0, -16), 'kolR': (4 + 4 * c, 38 + 3 * d, 0), 'dirR': (-50 + 4 * c, 0, 0)}
    yaz('baskiL', 2.4, lambda w: durus(bas_(w), (.012 * C2(w), .845 + .01 * C2(2 * w), -.04 + .012 * C2(w, .25)), ayak(.17, -.16, 14), ayak(-.19, .16, -14, 5 + 5 * C2(w, .5))), 4)
    yaz('baskiYL', 16 / 30, lambda w: durus(bas_(w), (.012 * C2(w, .3), .85 + .01 * C2(2 * w, .1), -.04), basan(w, -.24, .2, 12), basan(w + .5, -.02, -.21, -10)))
    # omuz yiyen: soldan gelen yükle sağa savrulur, sağ ayağı geniş basar, sol ayağı toparlar, koşuya döner. Oyuncunun kendisi bu sürede .35 m sağa kayar: x(t) = -.35 * ss(t / .6)
    f, sn = klip('kosO'); TUR = 1.5; X_ = lambda w: -.35 * ss(w * sn / .6)
    def ara(w, *n):   # n: (tur, değer) noktaları arasında yumuşak geçiş
        for (a, x), (b_, y) in zip(n, n[1:]):
            if w <= b_: k = ss((w - a) / (b_ - a)); return x + (y - x) * k
        return n[-1][1]
    ZM = [f(i / 60 * sn) for i in range(60)]; BS = {}
    for s in 'lr': H = [yer(*z)['ball_' + s] for z in ZM]; al_ = min(h.y for h in H); BS[s] = [h.y < al_ + .03 for h in H]; print('BASMA', s, ''.join('#' if v else '.' for v in BS[s]))
    def basis(s, w, ek, fz=0):   # basan ayağın yana yeri yere sabit kalır, havadaki ayak bir sonraki basışa taşınır
        i = round(w * 60); t = lambda j: BS[s][round(j + fz * 60) % 60]; x = lambda j, m: X_(m / 60) + ek(m / 60)
        def orta(j): a = b_ = j; a = next(k for k in range(j, j - 90, -1) if not t(k)) + 1; b_ = next(k for k in range(j, j + 90) if not t(k)) - 1; return a, b_, (a + b_) / 2
        if t(i): a, b_, m = orta(i); return (x(i, m) if m > 0 else ek(0)) - X_(w)
        a = next(k for k in range(i, i - 90, -1) if t(k)); b_ = next(k for k in range(i, i + 90) if t(k)); q = [(x(0, m) if m > 0 else ek(0)) for m in (orta(a)[2], orta(b_)[2])]; return q[0] + (q[1] - q[0]) * ss((w * 60 - a) / (b_ - a)) - X_(w)
    def sav(u, fz=0):   # fz .5: yük gelirken sağ ayak yerdedir, önce sol ayak çaprazlar
        w = u * TUR; D, p = f((w + fz) % 1 * sn); k = ara(w, (0, 0), (.22, 1), (.7, .85), (1.35, 0)); y = ara(w, (0, 0), (.22, -13), (.5, -9), (.85, 4), (1.3, 0)); e = ara(w, (0, 0), (.5, 10), (.9, 6), (1.4, 0)); c = ara(w, (0, 0), (.25, 1), (.8, -.35), (1.3, 0))
        return kosu(D, p, (ara(w, (0, 0), (.3, -.07), (.8, .02), (1.3, 0)), ara(w, (0, 0), (.62, -.05), (1.1, -.01), (1.4, 0)), 0), {'ust': (e * .3, y * .5, -5 * c), 'bel': (e * .5, y * .5, -5 * c), 'sirt': (e * .3, y * .35, -6 * c), 'boyun': (-e * .5, -y * .5, 7 * c), 'bas': (-e * .2, -y * .3, 4 * c), 'kolL': (-26 + 14 * c, -52 - 10 * c, 0), 'dirL': (-48, 0, 0), 'kolR': (-14 - 20 * c, 62 + 8 * c, 0), 'dirR': (-38, 0, 0)}, (basis('l', w, lambda v: -.15 * (.4 < v < 1.1), fz), basis('r', w, lambda v: -.05 * (v > .9), fz)) if fz else (basis('l', w, lambda v: -.03 * (.6 < v < 1.4)), basis('r', w, lambda v: -.13 * (.3 < v < 1.1))), k)
    yaz('savrulL', TUR * sn, sav); yaz('savrulYL', TUR * sn, lambda u: sav(u, .5))
    J['buffers'][0]['byteLength'] = len(BIN); j = json.dumps(J, separators=(',', ':'), ensure_ascii=False).encode(); j += b' ' * (-len(j) % 4); BIN.extend(b'\0' * (-len(BIN) % 4)); open(cik, 'wb').write(struct.pack('<4sIIII', b'glTF', 2, 28 + len(j) + len(BIN), len(j), 0x4E4F534A) + j + struct.pack('<II', len(BIN), 0x004E4942) + BIN); print('GLB', os.path.getsize(cik))
if A[0] == 'ikili': ikili(A[1], A[2]); sys.exit()
RB, CIK, CMU, FG = A[:4]; ON = A[4] if len(A) > 4 else None
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.preferences.addon_enable(module='bl_ext.user_default.mpfb')
from bl_ext.user_default.mpfb.services.humanservice import HumanService
o = HumanService.create_human(mask_helpers=False, macro_detail_dict={'gender': 1, 'age': .48, 'muscle': .82, 'weight': .42, 'proportions': .8, 'height': .62, 'cupsize': .5, 'firmness': .5, 'race': {'asian': .1, 'caucasian': .8, 'african': .1}})
rig = HumanService.add_builtin_rig(o, 'game_engine')
bpy.context.view_layer.objects.active = o
if o.data.shape_keys:
    o.shape_key_add(name='son', from_mix=True); son = [v.co.copy() for v in o.data.shape_keys.key_blocks['son'].data]; o.shape_key_clear()
    for v, c in zip(o.data.vertices, son): v.co = c
for m in list(o.modifiers):
    if m.type == 'MASK': o.modifiers.remove(m)
me = o.data; G = {g.index: g.name for g in o.vertex_groups}; KEM = {b.name for b in rig.data.bones}
print('KEMIK', sorted(KEM))
P = {b.name: (rig.matrix_world @ b.head_local, rig.matrix_world @ b.tail_local) for b in rig.data.bones}
def grup(v): return {G[g.group]: g.weight for g in v.groups if g.weight > .001}
W = [grup(v) for v in me.vertices]; N = [v.normal.copy() for v in me.vertices]; C = [o.matrix_world @ v.co for v in me.vertices]
def bas(w):
    k = [(x, n) for n, x in w.items() if n in KEM]; return max(k)[1] if k else ''
def oran(n, p): a, b = P[n]; d = b - a; return (p - a).dot(d) / d.length_squared
def ana(n): return n.rsplit('_', 1)[0]
MAT = ['ten', 'forma', 'sort', 'corap', 'ayakkabi', 'sac', 'goz']; V, F, FM, VW = [], [], [], []; ix = {}
def nokta(i, mat, t):
    k = (i, mat)
    if k not in ix:
        ix[k] = len(V); V.append(C[i] + N[i] * t); w = {}
        for n, x in W[i].items():
            if n in KEM:
                y = n
                if any(q in n for q in ('thumb', 'index', 'middle', 'ring', 'pinky')): y = 'hand_' + n[-1]
                w[y] = w.get(y, 0) + x
        VW.append(w)
    return ix[k]
bel = P['pelvis'][0].z; AYAK = {'l': set(), 'r': set()}
for f in me.polygons:
    vs = list(f.vertices); gr = [W[i] for i in vs]; var = lambda n: all(n in w for w in gr); m = sum((C[i] for i in vs), Vector()) / len(vs); s = {}
    for w in gr:
        for n, x in w.items():
            if n in KEM: s[n] = s.get(n, 0) + x
    b = max(s, key=s.get) if s else ''; a = ana(b)
    def ekle(mat, t): F.append([nokta(i, mat, t) for i in vs]); FM.append(MAT.index(mat))
    if var('body'):
        ust = b in ('spine_01', 'spine_02', 'spine_03', 'pelvis') or a == 'clavicle' or a == 'breast'
        if a == 'upperarm' and oran(b, m) < .42 or a == 'thigh' and oran(b, m) < .5 or ust and m.z < P['neck_01'][0].z - .035: continue
        if a in ('foot', 'ball') or 'toe' in b: AYAK[b[-1]].update(vs)
        elif a == 'calf' and oran(b, m) > .16: ekle('corap', .006)
        elif b == 'head' or b == 'neck_01' and oran(b, m) > .62: continue
        else: ekle('ten', 0)
    elif var('helper-tights'):
        kol = a == 'upperarm' and oran(b, m) < .6
        if (b.startswith('spine') or a == 'clavicle' or a == 'breast' or b == 'neck_01' and m.z < P['neck_01'][0].z or b == 'pelvis' and m.z > bel - .1 or a == 'thigh' and m.z > bel - .1 or kol): ekle('forma', .012 if kol else .009 if a == 'clavicle' else .024 if m.z < bel + .06 else .013)
        if b == 'pelvis' or a == 'thigh' and oran(b, m) < .62: ekle('sort', .008 + (.022 * max(0, min(1, oran(b, m) / .6)) if a == 'thigh' else 0))
# ayakkabı: ayağın dış kabuğu (parmak araları kapanır)
import bmesh
for s in 'lr':
    bm = bmesh.new(); L = bm.verts.layers.int.new('i')
    for i in AYAK[s]:
        v = bm.verts.new(C[i] + N[i] * .01); v[L] = i
    h = bmesh.ops.convex_hull(bm, input=bm.verts); bm.normal_update()
    for f in bm.faces: F.append([nokta(v[L], 'ayakkabi', .01) for v in f.verts]); FM.append(MAT.index('ayakkabi'))
    bm.free()
# kumaş kenarları: açık kenar boyunca yumuşatma, tırtık kalmaz
for ad in ('forma', 'sort', 'corap'):
    k = MAT.index(ad); say = {}
    for f, m in zip(F, FM):
        if m == k:
            for a, b in zip(f, f[1:] + f[:1]): e = (min(a, b), max(a, b)); say[e] = say.get(e, 0) + 1
    kom = {}
    for (a, b), c in say.items():
        if c == 1: kom.setdefault(a, []).append(b); kom.setdefault(b, []).append(a)
    for _ in range(14):
        yeni = {i: V[i] * .4 + sum((V[j] for j in q), Vector()) / len(q) * .6 for i, q in kom.items()}
        for i, q in yeni.items(): V[i] = q
    if ad == 'sort' or ad == 'corap' or ad == 'forma':   # etek, paça ve çorap ağzı düz biter
        for yan in ((1, -1) if ad != 'forma' else (0,)):
            q = [i for i in kom if (yan == 0 or V[i].x * yan > 0) and (V[i].z < bel + .08 if ad == 'forma' else V[i].z < bel - .12 if ad == 'sort' else V[i].z > .25)]
            if q: o_ = sum(V[i].z for i in q) / len(q); [setattr(V[i], 'z', V[i].z * .15 + o_ * .85) for i in q]
n = bpy.data.meshes.new('futbolcu'); n.from_pydata(V, [], F); y = bpy.data.objects.new('futbolcu', n); bpy.context.collection.objects.link(y)
RENK = {'ten': (.52, .3, .2, 1), 'forma': (.75, .02, .05, 1), 'sort': (.9, .9, .9, 1), 'corap': (.75, .02, .05, 1), 'ayakkabi': (.02, .02, .025, 1), 'sac': (.03, .018, .012, 1), 'goz': (.16, .12, .1, 1)}
for q in MAT:
    k = bpy.data.materials.new(q); k.use_nodes = True; bs = [x for x in k.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'][0]; bs.inputs['Base Color'].default_value = RENK[q]; bs.inputs['Roughness'].default_value = .45 if q in ('ayakkabi', 'sac') else .75; n.materials.append(k)
for p, k in zip(n.polygons, FM): p.material_index = k; p.use_smooth = True
zt = P['neck_01'][0].z
for i, w in enumerate(VW):
    t = sum(w.values()) or 1
    for k, x in w.items(): (y.vertex_groups.get(k) or y.vertex_groups.new(name=k)).add([i], x / t, 'REPLACE')
bpy.data.objects.remove(o); bpy.context.view_layer.objects.active = y; y.select_set(True)
d = y.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, 4300 / sum(len(p.vertices) - 2 for p in n.polygons)); d.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d')
n = y.data; uv = n.uv_layers.new(name='UVMap')
for p in n.polygons:
    ar = p.normal.y > 0
    for li in p.loop_indices: v = n.vertices[n.loops[li].vertex_index].co; uv.data[li].uv = (p.material_index * 2 + max(.01, min(.99, (.75 - v.x * .8) if ar else (.25 + v.x * .8))), max(.01, min(.99, (v.z - bel + .1) / (zt - bel + .15))))
if not ON:
    n.materials.clear()
    for p in n.polygons: p.material_index = 0
ar = y.modifiers.new('iskelet', 'ARMATURE'); ar.object = rig; y.parent = rig
print('UCGEN', len(y.data.polygons), 'NOKTA', len(y.data.vertices), 'BOY', y.dimensions.z)
bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
for b in list(rig.data.edit_bones):
    if any(q in b.name for q in ('thumb', 'index', 'middle', 'ring', 'pinky')): rig.data.edit_bones.remove(b)
bpy.ops.object.mode_set(mode='OBJECT')
# ---- hareket aktarımı: kaynak kemiğin bağlama duruşundan dönüşü hedefe uygulanır
ES = {'pelvis': 'Pelvis', 'spine_01': 'Spine', 'spine_02': 'Spine1', 'spine_03': 'Spine2', 'neck_01': 'Neck', 'head': 'Head'}
for s, S in (('l', 'L'), ('r', 'R')): ES.update({f'clavicle_{s}': f'{S} Clavicle', f'upperarm_{s}': f'{S} UpperArm', f'lowerarm_{s}': f'{S} Forearm', f'hand_{s}': f'{S} Hand', f'thigh_{s}': f'{S} Thigh', f'calf_{s}': f'{S} Calf', f'foot_{s}': f'{S} Foot'})
def ice(p):
    b = set(bpy.data.objects); bpy.ops.import_scene.fbx(filepath=p); q = [x for x in bpy.data.objects if x not in b]; return q, [x for x in q if x.type == 'ARMATURE'][0]
Q, bag = ice(RB + '/Male_Adult_18/Export/Male_Adult_18.fbx'); bpy.context.view_layer.update()
BR = {t: (bag.matrix_world @ bag.data.bones['Bip01 ' + s].matrix_local).to_quaternion() for t, s in ES.items()}
bas_ = lambda s: bag.matrix_world @ bag.data.bones['Bip01 ' + s].head_local
KYN = {'upperarm': ('UpperArm', 'Forearm'), 'lowerarm': ('Forearm', 'Hand'), 'thigh': ('Thigh', 'Calf'), 'calf': ('Calf', 'Foot')}; boyK = bas_('Head').z; bacK = bas_('L Thigh').z
rw = rig.matrix_world; TR = {t: (rw @ rig.data.bones[t].matrix_local).to_quaternion() for t in ES}; HZ = {}
for t in ES:
    q = Quaternion()
    if ana(t) in KYN:
        S = t[-1].upper(); k = KYN[ana(t)]; d1 = bas_(f'{S} {k[1]}') - bas_(f'{S} {k[0]}'); b = rig.data.bones[t]; d0 = (rw @ b.tail_local) - (rw @ b.head_local); q = d0.rotation_difference(d1)
    HZ[t] = q @ TR[t]
print('YON kaynak ayak', (bag.matrix_world @ bag.data.bones['Bip01 L Toe0'].head_local - bas_('L Foot'))[:] if 'Bip01 L Toe0' in bag.data.bones else '', 'hedef', (P['foot_l'][1] - P['foot_l'][0])[:])
for x in Q: bpy.data.objects.remove(x)
# ---- kafalar: Rocketbox kafası baş kemiğine göre yerleştirilir, uv atlastaki karesine taşınır
KFY = {'07': (0, 0), '08': (1, 0), '20': (2, 0), '13': (0, 1), '03': (1, 1)}; KAFA = []
for a_, (tx, ty) in KFY.items():
    q, k = ice(f'{FG}/Male_Adult_{a_}/Export/Male_Adult_{a_}.fbx'); bpy.context.view_layer.update(); x = [x for x in q if x.type == 'MESH'][0]; hb = k.matrix_world @ k.data.bones['Bip01 Head'].head_local
    m = x.data.copy(); m.transform(x.matrix_world); MN = [q_.name for q_ in m.materials]; bm = bmesh.new(); bm.from_mesh(m); ul = bm.loops.layers.uv.active; sil = []
    for f in bm.faces:
        ad = MN[f.material_index]; uv_ = [l[ul].uv.copy() for l in f.loops]; o_ = sum(uv_, Vector((0, 0))) / len(uv_)
        if 'body' in ad or 'head' in ad and o_.x < .2 and o_.y < .42: sil.append(f); continue   # gövde ve ağız içi atılır
        for l in f.loops:
            u, v = l[ul].uv; l[ul].uv = ((tx + u) / 3, 1 - (ty + 1 - v) / 2) if 'head' in ad else ((2 + (.5 if a_ == '08' else 0) + u * .5) / 3, 1 - (1 + 1 - v) / 2)
    bmesh.ops.delete(bm, geom=sil, context='FACES'); tepe = max(v.co.z for f in bm.faces if 'head' in MN[f.material_index] for v in f.verts); oc = .222 / (tepe - hb.z); hd_ = P['head'][0]
    for v in bm.verts: v.co = hd_ + (v.co - hb) * oc
    bm.edges.ensure_lookup_table(); kn_ = {v for e in bm.edges if e.is_boundary for v in e.verts if v.co.z < P['neck_01'][0].z + .05}; or_ = sum((v.co for v in kn_), Vector()) / max(1, len(kn_))
    for v in kn_: v.co.z -= .055; v.co.x += (v.co.x - or_.x) * -.02; v.co.y += (v.co.y - or_.y) * -.02   # boyun yakanın içine girer
    bmesh.ops.triangulate(bm, faces=bm.faces); nm = bpy.data.meshes.new('kafa' + a_); bm.to_mesh(nm); bm.free(); nm.materials.clear(); y2 = bpy.data.objects.new('kafa' + a_, nm); bpy.context.collection.objects.link(y2)
    for x in q: bpy.data.objects.remove(x)
    n0 = len(nm.polygons); bpy.context.view_layer.objects.active = y2; mo = y2.modifiers.new('d', 'DECIMATE'); mo.ratio = min(1, 1500 / n0); bpy.ops.object.modifier_apply(modifier='d'); nm = y2.data; nz, hz_ = P['neck_01'][0].z, P['head'][0].z
    for p in nm.polygons: p.use_smooth = True
    for v in nm.vertices:
        t = max(0, min(1, (v.co.z - nz) / (hz_ + .015 - nz))); al_ = max(0, min(1, (nz + .02 - v.co.z) / .07)); w = {'head': t * t * (3 - 2 * t), 'spine_03': al_ * .8}; w['neck_01'] = max(0, 1 - sum(w.values()))
        for g_, x_ in w.items():
            if x_ > .001: (y2.vertex_groups.get(g_) or y2.vertex_groups.new(name=g_)).add([v.index], x_, 'REPLACE')
    print('KAFA', a_, 'üçgen', n0, len(nm.polygons), 'ölçek', round(oc, 3), 'alt z', round(min(v.co.z for v in nm.vertices), 3), 'boyun', round(nz, 3), 'baş', round(hz_, 3)); mo = y2.modifiers.new('iskelet', 'ARMATURE'); mo.object = rig; y2.parent = rig; KAFA.append(y2)
    if ON:
        mt = bpy.data.materials.new('kafa'); mt.use_nodes = True; bs = [x for x in mt.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'][0]; ti = mt.node_tree.nodes.new('ShaderNodeTexImage'); ti.image = bpy.data.images.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../oyun/uc/kafa.webp')); mt.node_tree.links.new(ti.outputs[0], bs.inputs['Base Color']); mt.node_tree.links.new(ti.outputs[1], bs.inputs['Alpha']); nm.materials.append(mt)
sira = [b.name for b in rig.data.bones if b.name in ES]; rig.rotation_mode = 'QUATERNION'; olc = (rw @ rig.data.bones['thigh_l'].head_local).z / bacK
FPS = 30; Q0 = rw.to_quaternion().inverted(); Z = Vector((0, 0, 1)); AC = {}; BZ = rig.data.bones['pelvis'].matrix_local.translation
def kur(D, z):   # D: kemik -> dünya dönüşü, z: kalça yüksekliği (m). Kemiklerin iskelet uzayındaki yerini verir
    W2 = {}
    for t in sira:
        b = rig.data.bones[t]; pr = b.parent
        while pr and pr.name not in W2: pr = pr.parent
        ust = W2[pr.name] @ pr.matrix_local.inverted() @ b.matrix_local if pr else b.matrix_local.copy(); m = (Q0 @ D[t]).to_matrix().to_4x4(); m.translation = ust.translation
        if t == 'pelvis': m.translation = Vector((BZ.x, BZ.y, 0)) + rw.inverted() @ Vector((0, 0, z)) - rw.inverted() @ Vector((0, 0, 0))
        W2[t] = m; W2[t + '*'] = ust
    return W2
def yaz(ad, kareler, adim=1, dongu=False):   # kareler: [(D, z)] saniyede 30
    rig.animation_data_create(); act = bpy.data.actions.new(ad); rig.animation_data.action = act; on = {}; n = len(kareler)
    for f in sorted({*range(0, n, adim), n - 1}):
        W2 = kur(*kareler[f])
        for t in sira:
            pb = rig.pose.bones[t]; pb.rotation_mode = 'QUATERNION'; lok = W2[t + '*'].inverted() @ W2[t]; q = lok.to_quaternion()
            if t in on and on[t].dot(q) < 0: q.negate()
            on[t] = q; pb.rotation_quaternion = q; pb.keyframe_insert('rotation_quaternion', frame=f)
            if t == 'pelvis': pb.location = lok.translation; pb.keyframe_insert('location', frame=f)
    tr = rig.animation_data.nla_tracks.new(); tr.name = ad; tr.strips.new(ad, 0, act); tr.mute = True; rig.animation_data.action = None; AC[ad] = act; print('HAREKET', ad, 'kare', n)
def cevrim(ad, K, hiz=0, **k):   # döngüyü sol ayağın en önde olduğu kareden başlatır: koşular birbirine karışırken adımlar tutar
    K = K[:-1]; on = []
    for D, z in K: W2 = kur(D, z); d = (rw @ W2['foot_l'].translation - rw @ W2['pelvis'].translation); on.append(-d.y)
    i = on.index(max(on)); K = K[i:] + K[:i]; K.append(K[0]); print('DONGU', ad, 'adım boyu m', round(hiz * (len(K) - 1) / FPS, 2)); yaz(ad, K, **k)
def oku(dosya, bas=None, son=None):   # Rocketbox
    q, k = ice(RB + '/animations/' + dosya); a = k.animation_data.action; f0, f1 = int(a.frame_range[0]), int(a.frame_range[1]); f0 = bas or f0; f1 = son or f1; yon = None; K = []; yol = []
    for f in range(f0, f1 + 1):
        bpy.context.scene.frame_set(f); ke = k.evaluated_get(bpy.context.evaluated_depsgraph_get()); Mt = {t: ke.matrix_world @ ke.pose.bones['Bip01 ' + s].matrix for t, s in ES.items()}
        if yon is None: d = Mt['thigh_l'].translation - Mt['thigh_r'].translation; yon = Quaternion(Z, -math.atan2(d.y, d.x))
        K.append(({t: yon @ Mt[t].to_quaternion() @ BR[t].inverted() @ HZ[t] for t in ES}, Mt['pelvis'].translation.z * olc)); yol.append(Mt['pelvis'].translation.copy())
    for x in q: bpy.data.objects.remove(x)
    return K, (yol[-1] - yol[0]).to_2d().length * olc * FPS / (f1 - f0)
CM = {'pelvis': 'hip', 'spine_01': 'abdomen', 'spine_02': 'chest', 'spine_03': 'chest', 'neck_01': 'neck', 'head': 'head'}
for s in 'lr': CM.update({f'clavicle_{s}': s + 'Collar', f'upperarm_{s}': s + 'Shldr', f'lowerarm_{s}': s + 'ForeArm', f'hand_{s}': s + 'Hand', f'thigh_{s}': s + 'Thigh', f'calf_{s}': s + 'Shin', f'foot_{s}': s + 'Foot'})
UC = {'upperarm': ('Shldr', 'ForeArm'), 'lowerarm': ('ForeArm', 'Hand'), 'thigh': ('Thigh', 'Shin'), 'calf': ('Shin', 'Foot')}
def oku_cmu(ad, f0, f1, vurus):   # yüz, vuruş karesinde ayağın gittiği yöne çevrilir
    b_ = set(bpy.data.objects); bpy.ops.import_scene.fbx(filepath=f'{CMU}/{ad}.fbx'); q = [x for x in bpy.data.objects if x not in b_]; k = [x for x in q if x.type == 'ARMATURE'][0]; mw = k.matrix_world; B = k.data.bones; BC = {t: (mw @ B[s].matrix_local).to_quaternion() for t, s in CM.items()}; H = {}
    for t in ES:
        r = Quaternion(); b = rig.data.bones[t]
        if ana(t) in UC: s = t[-1]; r = ((rw @ b.tail_local) - (rw @ b.head_local)).rotation_difference(mw @ B[s + UC[ana(t)][1]].head_local - mw @ B[s + UC[ana(t)][0]].head_local)
        H[t] = r @ TR[t]
    olc2 = (rw @ rig.data.bones['thigh_l'].head_local).z / ((mw @ B['lThigh'].head_local).z - (mw @ B['lFoot'].head_local).z + 8); sc = bpy.context.scene; ayak = {}
    def al(f): sc.frame_set(f); ke = k.evaluated_get(bpy.context.evaluated_depsgraph_get()); return {t: ke.matrix_world @ ke.pose.bones[s].matrix for t, s in CM.items()}
    d = al(vurus + 1)['foot_r'].translation - al(vurus - 1)['foot_r'].translation; yon = Quaternion(Z, -math.pi / 2 - math.atan2(d.y, d.x)); K = []; dip = 9e9
    for f in range(f0, f1 + 1): dip = min(dip, *[al(f)[a].translation.z for a in ('foot_l', 'foot_r')])
    for f in range(f0, f1 + 1): Mt = al(f); K.append(({t: yon @ Mt[t].to_quaternion() @ BC[t].inverted() @ H[t] for t in ES}, (Mt['pelvis'].translation.z - dip) * olc2 + .07))
    for x in q: bpy.data.objects.remove(x)
    return K
# ---- elle yazılan hareketler. Açılar derece: (öne eğilme, sola yatma, sola dönme); kol ve bacakta eksi = öne/yukarı kaldırma. 'ust' gövdeyi bütünüyle döndürür, 'z' yerden yükseklik
AYNA = lambda a: (a[0], -a[1], -a[2])
def eul(a): X, Y, Zz = [math.radians(v) for v in a]; return Quaternion((0, 0, 1), Zz) @ Quaternion((0, 1, 0), Y) @ Quaternion((1, 0, 0), X)
KISA = {'bel': 'spine_01', 'sirt': 'spine_03', 'boyun': 'neck_01', 'bas': 'head', 'kolL': 'upperarm_l', 'kolR': 'upperarm_r', 'dirL': 'lowerarm_l', 'dirR': 'lowerarm_r', 'butL': 'thigh_l', 'butR': 'thigh_r', 'dizL': 'calf_l', 'dizR': 'calf_r', 'ayL': 'foot_l', 'ayR': 'foot_r'}
UST = {'spine_01': 'pelvis', 'spine_02': 'spine_01', 'spine_03': 'spine_02', 'neck_01': 'spine_03', 'head': 'neck_01'}
for s in 'lr': UST.update({'clavicle_' + s: 'spine_03', 'upperarm_' + s: 'clavicle_' + s, 'lowerarm_' + s: 'upperarm_' + s, 'hand_' + s: 'lowerarm_' + s, 'thigh_' + s: 'pelvis', 'calf_' + s: 'thigh_' + s, 'foot_' + s: 'calf_' + s})
YARI = {'pelvis': .13, 'spine_03': .12, 'head': .1, 'clavicle_l': .08, 'clavicle_r': .08, 'hand_l': .03, 'hand_r': .03, 'foot_l': .075, 'foot_r': .075, 'calf_l': .06, 'calf_r': .06, 'lowerarm_l': .05, 'lowerarm_r': .05}
def poz(taban, a):
    G = {'pelvis': eul(a.get('ust', (0, 0, 0)))}; ek = {KISA[k]: eul(v) for k, v in a.items() if k in KISA}
    for t in sira:
        if t != 'pelvis': G[t] = G[UST[t]] @ ek.get(t, Quaternion())
    D = {t: G[t] @ taban[t] for t in sira}; W2 = kur(D, 1); dip = min((rw @ W2[t].translation).z - YARI.get(t, .3) for t in sira if t in YARI); return D, 1 - dip + a.get('z', 0)
def egim(X, Y):   # PCHIP: duruştan geçerken hız kesilmez, tepe noktasında ve bekleyen duruşta taşma olmaz
    h = [b - a for a, b in zip(X, X[1:])]; d = [(b - a) / q for a, b, q in zip(Y, Y[1:], h)]; m = [0.0] * len(X)
    for i in range(1, len(X) - 1):
        if d[i - 1] * d[i] > 0: a, b = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]; m[i] = (a + b) / (a / d[i - 1] + b / d[i])
    return m
def elle(ad, taban, anlar, adim=2):   # anlar: [(saniye, duruş)]
    K = []; n = round(anlar[-1][0] * FPS); X = [x[0] for x in anlar]; AN = sorted({k for x in anlar for k in x[1]}); V = {k: [[x[1].get(k, 0)] if k == 'z' else list(x[1].get(k, (0, 0, 0))) for x in anlar] for k in AN}; M = {k: [egim(X, [v[e] for v in V[k]]) for e in range(len(V[k][0]))] for k in AN}
    for f in range(n + 1):
        s = f / FPS; i = max(j for j, x in enumerate(anlar) if x[0] <= s + 1e-6); j = min(i + 1, len(anlar) - 1); h = X[j] - X[i]; w = 0 if i == j else (s - X[i]) / h; c = {}
        for k in AN:
            q = [(2 * w ** 3 - 3 * w * w + 1) * V[k][i][e] + (w ** 3 - 2 * w * w + w) * h * M[k][e][i] + (3 * w * w - 2 * w ** 3) * V[k][j][e] + (w ** 3 - w * w) * h * M[k][e][j] for e in range(len(V[k][0]))]; c[k] = q[0] if k == 'z' else tuple(q)
        K.append(poz(taban, c))
    yaz(ad, K, adim)
    if ad in TEMAS:
        W2 = kur(*K[round(TEMAS[ad] * FPS)]); q = sum(((rw @ W2['hand_' + s]) @ Vector((0, .09, 0)) for s in 'lr'), Vector()) / 2; print('TEMAS', ad, 'yan', round(q.x, 2), 'ön', round(-q.y, 2), 'yükseklik', round(q.z, 2))
TEMAS = {'dalAL': .36, 'dalOL': .38, 'dalYL': .4, 'uzanL': .28, 'tutA': .3, 'tutG': .25, 'tutY': .34, 'topElde': 0}
KS, h1 = oku('m_run_slow_01.fbx'); KO, h2 = oku('m_run_neutral_01.fbx'); KH, h3 = oku('m_run_fast_01.fbx'); YU, h0 = oku('m_walk_neutral_01.fbx'); DU, _ = oku('m_idle_breathe_01.fbx', 1, 90)
cevrim('yuru', YU, h0, adim=2); cevrim('kosY', KS, h1); cevrim('kosO', KO, h2); cevrim('kosH', KH, h3)
i = max(range(20, 90), key=lambda i: sum(DU[0][0][t].dot(DU[i][0][t]) ** 2 for t in sira)); T0 = DU[0][0]
DU = DU + [({t: DU[-1][0][t].slerp(DU[0][0][t], j / 12) if DU[-1][0][t].dot(DU[0][0][t]) > 0 else (-DU[-1][0][t]).slerp(DU[0][0][t], j / 12) for t in ES}, DU[-1][1] + (DU[0][1] - DU[-1][1]) * j / 12) for j in range(1, 13)]
yaz('dur', DU, 4)
def kollu(K, a):   # koşarak kollarını açan golcü
    C_ = []
    for D, z in K:
        D = dict(D)
        for s, y_ in (('l', 1), ('r', -1)): g = eul((-15, -a * y_, 0)); D['upperarm_' + s] = g @ T0['upperarm_' + s]; D['lowerarm_' + s] = g @ T0['lowerarm_' + s]; D['hand_' + s] = g @ T0['hand_' + s]
        C_.append((D, z))
    return C_
cevrim('sevK', kollu(KO, 105), h2)
def surus(K, eg, ac, dir_):   # top sürme: gövde topun üstüne eğilir, kollar denge için açılır, baş kalkık kalır
    C_ = []; US = [t for t in ES if t.startswith(('spine', 'neck', 'clavicle', 'upperarm', 'lowerarm', 'hand')) or t == 'head']
    for D, z in K:
        D = dict(D)
        for t in US: D[t] = eul((eg * (.5 if t == 'spine_01' else -.35 if t in ('neck_01', 'head') else 1), 0, 0)) @ D[t]
        for s, y_ in (('l', 1), ('r', -1)):
            g = eul((0, -ac * y_, 0))
            for t in ('upperarm_', 'lowerarm_', 'hand_'): D[t + s] = g @ D[t + s]
            for t in ('lowerarm_', 'hand_'): D[t + s] = eul((dir_, 0, 0)) @ D[t + s]
        C_.append((D, z - .02))
    return C_
cevrim('surY', surus(KS, 9, 24, 12), h1); cevrim('surO', surus(KO, 11, 28, 14), h2); cevrim('surH', surus(KH, 8, 20, 8), h3)
yaz('vur', oku_cmu('11_01', 91, 127, 103)); yaz('pas', oku_cmu('10_05', 67, 97, 77))   # vuruş 12. ve 10. karede
HAZIR = {'bel': (18, 0, 0), 'sirt': (12, 0, 0), 'boyun': (-16, 0, 0), 'butL': (-42, -14, 0), 'butR': (-42, 14, 0), 'dizL': (62, 0, 0), 'dizR': (62, 0, 0), 'ayL': (-20, 0, 0), 'ayR': (-20, 0, 0), 'kolL': (-22, -30, 0), 'kolR': (-22, 30, 0), 'dirL': (-48, 0, 0), 'dirR': (-48, 0, 0)}
H2 = {**HAZIR, 'butL': (-48, -14, 0), 'butR': (-48, 14, 0), 'dizL': (72, 0, 0), 'dizR': (72, 0, 0), 'ayL': (-24, 0, 0), 'ayR': (-24, 0, 0)}
KS_ = lambda e, d, k: {**HAZIR, 'ust': (0, e, 0), 'butL': (-40 - d, -14 - e, 0), 'butR': (-40 - d, 14 - e, 0), 'dizL': (60 + d * 1.6 + e * 2, 0, 0), 'dizR': (60 + d * 1.6 - e * 2, 0, 0), 'ayL': (-20 - d * .6 - e * 2, 0, 0), 'ayR': (-20 - d * .6 + e * 2, 0, 0), 'kolL': (-22 - k, -30 + k * .5, 0), 'kolR': (-26 - k * .6, 28, 0), 'dirL': (-48 - k, 0, 0), 'dirR': (-52 + k, 0, 0)}
elle('kaleci', T0, [(0, KS_(0, 0, 0)), (.7, KS_(3, 3, 5)), (1.5, KS_(1, -4, -3)), (2.3, KS_(-3.5, 2, 4)), (3.1, KS_(-1, 5, 8)), (4, KS_(0, 0, 0))], 6); BOS = {}
def yan_(a, b, z): return {**HAZIR, 'butL': (-36, a, 0), 'butR': (-36, b, 0), 'dizL': (56, 0, 0), 'dizR': (56, 0, 0), 'kolL': (-24, -34, 0), 'kolR': (-24, 34, 0), 'z': z}
elle('yan', T0, [(0, yan_(-24, 24, 0)), (.14, yan_(-14, 14, .03)), (.26, yan_(-3, 3, 0)), (.4, yan_(-15, 15, .04)), (.52, yan_(-24, 24, 0))], 1)
# sahadaki oyuncunun topsuz duruşu: dizler kırık, ağırlık bir ayaktan ötekine geçer, kollar yarı açık
BK = lambda e, d, k, b=0: {'ust': (0, e, b), 'bel': (13 + d * .3, 0, 0), 'sirt': (7, 0, -b * .5), 'boyun': (-13, 0, -b * .5), 'butL': (-24 - d - e * 1.2, -11 - e, 0), 'butR': (-24 - d + e * 1.2, 11 - e, 0), 'dizL': (38 + d * 1.7 + e * 2, 0, 0), 'dizR': (38 + d * 1.7 - e * 2, 0, 0), 'ayL': (-14 - d * .7 - e * .8, 0, 0), 'ayR': (-14 - d * .7 + e * .8, 0, 0), 'kolL': (-6 - k, -24 + k * .4, 0), 'kolR': (-10 + k, 24 + k * .3, 0), 'dirL': (-44 - k, 0, 6), 'dirR': (-40 + k, 0, -6)}
elle('bekle', T0, [(0, BK(0, 0, 0)), (.45, BK(4, 4, 5, 4)), (.95, BK(2, -2, -3, 2)), (1.4, BK(-4, 5, 4, -5)), (1.95, BK(-5, 0, 7, -3)), (2.4, BK(1, 6, -4, 3)), (3, BK(0, 0, 0))], 4)
YS = lambda a, b, d, z: {**BK(0, 0, 3), 'butL': (-22 - d, a, 0), 'butR': (-22 - d, b, 0), 'dizL': (36 + d * 1.6, 0, 0), 'dizR': (36 + d * 1.6, 0, 0), 'z': z}
elle('yanS', T0, [(0, YS(-22, 22, 4, 0)), (.13, YS(-12, 13, 0, .03)), (.25, YS(-2, 3, 5, 0)), (.38, YS(-14, 14, 0, .04)), (.5, YS(-22, 22, 4, 0))], 1)
BL = lambda e, b: {'ust': (0, e, 0), 'bel': (3 + b, 0, 0), 'boyun': (-2 - b, 0, e * 4), 'butL': (-3, -7 - e, 0), 'butR': (3, 7 - e, 0), 'dizL': (5 + e, 0, 0), 'dizR': (6 - e, 0, 0), 'kolL': (22, -38, 0), 'kolR': (22, 38, 0), 'dirL': (-30, 78, 20), 'dirR': (-30, -78, -20)}
elle('belde', T0, [(0, BL(0, 0)), (1.1, BL(2.5, 3)), (2.3, BL(1, 0)), (3.4, BL(-2.5, 3)), (4.6, BL(0, 0))], 6)
elle('kafa', T0, [(0, {'bel': (12, 0, 0), 'butL': (-35, 0, 0), 'butR': (-35, 0, 0), 'dizL': (60, 0, 0), 'dizR': (60, 0, 0), 'ayL': (-25, 0, 0), 'ayR': (-25, 0, 0), 'kolL': (35, -10, 0), 'kolR': (35, 10, 0), 'dirL': (-40, 0, 0), 'dirR': (-40, 0, 0)}),
    (.2, {'ust': (-6, 0, 0), 'bel': (-14, 0, 0), 'sirt': (-16, 0, 0), 'boyun': (-18, 0, 0), 'butL': (22, 0, 0), 'butR': (-10, 0, 0), 'dizL': (55, 0, 0), 'dizR': (45, 0, 0), 'ayL': (35, 0, 0), 'ayR': (35, 0, 0), 'kolL': (-55, -45, 0), 'kolR': (-55, 45, 0), 'dirL': (-55, 0, 0), 'dirR': (-55, 0, 0), 'z': .5}),
    (.32, {'ust': (6, 0, 0), 'bel': (20, 0, 0), 'sirt': (16, 0, 0), 'boyun': (22, 0, 0), 'butL': (-18, 0, 0), 'butR': (-26, 0, 0), 'dizL': (40, 0, 0), 'dizR': (35, 0, 0), 'ayL': (35, 0, 0), 'ayR': (35, 0, 0), 'kolL': (25, -45, 0), 'kolR': (25, 45, 0), 'dirL': (-70, 0, 0), 'dirR': (-70, 0, 0), 'z': .55}),
    (.58, {'bel': (22, 0, 0), 'sirt': (8, 0, 0), 'butL': (-48, 0, 0), 'butR': (-48, 0, 0), 'dizL': (72, 0, 0), 'dizR': (72, 0, 0), 'ayL': (-24, 0, 0), 'ayR': (-24, 0, 0), 'kolL': (-10, -35, 0), 'kolR': (-10, 35, 0), 'dirL': (-40, 0, 0), 'dirR': (-40, 0, 0)}), (.85, BOS)])
YER_ = {'ust': (88, 0, 0), 'bel': (-8, 0, 0), 'boyun': (-35, 0, 0), 'kolL': (-120, -30, 0), 'kolR': (-120, 30, 0), 'dirL': (-60, 0, 0), 'dirR': (-60, 0, 0), 'dizL': (15, 0, 0), 'dizR': (30, 0, 0), 'ayL': (50, 0, 0), 'ayR': (50, 0, 0)}
DIZ_ = {'ust': (20, 0, 0), 'bel': (15, 0, 0), 'butL': (-95, 0, 0), 'dizL': (95, 0, 0), 'ayL': (-15, 0, 0), 'butR': (-10, 0, 0), 'dizR': (100, 0, 0), 'ayR': (30, 0, 0), 'kolL': (-30, 0, 0), 'kolR': (-40, 0, 0)}
elle('ucankafa', T0, [(0, {'ust': (20, 0, 0), 'butL': (-50, 0, 0), 'dizL': (60, 0, 0), 'butR': (15, 0, 0), 'dizR': (20, 0, 0), 'kolL': (-30, 0, 0), 'kolR': (-30, 0, 0)}),
    (.24, {'ust': (76, 0, 0), 'bel': (-14, 0, 0), 'boyun': (-32, 0, 0), 'kolL': (-60, -65, 0), 'kolR': (-60, 65, 0), 'dirL': (-30, 0, 0), 'dirR': (-30, 0, 0), 'butL': (12, 0, 0), 'butR': (20, 0, 0), 'dizL': (25, 0, 0), 'dizR': (45, 0, 0), 'ayL': (45, 0, 0), 'ayR': (45, 0, 0), 'z': .62}), (.5, YER_), (1.05, YER_), (1.35, DIZ_), (1.6, BOS)])
elle('vole', T0, [(0, {'butR': (25, 10, 0), 'dizR': (55, 0, 0), 'kolL': (-40, -45, 0), 'kolR': (20, 45, 0)}),
    (.18, {'ust': (-6, 24, 20), 'butR': (30, 40, 0), 'dizR': (105, 0, 0), 'ayR': (35, 0, 0), 'butL': (-12, 0, 0), 'dizL': (22, 0, 0), 'ayL': (-10, 0, 0), 'kolL': (-50, -70, 0), 'kolR': (15, 70, 0), 'dirL': (-30, 0, 0), 'dirR': (-30, 0, 0)}),
    (.31, {'ust': (-8, 40, -10), 'sirt': (12, 0, 0), 'butR': (-62, 38, 0), 'dizR': (12, 0, 0), 'ayR': (40, 0, 0), 'butL': (-10, 10, 0), 'dizL': (20, 0, 0), 'kolL': (10, -80, 0), 'kolR': (-30, 80, 0), 'z': .06}),
    (.52, {'ust': (0, 24, -50), 'sirt': (16, 0, 0), 'butR': (-85, 10, 0), 'dizR': (40, 0, 0), 'ayR': (30, 0, 0), 'dizL': (25, 0, 0), 'butL': (-14, 0, 0), 'kolL': (25, -60, 0), 'kolR': (-55, 40, 0)}), (.8, {'ust': (0, 0, -30), 'butR': (-15, 0, 0), 'dizR': (15, 0, 0)}), (1.1, BOS)])
SIRT = {'ust': (-84, 0, 0), 'bel': (10, 0, 0), 'boyun': (25, 0, 0), 'kolL': (40, -50, 0), 'kolR': (40, 50, 0), 'butL': (-50, 0, 0), 'dizL': (85, 0, 0), 'butR': (-30, 0, 0), 'dizR': (50, 0, 0)}
elle('rovesata', T0, [(0, {'ust': (-15, 0, 0), 'butL': (-50, 0, 0), 'dizL': (70, 0, 0), 'kolL': (-70, -40, 0), 'kolR': (-70, 40, 0)}),
    (.24, {'ust': (-62, 0, 0), 'boyun': (15, 0, 0), 'butL': (-95, 0, 0), 'dizL': (70, 0, 0), 'butR': (0, 0, 0), 'dizR': (60, 0, 0), 'ayR': (30, 0, 0), 'kolL': (20, -75, 0), 'kolR': (20, 75, 0), 'z': .55}),
    (.42, {'ust': (-98, 0, 0), 'boyun': (22, 0, 0), 'butL': (-35, 0, 0), 'dizL': (75, 0, 0), 'butR': (-92, 0, 0), 'dizR': (6, 0, 0), 'ayR': (35, 0, 0), 'kolL': (35, -80, 0), 'kolR': (35, 80, 0), 'z': .85}),
    (.62, {'ust': (-96, 0, 0), 'boyun': (28, 0, 0), 'butL': (-60, 0, 0), 'dizL': (70, 0, 0), 'butR': (-70, 0, 0), 'dizR': (40, 0, 0), 'kolL': (55, -45, 0), 'kolR': (55, 45, 0), 'z': .25}), (.78, SIRT), (1.15, SIRT), (1.45, {'ust': (-20, 0, 0), 'bel': (35, 0, 0), 'butL': (-105, 0, 0), 'dizL': (125, 0, 0), 'butR': (-95, 0, 0), 'dizR': (120, 0, 0), 'kolL': (30, -10, 0), 'kolR': (30, 10, 0)}), (1.75, BOS)])
def dalis(y, tur):   # y = 1: kendi soluna. tur: A alçak, O orta, Y yüksek. İtiş, uzanma, yere iniş, topa sarılma, diz üstü, ayağa kalkış
    L, R = ('L', 'R') if y > 0 else ('R', 'L'); v = lambda a, b=0, c=0: (a, b * y, c * y); T, z, eg, us = {'A': (.36, 0, 84, -158), 'O': (.38, .4, 80, -166), 'Y': (.4, .82, 62, -174)}[tur]; IN = T + {'A': .16, 'O': .24, 'Y': .32}[tur]
    AY = {'ay' + L: v(34), 'ay' + R: v(38)}; UC = {'ust': v(6, eg), 'bel': v(-4, 8), 'sirt': v(-6, 6), 'boyun': v(-8, -14), 'kol' + L: v(us, 4), 'kol' + R: v(us + 6, 12), 'dir' + L: v(-6), 'dir' + R: v(-14), 'but' + L: v(-16), 'diz' + L: v(48), 'but' + R: v(6, 16), 'diz' + R: v(22), **AY, 'z': z}
    SR = {'ust': v(22, 88), 'bel': v(20, 4), 'sirt': v(16), 'boyun': v(8, -10), 'kol' + L: v(-78, 8), 'kol' + R: v(-66, 6), 'dir' + L: v(-88), 'dir' + R: v(-96), 'but' + L: v(-62), 'diz' + L: v(88), 'but' + R: v(-44, 8), 'diz' + R: v(74), **AY}
    DU_ = {'ust': v(30, 34), 'bel': v(20, 0), 'boyun': v(-18), 'kol' + L: v(-62, -14), 'dir' + L: v(-20), 'kol' + R: v(-40, 6), 'dir' + R: v(-80), 'but' + L: v(-70), 'diz' + L: v(118), 'ay' + L: v(30), 'but' + R: v(-88, 10), 'diz' + R: v(96), 'ay' + R: v(-14)}
    return [(0, {**H2, 'ust': v(4, 4)}), (.11, {**H2, 'ust': v(8, 17), 'but' + L: v(-50, -26), 'diz' + L: v(84), 'but' + R: v(-44, 20), 'diz' + R: v(74), 'kol' + L: v(-40, -30), 'kol' + R: v(-34, 24), 'dir' + L: v(-60), 'dir' + R: v(-64)}),
        (.24, {**H2, 'ust': v(8, eg * .58), 'bel': v(4, 8), 'sirt': v(2, 6), 'boyun': v(-10, -10), 'but' + L: v(-46, -4), 'diz' + L: v(84), 'but' + R: v(2, 26), 'diz' + R: v(14), 'ay' + R: v(24), 'kol' + L: v(-112, -8), 'kol' + R: v(-100, 14), 'dir' + L: v(-26), 'dir' + R: v(-34), 'z': z * .35}),
        (T, UC), (IN, {**UC, 'ust': v(12, 88), 'kol' + L: v(us + 24, 4), 'kol' + R: v(us + 26, 10), 'dir' + L: v(-32), 'dir' + R: v(-38), 'but' + R: v(-10, 14), 'diz' + R: v(40), 'z': .02}), (IN + .22, SR), (IN + .62, {**SR, 'ust': v(26, 82), 'boyun': v(-6, -12)}), (IN + 1.0, DU_), (IN + 1.32, DIZ_), (IN + 1.75, {**HAZIR, 'bel': (10, 0, 0)}), (IN + 1.95, BOS)]
for t_ in 'AOY': elle('dal' + t_ + 'L', T0, dalis(1, t_)); elle('dal' + t_ + 'R', T0, dalis(-1, t_))
def uzan(y):   # yana adım atıp iki elle uzanma
    L, R = ('L', 'R') if y > 0 else ('R', 'L'); v = lambda a, b=0, c=0: (a, b * y, c * y); A = {'ust': v(4, 26, 12), 'bel': v(4, 10, 26), 'sirt': v(2, 6, 26), 'boyun': v(-10, -10, -20), 'but' + L: v(-44, -26), 'diz' + L: v(58), 'ay' + L: v(-14), 'but' + R: v(4, 22), 'diz' + R: v(12), 'ay' + R: v(22), 'kol' + L: v(-92, -34), 'kol' + R: v(-96, -26), 'dir' + L: v(-10), 'dir' + R: v(-16)}
    return [(0, H2), (.12, {**H2, 'ust': v(4, 12), 'but' + L: v(-52, -24), 'kol' + L: v(-54, -30), 'kol' + R: v(-54, 0), 'dir' + L: v(-40), 'dir' + R: v(-44)}), (.28, A), (.42, {**A, 'ust': v(6, 30)}), (.8, {**HAZIR, 'ust': v(6, 8)}), (1.15, HAZIR)]
elle('uzanL', T0, uzan(1)); elle('uzanR', T0, uzan(-1))
SAR = {'bel': (12, 0, 0), 'sirt': (8, 0, 0), 'boyun': (-6, 0, 0), 'kolL': (-22, 2, 0), 'kolR': (-18, -2, 0), 'dirL': (-84, 0, -22), 'dirR': (-88, 0, 22)}   # top göğüste
elle('tutG', T0, [(0, HAZIR), (.14, {**HAZIR, 'kolL': (-62, -8, 0), 'kolR': (-62, 8, 0), 'dirL': (-46, 0, 0), 'dirR': (-46, 0, 0)}), (.25, {**HAZIR, 'kolL': (-74, 4, 0), 'kolR': (-74, -4, 0), 'dirL': (-22, 0, 0), 'dirR': (-22, 0, 0)}), (.48, {**HAZIR, **SAR, 'bel': (26, 0, 0)}), (.9, {**SAR, 'butL': (-14, -6, 0), 'butR': (-14, 6, 0), 'dizL': (22, 0, 0), 'dizR': (22, 0, 0), 'ayL': (-8, 0, 0), 'ayR': (-8, 0, 0)}), (1.3, SAR)])
CO = {'bel': (38, 0, 0), 'sirt': (22, 0, 0), 'boyun': (-28, 0, 0), 'butL': (-98, -10, 0), 'dizL': (112, 0, 0), 'ayL': (-14, 0, 0), 'butR': (-34, 26, 0), 'dizR': (118, 0, 0), 'ayR': (34, 0, 0), 'kolL': (-62, 2, 0), 'kolR': (-62, -2, 0), 'dirL': (-8, 0, 0), 'dirR': (-8, 0, 0)}
elle('tutA', T0, [(0, HAZIR), (.15, {**H2, 'bel': (30, 0, 0), 'kolL': (-46, -10, 0), 'kolR': (-46, 10, 0), 'dirL': (-20, 0, 0), 'dirR': (-20, 0, 0)}), (.3, CO), (.55, {**CO, 'bel': (44, 0, 0), 'dirL': (-84, 0, -20), 'dirR': (-86, 0, 20)}), (.95, {**CO, 'bel': (26, 0, 0), 'sirt': (12, 0, 0), 'dirL': (-88, 0, -24), 'dirR': (-90, 0, 24), 'kolL': (-40, 4, 0), 'kolR': (-38, -4, 0)}), (1.4, {**SAR, 'butL': (-30, -4, 0), 'dizL': (44, 0, 0), 'ayL': (-14, 0, 0), 'butR': (-10, 4, 0), 'dizR': (30, 0, 0)}), (1.7, SAR)])
elle('tutY', T0, [(0, H2), (.12, {**H2, 'kolL': (10, -20, 0), 'kolR': (10, 20, 0)}), (.24, {'bel': (-6, 0, 0), 'boyun': (-22, 0, 0), 'butL': (-10, 0, 0), 'butR': (-48, 0, 0), 'dizL': (16, 0, 0), 'dizR': (82, 0, 0), 'ayL': (32, 0, 0), 'ayR': (30, 0, 0), 'kolL': (-140, 0, 0), 'kolR': (-140, 0, 0), 'dirL': (-24, 0, 0), 'dirR': (-24, 0, 0), 'z': .3}), (.34, {'bel': (-8, 0, 0), 'boyun': (-26, 0, 0), 'butL': (6, 0, 0), 'butR': (-62, 0, 0), 'dizL': (22, 0, 0), 'dizR': (92, 0, 0), 'ayL': (36, 0, 0), 'ayR': (30, 0, 0), 'kolL': (-168, 4, 0), 'kolR': (-168, -4, 0), 'dirL': (-10, 0, 0), 'dirR': (-10, 0, 0), 'z': .46}),
    (.6, {**H2, 'kolL': (-96, 0, 0), 'kolR': (-96, 0, 0), 'dirL': (-60, 0, -12), 'dirR': (-60, 0, 12)}), (.95, {**SAR, 'butL': (-22, -5, 0), 'butR': (-22, 5, 0), 'dizL': (34, 0, 0), 'dizR': (34, 0, 0), 'ayL': (-12, 0, 0), 'ayR': (-12, 0, 0)}), (1.35, SAR)])
elle('topElde', T0, [(0, SAR), (1.1, {**SAR, 'bel': (9, 2, 0), 'boyun': (-8, 0, 14)}), (2.2, {**SAR, 'bel': (11, -2, 0), 'boyun': (-6, 0, -12)}), (3.2, SAR)], 6)
elle('elat', T0, [(0, SAR), (.16, {'ust': (0, 0, -26), 'bel': (-6, 0, -12), 'boyun': (0, 0, 24), 'kolR': (-20, 88, 0), 'dirR': (-46, 0, 0), 'kolL': (-66, -20, 0), 'dirL': (-20, 0, 0), 'butL': (-26, 0, 0), 'dizL': (22, 0, 0), 'butR': (12, 0, 0), 'dizR': (20, 0, 0)}), (.3, {'ust': (8, 0, 10), 'bel': (8, 0, 8), 'boyun': (-4, 0, -10), 'kolR': (-128, 26, 0), 'dirR': (-16, 0, 0), 'kolL': (-26, -30, 0), 'dirL': (-50, 0, 0), 'butL': (-32, 0, 0), 'dizL': (30, 0, 0), 'butR': (20, 0, 0), 'dizR': (26, 0, 0), 'ayR': (20, 0, 0)}), (.5, {'ust': (14, 0, 26), 'bel': (16, 0, 10), 'kolR': (-52, -6, 0), 'dirR': (-14, 0, 0), 'kolL': (10, -24, 0), 'dirL': (-40, 0, 0), 'butL': (-30, 0, 0), 'dizL': (34, 0, 0), 'butR': (6, 0, 0), 'dizR': (36, 0, 0)}), (.95, BOS)])
CK = {'bel': (16, 0, 0), 'butL': (-38, 0, 0), 'butR': (-38, 0, 0), 'dizL': (62, 0, 0), 'dizR': (62, 0, 0), 'ayL': (-24, 0, 0), 'ayR': (-24, 0, 0)}; HV = {'bel': (-10, 0, 0), 'boyun': (-14, 0, 0), 'butL': (14, 0, 0), 'butR': (-22, 0, 0), 'dizL': (50, 0, 0), 'dizR': (52, 0, 0), 'ayL': (30, 0, 0), 'ayR': (30, 0, 0), 'z': .38}
IKI = lambda a, b: {'kolL': (a, -24, 0), 'kolR': (a, 24, 0), 'dirL': (b, 0, 0), 'dirR': (b, 0, 0)}; YUM = lambda a, b: {'kolL': (10, -22, 0), 'dirL': (-85, 0, 0), 'kolR': (a, 14, 0), 'dirR': (b, 0, 0)}
elle('sevin1', T0, [(0, {**CK, **YUM(-20, -90)}), (.25, {**HV, **YUM(-165, -25)}), (.52, {**CK, **YUM(-70, -110)}), (.78, {**HV, **YUM(-168, -20)}), (1.05, {**CK, **YUM(-60, -110)}), (1.35, {'bel': (-8, 0, 0), 'boyun': (-12, 0, 0), **IKI(-150, -12)}), (1.9, {'bel': (-10, 0, 0), 'boyun': (-16, 0, 0), **IKI(-158, -18)}), (2.4, {'bel': (6, 0, 0), **YUM(-80, -115)}), (2.65, {'bel': (14, 0, 0), **YUM(-40, -100)}), (2.9, {'bel': (4, 0, 0), **YUM(-85, -115)}), (3.4, BOS)])
elle('sevin2', T0, [(0, {**CK, **IKI(-60, -60)}), (.26, {**HV, **IKI(-160, -15)}), (.54, {**CK, **IKI(-120, -30)}), (.8, {**HV, **IKI(-165, -10)}), (1.08, {**CK, **IKI(-120, -30)}), (1.34, {**HV, **IKI(-160, -15)}), (1.65, {'bel': (4, 0, 0), **IKI(-140, -25)}), (1.95, {'bel': (10, 0, 0), 'kolL': (-75, -20, 20), 'kolR': (-75, 20, -20), 'dirL': (-40, 0, 25), 'dirR': (-40, 0, -25)}), (2.15, {'bel': (8, 0, 0), 'kolL': (-75, -45, 0), 'kolR': (-75, 45, 0), 'dirL': (-40, 0, 0), 'dirR': (-40, 0, 0)}), (2.35, {'bel': (10, 0, 0), 'kolL': (-75, -20, 20), 'kolR': (-75, 20, -20), 'dirL': (-40, 0, 25), 'dirR': (-40, 0, -25)}), (2.55, {'bel': (8, 0, 0), 'kolL': (-75, -45, 0), 'kolR': (-75, 45, 0), 'dirL': (-40, 0, 0), 'dirR': (-40, 0, 0)}), (3, BOS)])
KA = {'ust': (-58, -14, 0), 'bel': (26, 0, 0), 'boyun': (20, 0, 0), 'butR': (-22, 0, 0), 'dizR': (6, 0, 0), 'ayR': (-10, 0, 0), 'butL': (-62, -20, 0), 'dizL': (115, 0, 0), 'kolL': (55, -40, 0), 'dirL': (-10, 0, 0), 'kolR': (-10, 60, 0)}
elle('kayma', T0, [(0, {'bel': (15, 0, 0), 'butR': (-30, 0, 0), 'dizR': (40, 0, 0)}), (.2, KA), (.72, KA), (.95, {'ust': (0, 0, 0), 'bel': (20, 0, 0), 'butL': (-60, 0, 0), 'dizL': (125, 0, 0), 'butR': (-95, 0, 0), 'dizR': (90, 0, 0)}), (1.25, BOS)])
YT = {'ust': (80, 25, 0), 'bel': (15, 0, 0), 'boyun': (-10, 0, 0), 'butL': (-70, 0, 0), 'dizL': (95, 0, 0), 'butR': (-45, 0, 0), 'dizR': (80, 0, 0), 'kolL': (-60, 0, 0), 'dirL': (-50, 0, 0), 'kolR': (-70, 0, 0), 'dirR': (-40, 0, 0)}
elle('yat', T0, [(0, {'ust': (15, 0, 0), 'butL': (-30, 0, 0), 'dizL': (70, 0, 0)}), (.3, {'ust': (68, 0, 0), 'boyun': (-25, 0, 0), 'kolL': (-95, -15, 0), 'kolR': (-95, 15, 0), 'dirL': (-30, 0, 0), 'dirR': (-30, 0, 0), 'dizL': (50, 0, 0), 'dizR': (30, 0, 0)}), (.6, YT), (1.25, {**YT, 'butL': (-85, 0, 0)}), (1.65, DIZ_), (2, BOS)])
TA = lambda k, d_, b, z=0: {'bel': (b, 0, 0), 'sirt': (b * .7, 0, 0), 'boyun': (-b * .4, 0, 0), 'kolL': (k, 10, 0), 'kolR': (k, -10, 0), 'dirL': (d_, 0, 0), 'dirR': (d_, 0, 0), 'butL': (-22, 0, 0), 'butR': (16, 0, 0), 'dizL': (14, 0, 0), 'dizR': (20 + z, 0, 0), 'ayR': (12, 0, 0)}
elle('tac', T0, [(0, TA(-165, -35, 0)), (.28, TA(-172, -88, -16)), (.45, TA(-150, -12, 12)), (.62, TA(-95, -8, 24, 15)), (1.05, BOS)])   # taç atışı
ELB = {'bel': (14, 0, 0), 'sirt': (10, 0, 0), 'boyun': (18, 0, 0), 'kolL': (-120, -38, 0), 'kolR': (-120, 38, 0), 'dirL': (-120, 25, 0), 'dirR': (-120, -25, 0)}
elle('uzul', T0, [(0, BOS), (.35, ELB), (1.3, {**ELB, 'bel': (26, 0, 0)}), (1.7, BOS)], 3)
# Hakem ve tartışma. kartG, bayrak ve kulak son duruşta kalır: süre dolunca oyun onları duruşa karıştırarak bitirir
KGO = {'bel': (-3, 0, 0), 'boyun': (-4, 0, 0), 'kolR': (-168, 14, 0), 'dirR': (-6, 0, 0), 'kolL': (4, -8, 0), 'dirL': (-14, 0, 0)}
elle('kartG', T0, [(0, BOS), (.26, {'bel': (3, 0, 0), 'boyun': (9, 0, 0), 'kolR': (-30, 2, 0), 'dirR': (-122, -40, 0)}), (.55, KGO), (.85, KGO)], 2)
BYO = {'bel': (-2, 0, 0), 'boyun': (-3, 0, 0), 'kolR': (-172, 10, 0), 'dirR': (-3, 0, 0)}
elle('bayrak', T0, [(0, BOS), (.3, BYO), (.6, BYO)], 2)
DUO = {'boyun': (-3, 0, 0), 'kolR': (-60, 0, 0), 'dirR': (-128, -34, 0)}
elle('duduk', T0, [(0, BOS), (.2, DUO), (.5, {**DUO, 'kolL': (-84, -34, 0), 'dirL': (-6, 0, 0)}), (1.2, {**DUO, 'kolL': (-86, -36, 0), 'dirL': (-4, 0, 0)}), (1.6, BOS)], 2)
VR = lambda a, y, d: {'bel': (-2, 0, 0), 'boyun': (-5, 0, 0), 'kolL': (a, y, 0), 'kolR': (a, -y, 0), 'dirL': (d, 0, 0), 'dirR': (d, 0, 0)}
elle('varG', T0, [(0, BOS), (.28, VR(-104, 12, -26)), (.58, VR(-104, -22, -26)), (.86, VR(-62, -20, -40)), (1.14, VR(-62, 14, -40)), (1.42, VR(-104, 12, -26)), (1.72, VR(-104, -22, -26)), (2, VR(-62, -20, -40)), (2.4, BOS)], 2)
KU = {'boyun': (4, 0, -7), 'kolR': (-72, 46, 0), 'dirR': (-138, -14, 0)}
elle('kulak', T0, [(0, BOS), (.3, KU), (1.2, {**KU, 'boyun': (6, 0, -9), 'bel': (3, 0, 0)}), (2.1, KU)], 3)
IT = lambda a, y, d, b, e=0: {'ust': (0, 0, e), 'bel': (b, 0, 0), 'boyun': (-b * .6, 0, -e), 'kolL': (a, -y, 0), 'kolR': (a, y, 0), 'dirL': (d, 18, 0), 'dirR': (d, -18, 0), 'butL': (-9, -5, 0), 'butR': (6, 5, 0), 'dizL': (12, 0, 0), 'dizR': (10, 0, 0)}
elle('itiraz', T0, [(0, BOS), (.24, IT(-34, 34, -74, 9)), (.5, IT(-22, 50, -42, 5, 6)), (.8, IT(-44, 30, -80, 11, -5)), (1.05, IT(-24, 54, -40, 6, 4)), (1.4, {**IT(-20, 24, -60, 10), 'kolR': (-78, 6, 0), 'dirR': (-18, 0, 0)}), (1.7, {**IT(-20, 24, -60, 12), 'kolR': (-62, 6, 0), 'dirR': (-34, 0, 0)}), (2.1, IT(-20, 48, -40, 4)), (2.5, BOS)], 2)
elle('itis', T0, [(0, {'bel': (5, 0, 0), 'kolL': (-34, -10, 0), 'kolR': (-34, 10, 0), 'dirL': (-108, 8, 0), 'dirR': (-108, -8, 0), 'butL': (-18, 0, 0), 'dizL': (22, 0, 0), 'butR': (8, 0, 0), 'dizR': (14, 0, 0)}), (.17, {'ust': (7, 0, 0), 'bel': (15, 0, 0), 'sirt': (6, 0, 0), 'boyun': (-14, 0, 0), 'kolL': (-88, 2, 0), 'kolR': (-88, -2, 0), 'dirL': (-8, 0, 0), 'dirR': (-8, 0, 0), 'butL': (-42, 0, 0), 'dizL': (46, 0, 0), 'butR': (20, 0, 0), 'dizR': (12, 0, 0), 'ayR': (16, 0, 0)}), (.36, {'ust': (4, 0, 0), 'bel': (12, 0, 0), 'boyun': (-10, 0, 0), 'kolL': (-70, -6, 0), 'kolR': (-70, 6, 0), 'dirL': (-46, 0, 0), 'dirR': (-46, 0, 0), 'butL': (-30, 0, 0), 'dizL': (38, 0, 0), 'butR': (12, 0, 0), 'dizR': (16, 0, 0)}), (.8, IT(-20, 40, -46, 7))], 1)
elle('sendele', T0, [(0, BOS), (.12, {'ust': (-15, 0, 0), 'bel': (-8, 0, 0), 'boyun': (16, 0, 0), 'kolL': (-62, -44, 0), 'kolR': (-62, 44, 0), 'dirL': (-36, 0, 0), 'dirR': (-36, 0, 0), 'butL': (-26, 0, 0), 'dizL': (30, 0, 0), 'butR': (24, 0, 0), 'dizR': (26, 0, 0)}), (.34, {'ust': (-9, 0, 0), 'bel': (6, 0, 0), 'kolL': (-36, -50, 0), 'kolR': (-36, 50, 0), 'dirL': (-30, 0, 0), 'dirR': (-30, 0, 0), 'butL': (22, 0, 0), 'dizL': (34, 0, 0), 'butR': (-22, 0, 0), 'dizR': (32, 0, 0)}), (.58, {'bel': (14, 0, 0), 'kolL': (-26, -36, 0), 'kolR': (-26, 36, 0), 'dirL': (-46, 0, 0), 'dirR': (-46, 0, 0), 'butL': (-18, -4, 0), 'dizL': (30, 0, 0), 'butR': (-14, 4, 0), 'dizR': (28, 0, 0)}), (1, BOS)], 1)
ZP = {'bel': (4, 0, 0), 'boyun': (6, 0, 0), 'kolL': (-26, 12, 0), 'kolR': (-26, -12, 0), 'dirL': (-34, 0, 0), 'dirR': (-34, 0, 0)}   # baraj: elleri önünde, topla birlikte zıplar
elle('zipla', T0, [(0, ZP), (.16, {**ZP, 'bel': (16, 0, 0), 'butL': (-40, 0, 0), 'butR': (-40, 0, 0), 'dizL': (66, 0, 0), 'dizR': (66, 0, 0), 'ayL': (-26, 0, 0), 'ayR': (-26, 0, 0)}), (.36, {**ZP, 'boyun': (-6, 0, 0), 'butL': (4, 0, 0), 'butR': (-10, 0, 0), 'dizL': (18, 0, 0), 'dizR': (26, 0, 0), 'ayL': (34, 0, 0), 'ayR': (34, 0, 0), 'z': .44}), (.5, {**ZP, 'boyun': (-6, 0, 0), 'butL': (2, 0, 0), 'butR': (-8, 0, 0), 'dizL': (16, 0, 0), 'dizR': (22, 0, 0), 'ayL': (32, 0, 0), 'ayR': (32, 0, 0), 'z': .4}), (.72, {**ZP, 'bel': (18, 0, 0), 'butL': (-34, 0, 0), 'butR': (-34, 0, 0), 'dizL': (56, 0, 0), 'dizR': (56, 0, 0), 'ayL': (-20, 0, 0), 'ayR': (-20, 0, 0)}), (1, BOS)], 1)
for t in rig.animation_data.nla_tracks: t.mute = False
for x in bpy.data.objects: x.select_set(x in (rig, y, *KAFA))
bpy.ops.export_scene.gltf(filepath=CIK, export_format='GLB', use_selection=True, export_animation_mode='NLA_TRACKS', export_force_sampling=False, export_optimize_animation_size=True, export_morph=False, export_materials='NONE' if not ON else 'EXPORT')
import os; print('GLB', os.path.getsize(CIK))
if not ON: ikili(CIK, CIK)
if ON:
    for t in rig.animation_data.nla_tracks: t.mute = True
    sc = bpy.context.scene; sc.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in [e.identifier for e in sc.render.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE_NEXT'
    KR = [('bekle', 0), ('bekle', 14), ('bekle', 42), ('yanS', 0), ('yanS', 8), ('belde', 0), ('surY', 0), ('surY', 8), ('surO', 0), ('surO', 6), ('surH', 0), ('surH', 5), ('kosO', 0), ('kosH', 5), ('dur', 0), ('yuru', 6), ('kaleci', 0), ('yan', 0), ('yan', 8), ('topElde', 0), ('elat', 5), ('elat', 9), ('elat', 15), ('tutG', 8), ('tutG', 14), ('tutG', 30), ('tutA', 9), ('tutA', 17), ('tutA', 34), ('tutY', 10), ('tutY', 20), ('uzanL', 8), ('uzanR', 8), ('dalAL', 4), ('dalAL', 7), ('dalAL', 11), ('dalAL', 22), ('dalAL', 34), ('dalAL', 46), ('dalAR', 11), ('dalOL', 11), ('dalOR', 19), ('dalYL', 7), ('dalYL', 12), ('dalYL', 22), ('dalYL', 40), ('dalYR', 12), ('dalYR', 52), ('kafa', 10), ('vole', 9), ('rovesata', 13), ('kayma', 12), ('sevin1', 23), ('ucankafa', 7), ('vur', 12), ('tac', 13)] + [(a, f) for a, F_ in {'kartG': (8, 20), 'bayrak': (12,), 'duduk': (6, 24), 'varG': (8, 17, 26), 'kulak': (12,), 'itiraz': (7, 15, 24, 42), 'itis': (0, 5, 12), 'sendele': (4, 10, 18), 'zipla': (5, 11, 22)}.items() for f in F_]; NS = 8
    if os.environ.get('KARE'): KR = [k for k in KR if k[0] in os.environ['KARE'].split(',')]
    for i, (a, f) in enumerate(KR):
        rig.animation_data.action = AC[a]
        if hasattr(rig.animation_data, 'action_slot') and AC[a].slots: rig.animation_data.action_slot = AC[a].slots[0]
        sc.frame_set(f); dg = bpy.context.evaluated_depsgraph_get()
        for y_ in (y, KAFA[i % 5]): k = bpy.data.meshes.new_from_object(y_.evaluated_get(dg)); z = bpy.data.objects.new('k', k); bpy.context.collection.objects.link(z); z.matrix_world = Matrix.Translation(((i % NS) * 2.2, (i // NS) * 5, 0)) @ Matrix.Rotation(-.9, 4, 'Z') @ y.matrix_world
    for x in (y, *KAFA): x.hide_render = True
    bpy.ops.mesh.primitive_plane_add(size=60); g = bpy.data.materials.new('c'); g.use_nodes = True; [x for x in g.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'][0].inputs['Base Color'].default_value = (.05, .2, .06, 1); bpy.context.object.data.materials.append(g)
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); bpy.context.collection.objects.link(c); c.data.type = 'ORTHO'; c.data.ortho_scale = 18.5; c.location = (7.7, -20, 20.5); c.rotation_euler = (math.radians(56), 0, 0); sc.camera = c
    l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); l.data.energy = 4; l.rotation_euler = (.7, .3, .4); bpy.context.collection.objects.link(l); w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .6, .8, 1)
    sc.view_settings.view_transform = 'Standard'; sc.render.resolution_x = 1600; sc.render.resolution_y = 1500; sc.render.filepath = ON; bpy.ops.render.render(write_still=True)
