# Se crean cien mil objetos y uno de cada diez se queda para siempre. ¿Cuánto trabaja el recolector según cuándo entre?


# region: vida
def vida(siguiente_umbral):
    hay = vivos = recogidas = visitas = lo_mas = 0
    umbral = 1000
    for nuevo in range(100_000):
        hay += 1
        vivos += nuevo % 10 == 0
        lo_mas = max(lo_mas, hay)
        if hay == umbral:
            recogidas += 1
            visitas += vivos + hay  # marca los vivos y barre todos
            hay = vivos
            umbral = siguiente_umbral(vivos)
    return recogidas, visitas, lo_mas
# endregion


# region: maneras
maneras = {
    "cada 1000 nuevos": lambda vivos: vivos + 1000,
    "al crecer la mitad": lambda vivos: max(1000, vivos * 3 // 2),
    "al doble": lambda vivos: max(1000, vivos * 2),
    "al cuádruple": lambda vivos: max(1000, vivos * 4),
}
# endregion

print(f"{'':<20}{'recogidas':>10}{'visitas':>10}{'lo más lleno':>14}")
for nombre, umbral in maneras.items():
    recogidas, visitas, lo_mas = vida(umbral)
    print(f"{nombre:<20}{recogidas:>10}{visitas:>10}{lo_mas:>14}")
