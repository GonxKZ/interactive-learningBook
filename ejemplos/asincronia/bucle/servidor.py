"""El servidor de saludos, escrito con el bucle de `bucle.py`."""
from bucle import gira, lanza, se_puede_leer

# region: atiende
async def recibe(conexion):
    await se_puede_leer(conexion)
    return conexion.recv(100)

async def atiende(conexion):
    nombre = await recibe(conexion)
    conexion.sendall(b"Hola, " + nombre)
    while datos := await recibe(conexion):
        conexion.sendall(nombre + b": " + datos)
    conexion.close()
# endregion

# region: sirve
async def acepta(servidor):
    while True:
        await se_puede_leer(servidor)
        conexion, _ = servidor.accept()
        lanza(atiende(conexion))

def sirve(servidor):
    lanza(acepta(servidor))
    gira()
# endregion
