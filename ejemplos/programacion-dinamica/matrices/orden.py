"""En qué orden multiplicar una fila de matrices."""

# region: medidas
# A es de 50 × 20, B de 20 × 1, C de 1 × 10 y D de 10 × 100.
LADOS = [50, 20, 1, 10, 100]
# endregion


# region: tabla
def mejor_orden(lados):
    """coste[i][j]: lo menos que cuesta multiplicar de la i a la j."""
    n = len(lados) - 1
    coste = [[0] * n for _ in range(n)]
    corte = [[0] * n for _ in range(n)]
    for largo in range(1, n):               # primero los trozos cortos
        for i in range(n - largo):
            j = i + largo
            coste[i][j], corte[i][j] = min(
                (coste[i][k] + coste[k + 1][j]
                 + lados[i] * lados[k + 1] * lados[j + 1], k)
                for k in range(i, j))
    return coste, corte
# endregion


def escrito(corte, i, j):
    if i == j:
        return "ABCDEFGH"[i]
    k = corte[i][j]
    return f"({escrito(corte, i, k)}{escrito(corte, k + 1, j)})"


def la_mas_barata_primero(lados):
    """En cada paso, la multiplicación que cueste menos."""
    lados, letras = list(lados), list("ABCDEFGH"[:len(lados) - 1])
    total = 0
    while len(letras) > 1:
        cuesta, i = min((lados[i] * lados[i + 1] * lados[i + 2], i)
                        for i in range(len(letras) - 1))
        total += cuesta
        letras[i:i + 2] = [f"({letras[i]}{letras[i + 1]})"]
        del lados[i + 1]
    return total, letras[0]


def multiplica(escrito, lados):
    """Hace de verdad los productos y cuenta las multiplicaciones."""
    van = 0

    def producto(x, y):
        nonlocal van
        van += len(x) * len(y) * len(y[0])
        return [[sum(a * b for a, b in zip(fila, columna))
                 for columna in zip(*y)] for fila in x]

    pila = []
    for letra in escrito:
        if letra == ")":
            y, x = pila.pop(), pila.pop()
            pila.append(producto(x, y))
        elif letra != "(":
            n = "ABCDEFGH".index(letra)
            pila.append([[(f * 7 + c * 3 + n) % 10
                          for c in range(lados[n + 1])]
                         for f in range(lados[n])])
    return pila[0], van


coste, corte = mejor_orden(LADOS)
bueno = escrito(corte, 0, len(LADOS) - 2)
_, voraz = la_mas_barata_primero(LADOS)
resultados = []
for nombre, orden in (("de derecha a izquierda", "(A(B(CD)))"),
                      ("la más barata primero", voraz),
                      ("el de la tabla", bueno)):
    sale, van = multiplica(orden, LADOS)
    resultados.append(sale)
    print(f"{nombre:24}{orden:14}{van:8,}".replace(",", " "))
print("el resultado es el mismo:", resultados.count(resultados[0]) == 3)
print()
print("     " + "".join(f"{letra:>7}" for letra in "ABCD"))
for i, letra in enumerate("ABCD"):
    print(f"{letra:>5}" + "".join(
        f"{coste[i][j] if j >= i else '':>7}" for j in range(4)))
