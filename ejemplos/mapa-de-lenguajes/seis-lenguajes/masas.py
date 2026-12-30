class Particula:
    def __init__(self, x, masa):
        self.x = x
        self.masa = masa


todas = [Particula(0, 1.5), Particula(3, 2), Particula(8, 0.5)]
suma = 0
for una in todas:
    suma += una.masa
print(suma)
