import gc, sys

generaciones = []

def anotar(fase, datos):
    if fase == "stop":
        generaciones.append(datos["generation"])

gc.callbacks.append(anotar)
for i in range(100_000):
    a = []
    b = [a]
    a.append(b)

print("Python", sys.version.split()[0], "umbrales", gc.get_threshold())
print("ha recolectado", len(generaciones), "veces")
print("generaciones:", set(generaciones))
