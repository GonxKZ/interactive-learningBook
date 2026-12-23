"""El mismo, con un solo hilo que pregunta al sistema a quién puede atender."""
import select

# region: sirve
def sirve(servidor):
    vigia = select.epoll()
    vigia.register(servidor, select.EPOLLIN)
    conexiones, nombres = {}, {}
    while True:
        for numero, _ in vigia.poll():
            if numero == servidor.fileno():
                conexion, _ = servidor.accept()
                conexiones[conexion.fileno()] = conexion
                vigia.register(conexion, select.EPOLLIN)
            else:
                atiende(numero, vigia, conexiones, nombres)
# endregion

# region: atiende
def atiende(numero, vigia, conexiones, nombres):
    conexion = conexiones[numero]
    datos = conexion.recv(100)
    if not datos:
        vigia.unregister(conexion)
        conexiones.pop(numero).close()
        nombres.pop(numero, None)
    elif numero not in nombres:
        nombres[numero] = datos
        conexion.sendall(b"Hola, " + datos)
    else:
        conexion.sendall(nombres[numero] + b": " + datos)
# endregion
