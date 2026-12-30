"""Mandar mensajes cuando cada viaje por el sistema cuesta. Los tiempos van en microsegundos."""

import random

VIAJE, MENSAJE = 20, 1  # lo que cuesta entrar y salir, y lo que añade cada mensaje


# region: manda
def manda(por_segundo, cuantos_van, cuantos=200_000):
    """«cuantos_van» decide, con lo que hay esperando, cuántos salen y cuándo."""
    azar, llegadas, ahora = random.Random(7), [], 0.0
    for _ in range(cuantos):
        ahora += azar.expovariate(por_segundo / 1e6)
        llegadas.append(ahora)
    libre, i, tardan, viajes = 0.0, 0, 0.0, 0
    while i < cuantos:
        empieza, n = cuantos_van(llegadas, i, max(libre, llegadas[i]))
        libre = empieza + VIAJE + MENSAJE * n
        tardan += sum(libre - llegada for llegada in llegadas[i : i + n])
        i, viajes = i + n, viajes + 1
    atrasado = libre - llegadas[-1] > 10_000
    return tardan / cuantos, viajes / cuantos, atrasado
# endregion


# region: maneras
def de_uno_en_uno(llegadas, i, ahora):
    return ahora, 1


def esperar_a_que_haya(llegadas, i, ahora):
    """Aguanta 200 microsegundos desde el primero, por si vienen más."""
    ahora = max(ahora, llegadas[i] + 200)
    return ahora, los_que_hay(llegadas, i, ahora)


def solo_con_atasco(llegadas, i, ahora):
    """Sale ya, con todo lo que se haya juntado durante el viaje anterior."""
    return ahora, los_que_hay(llegadas, i, ahora)
# endregion


def los_que_hay(llegadas, i, ahora):
    n = 1
    while i + n < len(llegadas) and llegadas[i + n] <= ahora:
        n += 1
    return n


print("lo que tarda cada mensaje, y cuántos van en cada viaje")
print("por segundo   de uno en uno      esperar un poco      solo con atasco")
for por_segundo in (1_000, 40_000, 200_000):
    celdas = []
    for manera in (de_uno_en_uno, esperar_a_que_haya, solo_con_atasco):
        tarda, viajes, atrasado = manda(por_segundo, manera)
        celdas.append("no da abasto" if atrasado else f"{tarda:.0f} µs, {1 / viajes:.1f}")
    print(f"{por_segundo:>11} {celdas[0]:>15} {celdas[1]:>20} {celdas[2]:>20}")
