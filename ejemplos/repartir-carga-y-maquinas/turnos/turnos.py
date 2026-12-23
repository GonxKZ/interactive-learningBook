"""Tres maneras de elegir servidor, con unos el doble de rápidos."""

import heapq
import random
import sys

CLIENTES, SERVIDORES = 4, 20
CADA = 3.0             # milisegundos entre dos peticiones de un cliente
RED = 90.0            # milisegundos que cada petición pasa esperando a otros


def rapidez(servidor):
    return 2.0 if servidor % 2 else 1.0


# region: elige
class Cliente:
    def __init__(self, manera):
        self.manera = manera
        self.turno = 0
        self.a_medias = [0] * SERVIDORES
        self.nota = [1.0] * SERVIDORES      # lo que dice cada uno que puede
        self.saldo = [0.0] * SERVIDORES

    def elige(self):
        if self.manera == "con notas":
            # Cada uno va sumando su nota, y le toca al que más tenga.
            self.saldo = [s + n for s, n in zip(self.saldo, self.nota)]
            cual = max(range(SERVIDORES), key=self.saldo.__getitem__)
            self.saldo[cual] -= sum(self.nota)
            return cual
        candidatos = range(SERVIDORES)
        if self.manera == "al menos cargado":
            pocas = min(self.a_medias)
            candidatos = [s for s in candidatos if self.a_medias[s] == pocas]
        cual = min(candidatos, key=lambda s: (s - self.turno) % SERVIDORES)
        self.turno = cual + 1
        return cual
# endregion


def simular(manera, roto=None, castigo=0.0, cuantos=CLIENTES,
            segundos=60):
    azar = random.Random(20)
    cada = CADA * cuantos / CLIENTES    # entre todos piden lo mismo
    clientes = [Cliente(manera) for _ in range(cuantos)]
    for numero, cliente in enumerate(clientes):
        cliente.turno = numero
    gastado, atendidas = [0.0] * SERVIDORES, [0] * SERVIDORES
    errores = total = 0
    sucesos = []
    for numero in range(cuantos):
        heapq.heappush(sucesos, (azar.expovariate(1 / cada), numero, "pide",
                                 0))
    notas = 1000.0
    while sucesos:
        ahora, numero, que, servidor = heapq.heappop(sucesos)
        if ahora > segundos * 1000:
            break
        cliente = clientes[numero]
        if que == "acaba":
            cliente.a_medias[servidor] -= 1
            continue
        while ahora > notas:                # cada segundo dicen cómo van
            for uno in clientes:
                uno.nota = [
                    atendidas[s] / gastado[s] if gastado[s] else 1.0
                    for s in range(SERVIDORES)
                ]
            notas += 1000.0
        cual = cliente.elige()
        total += 1
        cliente.a_medias[cual] += 1
        if cual == roto:
            errores += 1
            tarda = 1.0 + castigo           # el error sale enseguida
        else:
            trabajo = azar.expovariate(1 / 10) / rapidez(cual)
            gastado[cual] += trabajo
            atendidas[cual] += 1
            tarda = trabajo + RED
        heapq.heappush(sucesos, (ahora + tarda, numero, "acaba", cual))
        heapq.heappush(sucesos, (ahora + azar.expovariate(1 / cada), numero,
                                 "pide", 0))
    ocupados = [100 * g / (segundos * 1000) for g in gastado]
    return ocupados, 100 * errores / total


def politicas():
    print("procesador que gasta cada servidor, con la mitad el doble de"
          " rápidos")
    print(f"{'':20}{'el que menos':>13}{'el que más':>12}")
    for manera in "por turno", "al menos cargado", "con notas":
        ocupados, _ = simular(manera)
        print(f"{manera:20}{min(ocupados):11.0f} %{max(ocupados):10.0f} %")


def sumidero():
    print("de veinte servidores, uno contesta un error en 1 ms")
    print("peticiones que acaban en error")
    for nombre, *como in (
        ("por turno", "por turno", 3),
        ("al menos cargado", "al menos cargado", 3),
        ("y contando los errores", "al menos cargado", 3, 1000),
        ("sin contarlos, 20 clientes", "al menos cargado", 3, 0, 20),
    ):
        print(f"{nombre:28}{simular(*como)[1]:6.1f} %")


{"politicas": politicas, "sumidero": sumidero}[sys.argv[1]]()
