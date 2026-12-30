"""Eventos escritos por un programa que ya no existe."""

from puntos import aplica

GUARDADOS = [
    {"tipo": "vuela", "millas": 5900},                  # de 2019
    {"tipo": "vuela", "km": 9500, "v": 2},
    {"tipo": "vuela", "km": 1200, "v": 2, "asiento": "23E"},
    {"tipo": "vuela", "km": 9500, "v": 3, "dia": "2026-11-20"},
]


# region: sube
def de_1_a_2(evento):
    """Antes se guardaban millas."""
    resto = {k: v for k, v in evento.items() if k != "millas"}
    return resto | {"km": round(evento["millas"] * 1.609344), "v": 2}


def de_2_a_3(evento):
    """Y antes no se guardaba el día."""
    return {"dia": None} | evento | {"v": 3}


SUBE = {1: de_1_a_2, 2: de_2_a_3}


def al_dia(evento):
    while (version := evento.get("v", 1)) in SUBE:
        evento = SUBE[version](evento)
    return evento
# endregion


# region: regla
def aplica_con_fecha(puntos, evento):
    """Desde el 18 de noviembre se da un punto cada 8 km, y no cada 10."""
    dia = evento["dia"]
    if dia is None:              # la versión 2 se retiró en octubre
        return aplica(puntos, evento)
    if evento["tipo"] == "vuela" and dia >= "2026-11-18":
        return puntos + evento["km"] // 8
    return aplica(puntos, evento)
# endregion


print("sin subirlos:", [aplica(0, evento) for evento in GUARDADOS])
puntos = 0
for evento in map(al_dia, GUARDADOS):
    puntos = aplica_con_fecha(puntos, evento)
    dia = evento["dia"] or "sin fecha"
    print(f"{evento['km']:6} km  {dia:10}{puntos:7} puntos")
