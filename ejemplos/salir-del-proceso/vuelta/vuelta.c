#include <stdio.h>

void recorrer(unsigned huecos) {
    unsigned contador = 4294967292; // faltan cuatro para dar la vuelta
    printf("%2u huecos:", huecos);
    for (int i = 0; i < 8; i++) {
        printf(" %u", contador % huecos);
        contador++;
    }
    printf("   contador = %u\n", contador);
}

int main(void) {
    recorrer(8);
    recorrer(10);
}
