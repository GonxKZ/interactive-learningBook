#include <stdio.h>

int vueltas(long distancia) {
    int cuenta = 0;
    while (distancia < 1650000 && cuenta < 1000) {
        distancia = distancia * 9;
        cuenta++;
    }
    return cuenta;
}

int main(void) {
    for (long d = 100000; d > 0; d = d / 10)
        printf("a %6ld µV del centro: %d vueltas\n", d, vueltas(d));
    printf("en el centro justo:       %d vueltas\n", vueltas(0));
    return 0;
}
