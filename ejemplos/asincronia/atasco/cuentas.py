"""Una cuenta larga atasca igual. Se puede partir en trozos o mandar a otro hilo."""
import asyncio, sys

async def reloj():
    for vez in range(4):
        await asyncio.sleep(0.02)
        print("tic", vez + 1)

# region: cuenta
async def cuenta(cede):
    suma = 0
    for n in range(6_000_000):
        suma += n * n
        if cede and n % 10_000 == 0:
            await asyncio.sleep(0)
    print("cuenta hecha")
# endregion

# region: hilo
def de_un_tiron():
    suma = 0
    for n in range(6_000_000):
        suma += n * n

async def cuenta_en_otro_hilo():
    await asyncio.to_thread(de_un_tiron)
    print("cuenta hecha")
# endregion

async def principal():
    aparte = "hilo" in sys.argv
    await asyncio.gather(reloj(), cuenta_en_otro_hilo() if aparte else cuenta("cede" in sys.argv))

asyncio.run(principal())
