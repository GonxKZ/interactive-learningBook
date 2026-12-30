"""Todas las que están en el camino, cambiadas."""
import asyncio

async def precio(cosa):
    await asyncio.sleep(0.01)
    return {"pan": 2, "queso": 9}[cosa]

# region: total
async def total(cosas):
    suma = 0
    for cosa in cosas:
        suma += await precio(cosa)
    return suma

async def pagina():
    return f"Son {await total(['pan', 'queso'])} euros"

print(asyncio.run(pagina()))
# endregion
