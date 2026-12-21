#include <stdio.h>
#include <string.h>

// region: mostrar
static void mostrar(const char *rotulo, const void *donde, size_t cuantos) {
    const unsigned char *byte = donde;
    printf("%-5s", rotulo);
    for (size_t i = 0; i < cuantos; i++) {
        printf(" %02x", byte[i]);
    }
    printf("\n");
}
// endregion

int main(void) {
    // region: valores
    double cero = 0.0;
    double menos_cero = -0.0;
    int uno = 1;
    // endregion
    mostrar("0.0", &cero, sizeof cero);
    mostrar("-0.0", &menos_cero, sizeof menos_cero);
    mostrar("1", &uno, sizeof uno);
    printf("0.0 == -0.0 da %d\n", cero == menos_cero);
    printf("memcmp da %d\n", memcmp(&cero, &menos_cero, sizeof cero));
    printf("printf escribe %g y %g\n", cero, menos_cero);
}
