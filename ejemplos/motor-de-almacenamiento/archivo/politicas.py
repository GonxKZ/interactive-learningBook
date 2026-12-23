"""Trescientas listas de pasajeros, con y sin alguien que lee la tabla
entera cada cincuenta. ¿Cuántas páginas hay que ir a buscar al disco?"""

import random

from consulta import con_el_indice
from lector import Archivo, raices
from marcos import LRU, LRU2, Clock, DosListas, LRU2QueRecuerda

MARCOS = 3000               # 12 MB para un archivo de 50
SUYOS = 32                  # los del repaso, cuando va aparte
azar = random.Random(11)
archivo = Archivo("reservas.db")
donde = raices(archivo)


def lista(vuelo):
    archivo.leidas = []
    con_el_indice(archivo, donde, vuelo)
    return archivo.leidas


def tabla_entera():
    raiz = archivo.lee(donde["reservas"])
    nodos = [raiz.celda(i)[1] for i in range(raiz.cuantas)]
    paginas = []
    for nodo in nodos + [raiz.ultimo_hijo]:
        pagina = archivo.lee(nodo)
        paginas += [nodo, *(pagina.celda(i)[1]
                            for i in range(pagina.cuantas)),
                    pagina.ultimo_hijo]
    return paginas


# Hoy salen diez vuelos, y casi todas las listas son de alguno de ellos.
otros = [f"EX{n}" for n in range(1000, 6000)]


def dia(cuantas, salen):
    return [lista(azar.choice(salen if azar.random() < 0.9 else otros))
            for _ in range(cuantas)]


hoy = [f"EX{n}" for n in azar.sample(range(1000, 6000), 10)]
listas = dia(300, hoy)
entera = tabla_entera()
# Y en estas, a la mitad cambia el día y salen otros diez.
dos_dias = dia(150, hoy) + dia(150, azar.sample(otros, 10))


# region: prueba
def prueba(politica, listas, repasan=False, aparte=False):
    """Cuántas páginas se leen del disco para cada lista, de media."""
    cuantos = MARCOS - SUYOS if aparte else MARCOS
    marcos, elige, leidas = set(), politica(cuantos), 0

    def pide(pagina):
        nueva = pagina not in marcos
        if nueva:
            if len(marcos) == cuantos:
                marcos.remove(elige.echa())
            marcos.add(pagina)
        elige.usa(pagina)
        return nueva

    for i, paginas in enumerate(listas):
        if repasan and i % 50 == 49 and not aparte:
            for pagina in entera:
                pide(pagina)
        leidas += sum(map(pide, paginas))
    return leidas / len(listas)
# endregion


print("páginas del disco por lista   sin repasar  con repasos  en dos días")
for titulo, politica, aparte in (
        ("LRU", LRU, False), ("CLOCK", Clock, False),
        ("LRU-2", LRU2, False), ("LRU-2 que recuerda", LRU2QueRecuerda, False),
        ("dos listas", DosListas, False),
        ("LRU, y el repaso aparte", LRU, True)):
    print(f"{titulo:29}{prueba(politica, listas):12.0f}"
          f"{prueba(politica, listas, True, aparte):13.0f}"
          f"{prueba(politica, dos_dias):13.0f}")
