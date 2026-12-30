"""El mismo programa en los cinco caminos. Este recorre el árbol y cuenta las visitas."""
SUMA = ("+", "a", "b")
visitas = 0


# region: evalua
def evalua(nodo, valores):
    global visitas
    visitas += 1
    if isinstance(nodo, str):
        return valores[nodo]
    _, izquierda, derecha = nodo
    return evalua(izquierda, valores) + evalua(derecha, valores)
# endregion


print("suma(3, 4) =", evalua(SUMA, {"a": 3, "b": 4}), "| visitas:", visitas)
visitas = s = llamadas = 0
for i in range(12):
    if i % 10:
        llamadas += 1
        s = evalua(SUMA, {"a": s, "b": i})
print("s =", s, "| llamadas:", llamadas, "| visitas:", visitas)


def hondo(niveles):
    """a + b + b + b…, con cada suma dentro de la siguiente."""
    nodo = "a"
    for _ in range(niveles):
        nodo = ("+", nodo, "b")
    return nodo


for niveles in (100, 10_000):
    try:
        print(f"{niveles} sumas, una dentro de otra:", evalua(hondo(niveles), {"a": 1, "b": 1}))
    except RecursionError:
        print(f"{niveles} sumas, una dentro de otra: se acaba la pila")
