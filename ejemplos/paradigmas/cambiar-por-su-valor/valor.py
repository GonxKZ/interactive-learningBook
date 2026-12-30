velocidades = [3, -1, 4, -1, 5, -9, 2, -6]

def cuadrado(v):
    return v * v

def siguiente():
    return next(pendientes)

print("cuadrado:", cuadrado(3) + cuadrado(3))
valor = cuadrado(3)
print("cuadrado, por su valor:", valor + valor)

pendientes = iter(velocidades)
print("siguiente:", siguiente() + siguiente())
pendientes = iter(velocidades)
valor = siguiente()
print("siguiente, por su valor:", valor + valor)
