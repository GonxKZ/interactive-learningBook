"""Un local con dos puertas. Cada una lleva su cuenta, y para saber cuánta
gente hay se suman las dos. Prueba todos los órdenes de los pasos y mira
si lo que se lee pudo ser verdad en algún momento."""
from itertools import combinations


# region: historia
# Cada operación con sus pasos. La que lee mira primero una puerta y luego
# la otra. Quien entra o sale cambia la cuenta de su puerta.
def entra(puertas):
    puertas["A"] += 1


def sale(puertas):
    puertas["B"] -= 1


GENTE = [("entra una por A", entra), ("sale una por B", sale)]
LEE = ["A", "B"]
# endregion


def ordenes():
    """Todas las maneras de mezclar los pasos de quien lee y de la gente."""
    total = len(LEE) + len(GENTE)
    for sitios in combinations(range(total), len(LEE)):
        lee, gente = iter(LEE), iter(GENTE)
        yield [("lee", next(lee)) if k in sitios else next(gente)
               for k in range(total)]


# region: mezcla
def cuenta(orden):
    """Lo que sale al leer, y la gente que hubo mientras se leía."""
    puertas, leido, hubo, leyendo = {"A": 0, "B": 0}, 0, [], 0
    for que, paso in orden:
        if que == "lee":
            leyendo += 1
            if leyendo == 1:
                hubo.append(sum(puertas.values()))
            leido += puertas[paso]
        else:
            paso(puertas)
            if leyendo == 1:
                hubo.append(sum(puertas.values()))
    return leido, hubo
# endregion


for orden in ordenes():
    leido, hubo = cuenta(orden)
    pasos = [f"lee {paso}" if que == "lee" else que for que, paso in orden]
    print(f"{', '.join(pasos):46} lee {leido:2}, "
          f"hubo {' '.join(map(str, hubo)):6} "
          f"{'' if leido in hubo else '<- nunca'}".rstrip())
