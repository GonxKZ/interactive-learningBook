"""Memoria de cien mil tareas de asyncio dormidas a la vez."""
import asyncio, tracemalloc

CUANTAS = 100_000

# region: tareas
async def espera(aviso):
    await aviso.wait()

async def principal():
    aviso = asyncio.Event()
    tracemalloc.start()
    antes, _ = tracemalloc.get_traced_memory()
    tareas = [asyncio.create_task(espera(aviso)) for _ in range(CUANTAS)]
    await asyncio.sleep(0)                      # que todas lleguen a su espera
    ahora, _ = tracemalloc.get_traced_memory()
    print(f"asyncio: {(ahora - antes) / CUANTAS:.0f} bytes por tarea")
    aviso.set()
    await asyncio.gather(*tareas)
# endregion

asyncio.run(principal())
