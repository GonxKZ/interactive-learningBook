def va_a_la_derecha(v):
    return v > 0

def cuadrado(v):
    return v * v

velocidades = (3, -1, 4, -1, 5, -9, 2, -6)
print(sum(map(cuadrado, filter(va_a_la_derecha, velocidades))))
