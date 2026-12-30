def cuenta():
    try:
        for i in range(3):
            yield i
    finally:
        print("  cuenta se acaba, y todavía iba por el", i)

def tabla():
    try:
        for fila in range(2):
            yield from cuenta()
    finally:
        print("  tabla se acaba, y todavía iba por la fila", fila)

t = tabla()
next(t), next(t), next(t)
print("la suelto")
t = None
print("ya no queda nada")
