from itertools import permutations

def con_una_celda(orden):
    celda = {"v": 3}
    def doblar(): celda["v"] = celda["v"] * 2
    def frenar(): celda["v"] = celda["v"] - 1
    tareas = {"doblar": doblar, "frenar": frenar}
    for nombre in orden:
        tareas[nombre]()
    return celda["v"]

def sin_celda(orden):
    v = 3
    tareas = {"doblar": lambda: v * 2, "frenar": lambda: v - 1}
    resultados = {nombre: tareas[nombre]() for nombre in orden}
    return resultados["doblar"], resultados["frenar"]

for orden in permutations(["doblar", "frenar"]):
    print(" y luego ".join(orden), "->", con_una_celda(orden), "con la celda,",
          sin_celda(orden), "sin ella")
