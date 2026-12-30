"""Volver a leer los eventos sin volver a molestar a los de fuera."""

from puntos import HISTORIA, aplica


# region: pasarela
class Correo:
    """La única puerta a la calle. Sabe si esto ya pasó."""

    def __init__(self):
        self.repasando, self.enviados = False, 0

    def manda(self, texto):
        if not self.repasando:
            self.enviados += 1


class Cambio:
    """A cuánto está el dólar. Lo que contestó aquel día se guarda."""

    def __init__(self, hoy):
        self.hoy, self.dicho = hoy, {}

    def pregunta(self, numero):
        return self.dicho.setdefault(numero, self.hoy)
# endregion


# region: procesa
def procesa(lista, correo, cambio):
    puntos = en_dolares = 0
    for numero, evento in enumerate(lista, 1):
        puntos = aplica(puntos, evento)
        if evento["tipo"] == "canjea":       # cien puntos, un euro
            en_dolares += evento["puntos"] / 100 * cambio.pregunta(numero)
        correo.manda(f"Tienes {puntos} puntos")
    return puntos, round(en_dolares, 2)
# endregion


correo, cambio = Correo(), Cambio(1.25)
print("el día que pasó        ", procesa(HISTORIA, correo, cambio),
      correo.enviados, "correos")

cambio.hoy = 1.10                            # y pasan los meses
print("sin cuidado            ", procesa(HISTORIA, correo, Cambio(1.10)),
      correo.enviados, "correos")

correo.enviados, correo.repasando = 4, True
print("repasando con las puertas", procesa(HISTORIA, correo, cambio),
      correo.enviados, "correos")
