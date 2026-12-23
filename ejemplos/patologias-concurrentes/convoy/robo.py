"""El arranque de un robo de trabajo. Un trabajador tiene toda la tarea
y los demás van a quitarle un trozo. El tiempo va a saltos."""
import random
from heapq import heappop, heappush

TRABAJADORES = 64
ROBAR = 20  # saltos que dura un robo, con el cerrojo cogido
MIRAR = 1   # saltos que cuesta mirar una cola vacía o un cerrojo cogido


# region: reparte
def reparte(espera, semilla):
    """En qué salto consigue trabajo cada uno. Con `espera`, el que
    encuentra el cerrojo cogido se queda en la fila."""
    azar = random.Random(semilla)
    tiene = [0] + [None] * (TRABAJADORES - 1)  # desde cuándo
    libre = [0] * TRABAJADORES       # hasta cuándo está cogido cada uno
    agenda = [(0, quien) for quien in range(1, TRABAJADORES)]
    while agenda:
        ahora, yo = heappop(agenda)
        otro = azar.choice([*range(yo), *range(yo + 1, TRABAJADORES)])
        if tiene[otro] is None or tiene[otro] > ahora:
            heappush(agenda, (ahora + MIRAR, yo))
        elif libre[otro] > ahora and not espera:
            heappush(agenda, (ahora + MIRAR, yo))
        else:
            libre[otro] = max(libre[otro], ahora) + ROBAR
            tiene[yo] = libre[otro]
    return sorted(tiene)
# endregion


def medias(espera):
    """Saltos hasta que tienen trabajo uno, dos, tres…, de media."""
    pruebas = [reparte(espera, semilla) for semilla in range(100)]
    return [sum(estos) / len(pruebas) for estos in zip(*pruebas)]


if __name__ == "__main__":
    con_lock, con_try = medias(espera=True), medias(espera=False)
    print(f"{'tienen trabajo':>15}{'lock':>10}{'try_lock':>10}")
    for cuantos in (2, 4, 8, 16, 32, 64):
        print(f"{cuantos:>15}{con_lock[cuantos - 1]:>10.0f}"
              f"{con_try[cuantos - 1]:>10.0f}")
