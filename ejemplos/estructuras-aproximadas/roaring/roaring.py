import sys
from bisect import bisect_left
from random import Random

TOPE = 4096


# region: trozo
class Lista:
    """Hasta 4096 números de 16 bits, en orden."""
    def __init__(self, numeros):
        self.numeros = sorted(numeros)
        self.cuantos = len(self.numeros)
        self.bytes = 2 * self.cuantos

    def tiene(self, x):
        i = bisect_left(self.numeros, x)
        return i < self.cuantos and self.numeros[i] == x


class Mapa:
    """Un bit por cada número de 0 a 65535. Son 8192 bytes."""
    def __init__(self, palabras):
        self.palabras = palabras  # 1024, de 64 bits
        self.cuantos = sum(p.bit_count() for p in palabras)
        self.bytes = 8 * len(palabras)

    def tiene(self, x):
        return self.palabras[x // 64] >> x % 64 & 1 == 1


def en_mapa(numeros, palabras=(0,) * 1024):
    palabras = list(palabras)
    for x in numeros:
        palabras[x // 64] |= 1 << x % 64
    return Mapa(palabras)


def trozo(numeros):
    return Lista(numeros) if len(numeros) <= TOPE else en_mapa(numeros)
# endregion


# region: roaring
class Roaring:
    def __init__(self, numeros=()):
        por_alto = {}
        for x in numeros:
            por_alto.setdefault(x >> 16, set()).add(x & 0xFFFF)
        self.trozos = {alto: trozo(bajos)
                       for alto, bajos in sorted(por_alto.items())}

    def __contains__(self, x):
        suyo = self.trozos.get(x >> 16)
        return suyo is not None and suyo.tiene(x & 0xFFFF)

    def __len__(self):
        return sum(t.cuantos for t in self.trozos.values())
# endregion


# region: sueltos
def sueltos(mapa):
    """Los números de un mapa, uno por cada bit a uno."""
    for i, palabra in enumerate(mapa.palabras):
        while palabra:
            ultimo_uno = palabra & -palabra
            yield 64 * i + ultimo_uno.bit_length() - 1
            palabra ^= ultimo_uno
# endregion


# region: cruzar
def cruzar(a, b):
    """Los que están en los dos."""
    if isinstance(a, Mapa) and isinstance(b, Mapa):
        comun = Mapa([p & q for p, q in zip(a.palabras, b.palabras)])
        return comun if comun.cuantos > TOPE else Lista(sueltos(comun))
    if isinstance(a, Mapa):
        a, b = b, a
    return Lista([x for x in a.numeros if b.tiene(x)])


def interseccion(a, b):
    sale = Roaring()
    for alto in a.trozos.keys() & b.trozos.keys():
        comun = cruzar(a.trozos[alto], b.trozos[alto])
        if comun.cuantos:
            sale.trozos[alto] = comun
    return sale
# endregion


def juntar(a, b):
    if isinstance(a, Lista) and isinstance(b, Lista):
        return trozo(set(a.numeros) | set(b.numeros))
    if isinstance(a, Lista):
        a, b = b, a
    if isinstance(b, Mapa):
        return Mapa([p | q for p, q in zip(a.palabras, b.palabras)])
    return en_mapa(b.numeros, a.palabras)


def union(a, b):
    sale = Roaring()
    for alto in a.trozos.keys() | b.trozos.keys():
        x, y = a.trozos.get(alto), b.trozos.get(alto)
        sale.trozos[alto] = juntar(x, y) if x and y else x or y
    return sale


def dibujo():
    numeros = [62 * i for i in range(1000)]
    numeros += range(65536, 65536 + 100)
    numeros += range(2 * 65536, 3 * 65536, 2)
    r = Roaring(numeros)
    for alto, t in r.trozos.items():
        que = "lista" if isinstance(t, Lista) else "mapa"
        print(f"{alto:04x}  {que:<6}{t.cuantos:>6} números"
              f"{t.bytes:>6} bytes")
    suma = sum(t.bytes for t in r.trozos.values())
    print(f"\n{len(r)} números")
    print(f"los trozos        {suma:>8} bytes")
    print(f"a 4 bytes cada uno{4 * len(r):>8} bytes")
    print(f"un bit por número {3 * 8192:>8} bytes")
    lejos = Roaring(numeros + [4_000_000_000])
    print("\ncon el 4 000 000 000 también")
    suma = sum(t.bytes for t in lejos.trozos.values())
    print(f"los trozos        {suma:>12} bytes")
    print(f"un bit por número {4_000_000_000 // 8 + 1:>12} bytes")


def umbral():
    print("números    lista     mapa   elige")
    for n in (100, 1000, 4000, 4096, 4097, 8000, 65536):
        t = trozo(set(range(n)))
        que = "lista" if isinstance(t, Lista) else "mapa"
        print(f"{n:>7}{2 * n:>9}{8192:>9}   {que}")


def comprobar():
    azar = Random(2016)
    casos = {}
    for vez in range(100):
        conjuntos = []
        for _ in range(2):
            c = set()
            for alto in range(3):
                n = azar.choice((0, 5, 300, 4096, 4097, 20000))
                c |= {alto << 16 | x for x in azar.sample(range(65536), n)}
            conjuntos.append(c)
        a, b = conjuntos
        ra, rb = Roaring(a), Roaring(b)
        for x in ra.trozos.keys() & rb.trozos.keys():
            tipos = sorted((type(ra.trozos[x]).__name__,
                            type(rb.trozos[x]).__name__))
            casos[" y ".join(tipos)] = casos.get(" y ".join(tipos), 0) + 1
        corte, suma = interseccion(ra, rb), union(ra, rb)
        assert corte.trozos.keys() == Roaring(a & b).trozos.keys()
        for r, bueno in ((corte, a & b), (suma, a | b)):
            assert len(r) == len(bueno)
            for x in azar.sample(range(3 << 16), 200):
                assert (x in r) == (x in bueno)
            for t in r.trozos.values():
                assert isinstance(t, Mapa) == (t.cuantos > TOPE)
    for tipos, veces in sorted(casos.items()):
        print(f"{tipos:<14}{veces:>4} parejas de trozos")
    print("100 intersecciones y 100 uniones, todas bien")


{"dibujo": dibujo, "umbral": umbral,
 "comprobar": comprobar}[sys.argv[1]]()
