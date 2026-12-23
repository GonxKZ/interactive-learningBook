"""Diez mil altas y bajas en tres copias, y lo que se queda guardado."""

from copy import deepcopy
from random import Random

from vector import ConLapidas, SinLapidas

COSAS = 200            # las que puede haber en la lista
CAMBIOS = 10_000


# region: recoge
def recoge(copias):
    """Lo que ya han quitado todas se puede olvidar en todas."""
    muertas = set.intersection(*(una.quitadas for una in copias))
    for una in copias:
        una.quitadas -= muertas
        una.puesto = {par for par in una.puesto if par[1] not in muertas}
# endregion


def ponte_al_dia(copias):
    for _ in range(2):
        for a in copias:
            for b in copias:
                a.mezcla(b)


def simular(tipo, cada=None, espera=True, apagada=False):
    """Cada `cada` cambios se recoge. Si `espera`, solo cuando están
    las tres. Con `apagada`, la tercera se apaga tras mil cambios."""
    azar = Random(40)
    copias = [tipo(n, 3) for n in range(3)]
    vivas, guardado = copias, []
    for n in range(1, CAMBIOS + 1):
        una = azar.choice(vivas)
        cosa = azar.randrange(COSAS)
        if una.tiene(cosa):
            una.quita(cosa)
        else:
            una.pon(cosa)
        if n % 10 == 0:
            a, b = azar.sample(vivas, 2)
            a.mezcla(b)
            b.mezcla(a)
        if cada and n % cada == 0 and (vivas is copias or not espera):
            recoge(vivas)
        if n in (1000, 5000, 10_000):
            guardado.append(vivas[0].guarda())
        if n == 1000 and apagada:
            ponte_al_dia(copias)
            vivas = copias[:2]
    ponte_al_dia(vivas)
    habia = vivas[0].cosas()
    ponte_al_dia(copias)
    return guardado, len(vivas[0].cosas() - habia)


# region: tarde
def llega_tarde(tipo):
    """El mensaje con el pan sale antes de que se quite."""
    a, b = copias = [tipo(n, 2) for n in range(2)]
    a.pon("pan")
    mensaje = deepcopy(a)
    a.quita("pan")
    ponte_al_dia(copias)
    if tipo is ConLapidas:
        recoge(copias)
    b.mezcla(mensaje)
    return "vuelve" if b.tiene("pan") else "no vuelve"
# endregion


CASOS = [
    ("con lápidas", dict(tipo=ConLapidas)),
    ("y se recogen", dict(tipo=ConLapidas, cada=100)),
    ("una copia apagada", dict(tipo=ConLapidas, cada=100, apagada=True)),
    ("y no se la espera", dict(tipo=ConLapidas, cada=100, apagada=True,
                               espera=False)),
    ("sin lápidas", dict(tipo=SinLapidas)),
    ("una copia apagada", dict(tipo=SinLapidas, apagada=True)),
]
print("lo que guarda una copia tras   1000    5000   10000   reaparecen")
for nombre, como in CASOS:
    guardado, vuelven = simular(**como)
    print(f"{nombre:26}" + "".join(f"{n:8}" for n in guardado)
          + f"{vuelven:13}")

print("\nun mensaje de antes llega cuando ya se ha recogido, y el pan")
print("  con lápidas:", llega_tarde(ConLapidas))
print("  sin lápidas:", llega_tarde(SinLapidas))
