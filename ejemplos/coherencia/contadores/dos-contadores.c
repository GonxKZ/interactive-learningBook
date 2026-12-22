// Dos hilos y dos contadores, uno para cada hilo.
#include "medir.h"

#define SUMAS 20000

// region: datos
// 128 bytes que empiezan donde empieza una línea: dos líneas justas.
alignas(64) static volatile uint64_t casilla[16];
static int la_de[2];  // qué casilla le toca a cada hilo
// endregion

// region: suma
static void suma(int hilo) {
    volatile uint64_t *contador = &casilla[la_de[hilo]];
    for (int i = 0; i < SUMAS; i++)
        *contador = *contador + 1;
}
// endregion

// region: main
static double por_suma(int una, int otra) {
    la_de[0] = una;
    la_de[1] = otra;
    return medir(2, suma) / SUMAS;
}

int main(void) {
    double cerca = por_suma(0, 1);
    double lejos = por_suma(0, 8);
    printf("casillas 0 y 1: %.2f ns por suma\n", cerca);
    printf("casillas 0 y 8: %.2f ns por suma\n", lejos);
    if (cerca > 1.5 * lejos) puts("van más despacio en las casillas 0 y 1");
    else if (lejos > 1.5 * cerca) puts("van más despacio en las casillas 0 y 8");
    else puts("van casi igual");
}
// endregion
