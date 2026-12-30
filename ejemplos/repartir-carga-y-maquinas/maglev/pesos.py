"""La tabla de Maglev cuando un servidor vale por dos."""

from collections import Counter

from tabla import llena, salidas

CASILLAS = 65_537


# region: pesos
def llena_con_pesos(servidores, pesos, casillas):
    """Cada uno va sumando su peso, y le toca cuando junta un turno."""
    tabla = [None] * casillas
    probadas = dict.fromkeys(servidores, 0)
    juntado = dict.fromkeys(servidores, 0.0)
    mayor, ocupadas = max(pesos.values()), 0
    while True:
        for nombre, (empieza, salta) in servidores.items():
            juntado[nombre] += pesos[nombre] / mayor
            if juntado[nombre] < 1:
                continue
            juntado[nombre] -= 1
            while True:
                casilla = (empieza + probadas[nombre] * salta) % casillas
                probadas[nombre] += 1
                if tabla[casilla] is None:
                    break
            tabla[casilla] = nombre
            ocupadas += 1
            if ocupadas == casillas:
                return tabla
# endregion


# region: comprueba
def comprueba():
    diez = {f"s{n}": salidas(f"s{n}", CASILLAS) for n in range(10)}
    iguales = dict.fromkeys(diez, 1)
    tabla = llena_con_pesos(diez, iguales, CASILLAS)
    suyas = Counter(tabla).values()
    print("con todos iguales, la misma tabla de antes:",
          tabla == llena(diez, CASILLAS))
    print("y entre el que más y el que menos,", max(suyas) - min(suyas))

    con_uno_doble = llena_con_pesos(diez, iguales | {"s3": 2}, CASILLAS)
    suyas = Counter(con_uno_doble)
    print("si s3 vale por dos:", suyas["s3"], "casillas, y s4,", suyas["s4"])
    otras = sum(a != d for a, d in zip(tabla, con_uno_doble) if d != "s3")
    print("cambian de dueño sin ser para s3:", otras)
# endregion


comprueba()
