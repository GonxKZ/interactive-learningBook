"""Un navegador en miniatura: dos pestañas que no tocan la red y un proceso que pide por ellas.

Los procesos y los socketpair son de verdad. Lo que tarda cada recurso y el reloj son inventados.
"""

import heapq
import os
import socket

POR_SERVIDOR = 6
TARDA = 100
URGENTE, NORMAL = 0, 1
PESTAÑAS = {
    "a la vista": [(0, URGENTE, "/pagina"), *((5, NORMAL, f"/foto{n}") for n in range(1, 7)), (20, URGENTE, "/estilos")],
    "de fondo": [(1, NORMAL, "/noticias"), (6, NORMAL, "/anuncio")],
}


# region pestaña
def pestaña(canal, quiere):
    """No puede abrir conexiones. Escribe lo que quiere y espera las respuestas."""
    for cuando, prioridad, ruta in quiere:
        canal.sendall(f"{cuando} {prioridad} {ruta}\n".encode())
    canal.shutdown(socket.SHUT_WR)
    respuestas = canal.makefile().read().splitlines()
    os._exit(0 if len(respuestas) == len(quiere) else 1)
# endregion pestaña


# region repartir
def repartir(peticiones):
    """Cada petición coge una conexión cuando hay una libre, y no antes."""
    libres, ocupadas, esperan = list(range(1, POR_SERVIDOR + 1)), [], []
    por_llegar = sorted(peticiones)
    while por_llegar or esperan:
        # Lo siguiente que pasa es que llega una petición o que se libra una conexión.
        momentos = [peticion[0] for peticion in por_llegar[:1]]
        if esperan:
            momentos.append(ocupadas[0][0])
        reloj = min(momentos)
        while ocupadas and ocupadas[0][0] <= reloj:
            heapq.heappush(libres, heapq.heappop(ocupadas)[1])
        while por_llegar and por_llegar[0][0] <= reloj:
            cuando, prioridad, ruta, quien = por_llegar.pop(0)
            heapq.heappush(esperan, (prioridad, cuando, ruta, quien))
        while libres and esperan:
            prioridad, cuando, ruta, quien = heapq.heappop(esperan)
            conexion = heapq.heappop(libres)
            heapq.heappush(ocupadas, (reloj + TARDA, conexion))
            yield reloj, conexion, ruta, quien, reloj - cuando
# endregion repartir


canales, hijos = {}, []
for nombre, quiere in PESTAÑAS.items():
    mio, suyo = socket.socketpair()
    if (hijo := os.fork()) == 0:
        mio.close()
        pestaña(suyo, quiere)
    suyo.close()
    canales[nombre] = mio
    hijos.append(hijo)

peticiones = []
for nombre, canal in canales.items():
    for renglon in canal.makefile():
        cuando, prioridad, ruta = renglon.split()
        peticiones.append((int(cuando), int(prioridad), ruta, nombre))
for reloj, conexion, ruta, quien, espera in repartir(peticiones):
    tras = f"ha esperado {espera} ms" if espera else ""
    print(f"ms {reloj:3}  conexión {conexion}  {ruta:10} {quien:11} {tras}".rstrip())
    canales[quien].sendall(f"{ruta} lista\n".encode())
for canal in canales.values():
    canal.close()
bien = [os.waitstatus_to_exitcode(os.waitpid(hijo, 0)[1]) == 0 for hijo in hijos]
print("Las dos pestañas tienen todo lo suyo." if all(bien) else "Falta algo.")
