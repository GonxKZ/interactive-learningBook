import ctypes, prestar

def cuenta(direccion):
    return ctypes.c_uint32.from_address(direccion).value

class Particula:
    pass

for funcion in prestar.bien, prestar.fuga:
    p = Particula()
    caja = [p]
    donde = id(p)
    for vez in range(100):
        funcion(caja)
    print(funcion.__name__, "->", cuenta(donde), "referencias")
