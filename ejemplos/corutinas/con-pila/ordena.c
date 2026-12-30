#define _GNU_SOURCE
#include "corutina.h"

// region: ordena
static int notas[] = {7, 4, 9, 5, 8};
static int una, otra;

static int compara(const void *a, const void *b) {
    una = *(const int *)a;
    otra = *(const int *)b;
    cede(0);                     // se para aquí, con qsort a medias
    return una - otra;
}

static void ordena(void *) { qsort(notas, 5, sizeof notas[0], compara); }

int main(void) {
    corutina *c = crea(ordena, NULL);
    while (sigue(c)) {
        for (int i = 0; i < 5; i++) printf("%d ", notas[i]);
        printf("  va a comparar %d y %d\n", una, otra);
    }
    for (int i = 0; i < 5; i++) printf("%d ", notas[i]);
    puts("  ha acabado");
    tira(c);
}
// endregion
