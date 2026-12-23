from tres import Pendiente, cuenta

def primero_por_valor(x, y):
    return x

def primero_por_necesidad(x, y):
    return x.valor()

print("primero(2, 1 / 0), por necesidad")
print(" =", primero_por_necesidad(Pendiente(lambda: cuenta("2", 2)), Pendiente(lambda: 1 / 0)))
print("primero(2, 1 / 0), por valor")
print(" =", primero_por_valor(2, 1 / 0))
