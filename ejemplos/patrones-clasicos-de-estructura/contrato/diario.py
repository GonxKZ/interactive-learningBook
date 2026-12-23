"""Un diario de partida y dos capas que se ponen encima."""
import random


# region: diario
class Diario:
    """Lo escrito se queda como está. Solo se añade al final."""

    def __init__(self):
        self.lineas = []

    def anota(self, linea):
        self.lineas.append(linea)

    def cuantas(self):
        return len(self.lineas)

    def lee(self, i):
        return self.lineas[i]
# endregion


# region: capas
class Capa:
    def __init__(self, dentro):
        self.dentro = dentro

    def anota(self, linea):
        self.dentro.anota(linea)

    def cuantas(self):
        return self.dentro.cuantas()

    def lee(self, i):
        return self.dentro.lee(i)


class EnMayusculas(Capa):
    def lee(self, i):
        return self.dentro.lee(i).upper()


class SoloLasUltimas(Capa):
    def cuantas(self):
        return min(5, self.dentro.cuantas())

    def lee(self, i):
        return self.dentro.lee(self.dentro.cuantas() - self.cuantas() + i)
# endregion


# region: propiedad
def cumple(diario, azar):
    """Lo que ya se ha leído no cambia, pase lo que pase después."""
    leido = {}
    for paso in range(100):
        if azar.random() < 0.5 or diario.cuantas() == 0:
            diario.anota(f"línea {paso}")
        i = azar.randrange(diario.cuantas())
        if leido.setdefault(i, diario.lee(i)) != diario.lee(i):
            return False
    return True
# endregion


# region: lector
class Lector:
    """Enseña lo que haya nuevo desde la última vez."""

    def __init__(self, diario):
        self.diario, self.por_donde = diario, 0

    def nuevas(self):
        hasta = self.diario.cuantas()
        lineas = [self.diario.lee(i) for i in range(self.por_donde, hasta)]
        self.por_donde = hasta
        return lineas
# endregion


if __name__ == "__main__":
    for nombre, crea in [
        ("Diario", Diario),
        ("EnMayusculas", lambda: EnMayusculas(Diario())),
        ("SoloLasUltimas", lambda: SoloLasUltimas(Diario())),
    ]:
        azar = random.Random(1994)
        bien = sum(cumple(crea(), azar) for _ in range(1000))
        diario = crea()
        lector = Lector(diario)
        vistas = 0
        for n in range(20):
            diario.anota(f"turno {n}")
            vistas += len(lector.nuevas())
        print(f"{nombre:15} cumple {bien:4} de 1000, "
              f"y el lector enseña {vistas:2} de 20")
