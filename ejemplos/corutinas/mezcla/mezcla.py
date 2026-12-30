def recorre(arbol):
    if arbol is not None:
        izquierda, clave, derecha = arbol
        yield from recorre(izquierda)
        yield clave
        yield from recorre(derecha)

# region: mezcla
def mezcla(uno, otro):
    a, b = recorre(uno), recorre(otro)
    x, y = next(a, None), next(b, None)
    while x is not None or y is not None:
        if y is None or (x is not None and x < y):
            print("del primero:", x)
            x = next(a, None)
        else:
            print("del segundo:", y)
            y = next(b, None)
# endregion

def hoja(clave):
    return None, clave, None

mezcla((hoja(1), 4, hoja(9)), (hoja(2), 3, hoja(10)))
