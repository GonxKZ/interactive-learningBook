"""Dos maneras de que la cancelación no sirva."""
import asyncio, time

# region: traga
async def insiste():
    for intento in range(3):
        try:
            await asyncio.sleep(0.1)
            print("intento", intento, "hecho")
        except BaseException:
            print("intento", intento, "fallido, a por otro")
# endregion

# region: aparte
def escribe():
    time.sleep(0.3)
    print("el otro hilo ha escrito el archivo")

async def guarda():
    await asyncio.to_thread(escribe)
# endregion

# region: principal
async def principal():
    for funcion in insiste, guarda:
        tarea = asyncio.create_task(funcion())
        await asyncio.sleep(0.05)
        tarea.cancel()
        try:
            await tarea
            print(funcion.__name__, "acaba como si nada")
        except asyncio.CancelledError:
            print(funcion.__name__, "cancelada")
# endregion

asyncio.run(principal())
