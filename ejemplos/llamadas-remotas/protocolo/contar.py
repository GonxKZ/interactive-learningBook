"""Las cuatro cuentas del ejercicio."""

from red import Red
from taquilla import Taquilla
from ver import enciende, enlaza

for caso, pausa, se_pierden in (("seguidas", 0, []),
                                ("con medio segundo en medio", 500, []),
                                ("seguidas, se pierde el 4", 0, [4]),
                                ("con medio segundo, se pierde el 2",
                                 500, [2])):
    red = Red(callada=True, pierde=se_pierden)
    enciende(red, Taquilla())
    lejos = enlaza(red)
    for nombre in "ana", "bea", "caro":
        lejos.compra(nombre)
        red.espera(pausa)
    red.espera(1000)
    print(f"{caso:35}{red.enviados:3} paquetes")
