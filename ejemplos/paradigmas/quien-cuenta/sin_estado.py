def cuadrado(v, cuenta):
    return v * v, cuenta + 1

def energia(caja, cuenta):
    suma = 0
    for v in caja:
        if v > 0:
            c, cuenta = cuadrado(v, cuenta)
            suma += c
    return suma, cuenta

def informe(cajas, cuenta):
    energias = []
    for caja in cajas:
        e, cuenta = energia(caja, cuenta)
        energias.append(e)
    return energias, cuenta

print(informe([[3, -1, 4], [-1, 5, -9], [2, -6]], 0))
