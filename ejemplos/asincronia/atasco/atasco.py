"""Un reloj que avisa cada décima, y otra tarea que tarda medio segundo."""
import asyncio, sys, time

# region: trabajo
def resume(texto):
    time.sleep(0.5)            # una llamada corriente, que no devuelve hasta que acaba
    return len(texto)
# endregion

# region: reloj
async def reloj():
    for vez in range(4):
        await asyncio.sleep(0.1)
        print("tic", vez + 1)
# endregion

# region: atascada
async def atascada():
    await asyncio.sleep(0.15)
    print("empieza el resumen")
    print("resumen:", resume("cuatro palabras de nada"))
# endregion

# region: aparte
async def aparte():
    await asyncio.sleep(0.15)
    print("empieza el resumen")
    print("resumen:", await asyncio.to_thread(resume, "cuatro palabras de nada"))
# endregion

async def principal(otra):
    await asyncio.gather(reloj(), otra())

asyncio.run(principal(globals()[sys.argv[1]]), debug=len(sys.argv) > 2)
