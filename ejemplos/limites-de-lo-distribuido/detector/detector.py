"""Dar por muerta a una máquina que lleva un rato callada."""

from random import Random

CADA = 100                      # un latido cada 100 ms
HORA = 3_600_000


# region: latidos
def llegadas(azar):
    """Cuándo llega cada latido. Casi todos tardan unos milisegundos.
    Uno de cada tres mil coge a la máquina parada."""
    reloj = 0.0
    while reloj < HORA:
        reloj += CADA
        if azar.random() < 1 / 3000:
            reloj += azar.uniform(200, 4000)
        yield reloj + 2 + azar.expovariate(1 / 5)
# endregion


# region: vigilar
def vigila(latidos, plazo, crece=1):
    """Cuántas veces la da por muerta estando viva, y el plazo final."""
    errores, ultimo = 0, 0.0
    for llega in latidos:
        if llega - ultimo > plazo:
            errores += 1
            plazo *= crece
        ultimo = max(ultimo, llega)
    return errores, plazo
# endregion


def latidos():
    return [*llegadas(Random(1985))]


if __name__ == "__main__":
    print("  plazo   la da por muerta    si muere de verdad,")
    print("              estando viva    se entera en")
    for plazo in 120, 150, 300, 1000, 2000, 5000:
        errores, _ = vigila(latidos(), plazo)
        print(f"{plazo:4} ms {errores:18}    {plazo:7} ms")
    errores, plazo = vigila(latidos(), 120, crece=2)
    print(f"empezando en 120 y doblando tras cada error: "
          f"{errores} errores, y acaba en {plazo} ms")
