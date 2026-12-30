"""x + x * y en una hoja de cálculo, cuando cambia x."""

class Celda:
    def __init__(self, nombre, valor):
        self.nombre, self.valor = nombre, valor
        self.avisa_a = []

class Cuenta(Celda):
    def __init__(self, nombre, cuenta, *de):
        super().__init__(nombre, cuenta(*(c.valor for c in de)))
        self.cuenta, self.de = cuenta, de

    def rehaz(self):
        self.valor = self.cuenta(*(c.valor for c in self.de))
        print(f"  {self.nombre} = {self.valor}")

# region: hoja
def hoja():
    x, y = Celda("x", 3), Celda("y", 4)
    producto = Cuenta("x * y", lambda a, b: a * b, x, y)
    suma = Cuenta("x + x * y", lambda a, b: a + b, x, producto)
    x.avisa_a = [suma, producto]
    y.avisa_a = [producto]
    producto.avisa_a = [suma]
    return x
# endregion

# region: avisar
def avisar(celda):
    for otra in celda.avisa_a:
        otra.rehaz()
        avisar(otra)
# endregion

# region: por-orden
def por_orden(celda):
    orden = []
    def visita(c):
        for otra in c.avisa_a:
            if otra not in orden:
                visita(otra)
        orden.insert(0, c)
    visita(celda)
    for otra in orden[1:]:
        otra.rehaz()
# endregion

for reparte in (avisar, por_orden):
    x = hoja()
    x.valor = 5
    print(reparte.__name__)
    reparte(x)
