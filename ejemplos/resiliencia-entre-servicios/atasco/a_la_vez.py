"""Mil clientes que se quedan sin respuesta en el mismo instante."""

import random

CLIENTES = 1000
PUEDE = 20            # peticiones que atiende el servidor cada décima


# region: esperas
def fija(intento, azar):
    return 1.0                                  # segundos


def doble(intento, azar):
    return min(16, 2 ** (intento - 1))


def doble_con_azar(intento, azar):
    return azar.uniform(0, doble(intento, azar))
# endregion


# region: vuelven
def simular(espera):
    """Cada décima atiende a los primeros y a los demás les dice que no."""
    azar = random.Random(1)
    vuelven = {}                                # décima: por qué intento van
    for _ in range(CLIENTES):
        cuando = max(1, round(espera(1, azar) * 10))
        vuelven.setdefault(cuando, []).append(1)
    llegan = []
    decima = 0
    while vuelven:
        intentos = vuelven.pop(decima, [])
        llegan.append(len(intentos))
        for intento in intentos[PUEDE:]:
            cuando = decima + max(1, round(espera(intento + 1, azar) * 10))
            vuelven.setdefault(cuando, []).append(intento + 1)
        decima += 1
    return llegan
# endregion


print(f"{'':16}{'reintentos':>11}{'en una décima':>15}{'el último, a los':>18}")
for espera in fija, doble, doble_con_azar:
    llegan = simular(espera)
    print(f"{espera.__name__:16}{sum(llegan):11}{max(llegan):15}"
          f"{len(llegan) / 10:16.0f} s")
