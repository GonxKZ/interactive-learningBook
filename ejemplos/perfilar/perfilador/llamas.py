import sys

ANCHO = 64


# region: dibujar
def dibujar(pilas, piso, desde, dibujo):
    """Pone las cajas de un piso y sigue con el de encima."""
    grupos = {}
    for pila, veces in sorted(pilas):
        if len(pila) > piso:
            grupos.setdefault(pila[piso], []).append((pila, veces))
    for nombre, suyas in grupos.items():
        veces = sum(v for _, v in suyas)
        dibujo.setdefault(piso, []).append((desde, desde + veces, nombre))
        dibujar(suyas, piso + 1, desde, dibujo)
        desde += veces
    return dibujo


# endregion

lineas = [linea.rsplit(" ", 1) for linea in sys.stdin if linea.strip()]
pilas = [(pila.split(";"), int(veces)) for pila, veces in lineas]
total = sum(veces for _, veces in pilas)
dibujo = dibujar(pilas, 0, 0, {})
for piso in sorted(dibujo, reverse=True):
    fila = [" "] * (ANCHO + 1)
    for desde, hasta, nombre in dibujo[piso]:
        a, b = (round(ANCHO * x / total) for x in (desde, hasta))
        dentro = b - a - 1
        fila[a : b + 1] = "|" + nombre[:dentro].center(dentro, "-") + "|"
    print("".join(fila).rstrip())
