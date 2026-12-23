import ctypes

class Particula:
    def __init__(self):
        self.x, self.v = 0.5, 3

def sitio(p):
    """Cuántos campos caben. Lo dice el byte que sigue a la cabecera."""
    return ctypes.c_uint8.from_address(id(p) + 16).value

todas = [Particula() for i in range(40)]
print("la primera:   ", sitio(todas[0]))
print("las siguientes:", *[sitio(p) for p in todas[1:6]])
print("la última:    ", sitio(todas[-1]))
