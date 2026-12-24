import ctypes

def palabra(direccion):
    return ctypes.c_size_t.from_address(direccion).value

a = []
b = []
# Los dos bits bajos de cada puntero son marcas, y se quitan.
siguiente = palabra(id(a) - 16) & ~3
anterior = palabra(id(b) - 8) & ~3
print("detrás de a va b:", siguiente == id(b) - 16)
print("delante de b, a: ", anterior == id(a) - 16)
