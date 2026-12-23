"""Todo lo que le puede pasar a los primeros paquetes de dos llamadas."""

from collections import Counter
from functools import partial
from itertools import product

from cliente import LlamadaFallida
from red import Red
from taquilla import Taquilla
from ver import enciende, enlaza

PAQUETES = 7
APAGONES = None, 0, 2, 50, 101, 150  # a qué hora se apaga el servidor


# region: todas
def cuenta(**opciones):
    """Cuántas veces se ejecuta cada llamada, y qué se le dice al usuario."""
    casos = Counter()
    for destino in product(("llega", "se pierde", "llega dos veces"),
                           repeat=PAQUETES):
        for apagon in APAGONES:
            red = Red(callada=True, pierde=donde(destino, "se pierde"),
                      repite=donde(destino, "llega dos veces"))
            for nombre, veces, dicho in prueba(red, apagon, opciones):
                casos[dicho, veces] += 1
    return casos


def donde(destino, que):
    return [n for n, d in enumerate(destino, 1) if d == que]
# endregion


def prueba(red, apagon, opciones):
    taquilla = Taquilla()
    enciende(red, taquilla, **opciones)
    lejos = enlaza(red)
    if apagon is not None:
        red.dentro_de(apagon, red.sitios.pop, "servidor")
        red.dentro_de(apagon + 30, partial(
            enciende, red, taquilla, 2000, **opciones))
    dichos = []
    for nombre in "ana", "bea":
        try:
            lejos.compra(nombre)
            dichos.append((nombre, "contesta"))
        except LlamadaFallida:
            dichos.append((nombre, "falla"))
    red.espera(2000)
    for nombre, dicho in dichos:
        yield nombre, taquilla.vendidas.count(nombre), dicho


for titulo, opciones in (("como en 1984", {}),
                         ("sin la tabla de números", {"con_tabla": False}),
                         ("sin comprobar el identificador",
                          {"comprueba": False})):
    casos = cuenta(**opciones)
    print(f"{titulo}, {casos.total()} llamadas")
    for (dicho, veces), cuantas in sorted(casos.items()):
        print(f"  {dicho:8} y se ha ejecutado {veces}"
              f" {'vez  ' if veces == 1 else 'veces'}  {cuantas:6}")
