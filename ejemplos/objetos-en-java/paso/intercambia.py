class Particula:
    def __init__(self, x):
        self.x = x


def intercambia(p, q):
    p, q = q, p


a, b = Particula(10), Particula(20)
intercambia(a, b)
print("a está en", a.x)
print("b está en", b.x)
