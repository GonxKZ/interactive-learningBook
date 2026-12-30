"""Se llama a una función asíncrona como si fuera una corriente."""
import asyncio

async def precio(cosa):
    await asyncio.sleep(0.01)
    return {"pan": 2, "queso": 9}[cosa]

# region: total
def total(cosas):
    return sum(precio(cosa) for cosa in cosas)

print(total(["pan", "queso"]))
# endregion
