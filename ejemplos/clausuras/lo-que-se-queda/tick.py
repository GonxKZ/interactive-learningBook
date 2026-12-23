import tracemalloc

avisos = []

def cada_segundo(f):
    avisos.append(f)

def abre_ventana():
    imagen = bytearray(1_000_000)
    cada_segundo(lambda: len(imagen))

tracemalloc.start()
for ventana in range(1, 101):
    abre_ventana()
    if ventana in (1, 10, 100):
        ocupado, _ = tracemalloc.get_traced_memory()
        print(f"{ventana:3} ventanas abiertas y cerradas: {ocupado / 1e6:.1f} millones de bytes")
