"""Desde una función corriente se puede poner en marcha un bucle, si no hay ya uno."""
import asyncio

async def precio(cosa):
    await asyncio.sleep(0.01)
    return {"pan": 2, "queso": 9}[cosa]

# region: puente
def total(cosas):
    return sum(asyncio.run(precio(cosa)) for cosa in cosas)

print("desde fuera:", total(["pan", "queso"]))

async def pagina():
    return total(["pan", "queso"])

asyncio.run(pagina())
# endregion
