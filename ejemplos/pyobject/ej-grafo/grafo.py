import ctypes, gc

class Nodo:
    pass

gc.collect()
gc.disable()

# region: grafo
a, b, c, d = Nodo(), Nodo(), Nodo(), Nodo()
a.uno, a.otro = b, c
b.uno = a
c.uno = d
d.uno = c
donde = {"a": id(a), "b": id(b), "c": id(c), "d": id(d)}
del a, b, c
# endregion

def cuenta(direccion):
    return ctypes.c_uint32.from_address(direccion).value

print({nombre: cuenta(donde[nombre]) for nombre in donde})
print("se lleva", gc.collect())
