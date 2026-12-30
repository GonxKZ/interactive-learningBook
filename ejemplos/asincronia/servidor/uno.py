"""Un servidor que atiende a un cliente, y cuando acaba, al siguiente."""

# region: atiende
def atiende(conexion):
    nombre = conexion.recv(100)
    conexion.sendall(b"Hola, " + nombre)
    while datos := conexion.recv(100):
        conexion.sendall(nombre + b": " + datos)
    conexion.close()
# endregion

# region: sirve
def sirve(servidor):
    while True:
        conexion, _ = servidor.accept()
        atiende(conexion)
# endregion
