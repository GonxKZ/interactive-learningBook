"""Cien personas piden a la vez una foto que acaba de salir de la caché."""

import asyncio


# region: junta
class Almacen:
    def __init__(self):
        self.lecturas = 0

    async def lee(self, foto):
        self.lecturas += 1
        await asyncio.sleep(0.01)            # el disco
        return f"los bytes de {foto}"


class Sencilla:
    """Mira si está, y si no está la trae."""

    def __init__(self, almacen):
        self.almacen, self.guardadas = almacen, {}

    async def dame(self, foto):
        if foto not in self.guardadas:
            self.guardadas[foto] = await self.almacen.lee(foto)
        return self.guardadas[foto]


class QueJunta(Sencilla):
    """Si alguien la está trayendo ya, se espera a la suya."""

    def __init__(self, almacen):
        super().__init__(almacen)
        self.de_camino = {}

    async def dame(self, foto):
        if foto in self.guardadas:
            return self.guardadas[foto]
        if foto not in self.de_camino:
            self.de_camino[foto] = asyncio.create_task(super().dame(foto))
            self.de_camino[foto].add_done_callback(
                lambda _: self.de_camino.pop(foto))
        return await self.de_camino[foto]
# endregion


# region: vecinos
def junta_vecinos(trozos):
    """De los trozos pedidos de un archivo, las lecturas seguidas."""
    lecturas = []
    for desde, hasta in sorted(trozos):
        if lecturas and desde <= lecturas[-1][1]:
            lecturas[-1][1] = max(lecturas[-1][1], hasta)
        else:
            lecturas.append([desde, hasta])
    return lecturas
# endregion


async def prueba(tipo, cuantos=100):
    almacen = Almacen()
    cache = tipo(almacen)
    respuestas = await asyncio.gather(
        *(cache.dame("la foto del día") for _ in range(cuantos)))
    assert len(set(respuestas)) == 1
    return almacen.lecturas


for nombre, tipo in ("sin juntar", Sencilla), ("juntando", QueJunta):
    print(f"{nombre:12}{asyncio.run(prueba(tipo)):5} lecturas del disco")

pedidos = [(0, 64), (192, 256), (64, 128), (512, 576), (128, 192), (32, 96)]
print("y de estos trozos, en KB:", *(f"{a}-{b}" for a, b in pedidos))
print("se leen:", *(f"{a}-{b}" for a, b in junta_vecinos(pedidos)))
