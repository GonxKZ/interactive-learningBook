"""Diez servidores se reparten la carga y a uno se le va la luz."""

import random
import sys

PASO = 0.1        # segundos
ATIENDE = 1050    # peticiones por segundo que puede cada uno
CABEN = 1000      # peticiones a medias que le caben en memoria


# region: servidores
def simular(carga, segundos, semilla=1):
    azar = random.Random(semilla)
    a_medias = [0.0] * 10
    arranca = [0.0] * 10       # cuándo acaba de arrancar cada uno
    arranca[0] = 30.0          # al primero se le ha ido la luz
    cuantos = []
    for paso in range(int(segundos / PASO)):
        t = paso * PASO
        vivos = [s for s in range(10) if arranca[s] <= t]
        cuantos.append(len(vivos))
        for s in vivos:
            le_llegan = carga(t) / len(vivos) * azar.uniform(0.9, 1.1)
            a_medias[s] += (le_llegan - ATIENDE) * PASO
            a_medias[s] = max(a_medias[s], 0)
            if a_medias[s] > CABEN:          # sin memoria, se cae
                a_medias[s] = 0
                arranca[s] = t + azar.uniform(20, 40)
    return cuantos
# endregion


def desde(cuando, nueva):
    return lambda t: 10_000 if t < cuando else nueva


def historia():
    vivos = simular(desde(0, 10_000), 601)
    print("segundo  en marcha")
    for s in 0, 10, 15, 16, 17, 18, 19, 20, 30, 45, 60, 120, 300, 600:
        cuantos = vivos[int(s / PASO)]
        print(f"{s:7} {cuantos:3}  {'#' * cuantos}")
    print("lo más que han llegado a coincidir después:",
          max(vivos[int(20 / PASO):]))


def bajar():
    print("a los dos minutos,    en marcha los diez")
    print("la carga baja a       diez minutos después")
    for carga in 9000, 6000, 5000, 4000, 3000, 1000:
        salen = sum(
            simular(desde(120, carga), 720, semilla)[-1] == 10
            for semilla in range(20)
        )
        print(f"{carga:12}/s {salen:16} de 20 veces")


{"historia": historia, "bajar": bajar}[sys.argv[1]]()
