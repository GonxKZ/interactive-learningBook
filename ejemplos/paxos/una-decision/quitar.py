"""Se quita una regla cada vez, y se busca la historia que lo rompe."""

import sys

from aceptador import Aceptador
from explorar import Reglas, explora


# region: variantes
class AceptaTodo(Aceptador):
    """No cumple lo que ha prometido."""

    def acepta(self, n, valor):
        self.prometido = max(n, self.prometido)
        self.aceptada = n, valor
        return "aceptada", n, valor


class NoSube(Aceptador):
    """Al aceptar no promete nada."""

    def acepta(self, n, valor):
        if n >= self.prometido:
            self.aceptada = n, valor
            return "aceptada", n, valor


class NoSubeNiBaja(Aceptador):
    """Tampoco promete, pero no cambia una propuesta por otra más baja."""

    def acepta(self, n, valor):
        if n >= self.prometido:
            if self.aceptada is None or n >= self.aceptada[0]:
                self.aceptada = n, valor
            return "aceptada", n, valor


def lo_suyo(promesas, mio):
    """Propone lo que quería, le cuenten lo que le cuenten."""
    return mio


def la_mas_baja(promesas, mio):
    """Mira lo aceptado, y se queda con la de número más bajo."""
    aceptadas = [aceptada for aceptada in promesas if aceptada]
    return min(aceptadas)[1] if aceptadas else mio
# endregion


CASOS = {
    "todas": ("todas las reglas", {}),
    "tres": ("todas, con tres números", {"numeros": 3}),
    "sola": ("basta con una máquina", {"promesas": 1, "votos": 1}),
    "sin-preparar": ("no se prepara", {"promesas": 0}),
    "suyo": ("propone lo suyo", {"propone": lo_suyo}),
    "baja": ("propone la de número más bajo",
             {"propone": la_mas_baja, "numeros": 3}),
    "acepta-todo": ("acepta aunque haya prometido",
                    {"aceptador": AceptaTodo}),
    "no-sube": ("al aceptar no promete",
                {"aceptador": NoSube, "numeros": 3}),
    "mas-alta": ("no promete, y guarda la más alta",
                 {"aceptador": NoSubeNiBaja, "numeros": 3}),
    "olvida": ("olvida al apagarse", {"olvida": True}),
}

if len(sys.argv) > 1:
    titulo, reglas = CASOS[sys.argv[1]]
    print(titulo)
    _, historia = explora(Reglas(**reglas))
    for numero, paso in enumerate(historia, 1):
        print(f"{numero:3}  {paso}")
else:
    print("                                 estados   dos valores")
    for titulo, reglas in CASOS.values():
        vistos, historia = explora(Reglas(**reglas))
        rompe = f"en {len(historia)} pasos" if historia else "nunca"
        print(f"{titulo:32}{vistos:8}   {rompe}")
