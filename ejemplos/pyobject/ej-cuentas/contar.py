import ctypes

def cuenta(direccion):
    return ctypes.c_uint32.from_address(direccion).value

class Particula:
    pass

# region: programa
p = Particula()
donde = id(p)
cajas = [[p], [p, p], []]
copia = cajas.copy()
cajas[2] = cajas[1]
q = p
p = None
# endregion
print(cuenta(donde))
del cajas
print(cuenta(donde))
