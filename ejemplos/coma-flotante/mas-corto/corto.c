#include <stdio.h>
#include <stdlib.h>

/* Prueba con 1 cifra, con 2, con 3... hasta que el texto vuelve a dar el mismo número. */
void escribir(double x) {
    char texto[32];
    int cifras = 0;
    do {
        cifras++;
        snprintf(texto, sizeof texto, "%.*g", cifras, x);
    } while (atof(texto) != x);
    printf("%s (cifras: %d)\n", texto, cifras);
}

int main(void) {
    escribir(0.1);
    escribir(0.3);
    escribir(0.1 + 0.2);
}
