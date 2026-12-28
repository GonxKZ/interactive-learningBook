class Monton:
    """Un montón con sitio para `cabe` objetos, que recoge cuando se llena."""

    def __init__(self, cabe):
        self.cabe = cabe
        self.vivos = {}
        self.raices = []

    # region: pide
    def pide(self, nombre, *apunta_a):
        if len(self.vivos) == self.cabe:
            self.recoge()
        self.vivos[nombre] = apunta_a
        return nombre
    # endregion

    def recoge(self):
        alcanzados, pendientes = set(), list(self.raices)
        while pendientes:
            objeto = pendientes.pop()
            if objeto not in alcanzados:
                alcanzados.add(objeto)
                pendientes.extend(self.vivos[objeto])
        for objeto in [cada for cada in self.vivos if cada not in alcanzados]:
            print("    se va", objeto)
            del self.vivos[objeto]


# region: junta
def junta(monton):
    nombre = monton.pide("«Ana»")
    apellido = monton.pide("«Ruiz»")
    return monton.pide("«Ana Ruiz»", nombre, apellido)
# endregion


# region: junta-bien
def junta_bien(monton):
    monton.raices.append(monton.pide("«Ana»"))
    monton.raices.append(monton.pide("«Ruiz»"))
    entera = monton.pide("«Ana Ruiz»", *monton.raices[-2:])
    del monton.raices[-2:]
    return entera
# endregion


for hace in (junta, junta_bien):
    print(hace.__name__)
    monton = Monton(cabe=3)
    monton.pide("«Hola»")  # y nadie lo guarda
    entera = hace(monton)
    for parte in monton.vivos[entera]:
        print(f"    {entera} apunta a {parte}, que", "está" if parte in monton.vivos else "ya no está")
