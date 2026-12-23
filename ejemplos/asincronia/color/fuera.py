import asyncio

async def precio(cosa):
    await asyncio.sleep(0.01)
    return {"pan": 2, "queso": 9}[cosa]

def total(cosas):
    suma = 0
    for cosa in cosas:
        suma += await precio(cosa)
    return suma
