"""Dos tareas sueltas. Una falla y la otra sigue por su cuenta."""
import asyncio

# region: tareas
async def pide_precio():
    await asyncio.sleep(0.1)
    raise ConnectionError("la tienda no contesta")

async def reserva():
    await asyncio.sleep(0.3)
    print("  reserva hecha")
# endregion

# region: compra
async def compra():
    precio = asyncio.create_task(pide_precio())
    asyncio.create_task(reserva())
    await precio
# endregion

# region: principal
async def principal():
    try:
        await compra()
    except* ConnectionError as fallo:      # vale para un error suelto y para un grupo, como el de juntas.py
        print("compra anulada:", fallo.exceptions[0])
    await asyncio.sleep(0.5)          # el resto del programa sigue
# endregion

if __name__ == "__main__":
    asyncio.run(principal())
