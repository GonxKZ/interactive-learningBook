class Particula:
    def __init__(self, x, v):
        self.x = x
        self.v = v


# region: frenar
def frenar(p):
    p.v = p.v - 1


p = Particula(0, 3)
frenar(p)
# endregion
print(f"x = {p.x}, v = {p.v}")
