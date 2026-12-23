"""Medir lo que tarda algo cuando alguien corrige la hora."""

import time


# region: maquina
class Maquina:
    """Un reloj de pared y uno monótono, en milisegundos."""

    def __init__(self):
        self.pared, self.monotono = 1_000_000, 5_000

    def pasan(self, ms):
        self.pared += ms
        self.monotono += ms

    def corrige_ntp(self, ms):
        self.pared += ms
# endregion


for titulo, correccion in (("nadie toca la hora", 0),
                           ("NTP la atrasa 400 ms", -400),
                           ("NTP la adelanta 400 ms", 400)):
    maquina = Maquina()
    pared, monotono = maquina.pared, maquina.monotono
    maquina.pasan(100)
    maquina.corrige_ntp(correccion)
    maquina.pasan(150)
    print(f"{titulo:23} de pared {maquina.pared - pared:5} ms"
          f"   monótono {maquina.monotono - monotono:4} ms")

print()
for nombre in ("time", "monotonic"):
    dice = time.get_clock_info(nombre)
    print(f"time.{nombre + '()':12} {dice.implementation:31}"
          f" se puede mover: {'sí' if dice.adjustable else 'no'}")
