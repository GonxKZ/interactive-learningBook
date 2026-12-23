"""Un recolector que copia. El montón son celdas, y un objeto ocupa tres: su nombre y dos referencias, que son números de celda o None."""

MIDE = 3
MITAD = 7 * MIDE
memoria = [None] * (3 * MITAD)
raices = {}
libre = 0


# region: pide
def pide(nombre, uno=None, otro=None):
    global libre
    sitio = libre
    libre += MIDE
    memoria[sitio : sitio + MIDE] = nombre, uno, otro
    return sitio
# endregion


# region: lleva
def lleva(viejo):
    """Dice dónde está ahora el objeto que estaba en `viejo`. Si sigue allí, lo copia."""
    if viejo is None:
        return None
    if isinstance(memoria[viejo], int):  # en vez del nombre hay una dirección
        return memoria[viejo]
    nuevo = pide(*memoria[viejo : viejo + MIDE])
    memoria[viejo] = nuevo
    return nuevo
# endregion


# region: recoge
def recoge(destino):
    global libre
    mira = libre = destino
    for nombre in raices:
        raices[nombre] = lleva(raices[nombre])
    while mira < libre:
        print(f"mira={mira} libre={libre}  {dibuja(destino, libre)}")
        memoria[mira + 1] = lleva(memoria[mira + 1])
        memoria[mira + 2] = lleva(memoria[mira + 2])
        mira += MIDE
# endregion


def dibuja(desde, hasta):
    celda = lambda c: "·" if c is None else str(c)
    objetos = [memoria[sitio : sitio + MIDE] for sitio in range(desde, hasta, MIDE)]
    return "  ".join(f"{desde + MIDE * i}:{quien}({celda(a)}, {celda(b)})" for i, (quien, a, b) in enumerate(objetos))
