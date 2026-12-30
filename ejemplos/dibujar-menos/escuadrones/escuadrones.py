"""Diez mil aviones que casi siempre son cien escuadrones."""
import hashlib
import math

AVIONES = 100


# region: avion
def avion(semilla, i):
    """El avión `i` sale siempre igual de la semilla de su escuadrón."""
    h = hashlib.blake2b(f"{semilla}/{i}".encode(), digest_size=3).digest()
    return {"x": h[0] - 128, "y": h[1] % 40, "z": h[2] - 128,
            "piloto": h[0] % 7, "roto": False}
# endregion


# region: escuadron
class Escuadron:
    def __init__(self, semilla, distancia):
        self.semilla, self.distancia = semilla, distancia
        self.rotos = 0       # el recuerdo, un bit por avión
        self.aviones = None  # solo existen de cerca

    def acercate(self):
        self.aviones = [avion(self.semilla, i) for i in range(AVIONES)]
        for i, a in enumerate(self.aviones):
            a["roto"] = bool(self.rotos >> i & 1)

    def alejate(self):
        self.rotos = sum(
            a["roto"] << i for i, a in enumerate(self.aviones))
        self.aviones = None
# endregion


# region: ritmo
def por_segundo(distancia):
    """Cuántas cosas hay que mover, y cuántas veces por segundo."""
    if distancia < 1000:
        return AVIONES, 50  # cada avión por su cuenta
    if distancia < 5000:
        return 1, 10        # el escuadrón entero
    return 1, 1
# endregion


def con_punto(n):
    return f"{n:,}".replace(",", "\u202f") if n >= 10000 else str(n)


cien = [Escuadron(n, 400 + 97 * n) for n in range(100)]
todos = 100 * AVIONES * 50
cuenta = [por_segundo(e.distancia) for e in cien]
print(f"todos los aviones a 50 veces por segundo: {con_punto(todos)} pasos")
for nombre, veces in (("aviones sueltos", 50), ("escuadrones cerca", 10),
                      ("escuadrones lejos", 1)):
    estos = [cosas for cosas, v in cuenta if v == veces]
    print(f"  {nombre:18} {sum(estos):4}, {con_punto(sum(estos) * veces):>6}"
          " pasos por segundo")
print(f"  en total {con_punto(sum(a * b for a, b in cuenta))}")

uno = cien[0]
uno.acercate()
for i in (3, 14, 15, 92):
    uno.aviones[i]["roto"] = True
antes = uno.aviones
uno.alejate()
uno.acercate()
print(f"un escuadrón se va y vuelve: "
      f"{'los mismos aviones y las mismas averías' if uno.aviones == antes else 'NO COINCIDEN'}")
print(f"mientras está lejos, de sus {AVIONES} aviones se guardan "
      f"{math.ceil(AVIONES / 8)} bytes y la semilla")
