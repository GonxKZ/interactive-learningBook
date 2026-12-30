class Celda:
    valor = None

def suma(i, desde, hasta, termino):
    """`i` es una variable de quien llama, y `termino`, una cuenta que se rehace en cada uso."""
    total = 0
    for n in range(desde, hasta + 1):
        i.valor = n
        total = total + termino()
    return total

v = [3, -1, 4]
i = Celda()
print("suma de v[i]:       ", suma(i, 0, 2, lambda: v[i.valor]))
print("suma de v[i] * v[i]:", suma(i, 0, 2, lambda: v[i.valor] * v[i.valor]))
print("suma de i:          ", suma(i, 1, 100, lambda: i.valor))
