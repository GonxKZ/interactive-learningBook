import tracemalloc

def pico(calcula):
    tracemalloc.start()
    resultado = calcula()
    _, maximo = tracemalloc.get_traced_memory()
    tracemalloc.stop()
    return resultado, maximo

N = 1_000_000
de_lista, con_lista = pico(lambda: sum([x * x for x in range(N)]))
de_generador, con_generador = pico(lambda: sum(x * x for x in range(N)))
print("dan lo mismo:", de_lista == de_generador)
print(f"con la lista, {con_lista / 1e6:.1f} millones de bytes a la vez")
print(f"con el generador, menos de {-(-con_generador // 1000)} mil")
