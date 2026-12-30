"""La misma agenda guardada de dos maneras. Las dos se dejan un error dentro."""

# region: agendas
class EnDiccionario:
    def __init__(self):
        self.telefonos = {"Ana": 611}

    def telefono(self, nombre):
        return self.telefonos[nombre]

class EnLista:
    def __init__(self):
        self.nombres, self.telefonos = ["Ana"], [611]

    def telefono(self, nombre):
        return self.telefonos[self.nombres.index(nombre)]
# endregion

for clase in (EnDiccionario, EnLista):
    try:
        clase().telefono("Luis")
    except Exception as fallo:
        print(f"{clase.__name__}: {type(fallo).__name__}")
