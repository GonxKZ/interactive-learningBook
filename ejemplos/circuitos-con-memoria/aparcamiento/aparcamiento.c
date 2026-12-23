#include <stdio.h>

int regla(int coches, int sube, int baja) {
    if (sube && !baja && coches < 3) return coches + 1;
    if (baja && !sube && coches > 0) return coches - 1;
    return coches;
}

int puertas(int e1, int e0, int sube, int baja) {
    int mas = sube & !baja & !(e1 & e0);
    int menos = baja & !sube & (e1 | e0);
    int d0 = e0 ^ (mas | menos);
    int d1 = e1 ^ ((mas & e0) | (menos & !e0));
    return 2 * d1 + d0;
}

int main(void) {
    int distintas = 0;
    for (int caso = 0; caso < 16; caso++) {
        int e1 = caso >> 3 & 1, e0 = caso >> 2 & 1;
        int sube = caso >> 1 & 1, baja = caso & 1;
        int ahora = 2 * e1 + e0;
        if (puertas(e1, e0, sube, baja) != regla(ahora, sube, baja)) distintas++;
        printf("%d%d %d%d -> %d\n", e1, e0, sube, baja, puertas(e1, e0, sube, baja));
    }
    printf("casos en los que las puertas y la regla no coinciden: %d\n", distintas);
    return 0;
}
