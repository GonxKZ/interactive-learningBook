"""Alguien busca la 40 mientras otro mete la 35 y parte la hoja donde
está. Se prueban todos los órdenes en que se pueden mezclar."""

from collections import Counter


# region: arbol
class Arbol:
    """Una raíz y dos hojas, A y B. En cada una caben cuatro claves."""

    def __init__(self):
        self.raiz = {0: "A", 50: "B"}       # desde qué clave, qué hoja
        self.hojas = {"A": [10, 20, 30, 40], "B": [50, 60]}
        self.hasta = {"A": 50, "B": 1000}   # y hasta cuál llega cada una
        self.derecha = {"A": "B"}
        self.pestillos = {}                 # quién tiene cada página

    def hija(self, clave):
        return self.raiz[max(d for d in self.raiz if d <= clave)]
# endregion


# region: busca
def busca(arbol, con):
    """Baja a por la 40. Entre un paso y otro se puede colar el otro."""
    if con == "pestillos":
        yield "coge", "raíz"
    hoja = arbol.hija(40)
    if con == "pestillos":
        yield "coge", hoja
        yield "suelta", "raíz"
    yield
    esta = 40 in arbol.hojas[hoja]
    if con == "pestillos":
        yield "suelta", hoja
    return esta
# endregion


# region: derecha
def busca_y_pasa(arbol, con):
    """Un pestillo en cada momento, el de la página que se está leyendo."""
    yield "coge", "raíz"
    hoja = arbol.hija(40)
    yield "suelta", "raíz"
    yield "coge", hoja
    while arbol.hasta[hoja] <= 40:      # la han partido entretanto
        yield "suelta", hoja
        hoja = arbol.derecha[hoja]
        yield "coge", hoja
    yield
    esta = 40 in arbol.hojas[hoja]
    yield "suelta", hoja
    return esta
# endregion


# region: mete
def mete(arbol, con):
    """Parte la hoja A en dos, y después se lo dice a la raíz."""
    if con == "pestillos":
        yield "coge", "raíz"
    if con != "nada":
        yield "coge", "A"
    claves = sorted(arbol.hojas["A"] + [35])
    arbol.hojas["C"], arbol.hasta["C"] = claves[2:], 50
    arbol.derecha |= {"A": "C", "C": "B"}
    yield
    arbol.hojas["A"], arbol.hasta["A"] = claves[:2], 30
    yield
    if con == "la de la derecha":
        yield "suelta", "A"
        yield "coge", "raíz"
    arbol.raiz[30] = "C"
    if con == "pestillos":
        yield "suelta", "A"
    if con != "nada":
        yield "suelta", "raíz"
# endregion


def corre(orden, con):
    """Sigue ese orden. Dice qué se encontró, o quién puede seguir."""
    arbol, encontrada = Arbol(), None
    lee = busca_y_pasa if con == "la de la derecha" else busca
    hilos = {"busca": lee(arbol, con), "mete": mete(arbol, con)}
    quiere = dict.fromkeys(hilos)
    for quien in orden:
        if quiere[quien]:
            arbol.pestillos[quiere[quien]] = quien
        quiere[quien] = None
        try:
            paso = next(hilos[quien])
        except StopIteration as fin:
            del hilos[quien]
            encontrada = fin.value if quien == "busca" else encontrada
            continue
        if paso and paso[0] == "coge":
            quiere[quien] = paso[1]
        elif paso:
            del arbol.pestillos[paso[1]]
    pueden = [q for q in hilos if quiere[q] not in arbol.pestillos]
    return pueden, encontrada


def todos(con, orden=()):
    pueden, encontrada = corre(orden, con)
    if not pueden:
        yield orden, encontrada
    for quien in pueden:
        yield from todos(con, (*orden, quien))


print("                     órdenes   sale que no está")
for con in "nada", "pestillos", "la de la derecha":
    salen = Counter(encontrada for _, encontrada in todos(con))
    print(f"con {con:17}{salen.total():7}{salen[False]:15}")
print("El primero que falla:",
      ", ".join(next(o for o, e in todos("nada") if not e)))
