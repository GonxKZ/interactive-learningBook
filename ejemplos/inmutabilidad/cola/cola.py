pasos = 0

def del_reves(lista):
    global pasos
    r = None
    while lista is not None:
        pasos += 1
        r = (lista[0], r)
        lista = lista[1]
    return r

# region: dos-listas
# Una cola son dos listas: por la primera se saca y en la segunda se mete.
def cola(delante, detras):
    return (del_reves(detras), None) if delante is None else (delante, detras)

def mete(q, x):
    delante, detras = q
    return cola(delante, (x, detras))

def sin_el_primero(q):
    delante, detras = q
    return cola(delante[1], detras)
# endregion

q = (None, None)
for x in range(1000):
    q = mete(q, x)

pasos = 0
r = q
for _ in range(1000):
    r = sin_el_primero(r)
print("vaciarla entera:", pasos, "pasos")

pasos = 0
for _ in range(1000):
    sin_el_primero(q)
print("quitar mil veces el primero de la misma versión:", pasos, "pasos")
