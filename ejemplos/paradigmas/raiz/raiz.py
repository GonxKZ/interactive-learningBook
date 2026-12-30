def aproximaciones(n, a):
    while True:
        print("  produce", a)
        yield a
        a = (a + n / a) / 2

def la_primera_estable(sucesion, margen):
    anterior = next(sucesion)
    for actual in sucesion:
        if abs(actual - anterior) <= margen:
            return actual
        anterior = actual

print("√2 =", la_primera_estable(aproximaciones(2, 1.0), 0.001))
