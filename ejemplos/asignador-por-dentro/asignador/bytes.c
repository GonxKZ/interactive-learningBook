#include "asignador.h"
#include <stdio.h>

// region: main
int main(void) {
    iniciar(4096);
    size_t *a = pedir(24), *b = pedir(24);
    printf("ocupados: %zu y %zu\n", a[-1], b[-1]);
    liberar(a);
    printf("a, libre: %zu y al final %zu\n", a[-1], a[2]);
    printf("b, detrás: %zu\n", b[-1]);
}
// endregion
