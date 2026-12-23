"""Un grupo de tres pasa a ser de cinco. Mientras dura el cambio, unas
máquinas cuentan los votos con la lista vieja y otras con la nueva."""

from itertools import chain, combinations

TRES, CINCO = {1, 2, 3}, {1, 2, 3, 4, 5}
CUATRO = {1, 2, 3, 4}


# region: basta
def basta(votan, listas):
    """Si esos votos ganan. Con dos listas hace falta la mitad más uno de
    cada una, y no de las dos juntas."""
    return all(len(votan & lista) > len(lista) / 2 for lista in listas)
# endregion


def grupos(maquinas):
    todas = sorted(maquinas)
    return map(set, chain.from_iterable(
        combinations(todas, n) for n in range(1, len(todas) + 1)))


# region: busca
def dos_lideres(unas, otras):
    """Dos grupos que no comparten a nadie y ganan los dos, uno contando
    con unas listas y el otro con otras."""
    todas = set().union(*unas, *otras)
    for votan in grupos(todas):
        if basta(votan, unas) and basta(todas - votan, otras):
            return votan, todas - votan
# endregion


print("unas cuentan con       y otras con            dos líderes")
for nombre, unas, otro, otras in (
        ("la vieja", [TRES], "la nueva", [CINCO]),
        ("la vieja", [TRES], "las dos a la vez", [TRES, CINCO]),
        ("las dos a la vez", [TRES, CINCO], "la nueva", [CINCO]),
        ("tres", [TRES], "cuatro", [CUATRO]),
        ("cuatro", [CUATRO], "cinco", [CINCO]),
        ("cuatro y la 5", [CINCO], "cuatro y la 6", [CUATRO | {6}])):
    dos = dos_lideres(unas, otras)
    dice = " y ".join("".join(map(str, sorted(uno))) for uno in dos or ())
    print(f"{nombre:23}{otro:23}{dice or 'no pueden'}")
