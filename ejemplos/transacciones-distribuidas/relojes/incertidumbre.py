"""Lo que se lee sin enterarse, y lo que cuesta no arriesgarse."""
from bisect import bisect_right
from random import Random

CLAVES, NODOS = 50, 12


def escrituras(azar, por_segundo, dura):
    """De cada clave, sus marcas y cuándo se contestó, en milisegundos."""
    todas = []
    for _ in range(CLAVES):
        t, una = 0.0, []
        while t < dura:
            t += azar.expovariate(por_segundo / 1000)
            una.append((t + DESVIO[azar.randrange(NODOS)], t + 3))
        todas.append(sorted(una))
    return todas


# region: lee
def transaccion(empieza, reloj, maximo, datos, claves, dura):
    """Lee unas cuantas claves, una detrás de otra, durante un rato."""
    marca = empieza + reloj
    limite = marca + maximo              # no se mueve aunque se repita
    atrasada = tropieza = repite = False
    ya = []
    for n, clave in enumerate(claves):
        ahora = empieza + dura * n / len(claves)
        for otra, contestada in datos[clave]:
            if contestada - 3 > ahora or otra <= marca:
                continue                 # aún no existe, o es de antes
            if otra <= limite:           # ¿será de antes o de después?
                tropieza = True
                repite |= any(marca < m <= otra
                              for k in ya for m, _ in datos[k])
                marca = otra
            elif contestada < empieza:   # era de antes, y no se ve
                atrasada = True
        ya.append(clave)
    return atrasada, tropieza, repite
# endregion


def entre(marcas, desde, hasta):
    return marcas[bisect_right(marcas, (desde, 0)):
                  bisect_right(marcas, (hasta, 0))]


azar = Random(500)
DESVIO = [azar.uniform(-10, 10) for _ in range(NODOS)]
DURA = 100_000
datos = escrituras(azar, 2, DURA)
print("máximo que    leen algo    encuentran    y tienen que")
print("se supone      atrasado       un dudoso   empezar otra vez")
for maximo in 0, 5, 20, 100, 500:
    cuenta, veces = [0, 0, 0], 20_000
    for _ in range(veces):
        empieza = azar.uniform(1000, DURA - 2000)
        claves = azar.sample(range(CLAVES), 5)
        cerca = {k: entre(datos[k], empieza - 60, empieza + 900)
                 for k in claves}
        que = transaccion(empieza, azar.choice(DESVIO), maximo, cerca,
                          claves, 200)
        cuenta = [c + q for c, q in zip(cuenta, que)]
    print(f"{maximo:7} ms",
          *(f"{100 * c / veces:12.1f} %" for c in cuenta))
