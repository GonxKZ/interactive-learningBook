# Un booleano que se mira en cada fotograma, 10 000 fotogramas seguidos.
# ¿Cuánto dice, si lo que dice se guarda comprimido?
import math
import random
import zlib

FOTOGRAMAS = 10_000
azar = random.Random(0.732)


def cambia(cada):
    """Cambia, de media, una vez cada tantos fotogramas."""
    vale, serie = 0, []
    for _ in range(FOTOGRAMAS):
        if azar.random() < 1 / cada:
            vale = 1 - vale
        serie.append(vale)
    return serie


# region: entropia
def entropia(p):
    """Los bits que dice un sí o no que sale sí con probabilidad p."""
    if p in (0, 1):
        return 0.0
    return -p * math.log2(p) - (1 - p) * math.log2(1 - p)
# endregion


def junta(serie):
    """Ocho fotogramas en cada byte."""
    return bytes(
        sum(b << i for i, b in enumerate(serie[k : k + 8]))
        for k in range(0, len(serie), 8)
    )


series = {
    "una moneda al aire": cambia(2),
    "cambia cada segundo": cambia(60),
    "cambia cada minuto": cambia(3600),
    "no cambia nunca": [0] * FOTOGRAMAS,
}
print(f"{'':<22}cambios  zlib, bytes   bits por fotograma")
for nombre, serie in series.items():
    cambios = sum(a != b for a, b in zip(serie, serie[1:]))
    ocupa = len(zlib.compress(junta(serie), 9))
    dice = entropia(cambios / (FOTOGRAMAS - 1))
    linea = f"{nombre:<22}{cambios:>7}{ocupa:>13}{dice:>21.3f}"
    print(linea.replace(".", ","))
print()
traidos = FOTOGRAMAS * 64
print(f"traer su línea en cada fotograma: {traidos} bytes")
