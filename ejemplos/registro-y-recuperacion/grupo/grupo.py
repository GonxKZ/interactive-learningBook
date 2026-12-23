"""Cuántas esperas al disco cuesta confirmar cien transacciones."""

SINCRONIZAR = 5  # milisegundos que tarda el disco, por suposición


# region: grupo
def confirma(llegadas, juntas, paciencia=0):
    """Cuántas veces se sincroniza y cuánto espera cada una. Cuando el
    disco queda libre se llevan las que haya, hasta `juntas`."""
    cola, libre, veces, esperas = [*llegadas], 0, 0, []
    while cola:
        empieza = max(libre, cola[0] + paciencia)
        van = [t for t in cola[:juntas] if t <= empieza]
        cola = cola[len(van):]
        libre = empieza + SINCRONIZAR
        esperas += [libre - t for t in van]
        veces += 1
    return veces, sum(esperas) / len(esperas), max(esperas)
# endregion


MANERAS = {
    "de una en una": {"juntas": 1},
    "las que haya": {"juntas": 100},
    "aguardando 3 ms": {"juntas": 100, "paciencia": 3},
}
for cada in 20, 4, 1:
    print(f"llega una cada {cada} ms")
    llegadas = range(0, 100 * cada, cada)
    for nombre, manera in MANERAS.items():
        veces, media, peor = confirma(llegadas, **manera)
        media = f"{media:5.1f}".replace(".", ",")
        print(f"  {nombre:15}  {veces:3} esperas al disco,"
              f"  {media} ms de media, {peor:3} la peor")
