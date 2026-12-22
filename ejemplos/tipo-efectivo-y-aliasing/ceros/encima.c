#include "pista.h"
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    struct pista *p = malloc(sizeof *p + 4 * sizeof(float));
    if (!p) return 1;
    float *detras = (float *)(p + 1);
    for (int i = 0; i < 4; ++i) detras[i] = 1.0f;

    p->cuantas = 6;
    p->muestras = (float *)&p->cuantas;
    silenciar(p);

    int borrados = 0;
    for (int i = 0; i < 4; ++i) borrados += detras[i] == 0.0f;
    printf("borrados detrás de la pista: %d de 4\n", borrados);
    free(p);
}
