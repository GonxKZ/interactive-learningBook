"""Un programa que se actualiza solo y hasta dónde deja volver atrás."""

from typing import NamedTuple


class Version(NamedTuple):
    nombre: str
    seguridad: int       # sube cuando se tapa un agujero
    minima: int          # y esta, cuando ya no se quiere volver


V7 = Version("7", 4, 4)
V8 = Version("8", 5, 4)          # tapa un agujero, y es nueva
V9 = Version("9", 5, 5)          # la 8 ha ido bien


# region: maquina
class Maquina:
    def __init__(self, version):
        self.puesta, self.minima = version, version.minima

    def instala(self, version):
        if version.seguridad < self.minima:
            return "no la deja poner"
        self.puesta = version
        # Al arrancar por primera vez. Este número no baja nunca.
        self.minima = max(self.minima, version.minima)
        return "puesta"
# endregion


maquina = Maquina(V7)
print("tiene   mínima   se le pide")
for version, motivo in (
    (V8, "la que tapa el agujero"),
    (V7, "la 8 falla, y se vuelve"),
    (V8, "arreglado lo que fallaba"),
    (V9, "la siguiente"),
    (V8, "la 9 falla, y se vuelve"),
    (V7, "alguien quiere el agujero"),
):
    tiene, minima = maquina.puesta.nombre, maquina.minima
    print(f"{tiene:>5}{minima:9}   la {version.nombre}, {motivo:27}"
          f"{maquina.instala(version)}")
