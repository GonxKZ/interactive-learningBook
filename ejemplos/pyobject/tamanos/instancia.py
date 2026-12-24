import ctypes, sys, weakref

def palabra(direccion):
    return ctypes.c_size_t.from_address(direccion).value

class Particula:
    pass

p = Particula()
print("con lo de delante:", sys.getsizeof(p))
print("sin lo de delante:", p.__sizeof__())

debil = weakref.ref(p)
campos = p.__dict__
inicio = id(p)
print("a -32, la referencia débil:", palabra(inicio - 32) == id(debil))
print("a -24, el diccionario:     ", palabra(inicio - 24) == id(campos))
