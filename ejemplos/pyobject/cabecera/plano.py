import ctypes

def palabra(direccion):
    return ctypes.c_size_t.from_address(direccion).value

def byte(direccion):
    return ctypes.c_uint8.from_address(direccion).value

class Particula:
    def __init__(self):
        self.x = 0.5
        self.v = 3

# Las primeras de una clase tienen más sitio, así que se mira la última.
todas = [Particula() for i in range(40)]
p = todas[-1]
print("sitio para", byte(id(p) + 16), "y ocupados", byte(id(p) + 17))
print("a +24 está v:", palabra(id(p) + 24) == id(p.v))
print("a +32 está x:", ctypes.c_double.from_address(
    palabra(id(p) + 32) + 16).value)
print("a +40, nada:", palabra(id(p) + 40))

cinco = 5
print("marcas del 5:", byte(id(cinco) + 6))
print("etiqueta del 5:", palabra(id(cinco) + 16))
