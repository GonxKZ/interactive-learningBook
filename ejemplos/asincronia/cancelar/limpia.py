"""Cancelar una tarea es lanzarle una excepción en el sitio donde está parada."""
import asyncio

# region: usa
async def usa(nombre):
    print(nombre, "abre la conexión")
    try:
        await asyncio.sleep(10)
        print(nombre, "ha acabado")
    finally:
        print(nombre, "la cierra")
# endregion

# region: principal
async def principal():
    tarea = asyncio.create_task(usa("A:"))
    await asyncio.sleep(0.1)
    tarea.cancel()
    try:
        await tarea
    except asyncio.CancelledError:
        print("A: cancelada")

    try:
        async with asyncio.timeout(0.1):
            await usa("B:")
    except TimeoutError:
        print("B: se ha acabado el plazo")
# endregion

asyncio.run(principal())
