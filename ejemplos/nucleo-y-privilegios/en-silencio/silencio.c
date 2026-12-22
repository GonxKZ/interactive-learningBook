#include <stdio.h>

#define INTERRUPCIONES 0x200ul // el bit 9 de las banderas

unsigned long leer_banderas(void); // las dos están en banderas.s
void escribir_banderas(unsigned long nuevas);

int main(void) {
    escribir_banderas(leer_banderas() & ~INTERRUPCIONES);
    printf("no ha protestado nadie\n");
    if (leer_banderas() & INTERRUPCIONES)
        printf("y las interrupciones siguen encendidas\n");
    else
        printf("y las interrupciones están apagadas\n");
}
