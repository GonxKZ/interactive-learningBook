llamadas = 0

def cuadrado(v):
    global llamadas
    llamadas += 1
    return v * v

def energia(caja):
    return sum(cuadrado(v) for v in caja if v > 0)

def informe(cajas):
    return [energia(caja) for caja in cajas]

print(informe([[3, -1, 4], [-1, 5, -9], [2, -6]]), llamadas)
