"""Un ZooKeeper de juguete, de una sola máquina. Tiene lo que hace falta
para montar un cerrojo."""


class NoSePuede(Exception):
    pass


# region: arbol
class Arbol:
    def __init__(self):
        self.duenos = {}        # nodo → la sesión que lo mantiene, o None
        self.turno = 0          # para numerar los secuenciales
        self.esperan = {}       # nodo → qué sesiones, y cómo avisarlas
        self.peticiones = self.avisos = 0

    def crea(self, nombre, sesion=None, secuencial=False):
        """Con sesión es efímero, y desaparece cuando ella acaba."""
        self.peticiones += 1
        if secuencial:
            nombre = f"{nombre}{self.turno:010}"
            self.turno += 1
        if nombre in self.duenos:
            raise NoSePuede(f"{nombre} ya existe")
        self.duenos[nombre] = sesion
        return nombre

    def hijos(self, empieza):
        self.peticiones += 1
        return sorted(n for n in self.duenos if n.startswith(empieza))

    def existe(self, nombre, sesion, avisa):
        """Si existe, se le avisará una vez, cuando desaparezca."""
        self.peticiones += 1
        if nombre in self.duenos:
            self.esperan.setdefault(nombre, {})[sesion] = avisa
        return nombre in self.duenos

    def borra(self, nombre):
        self.peticiones += 1
        self.quita(nombre)

    def caduca(self, sesion):
        """Su cliente se ha caído, o lleva demasiado sin dar señales."""
        for avisos in self.esperan.values():
            avisos.pop(sesion, None)
        for nombre in [n for n, de in self.duenos.items() if de == sesion]:
            self.quita(nombre)

    def quita(self, nombre):
        del self.duenos[nombre]
        for avisa in self.esperan.pop(nombre, {}).values():
            self.avisos += 1
            avisa()
# endregion
