"""Recorre todo lo que puede pasar, con cualquier retraso."""

from itertools import product

from ronda import TODAS, maneras, ronda


# region: siguientes
def siguientes(estado):
    """Un estado son los valores, lo decidido, si la ronda es par y quién
    ha muerto. Entre todas pueden perder a una."""
    valores, decidido, par, muerta = estado
    vivas = tuple(p for p in TODAS if p != muerta)
    for primera in maneras(vivas):
        for segunda in maneras(vivas):
            nuevos, ahora = ronda(valores, primera, segunda,
                                  lambda p: 1 - par)
            junto = tuple(d if d is not None else a
                          for d, a in zip(decidido, ahora))
            yield nuevos, junto, 1 - par, muerta
    if muerta is None:
        for p in TODAS:
            yield valores, decidido, par, p
# endregion


def explora():
    """El grafo entero, y a qué decisiones se puede llegar desde cada
    estado."""
    grafo, faltan = {}, [(v, (None,) * 3, 1, None)
                         for v in product((0, 1), repeat=3)]
    while faltan:
        estado = faltan.pop()
        if estado not in grafo:
            grafo[estado] = set(siguientes(estado))
            faltan += grafo[estado]
    alcanza = {e: {d for d in e[1] if d is not None} for e in grafo}
    cambia = True
    while cambia:
        cambia = False
        for estado, hijos in grafo.items():
            junto = alcanza[estado].union(*(alcanza[h] for h in hijos))
            if junto != alcanza[estado]:
                alcanza[estado], cambia = junto, True
    return grafo, alcanza


if __name__ == "__main__":
    grafo, alcanza = explora()
    mal = sum(len({*e[1]} - {None}) > 1 for e in grafo)
    print(f"{len(grafo)} estados, y en {mal} se deciden cosas distintas")
    print()
    print("empiezan con   pueden acabar decidiendo")
    for v in product((0, 1), repeat=3):
        final = sorted(alcanza[v, (None,) * 3, 1, None])
        print(f"{v}      {' o '.join(map(str, final))}")
    print()
    dudan = {e for e in grafo
             if len(alcanza[e]) == 2 and e[1] == (None,) * 3}
    siguen = sum(any(h in dudan for h in grafo[e]) for e in dudan)
    print(f"en {len(dudan)} estados caben todavía las dos decisiones")
    print(f"y en {siguen} de ellos hay una ronda que lleva a otro de esos")
