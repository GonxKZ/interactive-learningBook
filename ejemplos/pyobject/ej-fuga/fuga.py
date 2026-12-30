import gc, tracemalloc

class Boton:
    def __init__(self, ventana):
        self.ventana = ventana

class Ventana:
    def __init__(self):
        self.fondo = bytearray(1_000_000)
        self.boton = Boton(self)

def en_uso():
    return tracemalloc.get_traced_memory()[0] // 1_000_000

tracemalloc.start()
for vez in range(100):
    Ventana()
print("cien ventanas cerradas:", en_uso(), "MB")
gc.collect()
print("tras recolectar:", en_uso(), "MB")
