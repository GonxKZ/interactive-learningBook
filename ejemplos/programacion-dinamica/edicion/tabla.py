"""La misma tabla, rellenada por filas, y el camino que la explica."""

A, B = "maceta", "carpeta"


# region: rellenar
def tabla(a, b):
    d = [[i + j for j in range(len(b) + 1)] for i in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            d[i][j] = min(d[i - 1][j] + 1,
                          d[i][j - 1] + 1,
                          d[i - 1][j - 1] + (a[i - 1] != b[j - 1]))
    return d
# endregion


# region: volver
def cambios(a, b, d):
    """Vuelve desde la última casilla preguntando de dónde salió."""
    i, j, hechos = len(a), len(b), []
    while i or j:
        if (i and j and
                d[i][j] == d[i - 1][j - 1] + (a[i - 1] != b[j - 1])):
            i, j = i - 1, j - 1
            if a[i] != b[j]:
                hechos.append(f"cambiar la {a[i]} por una {b[j]}")
        elif i and d[i][j] == d[i - 1][j] + 1:
            i -= 1
            hechos.append(f"quitar la {a[i]}")
        else:
            j -= 1
            hechos.append(f"poner una {b[j]}")
    return hechos[::-1]
# endregion


d = tabla(A, B)
print("    " + "".join(f"{letra:>3}" for letra in " " + B))
for letra, fila in zip(" " + A, d):
    print(f"{letra:>4}" + "".join(f"{n:3}" for n in fila))
print()
for cambio in cambios(A, B, d):
    print(cambio)
