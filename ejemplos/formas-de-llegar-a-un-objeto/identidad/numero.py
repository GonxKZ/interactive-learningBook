class Particula:
    def __init__(self, x):
        self.x = x


a = Particula(0)
b = Particula(7)
print("a y b tienen el mismo número:", id(a) == id(b))

numeros = set()
for x in range(1000):
    numeros.add(id(Particula(x)))
print("salen menos de 20 números:", len(numeros) < 20)
