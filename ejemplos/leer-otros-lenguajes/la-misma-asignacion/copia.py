class Particula:
    def __init__(self, x, v):
        self.x = x
        self.v = v


p = Particula(0, 3)
otra = p
otra.x = 100
print(f"p.x = {p.x}, otra.x = {otra.x}")
