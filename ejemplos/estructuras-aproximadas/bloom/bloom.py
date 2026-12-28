import sys
from hashlib import blake2b
from math import exp, log


# region: filtro
def dos_hashes(clave):
    h = blake2b(clave.encode(), digest_size=16).digest()
    return int.from_bytes(h[:8]), int.from_bytes(h[8:]) | 1


class Bloom:
    def __init__(self, m, k):
        self.m, self.k = m, k
        self.bits = bytearray(m)  # un byte por bit, para que se lea bien

    def sitios(self, clave):
        a, b = dos_hashes(clave)
        return [(a + i * b) % self.m for i in range(self.k)]

    def mete(self, clave):
        for sitio in self.sitios(clave):
            self.bits[sitio] = 1

    def quiza(self, clave):
        return all(self.bits[sitio] for sitio in self.sitios(clave))
# endregion


# region: formula
def formula(m, n, k):
    unos = 1 - exp(-k * n / m)
    return unos**k
# endregion


# region: en-una-linea
def en_una_linea(b, k):
    """La media entre las líneas, según las claves que les caigan."""
    tocan, suma = 512 / b, 0
    probabilidad = exp(-tocan)  # de que no caiga ninguna
    for claves in range(1, 600):
        probabilidad *= tocan / claves
        suma += probabilidad * formula(512, claves, k)
    return suma
# endregion


def por_ciento(x):
    return f"{100 * x:.3f}".replace(".", ",") + " %"


def lleno(m, n, k):
    filtro = Bloom(m, k)
    for i in range(n):
        filtro.mete(f"dentro {i}")
    return filtro


def tasa(filtro, consultas=200_000):
    van = sum(filtro.quiza(f"fuera {i}") for i in range(consultas))
    return van / consultas


def treinta_y_dos():
    filtro = Bloom(32, 3)
    for clave in ("123456", "futbol", "tequiero"):
        filtro.mete(clave)
        print(f"{clave:<10}{filtro.sitios(clave)}")
        print("".join(map(str, filtro.bits)))
    print()
    for clave in ("futbol", "girasol", "farola", "farola50"):
        sitios = filtro.sitios(clave)
        bits = [filtro.bits[sitio] for sitio in sitios]
        dice = "quizá" if filtro.quiza(clave) else "no"
        print(f"{clave:<10}{str(sitios):<13}{bits}  {dice}")


class PorBloques(Bloom):
    def sitios(self, clave):
        a, b = dos_hashes(clave)
        bloque = a % (self.m // 8) * 8  # aquí los bloques son de 8 bits
        salto = a >> 32 | 1
        return [bloque + (b + i * salto) % 8 for i in range(self.k)]


def en_bloques():
    filtro = PorBloques(32, 3)
    for clave in ("123456", "futbol", "tequiero"):
        filtro.mete(clave)
        print(f"{clave:<10}{filtro.sitios(clave)}")
    bits = "".join(map(str, filtro.bits))
    print(" ".join(bits[i:i + 8] for i in range(0, 32, 8)))
    for clave in ("girasol", "farola", "farola50"):
        dice = "quizá" if filtro.quiza(clave) else "no"
        print(f"{clave:<10}{filtro.sitios(clave)}  {dice}")


def lineas():
    print("en una línea, con diez bits por clave y k = 7")
    for claves in (35, 51, 70):
        falla = por_ciento(formula(512, claves, 7))
        print(f"  {claves} claves {falla:>9}")
    print("bits/clave   k  por todo  en una línea  bits de más")
    for b in (6, 10, 16, 24):
        k = round(log(2) * b)
        una, otra, mas = formula(b, 1, k), en_una_linea(b, k), b
        while en_una_linea(mas, k) > una:
            mas += 0.01
        extra = f"{100 * (mas / b - 1):.0f} %"
        print(f"{b:>10}{k:>4}{por_ciento(una):>10}{por_ciento(otra):>14}"
              f"{extra:>13}")


def cuantos():
    n = 100_000
    print(" k   a uno    medida    fórmula")
    for k in (1, 2, 3, 4, 5, 6, 7, 8, 10, 14):
        filtro = lleno(10 * n, n, k)
        unos = sum(filtro.bits) / filtro.m
        print(f"{k:2} {100 * unos:>5.0f} %   {por_ciento(tasa(filtro)):>7}"
              f"   {por_ciento(formula(filtro.m, n, k)):>7}")


def memoria():
    n = 100_000
    print("bits por clave   k    medida   0,6185^bits")
    for bits in (4, 6, 8, 10, 12, 16):
        k = round(log(2) * bits)
        medida = tasa(lleno(bits * n, n, k))
        print(f"{bits:>14} {k:>3}  {por_ciento(medida):>8}"
              f"  {por_ciento(0.6185**bits):>8}")


def pasarse():
    filtro = Bloom(1_000_000, 7)
    metidas = 0
    print("claves metidas   bits a uno    medida")
    for hasta in (50_000, 100_000, 200_000, 400_000, 800_000):
        while metidas < hasta:
            filtro.mete(f"dentro {metidas}")
            metidas += 1
        unos = sum(filtro.bits) / filtro.m
        print(f"{hasta:>14}   {100 * unos:>8.0f} %"
              f"  {por_ciento(tasa(filtro)):>8}")


def borrar():
    n = 100_000
    filtro = lleno(10 * n, n, 7)
    for quitadas in range(1, 1001):
        for sitio in filtro.sitios(f"dentro {quitadas - 1}"):
            filtro.bits[sitio] = 0
        if quitadas in (1, 10, 100, 1000):
            pierde = sum(not filtro.quiza(f"dentro {i}")
                         for i in range(quitadas, n))
            print(f"{quitadas:>4} borradas, {pierde:>5} perdidas")


{"32": treinta_y_dos, "bloques": en_bloques, "lineas": lineas,
 "k": cuantos, "memoria": memoria, "pasarse": pasarse,
 "borrar": borrar}[sys.argv[1]]()
