"""Cinco copias y un líder. El líder manda una orden, las copias la
apuntan y contestan, y con tres de cinco da la orden por confirmada."""


# region: copia
class Copia:
    def __init__(self, nombre):
        self.nombre, self.apuntado, self.hecho = nombre, {}, {}

    def apunta(self, mandato, lugar, orden):
        """Como en Raft, a lo que dice el líder no se le discute nada."""
        self.apuntado[lugar] = mandato, orden
        return "apuntado"

    def confirma(self, lugar):
        _, self.hecho[lugar] = self.apuntado[lugar]
# endregion


# region: lider
def lider(copias, orden_para):
    dicen = [copia.apunta(5, 1, orden_para(copia)) for copia in copias]
    if dicen.count("apuntado") + 1 >= 3:            # contando la suya
        for copia in copias:
            copia.confirma(1)
# endregion


def mentir(copia):
    return "paga a Ana" if copia.nombre in ("S2", "S3") else "paga a Bea"


for titulo, orden_para in (("El líder funciona bien",
                            lambda copia: "paga a Ana"),
                           ("El líder dice dos cosas", mentir)):
    copias = [Copia(f"S{n}") for n in range(2, 6)]
    lider(copias, orden_para)
    print(titulo)
    for copia in copias:
        mandato, orden = copia.apuntado[1]
        print(f"  {copia.nombre}  posición 1, mandato {mandato}"
              f"  aplica «{copia.hecho[1]}»")
