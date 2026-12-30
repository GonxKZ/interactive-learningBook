"""Las mismas dos, dentro de un bloque del que no se sale hasta que acaban las dos."""
import asyncio
import sueltas
from sueltas import pide_precio, reserva

# region: compra
async def compra():
    async with asyncio.TaskGroup() as grupo:
        grupo.create_task(pide_precio())
        grupo.create_task(reserva())
# endregion

sueltas.compra = compra
asyncio.run(sueltas.principal())
