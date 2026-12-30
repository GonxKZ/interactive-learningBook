"""Un diario de partida y dos capas que se ponen encima."""
import random


# region: diario
class Diario:
    """Lo ya leído no cambia, y cada línea nueva va al final."""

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


# region: propiedades
def no_cambia(diario, azar):
    """Lo que ya se ha leído sigue igual, pase lo que pase después."""
    leido = {}
    for paso in range(100):
        if azar.random() < 0.5 or diario.cuantas() == 0:
            diario.anota(f"línea {paso}")
        i = azar.randrange(diario.cuantas())
        if leido.setdefault(i, diario.lee(i)) != diario.lee(i):
            return False
    return True


def crece(diario, azar):
    """Anotar una línea hace que haya una más."""
    for paso in range(azar.randrange(1, 20)):
        antes = diario.cuantas()
        diario.anota(f"línea {paso}")
        if diario.cuantas() != antes + 1:
            return False
    return True


def se_lee_igual(diario, azar):
    """La última línea es la que se acaba de anotar."""
    linea = f"línea {azar.randrange(1000)}"
    diario.anota(linea)
    return diario.lee(diario.cuantas() - 1) == linea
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
    print("de 1000 veces   no cambia  crece  se lee igual  el lector enseña")
    for nombre, crea in [
        ("Diario", Diario),
        ("EnMayusculas", lambda: EnMayusculas(Diario())),
        ("SoloLasUltimas", lambda: SoloLasUltimas(Diario())),
    ]:
        azar = random.Random(1994)
        bien = [
            sum(cumple(crea(), azar) for _ in range(1000))
            for cumple in (no_cambia, crece, se_lee_igual)
        ]
        diario = crea()
        lector = Lector(diario)
        vistas = 0
        for n in range(20):
            diario.anota(f"turno {n}")
            vistas += len(lector.nuevas())
        print(f"{nombre:15} {bien[0]:9} {bien[1]:6} {bien[2]:13} "
              f"{vistas:10} de 20")
