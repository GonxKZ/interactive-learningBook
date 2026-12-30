import tracemalloc

def recuerda(n):
    def suma(x):
        return x + n
    return suma

guardadas = [None] * 1000
recuerda(0)
tracemalloc.start()
for i in range(1000):
    guardadas[i] = recuerda(7)
ocupado, _ = tracemalloc.get_traced_memory()
print("cada clausura ocupa unos", round(ocupado / 1000), "bytes")
