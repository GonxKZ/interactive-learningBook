#include <stdio.h>
#include <stdlib.h>

void rellenar(int *cuenta, float *medida, int veces) {
    for (int i = 0; i < veces; i++) {
        *cuenta = i;
        *medida = 2.0f;
    }
}

int main(void) {
    void *sitio = malloc(4);
    rellenar(sitio, sitio, 5);
    printf("%g\n", *(float *)sitio);
    free(sitio);
}
