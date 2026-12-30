"""Un campo puesto desde fuera, un nombre que ya no está y un texto en lugar de un número."""


class Particula:
    def __init__(self):
        self.x, self.v = 0, 3


p = Particula()
q = p
q.color = "rojo"
print(p.color)

del p
try:
    print(p)
except NameError as error:
    print("NameError:", error)

m: int = 5
m = "seis"
try:
    m + 1
except TypeError as error:
    print("TypeError:", error)
