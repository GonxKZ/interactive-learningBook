from itertools import count, islice

# region: consume
def la_primera_estable(sucesion, margen):
    anterior = next(sucesion)
    for actual in sucesion:
        if abs(actual - anterior) <= margen:
            return actual
        anterior = actual
# endregion

# region: produce
def pendientes(f, x):
    h = 1.0
    while True:
        yield (f(x + h) - f(x)) / h
        h = h / 2
# endregion

def cubo(x):
    return x**3

print("primeras cuatro:", list(islice(pendientes(cubo, 2.0), 4)))
print("con margen 0.001:", la_primera_estable(pendientes(cubo, 2.0), 0.001))
for n, p in zip(count(1), pendientes(cubo, 2.0)):
    if n in (10, 27, 53):
        print(f"la número {n}: {p}")
    if n == 53:
        break
