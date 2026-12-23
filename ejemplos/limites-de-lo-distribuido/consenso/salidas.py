"""Las dos maneras de salir de la duda: una red que se porta bien, y una
moneda."""

from fractions import Fraction
from functools import cache
from itertools import product

from explorar import explora
from ronda import TODAS, maneras, ronda


# region: calma
def calma(estado):
    """Rondas que faltan si desde ahora todas oyen a todas las vivas."""
    valores, decidido, par, muerta = estado
    vivas = tuple(p for p in TODAS if p != muerta)
    for rondas in range(1, 10):
        oye = {p: vivas for p in vivas}
        valores, ahora = ronda(valores, oye, oye, lambda p: 1 - par)
        decidido = [a if d is None else d for d, a in zip(decidido, ahora)]
        par = 1 - par
        if all(decidido[p] is not None for p in vivas):
            return rondas
# endregion


# region: moneda
@cache
def sin_decidir(valores, quedan):
    """La probabilidad de que no haya decidido ninguna, si en los empates
    cada una tira su moneda y los mensajes los reparte quien peor nos
    quiere, que ve todas las monedas que han salido."""
    if quedan == 0:
        return Fraction(1)
    peor = Fraction(0)
    for primera, segunda in product(maneras(TODAS), repeat=2):
        total = Fraction(0)
        for monedas in product((0, 1), repeat=3):
            nuevos, decide = ronda(valores, primera, segunda,
                                   monedas.__getitem__)
            if decide == (None,) * 3:
                total += sin_decidir(nuevos, quedan - 1) / 8
        peor = max(peor, total)
    return peor
# endregion


grafo, _ = explora()
for texto, hay_muerta in (("con las tres vivas", False),
                          ("con una muerta", True)):
    peor = max(calma(e) for e in grafo if (e[3] is not None) == hay_muerta)
    print(f"si la red se calma, {texto:18} se decide en {peor}"
          f" {'ronda' if peor == 1 else 'rondas'} como mucho")
print()
print("con monedas, rondas y probabilidad de seguir sin decidir")
for rondas in 1, 2, 3, 5, 10, 20:
    p = sin_decidir((0, 1, 1), rondas)
    print(f"  {rondas:2}   {float(p):.4f}".replace(".", ","))
