class Particula:
    def __init__(self, x, v):
        self.x = x
        self.v = v


p = Particula(0, 3)
q = p
r = Particula(0, 3)

print("p is q:", p is q)
print("p is r:", p is r)
print("p == r:", p == r)
print("mismos campos:", vars(p) == vars(r))
