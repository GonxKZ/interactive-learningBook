def cuenta():
    try:
        for i in range(3):
            yield i
    finally:
        print("  cuenta: se acaba, y todavía iba por el", i)

def tabla():
    for fila in range(2):
        yield from cuenta()

t = tabla()
next(t), next(t)
print("la suelto")
t = None
print("ya no queda nada")
