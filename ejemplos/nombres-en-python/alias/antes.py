def mover(caja, v):
    for i in range(len(caja)):
        caja[i] += v

caja = [0, 3, 8]
antes = caja
mover(caja, 2)
print("antes:  ", antes)
print("ahora:  ", caja)
print("iguales:", antes == caja)
