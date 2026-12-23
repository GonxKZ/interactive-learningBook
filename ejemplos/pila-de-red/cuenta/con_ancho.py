from math import ceil

IDA, SEGMENTO, POR_EL_CABLE = 28, 1460, 1500


def descargar(tamaño, megabits, ventana=10, tope=5000):
    """Milisegundos desde que sale la petición, con la conexión ya abierta."""
    por_segmento = POR_EL_CABLE * 8 / (megabits * 1000)
    reloj, faltan = IDA, ceil(tamaño / SEGMENTO)
    while faltan > 0:
        van = min(faltan, ventana)
        faltan -= van
        llega = reloj + van * por_segmento + IDA
        # Las confirmaciones vuelven mientras se envía. O manda la distancia,
        # o manda el tiempo que tarda en salir la ráfaga.
        reloj += max(2 * IDA, van * por_segmento)
        ventana = min(ventana * 2, tope)
    return llega


LINEAS = 10, 100, 1000
print("            " + "".join(f"{m:6} Mbit/s" for m in LINEAS))
for nombre, tamaño in ("14 KB", 14e3), ("1 MB", 1e6), ("100 MB", 100e6):
    tiempos = "".join(f"{descargar(tamaño, m):10.0f} ms" for m in LINEAS)
    print(f"{nombre:>12}{tiempos}")
