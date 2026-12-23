"""Dos transacciones, una detrás de otra, con la hora de dos máquinas."""
from random import Random

azar = Random(2012)


# region: truetime
class Reloj:
    """Se pone en hora cada 30 segundos, y entre medias se desvía."""

    def __init__(self):
        self.desvio = azar.uniform(-1, 1)            # al ponerlo en hora
        self.deriva = azar.uniform(-0.2, 0.2)        # ms por segundo
        self.puesto = azar.uniform(0, 30)         # segundos desde entonces

    def ahora(self, verdad):
        """El más temprano y el más tardío que puede ser, en ms."""
        marca = verdad + self.desvio + self.deriva * self.puesto
        margen = 1 + 0.2 * self.puesto               # de 1 a 7
        return marca - margen, marca + margen
# endregion


# region: reglas
def confirma(reloj, verdad, regla):
    """Devuelve la marca y cuándo se contesta de verdad."""
    temprano, tarde = reloj.ahora(verdad)
    if regla == "su hora":
        return (temprano + tarde) / 2, verdad
    if regla == "la más tardía":
        return tarde, verdad
    while reloj.ahora(verdad)[0] <= tarde:           # la más tardía, y
        verdad += 0.05                               # hasta que pase
    return tarde, verdad
# endregion


VECES = 40_000
print("                          la segunda lleva     espera")
print("                          una marca menor       media")
for regla in "su hora", "la más tardía", "la más tardía, y espera":
    al_reves = espera = 0
    for _ in range(VECES):
        una, contestada = confirma(Reloj(), 0, regla)
        # medio milisegundo después empieza la otra, en otra máquina
        otra, _ = confirma(Reloj(), contestada + 0.5, regla)
        al_reves += otra <= una
        espera += contestada
    print(f"{regla:26}{100 * al_reves / VECES:12.1f} %"
          f"{espera / VECES:12.1f} ms")
