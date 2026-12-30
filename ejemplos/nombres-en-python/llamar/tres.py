def meter(caja):
    caja.append(9)

def cambiar(caja):
    caja = [9]

def vaciar(caja):
    caja[:] = []

for funcion in meter, cambiar, vaciar:
    a = [0, 3]
    funcion(a)
    print(funcion.__name__, a)
