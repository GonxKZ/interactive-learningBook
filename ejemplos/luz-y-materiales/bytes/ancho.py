"""Lo que ocupan y lo que mueven los bytes de cada muestra."""

# region: ancho
def megas(ancho, alto, muestras, octetos):
    return ancho * alto * muestras * octetos / 1e6


def por_segundo(ancho, alto, muestras, octetos, imagenes=60):
    """Gigabytes por segundo: se escribe una vez y se lee otra."""
    return megas(ancho, alto, muestras, octetos) * imagenes * 2 / 1000
# endregion


# La estructura de 24 bytes que miden Burns y Hunt.
G = {"posición": 8, "normal": 4, "color difuso": 4, "color del brillo": 4, "triángulo": 4}
print("un G-búfer de", sum(G.values()), "bytes por muestra")
for nombre, octetos in G.items():
    print(f"  {nombre:<18}{octetos}")
print()
print(f"{'':28}{'24 bytes':>16}{'4 bytes':>16}")
for nombre, ancho, alto, muestras in (
    ("1920 × 1080, una muestra", 1920, 1080, 1),
    ("1920 × 1080, ocho", 1920, 1080, 8),
    ("3840 × 2160, una muestra", 3840, 2160, 1),
):
    g, v = (megas(ancho, alto, muestras, o) for o in (24, 4))
    print(f"{nombre:<28}{g:13.0f} MB{v:13.0f} MB")
    g, v = (por_segundo(ancho, alto, muestras, o) for o in (24, 4))
    print(f"{'  a 60 imágenes':<28}{g:11.1f} GB/s{v:11.1f} GB/s")
print()
print(f"cuatro millones de píxeles, cuatro muestras: {4e6 * 4 * 24 * 60 * 2 / 1e9:.0f} GB/s")
