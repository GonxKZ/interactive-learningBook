"""Cuántas historias pequeñas permite cada promesa."""

from itertools import combinations, product

from historia import Op
from lineal import lineal
from modelos import causal, secuencial


def historias():
    """Dos clientes, dos operaciones cada uno, dos datos, y todas las
    maneras de que se pisen o no. Nadie escribe dos veces lo mismo."""
    for cortes in tiempos():
        for formas in product("xy", ("escribe", "lee"), repeat=4):
            pares = [*zip(formas[::2], formas[1::2])]
            # Escriben 1, 2, 3 o 4, y leen 0 o algo escrito en su dato.
            puede = [[i + 1] if que == "escribe" else
                     [0, *(j + 1 for j, otro in enumerate(pares)
                           if otro == (dato, "escribe"))]
                     for i, (dato, que) in enumerate(pares)]
            for valores in product(*puede):
                yield [Op("ab"[i // 2], *cortes[i], que, dato, valor)
                       for i, ((dato, que), valor)
                       in enumerate(zip(pares, valores))]


def tiempos():
    """Los ocho instantes, mezclados de todas las maneras posibles."""
    for de_ana in combinations(range(8), 4):
        de_bea = [t for t in range(8) if t not in de_ana]
        yield [de_ana[:2], de_ana[2:], de_bea[:2], de_bea[2:]]


cuentas = {}
total = 0
for ops in historias():
    total += 1
    tres = tuple(bool(vale(ops)) for vale in (lineal, secuencial, causal))
    cuentas[tres] = cuentas.get(tres, 0) + 1
print(f"{total} historias")
print("linealizable  secuencial  causal")
for tres, cuantas in sorted(cuentas.items(), reverse=True):
    print(f"{'sí' if tres[0] else 'no':>7}{'sí' if tres[1] else 'no':>13}"
          f"{'sí' if tres[2] else 'no':>10}   {cuantas:8}")
