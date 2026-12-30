class Caja:
    def __init__(self, dentro=[]):
        self.dentro = dentro

    def meter(self, x):
        self.dentro.append(x)

una = Caja()
otra = Caja()
una.meter(3)
print(una.dentro, otra.dentro)

mias = [0, 3]
tercera = Caja(mias)
tercera.meter(8)
print(mias)
