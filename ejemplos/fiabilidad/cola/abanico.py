"""Una petición que espera a muchos servidores, y uno de cada cien lento."""

import random
import sys

azar = random.Random(2013)


# region: abanico
def alguno_lento(uno_de_cada, servidores, veces=20_000):
    """De cada cien peticiones, cuántas dan con uno lento por lo menos."""
    lentas = sum(
        any(azar.random() < 1 / uno_de_cada for _ in range(servidores))
        for _ in range(veces)
    )
    return 100 * lentas / veces
# endregion


def cuenta():
    print("servidores   una de cada 100      una de cada 1000")
    for servidores in 1, 10, 100, 500:
        fila = [f"{servidores:10}"]
        for cada in 100, 1000:
            justo = 100 * (1 - (1 - 1 / cada) ** servidores)
            fila.append(f"{justo:8.1f} % ({alguno_lento(cada, servidores):4.1f})")
        print("  ".join(fila))


# region: limpieza
def limpieza(servidores, a_la_vez, segundos=3600):
    """Cada uno limpia uno de cada cien segundos y mientras va lento."""
    turno = [azar.randrange(100) for _ in range(servidores)]
    if a_la_vez:
        turno = [0] * servidores
    malos = sum(
        any(segundo % 100 == suyo for suyo in turno)
        for segundo in range(segundos)
    )
    return 100 * malos / segundos
# endregion


def mantenimiento():
    print("cien servidores que limpian uno de cada cien segundos")
    print(f"cada uno cuando quiere: el {limpieza(100, False):.0f} % del"
          " tiempo hay alguno limpiando")
    print(f"todos a la vez:          el {limpieza(100, True):.0f} %")


{"cuenta": cuenta, "limpieza": mantenimiento}[sys.argv[1]]()
