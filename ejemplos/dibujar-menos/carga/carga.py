"""Una ciudad que no cabe en la memoria y se va leyendo mientras se cruza."""
import math
import sys

LADO, ZONA = 40, 60.0           # zonas, y metros de cada una
BASTA, BUENA = 0.0625, 2.0      # MB de cada versión
DISCO = 120.0 / 60              # MB en cada fotograma
LEJOS = 420.0                   # hasta dónde hace falta la buena


# region: prioridad
def prioridad(zona, ojo, rumbo):
    """Cuánto se nota que falte. Cero, si da igual."""
    dx, dz = zona[0] * ZONA - ojo[0], zona[1] * ZONA - ojo[1]
    lejos = math.hypot(dx, dz)
    if lejos > LEJOS:
        return 0.0
    delante = (dx * math.cos(rumbo) + dz * math.sin(rumbo)) / (lejos + 1)
    se_ve = lejos < ZONA or delante > 0.6
    return (1.0 if se_ve else 0.1) / (lejos + ZONA)
# endregion


# region: fotograma
def un_fotograma(ojo, rumbo, dentro, presupuesto):
    """Pide lo que más se nota y echa lo que menos. Dice los MB leídos."""
    pesos = {z: prioridad(z, ojo, rumbo) for z in ZONAS}
    faltan = sorted((z for z in ZONAS if pesos[z] > 0 and z not in dentro),
                    key=lambda z: -pesos[z])
    leido = 0.0
    for z in faltan:
        if leido + BUENA > DISCO:
            break
        while (len(dentro) + 1) * BUENA > presupuesto:
            peor = min(dentro, key=lambda d: pesos[d])
            if pesos[peor] >= pesos[z]:
                return leido  # lo que hay importa más
            dentro.remove(peor)
        dentro.add(z)
        leido += BUENA
    return leido
# endregion


ZONAS = [(i, j) for i in range(LADO) for j in range(LADO)]


def se_echan_de_menos(ojo, rumbo, dentro):
    return sum(1 for z in ZONAS if z not in dentro
               and prioridad(z, ojo, rumbo) * (math.hypot(z[0] * ZONA - ojo[0], z[1] * ZONA - ojo[1]) + ZONA) == 1)


def con_coma(x, cifras=1):
    return f"{x:.{cifras}f}".replace(".", ",")


def viaje(presupuesto):
    """Diez segundos en coche, y a los cinco, media vuelta."""
    dentro, ojo, rumbo = set(), [600.0, 1200.0], 0.0
    leido, malos, tras_girar = 0.0, 0, None
    for f in range(-300, 600):
        if f == 300:
            rumbo = math.pi
        if f >= 0:
            ojo[0] += 30 / 60 * math.cos(rumbo)
        mb = un_fotograma(ojo, rumbo, dentro, presupuesto)
        faltan = se_echan_de_menos(ojo, rumbo, dentro)
        if f >= 0:
            leido += mb
            malos += faltan > 0
        if f >= 300 and faltan == 0 and tras_girar is None:
            tras_girar = f - 300
    return leido, malos, tras_girar


if __name__ == "__main__":
    entera = len(ZONAS) * BUENA
    print(f"la ciudad entera son {entera:.0f} MB, y la basta de todas, "
          f"{len(ZONAS) * BASTA:.0f}")
    print("presupuesto   leído   fotogramas con algo basto   tras girar")
    for mb in (50, 100, 200, 400):
        leido, malos, giro = viaje(mb)
        giro = "no llega" if giro is None else f"{con_coma(giro / 60)} s"
        print(f"{mb:8} MB{leido:7.0f} MB{malos:18} de 600{giro:>13}")
