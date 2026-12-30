import sys

# region: tabla
def cuenta():
    for i in range(3):
        yield i

def tabla():
    for fila in range(2):
        yield from cuenta()
# endregion

t = tabla()
for _ in t:
    c = t.gi_yieldfrom               # el generador en el que está delegando
    fila, i = t.gi_frame.f_locals["fila"], c.gi_frame.f_locals["i"]
    print(f"fila {fila}, i {i}: dos objetos, de {sys.getsizeof(t)} y {sys.getsizeof(c)} bytes")
