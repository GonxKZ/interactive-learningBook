"""Un cliente pregunta la hora ocho veces por una red que se atasca."""

import random

DESFASE = 37.0  # lo que le falta al reloj del cliente, en milisegundos
SERVIR = 0.2  # lo que tarda el servidor en contestar


# region: estimar
def estimar(t1, t2, t3, t4):
    """t1 y t4 los apunta el cliente. t2 y t3, el servidor."""
    red = (t4 - t1) - (t3 - t2)
    return red, ((t2 - t1) + (t3 - t4)) / 2
# endregion


def preguntar(ahora, ida, vuelta):
    t1 = ahora - DESFASE
    t2 = ahora + ida
    t3 = t2 + SERVIR
    t4 = t3 + vuelta - DESFASE
    return estimar(t1, t2, t3, t4)


azar = random.Random(5)
pruebas = []
print("   ida  vuelta |    red  desfase   error   como mucho")
for n in range(8):
    ida, vuelta = (4 + azar.expovariate(1 / 6) for _ in range(2))
    red, estimado = preguntar(1000 * n, ida, vuelta)
    pruebas.append((red, estimado))
    fila = (f"{ida:6.1f}  {vuelta:6.1f} | {red:6.1f}  {estimado:7.1f}"
            f"  {estimado - DESFASE:+6.1f}   {red / 2:10.1f}")
    print(fila.replace(".", ","))
red, estimado = min(pruebas)
print(f"la que menos tardó en la red dice {estimado:.1f}"
      f" y falla en {abs(estimado - DESFASE):.1f}".replace(".", ","))
