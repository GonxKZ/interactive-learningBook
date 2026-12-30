velocidades = [3.0, -1.0, 4.0, -1.5, 5.0]

# region: tres
def positivas(vs):
    salida = []
    for v in vs:
        if v > 0:
            salida.append(v)
    return salida

def energias(vs):
    salida = []
    for v in vs:
        salida.append(0.5 * v * v)
    return salida

def total(es):
    t = 0.0
    for e in es:
        t = t + e
    return t
# endregion

print(total(energias(positivas(velocidades))))
