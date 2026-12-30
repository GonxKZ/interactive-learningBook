"""Historias con peticiones que se quedaron sin respuesta."""

from itertools import combinations

from historia import lee
from lineal import corto, ordena


# region: solucion
def lineal(ops):
    """Una escritura sin respuesta pudo hacerse, en cualquier momento
    después de pedirla, o no hacerse nunca. Se prueban las dos cosas."""
    seguras = [op for op in ops if op.recibe is not None]
    dudosas = [op for op in ops if op.recibe is None]
    for cuantas in range(len(dudosas) + 1):
        for hechas in combinations(dudosas, cuantas):
            orden = ordena(
                [*seguras, *hechas],
                lambda a, b: a.recibe is not None and a.recibe < b.pide)
            if orden is not None:
                return orden
# endregion


# Con «?» detrás del nombre, esa persona no llegó a saber si se hizo.
HISTORIAS = """
ana? x=1--
bea         x?0-- x?0--

ana? x=1--
bea         x?0-- x?1--

ana? x=1--
bea         x?1-- x?0--
"""

for texto in HISTORIAS.strip("\n").split("\n\n"):
    ops = [op._replace(recibe=None) if op.quien.endswith("?") else op
           for op in lee(texto)]
    orden = lineal(ops)
    print(texto)
    print("  →", ", ".join(map(corto, orden)) if orden
          else "no hay ningún orden", "\n")
