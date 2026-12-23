import sys
from collections import Counter

propio, incluido = Counter(), Counter()
total = 0
# region: contar
for linea in open(sys.argv[1]):
    pila, veces = linea.rsplit(" ", 1)
    funciones = pila.split(";")
    veces = int(veces)
    total += veces
    propio[funciones[-1]] += veces
    for funcion in set(funciones):  # una vez cada una, aunque se repita
        incluido[funcion] += veces
# endregion
print(f"{'':12}{'propio':>8}{'incluido':>10}")
for funcion, veces in incluido.most_common():
    print(f"{funcion:12}{propio[funcion] / total:>8.0%}{veces / total:>10.0%}")
