import sys

def contar(hasta):
    n = 0
    while n < hasta:
        yield n
        n += 1

def muchas():
    a = b = c = d = e = f = g = h = 0
    yield a

pasos = contar(3)
print("aún no ha empezado:", pasos.gi_frame.f_locals)
next(pasos)
next(pasos)
print("a la mitad:        ", pasos.gi_frame.f_locals)
print("dos variables: ", sys.getsizeof(pasos), "bytes")
print("ocho variables:", sys.getsizeof(muchas()), "bytes")
