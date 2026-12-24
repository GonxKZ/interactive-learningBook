"""Dos cerrojos hechos con ZooKeeper, y lo que cuesta cada uno."""

import sys

from zookeeper import Arbol, NoSePuede


# region: todos
class DeTodos:
    """Quien consigue crear el nodo lo tiene. Los demás esperan a que se
    borre y lo vuelven a intentar, todos a la vez."""

    def __init__(self, arbol, quien, al_tenerlo):
        self.arbol, self.quien = arbol, quien
        self.al_tenerlo = al_tenerlo

    def pide(self):
        try:
            self.mio = self.arbol.crea("cerrojo", self.quien)
        except NoSePuede:
            if not self.arbol.existe("cerrojo", self.quien, self.pide):
                self.pide()         # lo han soltado entretanto
        else:
            self.al_tenerlo(self)

    def suelta(self):
        self.arbol.borra(self.mio)
# endregion


# region: fila
class EnFila(DeTodos):
    """Cada uno crea su nodo numerado y espera solo al de delante."""

    def pide(self):
        self.mio = self.arbol.crea("cerrojo/", self.quien, secuencial=True)
        self.mira()

    def mira(self):
        fila = self.arbol.hijos("cerrojo/")
        sitio = fila.index(self.mio)
        if sitio == 0:
            self.al_tenerlo(self)
        elif not self.arbol.existe(fila[sitio - 1], self.quien, self.mira):
            self.mira()             # se ha ido entretanto
# endregion


def cola(clase, cuantos):
    """Lo piden todos a la vez, y cada uno lo suelta en cuanto lo tiene."""
    arbol, tienen = Arbol(), []
    todos = [clase(arbol, n, tienen.append) for n in range(cuantos)]
    for uno in todos:
        uno.pide()
    orden = []
    while len(orden) < cuantos:
        uno = tienen[len(orden)]
        orden.append(uno.quien)
        uno.suelta()
    assert sorted(orden) == list(range(cuantos))
    return arbol.avisos, arbol.peticiones


if "se-cae" in sys.argv:
    arbol = Arbol()

    def dilo(uno):
        print("lo tiene", uno.quien)
    fila = [EnFila(arbol, quien, dilo)
            for quien in ("Ana", "Bea", "Carla")]
    for uno in fila:
        uno.pide()
    print(*arbol.hijos("cerrojo/"))
    print("Bea se cae, y su sesión caduca")
    arbol.caduca("Bea")
    print(*arbol.hijos("cerrojo/"))
    print("Ana lo suelta")
    fila[0].suelta()
else:
    print("esperan      todos al mismo           en fila")
    print("            avisos  peticiones    avisos  peticiones")
    for cuantos in 10, 100, 1000:
        todos, en_fila = cola(DeTodos, cuantos), cola(EnFila, cuantos)
        print(f"{cuantos:7}{todos[0]:11}{todos[1]:12}"
              f"{en_fila[0]:10}{en_fila[1]:12}")
