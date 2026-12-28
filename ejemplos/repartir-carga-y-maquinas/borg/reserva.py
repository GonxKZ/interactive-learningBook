"""Lo que pide una tarea, lo que gasta, y lo que Borg le guarda."""

import random
import sys

MARGEN = 1.25            # sobre lo que gasta
MAQUINA = 32.0


# region: reserva
def reserva(limite, gasta, segundo, antes):
    """Los primeros 300 segundos, lo que pidió. Después va bajando poco
    a poco, y si gasta más, sube de golpe."""
    if segundo < 300:
        return limite
    quiere = min(limite, gasta * MARGEN)
    return max(quiere, antes - limite / 600)
# endregion


def servicio(segundo, azar):
    """Pide 24 núcleos y gasta unos 6. A los 40 minutos hay un pico."""
    pico = 14 if 2400 <= segundo < 2700 else 0
    return 6 + pico + azar.uniform(-0.5, 0.5)


def historia():
    azar, guarda, limite = random.Random(55), 24.0, 24.0
    print("minuto   pide   gasta   se le guarda   queda para otros")
    por_lotes = 0
    for segundo in range(3601):
        gasta = servicio(segundo, azar)
        guarda = reserva(limite, gasta, segundo, guarda)
        libre = int(MAQUINA - guarda)
        # Las de lotes entran de una en una y ocupan un núcleo.
        por_lotes = min(por_lotes + 1, libre)
        if segundo % 600 == 0 or segundo == 2460:
            print(f"{segundo // 60:6}{limite:7.0f}{gasta:8.1f}"
                  f"{guarda:15.1f}{por_lotes:13} tarea"
                  f"{'s' if por_lotes != 1 else ''}")


# region: aprieto
def aprieto(gastan, hay, recurso):
    """Gastan más de lo que hay. El servicio va el primero de la lista."""
    if recurso == "procesador":           # se les deja correr menos rato
        sobra = max(0.0, hay - gastan[0][1])
        lotes = sum(cuanto for _, cuanto in gastan[1:])
        return [gastan[0]] + [
            (nombre, round(cuanto * min(1, sobra / lotes), 2))
            for nombre, cuanto in gastan[1:]
        ]
    vivas = list(gastan)                  # la memoria no se puede estirar
    while sum(cuanto for _, cuanto in vivas) > hay:
        vivas.pop()
    return vivas
# endregion


def pico():
    for recurso, unidad in (("procesador", "núcleos"), ("memoria", "GB")):
        gastan = [("servicio", 20.0)] + [(f"lote {n}", 4.0)
                                         for n in range(1, 6)]
        quedan = aprieto(gastan, 32.0, recurso)
        print(f"{recurso}: hay 32 {unidad} y quieren 40")
        print("  ", ", ".join(f"{n} {c:g}" for n, c in quedan))


{"historia": historia, "pico": pico}[sys.argv[1]]()
