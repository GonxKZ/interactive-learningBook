"""Tres maneras de apuntar el mismo cambio, y lo que ocupa cada una."""

import struct

PAGINA = 4096
CABEZA = struct.Struct("<HH")  # cuántas filas hay y dónde empiezan
HUECO = struct.Struct("<HH")   # dónde está una fila y cuánto mide


# region: pagina
def monta(filas):
    """Los bytes de una página. Los huecos crecen desde el principio y las
    filas desde el final."""
    datos, fin = bytearray(PAGINA), PAGINA
    for i, fila in enumerate(filas):
        fin -= len(fila)
        datos[fin:fin + len(fila)] = fila
        sitio = CABEZA.size + i * HUECO.size
        HUECO.pack_into(datos, sitio, fin, len(fila))
    CABEZA.pack_into(datos, 0, len(filas), fin)
    return bytes(datos)
# endregion


# region: fisico
def tramos(antes, despues):
    """Los trozos que cambian, con su sitio, lo viejo y lo nuevo."""
    i = 0
    while i < PAGINA:
        if antes[i] == despues[i]:
            i += 1
            continue
        j = i
        while antes[j:j + 8] != despues[j:j + 8]:  # junta los muy cercanos
            j += 1
        yield i, antes[i:j], despues[i:j]
        i = j
# endregion


def fila(numero, saldo):
    return struct.pack("<I", numero) + f"cliente {numero:05}".encode() \
        + struct.pack("<q", saldo)


def compara(titulo, orden, paginas, fisiologico):
    fisico = [t for a, d in paginas for t in tramos(a, d)]
    apuntado = sum(4 + 2 * len(viejo) for _, viejo, _ in fisico)
    print(titulo)
    print(f"  físico       {apuntado:6} bytes  {len(fisico):5} apuntes")
    print(f"  fisiológico  {sum(map(len, fisiologico)):6} bytes"
          f"  {len(fisiologico):5}")
    print(f"  lógico       {len(orden):6} bytes  {1:5}")


filas = [fila(n, 100) for n in range(0, 200, 2)]
nueva = fila(101, 100)
compara("Meter una fila en medio",
        "INSERT INTO cuentas VALUES (101, 'cliente 00101', 100)",
        [(monta(filas), monta(filas[:51] + [nueva] + filas[51:]))],
        [struct.pack("<IH", 7, 51) + nueva])

todas = [[fila(n, 100) for n in range(p * 100, p * 100 + 100)]
         for p in range(10)]
subidas = [[f[:-8] + struct.pack("<q", 101) for f in filas]
           for filas in todas]
compara("Subir un 1 % todos los saldos",
        "UPDATE cuentas SET saldo = saldo * 1.01",
        [(monta(a), monta(d)) for a, d in zip(todas, subidas)],
        [struct.pack("<IHqq", p, h, 100, 101)
         for p in range(10) for h in range(100)])
