import asyncio

async def pide(que, tarda):
    print("pido", que)
    await asyncio.sleep(tarda)
    print("llega", que)

# region: principal
async def principal():
    await pide("el pan", 0.2)
    await pide("la leche", 0.1)

    print("---")
    pan = asyncio.create_task(pide("el pan", 0.2))
    leche = asyncio.create_task(pide("la leche", 0.1))
    await pan
    await leche
# endregion

asyncio.run(principal())
