"""Una cuenta larga atasca igual, y se puede partir en trozos."""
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

async def principal():
    await asyncio.gather(reloj(), cuenta("cede" in sys.argv))

asyncio.run(principal())
