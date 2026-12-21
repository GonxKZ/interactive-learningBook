class Particula:
    def __init__(self, x, v):
        self.x = x
        self.v = v


def frenar(p):
    p.v = p.v - 1


p = Particula(0, 3)
frenar(p)
print(f"x = {p.x}, v = {p.v}")
