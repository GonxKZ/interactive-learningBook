"""La confirmación en tres fases, con apagones y con la red cortada."""
import random

import dosfases
from red import DISCO, Red

SITIOS = ["Madrid", "Bogotá", "Fráncfort"]


# region: tres
class Participante(dosfases.Participante):
    def avisada(self, quien):
        """Ya sabe que todos dijeron que sí, y todavía no confirma."""
        self.estado = "avisada"
        self.red.luego(DISCO, self.sitio, self.red.manda, self.sitio,
                       quien.sitio, quien.enterado, self)


class Coordinador(dosfases.Coordinador):
    def avisa(self):
        self.enterados = set()
        for p in self.todos:
            self.red.manda(self.sitio, p.sitio, p.avisada, self)

    def enterado(self, quien):
        self.enterados.add(quien)
        if len(self.enterados) == len(self.todos):
            super().avisa()


def deciden(grupo):
    """Los que se ven entre ellos, cuando los demás no contestan."""
    estados = {p.estado for p in grupo}
    if estados & {"avisada", "confirmada"}:
        return "confirmada"
    return "abortada"            # sin avisar a todos no confirma nadie
# endregion


def historia(apagon=None, corte=None):
    red = Red()
    todos = [Participante(red, s) for s in SITIOS]
    Coordinador(red, "Madrid", todos).empieza()
    if apagon is not None:
        red.apagadas["Madrid"] = apagon
    red.corte = corte
    red.corre()
    return red, todos


azar, veces = random.Random(3), 20_000
_, todos = historia()
dura = max(p.supo for p in todos)
print("se sabe en ",
      ", ".join(f"{p.sitio} {p.supo:.0f} ms" for p in todos))

print("\nde cada mil          acaban igual   unos sí y otros no")
distintos = 0
for _ in range(veces):
    _, (madrid, *vivos) = historia(apagon=azar.uniform(0, dura))
    distintos += madrid.supo is not None \
        and madrid.estado != deciden(vivos)
print(f"apagones de Madrid{1000 - 1000 * distintos / veces:15.0f}"
      f"{1000 * distintos / veces:21.0f}")

distintos = 0
for _ in range(veces):
    solo = azar.choice(SITIOS)               # se queda sin red con nadie
    red, todos = historia(corte=(azar.uniform(0, dura), {solo}))
    aparte = [p for p in todos if p.sitio == solo]
    juntos = [p for p in todos if p.sitio != solo]
    distintos += deciden(aparte) != deciden(juntos)
print(f"cortes de red{1000 - 1000 * distintos / veces:20.0f}"
      f"{1000 * distintos / veces:21.0f}")
