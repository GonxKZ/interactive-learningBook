"""Quien reparte los mensajes no quiere que se decida nada."""

from itertools import product

from explorar import explora
from ronda import TODAS, maneras, ronda


def nombres(oye):
    return "  ".join("ABC"[p] + "←" + "".join("ABC"[q] for q in oye[p]
                                              if q != p) for p in TODAS)


# region: retrasa
def retrasa(valores, par, alcanza):
    """Busca una ronda en la que nadie decida y sigan cabiendo las dos
    decisiones. No mata a nadie, solo elige qué llega a tiempo."""
    for primera, segunda in product(maneras(TODAS), repeat=2):
        nuevos, decide = ronda(valores, primera, segunda,
                               lambda p: 1 - par)
        estado = nuevos, decide, 1 - par, None
        if decide == (None,) * 3 and len(alcanza[estado]) == 2:
            return nuevos, primera, segunda
# endregion


_, alcanza = explora()
valores, par, vistos = (0, 1, 1), 1, {}
print("ronda  A B C   primera mitad      segunda mitad")
for numero in range(1, 100):
    if (valores, par) in vistos:
        print(f"la ronda {numero} empieza como la "
              f"{vistos[valores, par]}, y así para siempre")
        break
    vistos[valores, par] = numero
    nuevos, primera, segunda = retrasa(valores, par, alcanza)
    print(f"{numero:5}  {' '.join(map(str, valores))}   "
          f"{nombres(primera):18} {nombres(segunda)}")
    valores, par = nuevos, 1 - par
