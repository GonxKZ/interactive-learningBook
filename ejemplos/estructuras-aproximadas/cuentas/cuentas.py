import sys
from collections import Counter
from hashlib import blake2b
from itertools import accumulate
from math import ceil, e, log
from random import Random


# region: cuentas
class CountMin:
    def __init__(self, ancho, filas):
        self.ancho = ancho
        self.tabla = [[0] * ancho for _ in range(filas)]

    def casillas(self, clave):
        h = blake2b(clave.encode(), digest_size=8 * len(self.tabla))
        for fila, i in zip(self.tabla, range(0, h.digest_size, 8)):
            yield fila, int.from_bytes(h.digest()[i:i + 8]) % self.ancho

    def suma(self, clave, cuanto=1):
        for fila, casilla in self.casillas(clave):
            fila[casilla] += cuanto

    def cuenta(self, clave):
        return min(fila[casilla] for fila, casilla in self.casillas(clave))
# endregion


def flujo(total=300_000, distintas=50_000):
    """Visitas a páginas. La página i recibe 1/i de las que la primera."""
    azar = Random(2005)
    pesos = list(accumulate(1 / i for i in range(1, distintas + 1)))
    return azar.choices([f"pág-{i}" for i in range(1, distintas + 1)],
                        cum_weights=pesos, k=total)


def ver():
    visitas = flujo()
    de_verdad, resumen = Counter(visitas), CountMin(2000, 5)
    for pagina, veces in de_verdad.items():
        resumen.suma(pagina, veces)
    print(f"{len(visitas)} visitas a {len(de_verdad)} páginas,"
          f" en {2000 * 5} contadores")
    print("página        visitas   dice   de más")
    for i in (1, 2, 3, 10, 100, 1000, 5000, 20000, 49999):
        pagina = f"pág-{i}"
        si, dice = de_verdad[pagina], resumen.cuenta(pagina)
        print(f"{pagina:<12}{si:>9}{dice:>7}{dice - si:>9}")


def garantia():
    visitas = flujo()
    de_verdad = Counter(visitas)
    n = len(visitas)
    print("ancho  filas  el tope   lo pasan   prometido   la peor")
    for ancho, filas in ((500, 5), (2000, 1), (2000, 2), (2000, 3),
                         (2000, 5), (10000, 1)):
        resumen = CountMin(ancho, filas)
        for pagina, veces in de_verdad.items():
            resumen.suma(pagina, veces)
        errores = [resumen.cuenta(p) - si for p, si in de_verdad.items()]
        assert min(errores) >= 0
        tope = e / ancho * n
        malas = sum(x > tope for x in errores) / len(errores)
        print(f"{ancho:>5}{filas:>7}{tope:>9.0f}"
              f"{100 * malas:>9.2f} %{100 * e**-filas:>10.1f} %"
              f"{max(errores):>10}".replace(".", ","))


def elegir():
    print("de más, como mucho   fallan   ancho  filas  contadores")
    for parte, fallan in ((100, 100), (1000, 100), (1000, 10_000),
                          (10_000, 100)):
        ancho, filas = ceil(e * parte), ceil(log(fallan))
        print(f"    1 de cada {parte:>5}{f'1/{fallan}':>9}{ancho:>8}"
              f"{filas:>7}{ancho * filas:>12}")


if __name__ == "__main__":
    {"ver": ver, "garantia": garantia, "elegir": elegir}[sys.argv[1]]()
