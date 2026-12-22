#include <stdio.h>

void rellenar(int *casilla);

int main() {
    int vidas;
    rellenar(&vidas);
    if (vidas > 3)
        puts("sigues jugando");
}
