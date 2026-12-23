caja = [(0, 3), (10, -1)]      # cada partícula es (x, v)
historia = []

def mover():
    historia.append(caja.copy())
    for i, (x, v) in enumerate(caja):
        caja[i] = (x + v, v)

def deshacer():
    caja[:] = historia.pop()

mover()
mover()
print(caja)
deshacer()
print(caja)
deshacer()
print(caja)
