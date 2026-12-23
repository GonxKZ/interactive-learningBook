"""La lista de pasajeros de un vuelo, de tres maneras."""

import sys

from lector import Archivo, busca, primera, raices


# region: recorre
def recorre(archivo, numero, desde):
    """Las claves de un índice, en orden, a partir de una."""
    pagina = archivo.lee(numero)
    for i in range(primera(pagina, desde), pagina.cuantas):
        clave, hijo = pagina.celda(i)
        if hijo:
            yield from recorre(archivo, hijo, desde)
        yield clave
    if not pagina.es_hoja:
        yield from recorre(archivo, pagina.ultimo_hijo, desde)
# endregion


# region: maneras
def entera(archivo, donde, vuelo):
    """Lee la tabla de principio a fin."""
    pendientes, salen = [donde["reservas"]], []
    while pendientes:
        pagina = archivo.lee(pendientes.pop())
        for i in range(pagina.cuantas):
            _, sigue = pagina.celda(i)
            if not pagina.es_hoja:
                pendientes.append(sigue)
            elif pagina.fila(sigue)[1] == vuelo:
                salen.append(pagina.fila(sigue)[1:])
        if not pagina.es_hoja:
            pendientes.append(pagina.ultimo_hijo)
    return salen


def con_el_indice(archivo, donde, vuelo):
    """El índice da los números, y cada uno se busca en la tabla."""
    salen = []
    for este, numero in recorre(archivo, donde["por_vuelo"], (vuelo,)):
        if este != vuelo:
            return salen
        pagina, i = busca(archivo, donde["reservas"], numero)
        salen.append(pagina.fila(pagina.celda(i)[1])[1:])
    return salen


def en_su_sitio(archivo, donde, vuelo):
    """La tabla está guardada por vuelo, y basta con seguir leyendo."""
    salen = []
    for fila in recorre(archivo, donde["agrupadas"], (vuelo,)):
        if fila[0] != vuelo:
            return salen
        salen.append(fila)
    return salen
# endregion


def compara(vuelo):
    print(f"los pasajeros del {vuelo}       salen   lecturas   páginas")
    listas = []
    for titulo, manera, nombre in (
            ("leyendo toda la tabla", entera, "reservas.db"),
            ("con el índice", con_el_indice, "reservas.db"),
            ("con la tabla agrupada", en_su_sitio, "agrupadas.db")):
        archivo = Archivo(nombre)
        salen = manera(archivo, raices(archivo), vuelo)
        listas.append(sorted(salen, key=str))
        print(f"{titulo:30}{len(salen):5}{len(archivo.leidas):11}"
              f"{len(set(archivo.leidas)):10}")
    assert listas[0] == listas[1] == listas[2]


if __name__ == "__main__":
    compara(sys.argv[1])
