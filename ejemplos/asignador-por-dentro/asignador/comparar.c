#include "asignador.h"
#include <malloc.h>
#include <stdio.h>
#include <stdlib.h>

// region: main
int main(void) {
    iniciar(4096);
    printf("pides  el nuestro  glibc\n");
    for (size_t n = 0; n <= 72; n += 8) {
        size_t *nuestro = pedir(n);
        void *suyo = malloc(n);
        size_t util = (nuestro[-1] & ~(size_t)15) - 8;
        printf("%5zu  %10zu  %5zu\n", n, util, malloc_usable_size(suyo));
    }
}
// endregion
