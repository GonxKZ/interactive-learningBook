#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <time.h>

#define N 1000000

int de_un_registro(uint64_t mascara, int *fuera); // en saltos.c
int de_la_memoria(uint64_t mascara, const uint8_t *v, int *fuera);

static uint8_t v[N];
static int fuera[N];

double nanosegundos(void) {
    struct timespec t;
    timespec_get(&t, TIME_MONOTONIC);
    return t.tv_sec * 1e9 + t.tv_nsec;
}

// Un ciclo de reloj es lo que tarda cada suma de una cadena.
uint64_t sumas_en_cadena(uint64_t a, uint64_t b) {
    for (int i = 0; i < N; i += 2) {
        a += b;
        b += a;
    }
    return b;
}

// La mejor de cien, en nanosegundos por vuelta.
double mide(int cual, uint64_t mascara) {
    double menor = 1e12;
    static volatile uint64_t resultado;
    for (int vez = 0; vez < 100; vez++) {
        double antes = nanosegundos();
        resultado = cual == 0   ? sumas_en_cadena(vez, 1)
                    : cual == 1 ? (uint64_t)de_un_registro(mascara, fuera)
                                : (uint64_t)de_la_memoria(mascara, v, fuera);
        double tarda = nanosegundos() - antes;
        if (tarda < menor)
            menor = tarda;
    }
    (void)resultado;
    return menor / N;
}

int main(void) {
    srand(1);
    for (int i = 0; i < N; i++)
        v[i] = rand() >> 8;
    double ciclo = mide(0, 0);
    printf("un ciclo: %.2f ns\n\n", ciclo);
    printf("ciclos por vuelta     nunca  al azar  por fallo\n");
    const char *nombres[] = {"", "de un registro", "de la memoria"};
    for (int cual = 1; cual <= 2; cual++) {
        double nunca = mide(cual, 0) / ciclo;
        double al_azar = mide(cual, 16) / ciclo;
        // Al azar falla una de cada dos veces.
        printf("%-18s %8.1f %8.1f %10.0f\n", nombres[cual], nunca, al_azar, (al_azar - nunca) * 2);
    }
}
