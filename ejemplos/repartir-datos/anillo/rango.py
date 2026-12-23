"""Cien días de visitas, con la fecha delante de la clave."""

from bisect import bisect_right
from collections import Counter

from resto import maquina

DIAS, POR_DIA = 100, 1000
visitas = [f"dia {dia:03} visita {n:03}"
           for dia in range(DIAS) for n in range(POR_DIA)]


# region: rango
CORTES = ["dia 025", "dia 050", "dia 075"]     # cuatro trozos iguales


def por_rango(clave):
    return bisect_right(CORTES, clave)


def por_hash(clave):
    return maquina(clave, 4)
# endregion


if __name__ == "__main__":
    print("            visitas de cada una     las de hoy     "
          "para listar un día")
    for reparto in por_rango, por_hash:
        todas = Counter(map(reparto, visitas))
        hoy = Counter(map(reparto, visitas[-POR_DIA:]))
        un_dia = set(map(reparto, visitas[40 * POR_DIA:41 * POR_DIA]))
        print(f"{reparto.__name__:11}"
              + "".join(f"{todas[n] / 1000:4.0f}k" for n in range(4))
              + "    " + "".join(f"{hoy[n]:5}" for n in range(4))
              + f"{len(un_dia):8} máquina{'s' * (len(un_dia) > 1)}")
