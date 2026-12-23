"""La mano y el cuentagotas se usan mientras se aprieta una tecla."""

# region: anterior
class ConAnterior:
    def __init__(self):
        self.actual, self.anterior = "pincel", "pincel"

    def aprieta(self, herramienta):
        self.anterior, self.actual = self.actual, herramienta

    def suelta(self):
        self.actual = self.anterior
# endregion


# region: pila
class ConPila:
    def __init__(self):
        self.pila = ["pincel"]

    def aprieta(self, herramienta):
        self.pila.append(herramienta)

    def suelta(self):
        self.pila.pop()

    @property
    def actual(self):
        return self.pila[-1]
# endregion


pasos = [
    ("aprieta espacio", "mano"),
    ("aprieta Alt", "cuentagotas"),
    ("suelta Alt", None),
    ("suelta espacio", None),
]
una, otra = ConAnterior(), ConPila()
print(f"{'':18}{'con la anterior':18}con una pila")
print(f"{'al empezar':18}{una.actual:18}{otra.actual}")
for nombre, herramienta in pasos:
    for editor in (una, otra):
        editor.aprieta(herramienta) if herramienta else editor.suelta()
    print(f"{nombre:18}{una.actual:18}{otra.actual}")
