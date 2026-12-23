# Lee la copia del montón que escribe la máquina virtual y dice de qué clase son las raíces que hay apuntadas en ella.
import sys
from collections import Counter

RAICES = {
    0x01: ("JNI, para todo el programa", 16),
    0x02: ("JNI, mientras dura una llamada", 16),
    0x03: ("variable de un método en marcha", 16),
    0x04: ("pila de código nativo", 12),
    0x05: ("clase del sistema", 8),
    0x07: ("objeto con el cerrojo echado", 8),
    0x08: ("hilo en marcha", 16),
}
MIDE = {2: 8, 4: 1, 5: 2, 6: 4, 7: 8, 8: 1, 9: 2, 10: 4, 11: 8}

copia = open(sys.argv[1], "rb").read()
sitio = copia.index(b"\0") + 13
cuantas = Counter()


def entero(donde, cuantos):
    return int.from_bytes(copia[donde : donde + cuantos])


def salta_clase(i):
    i += 66
    for _ in range(entero(i - 2, 2)):  # las constantes
        i += 3 + MIDE[copia[i + 2]]
    i += 2
    for _ in range(entero(i - 2, 2)):  # las variables static
        i += 9 + MIDE[copia[i + 8]]
    return i + 2 + 9 * entero(i, 2)  # los campos de cada objeto


while sitio < len(copia):
    clase, largo = copia[sitio], entero(sitio + 5, 4)
    i, sitio = sitio + 9, sitio + 9 + largo
    while clase in (0x0C, 0x1C) and i < sitio:
        que, i = copia[i], i + 1
        if que in RAICES:
            cuantas[RAICES[que][0]] += 1
            i += RAICES[que][1]
        elif que == 0x20:
            i = salta_clase(i)
        elif que == 0x21:
            i += 24 + entero(i + 20, 4)
        elif que == 0x22:
            i += 24 + 8 * entero(i + 12, 4)
        elif que == 0x23:
            i += 17 + MIDE[copia[i + 16]] * entero(i + 12, 4)
        else:
            sys.exit(f"no sé qué es {que:#x}")
for nombre, suyas in sorted(cuantas.items()):
    print(f"{suyas:>5}  {nombre}")
