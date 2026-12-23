pila = []

class Enlace:
    """Dónde está una variable capturada: primero en la pila y después aquí dentro."""

    def __init__(self, ranura):
        self.ranura = ranura
        self.valor = None

    def lee(self):
        return self.valor if self.ranura is None else pila[self.ranura]

    def escribe(self, valor):
        if self.ranura is None:
            self.valor = valor
        else:
            pila[self.ranura] = valor

    def cierra(self):
        self.valor = pila[self.ranura]
        self.ranura = None

    def __str__(self):
        return "abierto, mira la ranura %d" % self.ranura if self.ranura is not None \
            else "cerrado, con un %s dentro" % self.valor

# region: vida
pila.append(0)              # contador() empieza, y su n está en la ranura 0
n = Enlace(0)               # suma y lee la capturan, y comparten el enlace
print("n", n, "| pila", pila)

n.escribe(n.lee() + 1)      # suma(), con contador() todavía en marcha
print("n", n, "| pila", pila)

n.cierra()                  # contador() vuelve, y n sale de su ámbito
pila.pop()
print("n", n, "| pila", pila)

pila.extend([70, 71])       # otra llamada ocupa el mismo sitio
n.escribe(n.lee() + 1)      # suma()
print("n", n, "| pila", pila)
# endregion
