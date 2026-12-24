"""De la potencia de una lámpara a la luz que sale de una hoja de papel."""

from math import log2, pi

# region: cadena
def hoja(lumenes, metros, refleja=0.8):
    """Una bombilla que alumbra igual a todos lados, y una hoja."""
    candelas = lumenes / (4 * pi)  # lo que sale en cada dirección
    lux = candelas / metros**2  # lo que llega a cada metro cuadrado
    nits = lux * refleja / pi  # lo que sale de la hoja hacia los ojos
    return candelas, lux, nits
# endregion


print("bombilla de 800 lúmenes")
for metros in (1, 2, 4):
    candelas, lux, nits = hoja(800, metros)
    print(f"  a {metros} m  {candelas:6.1f} cd  {lux:9.1f} lx  {nits:9.1f} cd/m²")

SOL = 90_700  # lux al mediodía, medidos en Estocolmo en julio
print(f"el sol  {'':12}{SOL:9.1f} lx  {SOL * 0.8 / pi:9.1f} cd/m²")

print()
print("un vatio de luz verde de 555 nm son 683 lúmenes")
for nombre, eficacia in (("incandescente", 0.02), ("la misma, la mejor", 0.05)):
    print(f"  60 W, {nombre:<20}{60 * 683 * eficacia:6.0f} lm")

print()
_, _, noche = hoja(800, 2)
dia = SOL * 0.8 / pi
print(f"del sol a la bombilla hay {dia / noche:.0f} veces, {log2(dia / noche):.1f} pasos de cámara")
