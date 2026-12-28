"""Lo que deja caer un objetivo, y el mismo día medido de tres maneras."""

import random
import sys

DIA = 86_400


# region: minutos
def minutos(objetivo, dias):
    """Los minutos que un servicio puede estar caído sin incumplir."""
    return dias * 24 * 60 * (100 - objetivo) / 100
# endregion


def tabla():
    print("objetivo     al día      en 30 días        al año")
    for objetivo in 99, 99.9, 99.95, 99.99, 99.999:
        dia, mes, año = (minutos(objetivo, dias) for dias in (1, 30, 365))
        print(f"{objetivo:6} % {60 * dia:7.1f} s {mes:9.1f} min"
              f" {año:9.1f} min")


# region: dia
def un_dia():
    """Una petición por segundo: si llegó, si salió bien y lo que tardó."""
    azar = random.Random(26)
    for segundo in range(DIA):
        caido = 36_000 <= segundo < 36_240          # cuatro minutos
        sin_red = 60_000 <= segundo < 61_200 and azar.random() < 0.3
        tardon = azar.random() < 0.004
        yield {
            "llega": not caido and not sin_red,
            "bien": azar.random() >= 0.0002,
            "ms": azar.uniform(1000, 9000) if tardon else 80,
        }
# endregion


def mide():
    dia = list(un_dia())
    llegan = [p for p in dia if p["llega"]]
    # region: medidas
    servidor = sum(p["bien"] for p in llegan) / len(llegan)
    cliente = sum(p["llega"] and p["bien"] for p in dia) / len(dia)
    con_prisa = sum(
        p["llega"] and p["bien"] and p["ms"] <= 1000 for p in dia
    ) / len(dia)
    # endregion
    print("respuestas correctas del mismo día")
    print(f"según el servidor           {100 * servidor:6.2f} %")
    print(f"según el cliente            {100 * cliente:6.2f} %")
    print(f"y si solo espera un segundo {100 * con_prisa:6.2f} %")


{"tabla": tabla, "mide": mide}[sys.argv[1]]()
