#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

#include "ciclos.h"

#define N 1000000

int de_un_registro(uint64_t mascara, int *fuera); // en saltos.c
int de_la_memoria(uint64_t mascara, const uint8_t *v, int *fuera);

static uint8_t v[N];
static int fuera[N];

// La mejor de doscientas, en ciclos por vuelta.
double mide(int cual, uint64_t mascara) {
    double menor = 1e12;
    static volatile int resultado;
    for (int vez = 0; vez < 200; vez++) {
        double antes = nanosegundos();
        resultado = cual == 0 ? de_un_registro(mascara, fuera)
                              : de_la_memoria(mascara, v, fuera);
        double tarda = nanosegundos() - antes;
        if (tarda < menor)
            menor = tarda;
    }
    (void)resultado;
    return menor / N / un_ciclo();
}

int main(void) {
    srand(1);
    for (int i = 0; i < N; i++)
        v[i] = rand() >> 8;
    printf("ciclos por vuelta     nunca  al azar  por fallo\n");
    const char *nombres[] = {"de un registro", "de la memoria"};
    for (int cual = 0; cual < 2; cual++) {
        double nunca = mide(cual, 0);
        double al_azar = mide(cual, 16);
        // Al azar falla una de cada dos veces.
        printf("%-18s %8.1f %8.1f %10.0f\n", nombres[cual], nunca, al_azar, (al_azar - nunca) * 2);
    }
}
