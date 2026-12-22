#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int i;
    int casillas[10];
    int vueltas = 0;

    for (i = 0; i <= 10; i++) {
        casillas[i] = 0;
        vueltas++;
        if (vueltas == 1000) {
            puts("1000 vueltas y sigue");
            exit(0);
        }
    }
    printf("%d vueltas\n", vueltas);
}
