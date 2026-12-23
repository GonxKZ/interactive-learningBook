"""El que lanza las tareas se apaga a medias y otro sigue por él."""

import sys

LANZA = ["nomina-a", "nomina-b", "nomina-c"]     # una tarea, tres trabajos


class Centro:
    """El planificador del centro de datos. Recuerda los trabajos."""

    def __init__(self, rechaza_repetidos=False):
        self.lanzados = []
        self.rechaza = rechaza_repetidos

    def lanza(self, nombre):
        if not (self.rechaza and nombre in self.lanzados):
            self.lanzados.append(nombre)

    def existe(self, nombre):
        return nombre in self.lanzados


# region: lider
def pasos(centro, apuntado, nombres):
    """Lo que hace el líder, en orden. Se puede apagar entre dos pasos."""
    yield lambda: apuntado.append("empieza")     # lo sabe la mayoría
    for nombre in nombres:
        yield lambda nombre=nombre: centro.lanza(nombre)
    yield lambda: apuntado.append("acaba")       # y esto también
# endregion


# region: relevo
def releva(manera, centro, nombres):
    """El líder nuevo ve un lanzamiento empezado y sin acabar."""
    for nombre in nombres:
        if manera == "otra vez":
            centro.lanza(nombre)
        elif manera == "mirando" and not centro.existe(nombre):
            centro.lanza(nombre)
        # Con «lo deja» no hace nada.
# endregion


def prueba(manera):
    """Se apaga después de cada paso, y cuántas veces sale cada trabajo."""
    fila = []
    for hechos in range(1, len(LANZA) + 3):
        centro, apuntado = Centro(), []
        for numero, paso in enumerate(pasos(centro, apuntado, LANZA), 1):
            paso()
            if numero == hechos:
                break
        if apuntado[-1] == "empieza":
            releva(manera, centro, LANZA)
        fila.append(" ".join(str(centro.lanzados.count(uno))
                             for uno in LANZA))
    return fila


def tabla():
    print("cuántas veces sale cada uno de los tres trabajos")
    print(f"{'se apaga al':14}" + "".join(
        f"{donde:>9}" for donde in
        ("apuntar", "1.º", "2.º", "3.º", "acabar")))
    for manera in "otra vez", "lo deja", "mirando":
        print(f"{manera:14}" + "".join(f"{uno:>9}" for uno in prueba(manera)))


# region: ayer
def dos_noches(con_la_hora):
    """Lo mismo dos noches. En la segunda se apaga nada más apuntarlo."""
    centro = Centro()
    for noche in "2026-03-01", "2026-03-02":
        nombres = [f"{uno}@{noche}" if con_la_hora else uno for uno in LANZA]
        if noche.endswith("01"):
            for nombre in nombres:
                centro.lanza(nombre)
        else:
            releva("mirando", centro, nombres)
    return len(centro.lanzados)
# endregion


# region: camino
def de_camino(rechaza_repetidos):
    """El líder manda el segundo y se apaga antes de que haya llegado."""
    centro = Centro(rechaza_repetidos)
    centro.lanza(LANZA[0])
    releva("mirando", centro, LANZA)
    centro.lanza(LANZA[1])               # llega ahora
    return [centro.lanzados.count(nombre) for nombre in LANZA]
# endregion


if sys.argv[1] == "tabla":
    tabla()
elif sys.argv[1] == "camino":
    print("cuántas veces sale cada uno, con el segundo todavía de camino")
    print("  el centro admite repetidos ", *de_camino(False))
    print("  el centro los rechaza      ", *de_camino(True))
else:
    print("trabajos lanzados en dos noches, de seis")
    print("  nombre solo         ", dos_noches(False))
    print("  nombre y hora fijada", dos_noches(True))
