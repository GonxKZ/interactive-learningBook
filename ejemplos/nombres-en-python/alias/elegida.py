class Particula:
    def __init__(self, x, v):
        self.x = x
        self.v = v

caja = [Particula(0, 3), Particula(10, -1), Particula(4, 0)]
elegida = caja[1]
elegida.v = 0

print([p.v for p in caja])
print("la misma:", elegida is caja[1])
