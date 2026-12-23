"""Ordenar una lista arrastrando elementos, moviendo los menos posibles."""


# region: cadena
def la_mas_larga(a):
    """La subsecuencia creciente más larga de `a`."""
    largo, viene_de = [], []
    for j, x in enumerate(a):
        antes = [i for i in range(j) if a[i] < x]
        mejor = max(antes, key=lambda i: largo[i], default=None)
        largo.append(1 if mejor is None else largo[mejor] + 1)
        viene_de.append(mejor)
    j = max(range(len(a)), key=lambda j: largo[j])
    quietos = []
    while j is not None:
        quietos.append(a[j])
        j = viene_de[j]
    return largo, quietos[::-1]
# endregion


def movimientos(cuantos):
    """De cada orden, cuántos arrastres lo separan del bueno. Se
    prueban todos, de uno en uno, empezando por el que está ordenado."""
    ordenada = tuple(range(cuantos))
    lejos, frontera = {ordenada: 0}, [ordenada]
    for lista in frontera:
        for i, x in enumerate(lista):
            resto = lista[:i] + lista[i + 1:]
            for k in range(cuantos):
                otra = resto[:k] + (x,) + resto[k:]
                if otra not in lejos:
                    lejos[otra] = lejos[lista] + 1
                    frontera.append(otra)
    return lejos


lista = [4, 1, 8, 5, 2, 6, 3, 7]
largo, quietos = la_mas_larga(lista)
print("el orden de ahora ", *lista)
print("acabando en cada  ", *largo)
print("no hay que mover  ", *quietos)

lejos = movimientos(7)
bien = sum(van == 7 - len(la_mas_larga(orden)[1])
           for orden, van in lejos.items())
print(f"con siete canciones, en {bien} de {len(lejos)} órdenes"
      " basta con mover las demás")
