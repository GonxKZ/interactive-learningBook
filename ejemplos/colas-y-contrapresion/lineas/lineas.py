"""Dos núcleos, uno que mete y otro que saca. ¿Cuántos viajes hacen las líneas entre ellos?"""

SITIOS = 1024


# region: nucleos
class Nucleos:
    """Una línea la tienen todos los que la han leído, o solo quien la acaba de escribir.
    Traerla es un viaje, y quitarle su copia al otro para escribir, también."""

    def __init__(self, donde):
        self.donde, self.la_tienen, self.viajes = donde, {}, 0

    def lee(self, quien, dato):
        tienen = self.la_tienen.setdefault(self.donde(dato), {quien})
        self.viajes += quien not in tienen
        tienen.add(quien)

    def escribe(self, quien, dato):
        tienen = self.la_tienen.get(self.donde(dato), {quien})
        self.viajes += tienen != {quien}
        self.la_tienen[self.donde(dato)] = {quien}
# endregion


class ConCerrojo:
    """Lo de siempre: un cerrojo, por dónde se mete, por dónde se saca y cuántos hay."""

    def __init__(self, nucleos):
        self.n = nucleos

    # region: con-cerrojo
    def mete(self, i):
        self.n.escribe("productor", "cerrojo")  # lo coge
        self.n.lee("productor", "cuantos")
        self.n.escribe("productor", ("hueco", i))
        self.n.escribe("productor", "por dónde se mete")
        self.n.escribe("productor", "cuantos")
        self.n.escribe("productor", "cerrojo")  # lo suelta

    def saca(self, i):
        self.n.escribe("consumidor", "cerrojo")
        self.n.lee("consumidor", "cuantos")
        self.n.lee("consumidor", ("hueco", i))
        self.n.escribe("consumidor", "por dónde se saca")
        self.n.escribe("consumidor", "cuantos")
        self.n.escribe("consumidor", "cerrojo")
    # endregion


class Anillo:
    """Sin cerrojo ni cuenta. Cada uno apunta por dónde va y mira por dónde va el otro."""

    def __init__(self, nucleos):
        self.n = nucleos

    # region: anillo
    def mete(self, i):
        self.n.lee("productor", "leido")  # ¿queda sitio?
        self.n.escribe("productor", ("hueco", i))
        self.n.escribe("productor", "publicado")

    def saca(self, i):
        self.n.lee("consumidor", "publicado")  # ¿hay algo?
        self.n.lee("consumidor", ("hueco", i))
        self.n.escribe("consumidor", "leido")
    # endregion


class AnilloQueRecuerda(Anillo):
    """Mira por dónde va el otro solo cuando se le acaba lo que ya sabía."""

    def __init__(self, nucleos):
        super().__init__(nucleos)
        self.publicado = self.leido = 0
        self.se_puede_escribir, self.se_puede_leer = SITIOS, 0

    # region: recuerda
    def mete(self, i):
        if i == self.se_puede_escribir:
            self.n.lee("productor", "leido")
            self.se_puede_escribir = self.leido + SITIOS
        self.n.escribe("productor", ("hueco", i))
        self.n.escribe("productor", "publicado")
        self.publicado = i + 1

    def saca(self, i):
        if i == self.se_puede_leer:
            self.n.lee("consumidor", "publicado")
            self.se_puede_leer = self.publicado
        self.n.lee("consumidor", ("hueco", i))
        self.n.escribe("consumidor", "leido")
        self.leido = i + 1
    # endregion


def separadas(dato):
    """Cada variable en su línea. En una de los huecos caben ocho mensajes de 8 bytes."""
    return ("huecos", dato[1] % SITIOS // 8) if isinstance(dato, tuple) else dato


def juntas(dato):
    """Todas las variables en la misma línea."""
    return separadas(dato) if isinstance(dato, tuple) else "variables"


# region: a-la-vez
def por_mensaje(cola, donde, ventaja, mensajes=32_000):
    """Uno mete y el otro saca por turnos, con «ventaja» mensajes en medio."""
    nucleos = Nucleos(donde)
    cola = cola(nucleos)
    for i in range(mensajes + ventaja):
        if i < mensajes:
            cola.mete(i)
        if i >= ventaja:
            cola.saca(i - ventaja)
    return nucleos.viajes / mensajes
# endregion


print("viajes por cada mensaje")
print("                                        cola vacía   con 100 dentro")
for nombre, cola, donde in (
    ("con cerrojo, variables juntas", ConCerrojo, juntas),
    ("con cerrojo, cada una en su línea", ConCerrojo, separadas),
    ("anillo, mirando siempre", Anillo, separadas),
    ("anillo que recuerda, variables juntas", AnilloQueRecuerda, juntas),
    ("anillo que recuerda, separadas", AnilloQueRecuerda, separadas),
):
    vacia, llena = (por_mensaje(cola, donde, ventaja) for ventaja in (0, 100))
    print(f"{nombre:<38} {vacia:>11.2f} {llena:>16.2f}")
