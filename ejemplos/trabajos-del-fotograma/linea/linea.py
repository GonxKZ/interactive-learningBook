"""Reparte los trabajos de un fotograma entre los núcleos y dibuja quién hace qué."""
import heapq
import sys

# region: fotograma
# letra, nombre, milisegundos en total, en cuántos trozos, a quién espera
FOTOGRAMA = [
    ("m", "leer los mandos", 2, 1, ""),
    ("j", "el jugador", 2, 1, "m"),
    ("i", "los enemigos", 18, 6, "j"),
    ("c", "buscar choques", 4, 4, "i"),
    ("r", "resolver contactos", 4, 1, "c"),
    ("a", "animar", 24, 12, "r"),
    ("p", "las partículas", 12, 8, "r"),
    ("k", "la cámara", 1, 1, "a"),
    ("v", "qué se ve", 6, 3, "k"),
    ("d", "preparar el dibujo", 21, 12, "v"),
    ("e", "grabar las órdenes", 6, 1, "dp"),
]
# endregion


def trabajos(numero, partir=1):
    """Los trabajos de un fotograma, y a cuántos espera cada grupo."""
    grupos = {}
    for letra, _, ms, trozos, espera in FOTOGRAMA:
        if trozos > 1:
            trozos *= partir
        grupos[numero, letra] = (ms / trozos, trozos, [(numero, l) for l in espera])
    return grupos


# region: repartir
def repartir(grupos, nucleos):
    """Cada núcleo libre coge el primer trabajo que ya se pueda hacer."""
    faltan = {g: trozos for g, (_, trozos, _) in grupos.items()}
    por_dar = dict(faltan)
    libres, en_marcha, hechos = list(range(nucleos)), [], []
    ahora = 0.0
    while True:
        for g, (ms, _, espera) in grupos.items():
            while (libres and por_dar[g]
                   and all(faltan[e] == 0 for e in espera)):
                nucleo = heapq.heappop(libres)
                por_dar[g] -= 1
                heapq.heappush(en_marcha, (ahora + ms, nucleo, g))
                hechos.append((nucleo, ahora, ahora + ms, g))
        if not en_marcha:
            return hechos
        ahora = en_marcha[0][0]
        while en_marcha and en_marcha[0][0] == ahora:
            _, nucleo, g = heapq.heappop(en_marcha)
            faltan[g] -= 1
            heapq.heappush(libres, nucleo)
# endregion


# region: camino
def camino(grupos):
    """Lo que se tardaría con infinitos núcleos."""
    fin = {}
    for g, (ms, _, espera) in grupos.items():
        fin[g] = ms + max((fin[e] for e in espera), default=0)
    return max(fin.values())
# endregion


def con_coma(x, cifras=1):
    return f"{x:.{cifras}f}".replace(".", ",")


def dibujar(hechos, nucleos, desde=0.0, hasta=None):
    hasta = hasta or max(fin for _, _, fin, _ in hechos)
    for n in range(nucleos):
        fila = ""
        for k in range(int((hasta - desde) * 2)):
            ahora = desde + (k + 0.5) / 2
            fila += next((g[1] for quien, a, b, g in hechos
                          if quien == n and a <= ahora < b), "·")
        print(f"{n + 1:2} {fila}")


def dura(hechos):
    return max(fin for _, _, fin, _ in hechos)


def fila(titulo, hechos, nucleos):
    trabajo = sum(fin - ini for _, ini, fin, _ in hechos)
    parados = 1 - trabajo / (dura(hechos) * nucleos)
    print(f"{titulo:36}{con_coma(dura(hechos)):>6} ms   {parados:4.0%} parados")


# region: varios
JUEGO = "mjicrak"  # el siguiente fotograma lo necesita acabado


def varios(nucleos, partir=1, juego_primero=False, fotogramas=12):
    """El juego de un fotograma empieza en cuanto acaba el del anterior."""
    grupos = {}
    for n in range(fotogramas):
        grupos |= trabajos(n, partir)
        if n:
            ms, trozos, _ = grupos[n, "m"]
            grupos[n, "m"] = (ms, trozos, [(n - 1, "k")])
    if juego_primero:
        grupos = dict(sorted(grupos.items(),
                             key=lambda g: g[0][1] not in JUEGO))
    return repartir(grupos, nucleos)
# endregion


def regimen(titulo, hechos, n=6):
    """Lo que hay entre un fotograma y el siguiente, y lo que vive cada uno."""
    fin = [max(b for _, _, b, g in hechos if g[0] == k) for k in (n, n + 1)]
    inicio = min(a for _, a, _, g in hechos if g[0] == n)
    print(f"{titulo:38}{con_coma(fin[1] - fin[0]):>6} ms"
          f"{con_coma(fin[0] - inicio):>14} ms")


que = sys.argv[1]
if que == "seis":
    dibujar(repartir(trabajos(0), 6), 6)
elif que == "nucleos":
    uno = trabajos(0)
    print(f"trabajo {con_coma(sum(m * t for m, t, _ in uno.values()), 0)} ms, "
          f"camino más largo {con_coma(camino(uno))} ms")
    for nucleos in (1, 2, 4, 6, 8, 12, 24):
        nombre = "1 núcleo" if nucleos == 1 else f"{nucleos} núcleos"
        fila(nombre, repartir(uno, nucleos), nucleos)
elif que == "trozos":
    for partir in (1, 2, 4):
        grupos = trabajos(0, partir)
        cuantos = sum(t for _, t, _ in grupos.values())
        fila(f"6 núcleos, {cuantos} trabajos", repartir(grupos, 6), 6)
elif que == "solapar":
    print(f"{'':38}{'cada cuánto':>9}{'de punta a punta':>18}")
    solo = dura(repartir(trabajos(0), 6))
    print(f"{'uno detrás de otro':38}{con_coma(solo):>6} ms{con_coma(solo):>14} ms")
    regimen("solapados", varios(6))
    regimen("solapados, el juego primero", varios(6, 1, True))
    regimen("lo mismo, en trozos la mitad de grandes", varios(6, 2, True))
elif que == "dibujo":
    hechos = varios(6, 2, True)
    inicio = min(a for _, a, _, g in hechos if g[0] == 6)
    pares = [(q, a, b, (g[0], g[1].upper() if g[0] % 2 else g[1]))
             for q, a, b, g in hechos]
    dibujar(pares, 6, inicio, inicio + 34)
