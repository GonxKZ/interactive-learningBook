#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

#include "ciclos.h"

#define N 1000000

uint64_t con_salto(const uint32_t *v, uint32_t tope); // en repartos.c
uint64_t sin_salto(const uint32_t *v, uint32_t tope);

double mide(uint64_t (*suma)(const uint32_t *, uint32_t), const uint32_t *v,
            uint32_t tope, uint64_t *resultado) {
    double menor = 1e12;
    for (int vez = 0; vez < 40; vez++) {
        double antes = nanosegundos();
        *resultado = suma(v, tope);
        double tarda = nanosegundos() - antes;
        if (tarda < menor)
            menor = tarda;
    }
    return menor / N / un_ciclo();
}

int main(void) {
    static uint32_t v[N];
    srand(1);
    for (int i = 0; i < N; i++)
        v[i] = 1 + (rand() >> 8) % 1000; // de 1 a 1000 personas
    int cumplen[] = {0, 1, 5, 10, 25, 50, 75, 90, 99, 100};
    printf("ciclos por reparto\ncumplen   con salto   sin salto\n");
    for (int i = 0; i < 10; i++) {
        uint32_t tope = 1 + cumplen[i] * 10;
        uint64_t a, b;
        double con = mide(con_salto, v, tope, &a);
        double sin = mide(sin_salto, v, tope, &b);
        if (a != b)
            return 1; // las dos tienen que dar lo mismo
        printf("%5d %%  %10.1f  %10.1f\n", cumplen[i], con, sin);
    }
}
