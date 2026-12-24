"""Un vigilante, un repartidor y dos que ejecutan pruebas, cada uno en su proceso."""
import json, os, socket
from multiprocessing import get_context

fork = get_context("fork")
diario = fork.SimpleQueue()  # para ver el orden; no lo usa nadie más
def dice(quien, que): diario.put(f"{quien:<11} {que}")

def lineas(conexion):
    for linea in conexion.makefile():
        yield json.loads(linea)
def manda(conexion, **mensaje): conexion.sendall((json.dumps(mensaje) + "\n").encode())

# region: ejecuta
def ejecuta(nombre, puerto, muere_en=None):
    with socket.create_connection(("localhost", puerto)) as reparto:
        manda(reparto, soy=nombre)
        for trabajo in lineas(reparto):
            dice(nombre, f"empieza {trabajo['cambio']}")
            if trabajo["cambio"] == muere_en:
                os._exit(1)  # se va la luz a media prueba
            manda(reparto, cambio=trabajo["cambio"], pasa=True)
    dice(nombre, "el repartidor no está, así que lo deja")
# endregion

# region: reparte
def reparte(escucha, cambios, muere_tras):
    libres = []
    for _ in range(2):
        conexion, _ = escucha.accept()
        mensajes = lineas(conexion)
        libres.append((next(mensajes)["soy"], conexion, mensajes))
    libres.sort(key=lambda uno: uno[0])

    while cambios:
        nombre, conexion, mensajes = libres.pop(0)
        cambio = cambios[0]
        manda(conexion, cambio=cambio)
        if respuesta := next(mensajes, None):
            dice("repartidor", f"{cambio} pasa las pruebas, dice {nombre}")
            cambios.pop(0)
            libres.append((nombre, conexion, mensajes))
            if cambio == muere_tras:
                dice("repartidor",
                     f"se apaga, y en su lista queda {cambios[0]}")
                os._exit(1)
        else:
            dice("repartidor",
                 f"{nombre} ha muerto con {cambio}, que vuelve a la cola")
# endregion

def vigila(puerto):
    try:
        socket.create_connection(("localhost", puerto)).close()
    except ConnectionRefusedError:
        dice("vigilante", "hay otro cambio, e5, y nadie a quien contárselo")

if __name__ == "__main__":
    escucha = socket.create_server(("localhost", 0))
    puerto = escucha.getsockname()[1]
    ana = fork.Process(target=ejecuta, args=("ana", puerto, "c3"))
    reparto = fork.Process(target=reparte, args=(escucha, ["a1", "b2", "c3", "d4"], "c3"))
    blas = fork.Process(target=ejecuta, args=("blas", puerto))
    reparto.start(); ana.start(); blas.start()
    escucha.close()
    for p in (ana, reparto, blas): p.join()
    vigila(puerto)
    while not diario.empty(): print(diario.get())
