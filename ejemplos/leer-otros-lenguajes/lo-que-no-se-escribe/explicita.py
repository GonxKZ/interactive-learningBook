class Particula:
    def __init__(self, x, v):
        self.x = x
        self.v = v

    def mover(self):
        self.x = self.x + self.v


p = Particula(0, 3)
# region: bucle
for paso in range(1, 4):
    Particula.mover(p)
    print(f"paso {paso}: x = {p.x}")
# endregion
