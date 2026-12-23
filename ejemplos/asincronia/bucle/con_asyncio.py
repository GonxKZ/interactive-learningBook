"""El mismo servidor, con el bucle que trae Python."""
import asyncio

# region: atiende
async def atiende(entrada, salida):
    nombre = await entrada.read(100)
    salida.write(b"Hola, " + nombre)
    while datos := await entrada.read(100):
        salida.write(nombre + b": " + datos)
        await salida.drain()
    salida.close()
# endregion

# region: sirve
async def principal(servidor):
    async with await asyncio.start_server(atiende, sock=servidor) as todos:
        await todos.serve_forever()

def sirve(servidor):
    asyncio.run(principal(servidor))
# endregion
