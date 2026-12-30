"""Cada cuánto hacer un punto de control, y qué cuesta cada elección."""

from random import Random

from disco import Disco
from motor import PAGINA, SALDOS, Motor
from registro import MIDE

PAGINAS, CABEN, CAMBIOS = 200, 50, 20_000


def mide(cada, escribe):
    azar = Random(1)
    paginas = PAGINA.pack(0, *[0] * SALDOS) * PAGINAS
    disco = Disco({"datos": bytearray(paginas), "registro": bytearray(48)})
    motor = Motor(disco, CABEN)
    escritas, peor, echa = 0, 0, motor.echa

    def cuenta(numero):
        nonlocal escritas
        escritas += 1
        echa(numero)

    motor.echa = cuenta
    # region: bucle
    hecho = MIDE
    for tx in range(1, CAMBIOS + 1):
        # Ocho de cada diez cambios van a la décima parte de las páginas.
        entre = PAGINAS // 10 if azar.random() < 0.8 else PAGINAS
        motor.suma_a(tx, azar.randrange(entre * SALDOS), 1)
        motor.confirma(tx)
        if tx % cada == 0:
            desde = min(hecho, *motor.sucias.values())
            peor = max(peor, (motor.fin - desde) // MIDE)
            if escribe:  # las que ya estaban sucias en el punto anterior
                for n, lsn in [*motor.sucias.items()]:
                    if lsn < hecho:
                        motor.echa(n)
            hecho = motor.fin
            motor.punto()
    # endregion
    return escritas, peor


print("                    solo el punto        y echando las viejas")
print("un punto cada      páginas   releer         páginas   releer")
for cada in 100, 1000, 5000:
    solo, con = mide(cada, False), mide(cada, True)
    print(f"{cada:5} cambios      {solo[0]:7}  {solo[1]:7}"
          f"         {con[0]:7}  {con[1]:7}")
