"""Tres copias de un dato. Se escribe en W y se lee de R, y no se sabe
en cuáles."""

from itertools import combinations


# region: cuenta
def lecturas(n, w, r):
    """De cada cien parejas de grupos, cuántas ven lo último escrito."""
    copias = range(n)
    parejas = [(set(escritas), set(leidas))
               for escritas in combinations(copias, w)
               for leidas in combinations(copias, r)]
    ven = sum(bool(unas & otras) for unas, otras in parejas)
    return 100 * ven / len(parejas)
# endregion


if __name__ == "__main__":
    print("N  W  R   lo ven   puede faltar al escribir   y al leer")
    for n, w, r in ((3, 1, 1), (3, 2, 1), (3, 2, 2), (3, 3, 1), (3, 1, 3),
                    (5, 3, 3), (4, 2, 2)):
        print(f"{n}  {w}  {r}{lecturas(n, w, r):7.0f} %"
              f"{n - w:14}{n - r:20}")
