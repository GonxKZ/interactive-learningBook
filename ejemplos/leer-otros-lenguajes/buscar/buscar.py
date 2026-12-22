class Particula:
    def __init__(self, x, v):
        self.x = x
        self.v = v


# region: buscar
def buscar(caja, x):
    for p in caja:
        if p.x == x:
            return p
    return None


caja = [Particula(0, 1), Particula(3, -1), Particula(7, 1)]
for casilla in [3, 5]:
    p = buscar(caja, casilla)
    if p is not None:
        print(f"en la casilla {casilla}: v = {p.v}")
    else:
        print(f"la casilla {casilla} está vacía")
# endregion
