"""Un programa que borra lo que no debe, y de dónde se puede recuperar."""

import random

PAPELERA = 30            # días que tarda en destruirse lo borrado
COPIAS = 60              # días que se guarda la copia de cada noche
azar = random.Random(600)


# region: historia
def borradas(dias):
    """Cada día se borran sin querer veinte canciones. El día en que se
    subió cada una y el día en que se borró."""
    for dia in range(dias):
        for _ in range(20):
            recien = azar.random() < 0.2       # subida ese mismo día
            yield (dia if recien else -100), dia
# endregion


# region: rescata
def rescata(subida, borrada, hoy):
    if hoy - borrada <= PAPELERA:
        return "papelera"
    # La copia de una noche tiene lo que quedaba vivo al acabar el día.
    ultima = borrada - 1
    if subida <= ultima and hoy - ultima <= COPIAS:
        return "copia"
    return "perdida"
# endregion


print("se nota a los   borradas   papelera   copia   perdidas")
for hoy in 1, 25, 45, 90, 180:
    cuenta = {"papelera": 0, "copia": 0, "perdida": 0}
    for subida, borrada in borradas(hoy):
        cuenta[rescata(subida, borrada, hoy)] += 1
    print(f"{hoy:8} días{sum(cuenta.values()):11}{cuenta['papelera']:11}"
          f"{cuenta['copia']:8}{cuenta['perdida']:11}")
