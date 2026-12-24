"""Un vídeo de 90 minutos, y cuánta gente ha visto cada segundo."""

import random

SEGUNDOS = 90 * 60


def cambia(t, k, cuanto):
    toca = 0
    while k < len(t):
        t[k] += cuanto
        k += k & -k
        toca += 1
    return toca


def suma(t, k):
    total = 0
    while k > 0:
        total += t[k]
        k -= k & -k
    return total


# region: escalones
escalones = [0] * (SEGUNDOS + 2)


def ve(l, r):
    """Alguien ve del segundo l al r, los dos incluidos."""
    return cambia(escalones, l, 1) + cambia(escalones, r + 1, -1)


def han_visto(k):
    """Cuántos han visto el segundo k."""
    return suma(escalones, k)
# endregion


# region: dos-arboles
sobra = [0] * (SEGUNDOS + 2)


def ve_y_suma(l, r):
    ve(l, r)
    cambia(sobra, l, l - 1)
    cambia(sobra, r + 1, -r)


def vistos_hasta(k):
    """Los segundos vistos entre todos, del 1 al k."""
    return suma(escalones, k) * k - suma(sobra, k)
# endregion


azar = random.Random(8)
uno_a_uno = [0] * (SEGUNDOS + 1)
for _ in range(3000):
    l = min(azar.randint(1, SEGUNDOS), azar.randint(1, SEGUNDOS))
    r = azar.randint(l, SEGUNDOS)
    ve_y_suma(l, r)
    for k in range(l, r + 1):
        uno_a_uno[k] += 1

assert all(han_visto(k) == uno_a_uno[k] for k in range(1, SEGUNDOS + 1))
van = 0
for k in range(1, SEGUNDOS + 1):
    van += uno_a_uno[k]
    assert vistos_hasta(k) == van
print("3000 personas, y coincide en los 5400 segundos")
print("han visto el minuto 45:", han_visto(45 * 60))
print("segundos vistos del 10:00 al 20:00:",
      vistos_hasta(1200) - vistos_hasta(600))
print("ver una hora entera cambia", ve(601, 4200), "casillas")
