"""Qué versión de una roca toca, por distancia y por lo que se nota."""
import math
import sys

# Triángulos y error en metros. Los ha medido ../malla.
NIVELES = [(5120, 0), (2560, 0.0066), (1280, 0.0132), (640, 0.0186),
           (320, 0.0394), (160, 0.0721), (80, 0.1458), (40, 0.2064)]
ALTO = 1080


# region: pixeles
def pixeles(metros, distancia, campo):
    """Los píxeles que ocupa algo de ese tamaño a esa distancia."""
    visto = 2 * distancia * math.tan(math.radians(campo) / 2)
    return metros / visto * ALTO
# endregion


# region: elegir
def elegir(distancia, campo, tope=1.0):
    """La versión más pequeña que se aparta menos de `tope` píxeles."""
    sirven = [n for n, (_, error) in enumerate(NIVELES)
              if pixeles(error, distancia, campo) < tope]
    return sirven[-1]
# endregion


# region: histeresis
def con_histeresis(distancia, campo, ahora):
    """Se quita detalle solo cuando sobra de largo."""
    if pixeles(NIVELES[ahora][1], distancia, campo) >= 1:
        return elegir(distancia, campo)
    return max(ahora, elegir(distancia, campo, tope=0.8))
# endregion


def con_coma(x, cifras=1):
    return f"{x:.{cifras}f}".replace(".", ",")


if sys.argv[1] == "tabla":
    print(" metros  triángulos  la roca ocupa")
    for d in (2, 5, 10, 20, 50, 100, 200):
        n = elegir(d, 50)
        print(f"{d:7}{NIVELES[n][0]:12}{pixeles(2, d, 50):12.0f} píxeles")
elif sys.argv[1] == "catalejo":
    for nombre, campo in (("a simple vista", 50), ("con catalejo", 5)):
        n, fijo = elegir(100, campo), elegir(100, 50)
        print(f"{nombre:15} campo de {campo:2}°: hacen falta "
              f"{NIVELES[n][0]:4} triángulos; por distancia se ponen "
              f"{NIVELES[fijo][0]}, que se apartan "
              f"{con_coma(pixeles(NIVELES[fijo][1], 100, campo))} píxeles")
elif sys.argv[1] == "bosque":
    # Un árbol cada 16 metros cuadrados, y una cámara que ve 90 grados.
    print("hasta   triángulos   árboles a la vista   en total")
    antes = suma = arboles = 0
    for hasta, triangulos in ((50, 2000), (200, 200), (1000, 2)):
        ven = (math.pi * (hasta ** 2 - antes ** 2) / 16) / 4
        print(f"{hasta:4} m{triangulos:11}{ven:20.0f}{ven * triangulos:12.0f}")
        antes, suma, arboles = hasta, suma + ven * triangulos, arboles + ven
    print(f"  todos{arboles:30.0f}{suma:12.0f}")
    print(f"  todos, con el bueno{arboles * 2000:28.0f}")
else:
    # El jugador respira. Está a 45,6 metros y se mece dos centímetros.
    limite = NIVELES[4][1] * ALTO / (2 * math.tan(math.radians(25)))
    una = otra = elegir(limite + 1, 50)
    cambios = [0, 0]
    for f in range(600):
        d = limite + 0.02 * math.sin(f / 60 * 2 * math.pi * 0.7)
        a, b = elegir(d, 50), con_histeresis(d, 50, otra)
        cambios[0] += a != una
        cambios[1] += b != otra
        una, otra = a, b
    print(f"a {con_coma(limite)} metros, en diez segundos")
    print(f"  un solo límite     {cambios[0]:3} cambios")
    print(f"  con dos límites    {cambios[1]:3} cambios")
