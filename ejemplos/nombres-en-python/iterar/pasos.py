class Pasos:
    def __init__(self, x, v, ancho):
        self.x = x
        self.v = v
        self.ancho = ancho

    def __iter__(self):
        return self

    def __next__(self):
        if self.x >= self.ancho:
            raise StopIteration
        x = self.x
        self.x += self.v
        return x

for x in Pasos(0, 3, 10):
    print(x)
