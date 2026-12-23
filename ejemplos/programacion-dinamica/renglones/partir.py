"""Partir un párrafo en renglones, de dos maneras."""

from functools import cache

ANCHO = 26
TEXTO = ("Cuando el tren se paró en mitad del campo nadie dijo nada."
         " Unos miraban por la ventanilla y otros volvieron al"
         " periódico. Al rato pasó el revisor pidiendo calma y"
         " diciendo que era una vaca.").split()


def cabe(palabras):
    return len(" ".join(palabras)) <= ANCHO


def sobra(palabras):
    """El cuadrado de los huecos que quedan al final del renglón."""
    return (ANCHO - len(" ".join(palabras))) ** 2


# region: voraz
def llenando(palabras):
    renglones = [[]]
    for palabra in palabras:
        if not cabe(renglones[-1] + [palabra]):
            renglones.append([])
        renglones[-1].append(palabra)
    return renglones
# endregion


# region: receta
def pensando(palabras):
    n = len(palabras)

    @cache
    def desde(i):
        """Lo que cuesta partir bien de la palabra `i` al final, y
        dónde acaba el primer renglón."""
        if cabe(palabras[i:]):
            return 0, n                     # el último no cuenta
        return min((sobra(palabras[i:j]) + desde(j)[0], j)
                   for j in range(i + 1, n) if cabe(palabras[i:j]))

    renglones, i = [], 0
    while i < n:
        j = desde(i)[1]
        renglones.append(palabras[i:j])
        i = j
    return renglones
# endregion


for nombre, parte in ("llenando", llenando), ("pensando", pensando):
    renglones = parte(TEXTO)
    total = sum(sobra(r) for r in renglones[:-1])
    print(f"{nombre}, {total} puntos de hueco")
    for renglon in renglones:
        print("  |" + " ".join(renglon).ljust(ANCHO) + "|")
    print()
