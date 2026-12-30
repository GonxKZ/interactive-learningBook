import ctypes

def palabra(direccion):
    return ctypes.c_ssize_t.from_address(direccion).value

class Particula:
    pass

p = Particula()
print("primera palabra:", palabra(id(p)))
q = p
print("primera palabra:", palabra(id(p)))

print("la segunda es su tipo:", palabra(id(p) + 8) == id(Particula))
print("y la de un 5, el suyo:", palabra(id(5) + 8) == id(int))
