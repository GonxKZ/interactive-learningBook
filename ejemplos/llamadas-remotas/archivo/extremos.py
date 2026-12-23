"""Una red que pierde un paquete de cada cien. ¿Dónde se comprueba?"""

from random import Random

PIERDE = 0.01
azar = Random(5)


# region: maneras
def solo_al_final(paquetes):
    """Si falta alguno, se manda otra vez el archivo entero."""
    enviados = 0
    while True:
        enviados += paquetes
        if all(azar.random() >= PIERDE for _ in range(paquetes)):
            return enviados


def cada_paquete(paquetes):
    """Se repite solo el que falta."""
    enviados = 0
    for _ in range(paquetes):
        enviados += 1
        while azar.random() < PIERDE:
            enviados += 1
    return enviados
# endregion


print("paquetes   solo al final      la cuenta   cada paquete")
VECES = 500
for paquetes in 10, 100, 300, 500:
    final = sum(solo_al_final(paquetes) for _ in range(VECES)) / VECES
    uno = sum(cada_paquete(paquetes) for _ in range(VECES)) / VECES
    cuenta = paquetes / (1 - PIERDE) ** paquetes
    print(f"{paquetes:8}   {final:13.0f}  {cuenta:13.0f}   {uno:12.0f}")
print(f"{2000:8}   {'':13}  {2000 / 0.99 ** 2000:13.2e}")
