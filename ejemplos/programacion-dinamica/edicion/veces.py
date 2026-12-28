"""La distancia entre dos palabras, preguntando lo mismo una y otra vez."""

from collections import Counter

A, B = "maceta", "carpeta"
calculos = Counter()


# region: tal-cual
def distancia(i, j):
    """Cuántas letras hay que quitar, poner o cambiar para pasar de las
    `i` primeras de A a las `j` primeras de B."""
    calculos[i, j] += 1
    if i == 0 or j == 0:
        return i + j
    quitar = distancia(i - 1, j) + 1
    poner = distancia(i, j - 1) + 1
    cambiar = distancia(i - 1, j - 1) + (A[i - 1] != B[j - 1])
    return min(quitar, poner, cambiar)
# endregion


# region: con-memoria
sabidas = {}


def distancia_con_memoria(i, j):
    if (i, j) not in sabidas:
        calculos[i, j] += 1
        if i == 0 or j == 0:
            sabidas[i, j] = i + j
        else:
            sabidas[i, j] = min(
                distancia_con_memoria(i - 1, j) + 1,
                distancia_con_memoria(i, j - 1) + 1,
                distancia_con_memoria(i - 1, j - 1)
                + (A[i - 1] != B[j - 1]))
    return sabidas[i, j]
# endregion


for nombre, como in ("sin memoria", distancia), (
        "con memoria", distancia_con_memoria):
    calculos.clear()
    sale = como(len(A), len(B))
    print(f"{nombre}: de {A} a {B} hay {sale} cambios,"
          f" y {calculos.total()} cálculos")
    print("       " + "".join(f"{letra:>6}" for letra in " " + B))
    for i, letra in enumerate(" " + A):
        print(f"{letra:>7}" + "".join(f"{calculos[i, j]:6}"
                                     for j in range(len(B) + 1)))
    print()
