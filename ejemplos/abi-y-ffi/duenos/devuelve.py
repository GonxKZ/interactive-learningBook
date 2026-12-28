from ctypes import CDLL, c_void_p, string_at

textos = CDLL('./libtextos.so')
textos.describe.restype = c_void_p
textos.describe_libera.argtypes = [c_void_p]

# region: describe
def describe(casilla):
    direccion = textos.describe(casilla)
    try:
        return string_at(direccion).decode()
    finally:
        textos.describe_libera(direccion)
# endregion

for casilla in range(1000):
    texto = describe(casilla)
print(repr(texto), 'y quedan', textos.textos_vivos(), 'sin liberar')
