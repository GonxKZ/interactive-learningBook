import sys
from hashlib import blake2b
from math import log2
from random import Random


def tres_hashes(clave):
    h = blake2b(clave.encode(), digest_size=24).digest()
    return [int.from_bytes(h[i:i + 8]) for i in (0, 8, 16)]


def mezcla(huella):
    h = blake2b(huella.to_bytes(4), digest_size=8).digest()
    return int.from_bytes(h)


# region: filtro
class Cuco:
    def __init__(self, cubos, caben, bits):
        self.cubos = [[] for _ in range(cubos)]  # una potencia de dos
        self.caben, self.bits = caben, bits
        self.azar = Random(1)

    def huella_y_cubo(self, clave):
        a, b, _ = tres_hashes(clave)
        return a % 2**self.bits, b % len(self.cubos)

    def el_otro(self, cubo, huella):
        return cubo ^ mezcla(huella) % len(self.cubos)

    def quiza(self, clave):
        huella, cubo = self.huella_y_cubo(clave)
        return (huella in self.cubos[cubo]
                or huella in self.cubos[self.el_otro(cubo, huella)])
# endregion

    # region: mete
    def mete(self, clave):
        huella, cubo = self.huella_y_cubo(clave)
        for sitio in (cubo, self.el_otro(cubo, huella)):
            if len(self.cubos[sitio]) < self.caben:
                self.cubos[sitio].append(huella)
                return True
        cubo = self.azar.choice((cubo, self.el_otro(cubo, huella)))
        for _ in range(500):
            cual = self.azar.randrange(self.caben)
            echada = self.cubos[cubo][cual]
            self.cubos[cubo][cual] = huella
            huella, cubo = echada, self.el_otro(cubo, echada)
            if len(self.cubos[cubo]) < self.caben:
                self.cubos[cubo].append(huella)
                return True
        return False  # la nueva está dentro, y otra se ha quedado fuera
    # endregion

    # region: quita
    def quita(self, clave):
        huella, cubo = self.huella_y_cubo(clave)
        for sitio in (cubo, self.el_otro(cubo, huella)):
            if huella in self.cubos[sitio]:
                self.cubos[sitio].remove(huella)
                return True
        return False
    # endregion


def coma(x, cifras):
    return f"{x:.{cifras}f}".replace(".", ",")


def llenar():
    print("huellas por cubo   ocupado al primer fallo")
    for caben in (1, 2, 4, 8):
        filtro, metidas = Cuco(65536 // caben, caben, 16), 0
        while filtro.mete(f"dentro {metidas}"):
            metidas += 1
        print(f"{caben:>16}   {100 * metidas / 65536:>21.0f} %")


def lleno():
    filtro, metidas = Cuco(4096, 4, 12), 0
    while filtro.mete(f"dentro {metidas}"):
        metidas += 1
    print(f"{metidas} claves dentro, y con la siguiente mete da False")
    ultima = "quizá" if filtro.quiza(f"dentro {metidas}") else "no"
    print(f"si se pregunta por ella, {ultima}")
    faltan = sum(not filtro.quiza(f"dentro {i}") for i in range(metidas))
    print(f"de las {metidas} de antes, contesta que no a {faltan}")


def tasa():
    sitios, metidas = 65536, int(0.95 * 65536)
    print("bits de huella    medida    2b/2^f"
          "   bits/clave   Bloom con esa tasa")
    for bits in (6, 8, 10, 12, 14):
        filtro = Cuco(sitios // 4, 4, bits)
        assert all(filtro.mete(f"dentro {i}") for i in range(metidas))
        consultas = 400_000
        van = sum(filtro.quiza(f"fuera {i}") for i in range(consultas))
        medida = van / consultas
        bloom = 1.44 * log2(1 / medida)
        print(f"{bits:>14}  {coma(100 * medida, 3):>6} %"
              f"  {coma(100 * 8 / 2**bits, 3):>6} %"
              f"   {coma(bits * sitios / metidas, 1):>10}"
              f"   {coma(bloom, 1):>18}")


def quitar():
    filtro, n = Cuco(16384, 4, 12), 60_000
    for i in range(n):
        filtro.mete(f"dentro {i}")
    for i in range(n // 2):
        filtro.quita(f"dentro {i}")
    quedan = range(n // 2, n)
    faltan = sum(not filtro.quiza(f"dentro {i}") for i in quedan)
    print(f"borradas {n // 2} que estaban: se pierden {faltan}")
    colados = sum(filtro.quiza(f"dentro {i}") for i in range(n // 2))
    print(f"de las borradas, {colados} siguen saliendo como quizá")
    hechos = sum(filtro.quita(f"fuera {i}") for i in range(n))
    faltan = sum(not filtro.quiza(f"dentro {i}") for i in quedan)
    print(f"borradas {n} que no estaban: quita {hechos} huellas"
          f" y se pierden {faltan}")


def repetida():
    filtro = Cuco(16384, 4, 12)
    for vez in range(1, 11):
        print(f"{vez:>2} {'cabe' if filtro.mete('futbol') else 'no cabe'}")


{"llenar": llenar, "lleno": lleno, "tasa": tasa, "quitar": quitar,
 "repetida": repetida}[sys.argv[1]]()
