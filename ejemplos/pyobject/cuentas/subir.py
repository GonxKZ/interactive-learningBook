import ctypes

def cuenta(direccion):
    return ctypes.c_uint32.from_address(direccion).value

class Particula:
    pass

def mirar(p, donde):
    print(cuenta(donde), "dentro de una función")

p = Particula()
donde = id(p)
print(cuenta(donde), "recién hecha")
q = p
print(cuenta(donde), "con otro nombre")
caja = [p, p]
print(cuenta(donde), "y dos veces en una lista")
mirar(p, donde)
caja.clear()
print(cuenta(donde), "con la lista vacía")
del q
print(cuenta(donde), "sin el segundo nombre")
