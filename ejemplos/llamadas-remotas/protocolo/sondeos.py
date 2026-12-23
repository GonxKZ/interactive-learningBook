"""Una llamada muy larga, y cuándo pregunta el cliente si sigue vivo el otro."""

import sys

from cliente import LlamadaFallida
from red import Red
from taquilla import Taquilla
from ver import enciende, enlaza

MINUTO = 60_000


class Resumida(Red):
    """Solo cuenta los sondeos."""

    def manda(self, de, a, paquete):
        super().manda(de, a, paquete)
        if paquete.clase.name == "SONDEO":
            self.sondeos.append(self.ahora)


def reloj(ms):
    minutos, ms = divmod(ms, MINUTO)
    return f"{minutos:2} min {ms / 1000:6.3f} s".replace(".", ",")


red = Resumida(callada=True)
red.sondeos = []
enciende(red, Taquilla(), tarda=int(sys.argv[1]) * MINUTO)
lejos = enlaza(red)
if len(sys.argv) > 2:
    red.dentro_de(int(sys.argv[2]) * MINUTO, red.sitios.pop, "servidor")
try:
    lejos.compra("ana")
    final = "llega el resultado"
except LlamadaFallida as fallo:
    final = str(fallo)
pronto = [s for s in red.sondeos if s < MINUTO]
print(f"en el primer minuto, {len(pronto)} sondeos")
antes = pronto[-1]
for cuando in red.sondeos[len(pronto):]:
    print(f"otro a los {reloj(cuando)}, {reloj(cuando - antes)} después")
    antes = cuando
print(f"a los {reloj(red.ahora)}, {final}")
