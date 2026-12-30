velocidades = [3.0, -1.0, 4.0, -1.5, 5.0]

# region: tres
def filtra(pasa, xs):
    salida = []
    for x in xs:
        if pasa(x):
            salida.append(x)
    return salida

def aplica(f, xs):
    salida = []
    for x in xs:
        salida.append(f(x))
    return salida

def pliega(junta, inicio, xs):
    acumulado = inicio
    for x in xs:
        acumulado = junta(acumulado, x)
    return acumulado
# endregion

# region: uso
rapidas = filtra(lambda v: v > 0, velocidades)
energias = aplica(lambda v: 0.5 * v * v, rapidas)
print(pliega(lambda a, b: a + b, 0.0, energias))
print(pliega(max, 0.0, energias))
print(pliega(lambda lista, x: [x] + lista, [], energias))
# endregion
