"""Contestar un problema de síes y noes con un programa que solo sabe
buscar gente que se lleve bien."""

import random
from itertools import combinations, product


# region: dibuja
def dibuja(clausulas):
    """Un punto por cada palabra de cada cláusula. Hay raya entre los de
    la misma cláusula, y entre `x` y «no x» estén donde estén."""
    puntos = [(n, v, vale) for n, clausula in enumerate(clausulas)
              for v, vale in clausula]
    rayas = {(i, j) for i, j in combinations(range(len(puntos)), 2)
             if puntos[i][0] == puntos[j][0]
             or (puntos[i][1] == puntos[j][1]
                 and puntos[i][2] != puntos[j][2])}
    return puntos, rayas
# endregion


# region: sin-rayas
def sin_rayas(cuantos, quedan, rayas):
    """`cuantos` puntos de los que quedan, sin rayas entre ellos."""
    if cuantos == 0:
        return []
    for n in range(len(quedan) - cuantos + 1):
        p, resto = quedan[n], quedan[n + 1:]
        sale = sin_rayas(cuantos - 1,
                         [q for q in resto if (p, q) not in rayas], rayas)
        if sale is not None:
            return [p, *sale]
    return None
# endregion


# region: resuelve
def resuelve(clausulas):
    puntos, rayas = dibuja(clausulas)
    elegidos = sin_rayas(len(clausulas), range(len(puntos)), rayas)
    if elegidos is None:
        return None
    return {puntos[p][1]: puntos[p][2] for p in elegidos}
# endregion


def cumple(valores, clausulas):
    # Lo que no se ha elegido puede valer cualquier cosa.
    return all(any(valores.get(v, vale) == vale for v, vale in clausula)
               for clausula in clausulas)


def en_letra(clausula):
    return "(" + " o ".join(("" if vale else "no ") + v
                            for v, vale in clausula) + ")"


condiciones = [[("queso", True), ("tomate", True), ("atún", True)],
               [("queso", False), ("tomate", False)],
               [("atún", False), ("queso", True)],
               [("tomate", True), ("atún", False)]]
puntos, rayas = dibuja(condiciones)
print("\ny ".join(en_letra(c) for c in condiciones))
print(f"son {len(puntos)} puntos y {len(rayas)} rayas,"
      f" y hay que elegir {len(condiciones)}")
print("sale:", ", ".join(("con " if vale else "sin ") + que
                         for que, vale in resuelve(condiciones).items()))

azar, iguales, con_solucion = random.Random(3), 0, 0
for _ in range(500):
    clausulas = [[(v, azar.random() < 0.5)
                  for v in azar.sample("abcd", azar.choice((2, 3)))]
                 for _ in range(11)]
    hay = any(cumple(dict(zip("abcd", valores)), clausulas)
              for valores in product((False, True), repeat=4))
    sale = resuelve(clausulas)
    con_solucion += hay
    iguales += (sale is not None) == hay and (
        sale is None or cumple(sale, clausulas))
print(f"\n500 encargos al azar, {con_solucion} con solución;"
      f" acierta en {iguales}")
