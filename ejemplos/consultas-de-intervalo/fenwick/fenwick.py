"""El árbol de Fenwick, casilla a casilla."""

import random


# region: dos-funciones
def suma(t, k):
    """Lo que suman los k primeros."""
    total = 0
    while k > 0:
        total += t[k]
        k -= k & -k          # quita el último 1
    return total


def cambia(t, k, cuanto):
    """Le suma `cuanto` al que está en el sitio k, contando desde 1."""
    while k < len(t):
        t[k] += cuanto
        k += k & -k          # suma el último 1
# endregion


def paradas(k, hasta):
    """Por dónde pasa `cambia` si hay `hasta` casillas, o `suma` sin él."""
    pasa = []
    while 0 < k <= (hasta or k):
        pasa.append(k)
        k += k & -k if hasta else -(k & -k)
    return pasa


print("casilla  en binario  guarda la suma de")
for k in range(1, 17):
    desde = k - (k & -k) + 1
    print(f"{k:7}       {k:05b}  ",
          f"{k}" if desde == k else f"{desde} a {k}")
print("\nsumar los 13 primeros:", *paradas(13, None))
print("cambiar el 5:         ", *paradas(5, 16))

azar, n = random.Random(1), 525_600
t, a = [0] * (n + 1), [0] * (n + 1)
for _ in range(2000):
    k, cuanto = azar.randint(1, n), azar.randint(-99, 99)
    cambia(t, k, cuanto)
    a[k] += cuanto
assert all(suma(t, k) == sum(a[:k + 1])
           for k in [0, n, *(azar.randint(1, n) for _ in range(20))])
mas_suma = max(range(1, n + 1), key=int.bit_count)
mas_cambia = max(len(paradas(k, n)) for k in range(1, n + 1, 2))
print(f"\ncon {n} casillas, sumar mira como mucho {mas_suma.bit_count()}")
print(f"y cambiar una toca como mucho {mas_cambia}")
