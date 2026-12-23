pasos = 0

class Pendiente:
    def __init__(self, calculo):
        self.calculo = calculo

    def valor(self):
        if self.calculo is not None:
            self.resultado = self.calculo()
            self.calculo = None
        return self.resultado

VACIA = Pendiente(lambda: None)

def del_reves(lista):
    global pasos
    r = VACIA
    while lista is not None:
        pasos += 1
        r = Pendiente(lambda x=lista[0], r=r: (x, r))
        lista = lista[1]
    return r

# region: perezosa
# Delante hay una lista cuyos nodos están pendientes, y se cuenta cuántos hay a cada lado.
def y_luego(a, detras):
    """Los elementos de `a` y después los de `detras` del revés, sin calcular nada todavía."""
    def primer_nodo():
        global pasos
        pasos += 1
        nodo = a.valor()
        if nodo is None:
            return del_reves(detras).valor()
        return nodo[0], y_luego(nodo[1], detras)
    return Pendiente(primer_nodo)

def cola(delante, n, detras, m):
    if m <= n:
        return delante, n, detras, m
    return y_luego(delante, detras), n + m, None, 0

def mete(q, x):
    delante, n, detras, m = q
    return cola(delante, n, (x, detras), m + 1)

def sin_el_primero(q):
    delante, n, detras, m = q
    return cola(delante.valor()[1], n - 1, detras, m)
# endregion

def con_mil():
    q = (VACIA, 0, None, 0)
    for x in range(1000):
        q = mete(q, x)
    return q

q = con_mil()
pasos = 0
for _ in range(1000):
    q = sin_el_primero(q)
print("vaciarla entera:", pasos, "pasos")

peor = 0
for k in range(1000):
    q = con_mil()
    for _ in range(k):
        q = sin_el_primero(q)
    pasos = 0
    for _ in range(1000):
        sin_el_primero(q)
    peor = max(peor, pasos)
print("quitar mil veces el primero de la misma versión, como mucho:", peor, "pasos")
