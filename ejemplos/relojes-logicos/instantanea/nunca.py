"""La foto puede salir de un estado por el que no se pasó nunca."""

from collections import Counter

import banco
from mezclas import inicial, pasos

# region: planes
PLANES = (((1, 10), (1, 30)), ((0, 20),))
# endregion


def global_de(estado):
    """Dinero, planes y lo que va de camino, sin los marcadores."""
    sucursales, colas = estado
    return (tuple((s.dinero, s.planes) for s in sucursales),
            tuple((par, tuple(m for m in cola if m != banco.MARCADOR))
                  for par, cola in colas))


def foto(estado):
    sucursales, colas = estado
    venian = [s.en_camino for s in sucursales]
    return (tuple(s.anotado for s in sucursales),
            tuple(((de, a), tuple(cuanto for quien, cuanto in venian[a]
                                  if quien == de)) for (de, a), _ in colas))


def caminos(estado, hechos=()):
    hechos = (*hechos, estado)
    siguientes = list(pasos(estado, banco, True))
    if not siguientes:
        yield hechos
    for otro in siguientes:
        yield from caminos(otro, hechos)


def se_llega(desde, hasta, conocidos={}):
    """Si el banco, sin fotos, puede pasar de un estado global al otro."""
    if desde not in conocidos:
        (suyos, colas), alcanza = desde, {desde}
        limpio = (tuple(banco.Sucursal(d, p, ("ya",), frozenset(), ())
                        for d, p in suyos), colas)
        for otro in pasos(limpio, banco, True):
            siguiente = global_de(otro)
            se_llega(siguiente, siguiente)
            alcanza |= conocidos[siguiente]
        conocidos[desde] = alcanza
    return hasta in conocidos[desde]


def cuenta(estado):
    (norte, sur), ((_, baja), (_, sube)) = estado
    return (f"norte {norte[0]:3}  sur {sur[0]:3}"
            f"  hacia sur {str(list(baja)):8}  hacia norte {list(sube)}")


sale = Counter()
ejemplo = None
for camino in caminos(inicial(PLANES)):
    vistos, suya = [global_de(e) for e in camino], foto(camino[-1])
    empieza = next(i for i, e in enumerate(camino) if e[0][0].anotado)
    acaba = next(i for i, e in enumerate(camino)
                 if banco.total(e[0]) is not None)
    assert se_llega(vistos[empieza], suya) and se_llega(suya, vistos[acaba])
    sale[suya in vistos] += 1
    if suya not in vistos and ejemplo is None:
        ejemplo = vistos, suya

vistos, suya = ejemplo
for i, estado in enumerate(vistos):
    if i == 0 or estado != vistos[i - 1]:
        print("pasa por", cuenta(estado))
print("la foto ", cuenta(suya))
print(f"de {sale.total()} mezclas, en {sale[False]} la foto es de un"
      " estado que no se dio")
