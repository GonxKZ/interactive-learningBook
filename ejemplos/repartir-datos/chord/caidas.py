"""Se apaga de golpe la mitad de un anillo de mil. Cada nodo solo puede
seguir si queda vivo alguno de los que tiene apuntados detrás."""

from random import Random

azar = Random(7)
NODOS, VECES = 1000, 200

print("apuntados   vivos que se quedan sin nadie, de cada mil")
for apuntados in 1, 2, 4, 8, 10, 16:
    solos = vivos = 0
    for _ in range(VECES):
        vivo = [azar.random() < 0.5 for _ in range(NODOS)]
        for i in range(NODOS):
            if vivo[i]:
                vivos += 1
                solos += not any(vivo[(i + n) % NODOS]
                                 for n in range(1, apuntados + 1))
    print(f"{apuntados:9}{1000 * solos / vivos:17.2f}")
