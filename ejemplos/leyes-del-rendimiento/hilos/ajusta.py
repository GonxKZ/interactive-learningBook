import sys


# region: ajusta
def ley(p, sigma, kappa):
    return p / (1 + sigma * (p - 1) + kappa * p * (p - 1))


def error(puntos, sigma, kappa):
    return sum((c - ley(p, sigma, kappa)) ** 2 for p, c in puntos)


def ajusta(puntos):
    """Prueba todos los pares con tres decimales."""
    pares = ((s / 1000, k / 1000) for s in range(1001) for k in range(201))
    return min(pares, key=lambda par: error(puntos, *par))
# endregion


puntos = [tuple(map(float, linea.split())) for linea in sys.stdin]
todos, primeros = ajusta(puntos), ajusta(puntos[:4])
print("hilos  medido  con todos  con los cuatro primeros")
for p, c in puntos:
    print(f"{p:5.0f} {c:7.2f} {ley(p, *todos):10.2f}"
          f" {ley(p, *primeros):24.2f}")
for nombre, (sigma, kappa) in (("todos", todos), ("cuatro", primeros)):
    tope = ((1 - sigma) / kappa) ** 0.5
    print(f"{nombre + ':':7} σ = {sigma:.3f}, κ = {kappa:.3f}, "
          f"máximo con {tope:.1f} hilos")
