"""Tres servidores, uno se apaga, y las peticiones que se quedan a medias."""

import asyncio


# region: servidor
class Servidor:
    def __init__(self):
        self.conexiones, self.a_medias, self.recibidas = set(), 0, 0

    async def atiende(self, lee, escribe):
        self.conexiones.add(escribe)
        async for numero in lee:
            self.a_medias += 1
            self.recibidas += 1
            asyncio.create_task(self.contesta(numero, escribe))

    async def contesta(self, numero, escribe):
        await asyncio.sleep(0.2)              # lo que cuesta atenderla
        if not escribe.is_closing():
            escribe.write(b"bien " + numero)
        self.a_medias -= 1

    async def apaga_de_golpe(self):
        for conexion in self.conexiones:
            conexion.transport.abort()

    async def apaga_avisando(self):
        for conexion in self.conexiones:
            conexion.write(b"pato cojo\n")    # sigo aquí, no me mandes más
        while self.a_medias:
            await asyncio.sleep(0.01)
        for conexion in self.conexiones:
            conexion.close()
# endregion


# region: cliente
class Cliente:
    def __init__(self):
        self.conexiones, self.escucha = {}, []
        self.sirven = set()                   # a los que se puede pedir
        self.bien = self.turno = 0

    async def conecta(self, cual, puerto):
        lee, escribe = await asyncio.open_connection("127.0.0.1", puerto)
        self.conexiones[cual] = escribe
        self.sirven.add(cual)
        self.escucha.append(asyncio.create_task(self.oye(cual, lee)))

    async def oye(self, cual, lee):
        try:
            async for linea in lee:
                if linea == b"pato cojo\n":
                    self.sirven.discard(cual)  # y se sigue escuchando
                else:
                    self.bien += 1
        except ConnectionError:
            pass
        self.sirven.discard(cual)

    def pide(self, numero):
        cuales = sorted(self.sirven)
        self.turno += 1
        cual = cuales[self.turno % len(cuales)]
        self.conexiones[cual].write(b"%d\n" % numero)
# endregion


async def prueba(como):
    servidores, cliente = [Servidor() for _ in range(3)], Cliente()
    escuchas = []
    for cual, servidor in enumerate(servidores):
        escuchas.append(await asyncio.start_server(
            servidor.atiende, "127.0.0.1", 0))
        puerto = escuchas[-1].sockets[0].getsockname()[1]
        await cliente.conecta(cual, puerto)
    for numero in range(30):
        cliente.pide(numero)
    await asyncio.sleep(0.05)
    apagado = asyncio.create_task(getattr(servidores[0], como)())
    await asyncio.sleep(0.05)
    for numero in range(30, 60):
        cliente.pide(numero)
    await asyncio.sleep(0.4)
    await apagado
    for escucha in escuchas:
        escucha.close()
    for tarea in cliente.escucha:
        tarea.cancel()
    return cliente.bien, servidores[0].recibidas


print("treinta peticiones, se apaga uno de los tres, y otras treinta")
for nombre, como in (("de golpe", "apaga_de_golpe"),
                     ("avisando", "apaga_avisando")):
    bien, suyas = asyncio.run(prueba(como))
    print(f"{nombre}: contestan {bien} de 60, y al que se apaga le han"
          f" llegado {suyas}")
