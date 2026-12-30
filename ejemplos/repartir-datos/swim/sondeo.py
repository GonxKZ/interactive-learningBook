"""Quién descubre que otro se ha caído, cuánto tarda y cuántos vivos
pasan por muertos."""

from math import e
from random import Random
from statistics import mean

azar = Random(2002)
CUANTOS = 3                              # a cuántos se les pide ayuda


# region: sondea
def llega(perdidas, mensajes=2):
    """Una pregunta y su respuesta, si no se pierde ninguna."""
    return all(azar.random() >= perdidas for _ in range(mensajes))


def contesta(vivo, perdidas, ayudas):
    """Primero se le pregunta. Si calla, se pide a otros que prueben."""
    if not vivo:
        return False
    return llega(perdidas) or any(llega(perdidas, 4)
                                  for _ in range(ayudas))
# endregion


def alguien_pregunta(miembros):
    """En cuántos periodos le pregunta alguno al que se ha caído."""
    periodos = 1
    while all(azar.randrange(1, miembros) != 1
              for _ in range(miembros - 1)):
        periodos += 1
    return periodos


# region: turno
def tarda_uno(miembros, por_turno):
    """En cuántos periodos le pregunta uno concreto."""
    caido, periodos = 0, 0
    empieza = azar.randrange(miembros)   # por dónde iba en su lista
    while True:
        lista = list(range(miembros))
        azar.shuffle(lista)              # otro orden en cada vuelta
        for otro in lista[empieza:]:
            periodos += 1
            if (otro if por_turno else azar.randrange(miembros)) == caido:
                return periodos
        empieza = 0
# endregion


if __name__ == "__main__":
    print("miembros   latidos de todos a todos   sondeos y respuestas")
    for miembros in 10, 100, 1000:
        print(f"{miembros:8}{miembros * (miembros - 1):22}"
              f"{2 * miembros:22}")

    media = mean(alguien_pregunta(100) for _ in range(5000))
    print(f"\nperiodos hasta que alguien pregunta: {media:.2f}"
          f", y e / (e - 1) es {e / (e - 1):.2f}")
    for como, por_turno in ("al azar", False), ("por turno", True):
        todas = [tarda_uno(100, por_turno) for _ in range(5000)]
        print(f"uno concreto, {como:10}{mean(todas):6.0f} de media"
              f"{max(todas):6} como mucho")

    print("\nse pierden   vivos que no contestan, de cada mil sondeos")
    print("             preguntando uno   con ayuda de tres")
    for perdidas in 0.01, 0.05, 0.10:
        solo, ayudado = (sum(not contesta(True, perdidas, ayudas)
                             for _ in range(100_000)) / 100
                         for ayudas in (0, CUANTOS))
        print(f"{perdidas:9.0%}{solo:18.1f}{ayudado:19.2f}")
