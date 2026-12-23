#include <stdint.h>
#include <stdio.h>

enum { N = 12, PRUEBAS = 1000000 };

// region: insercion
/** Ordena por inserción y cuenta cuántas veces mueve un dato. */
static int ordenar(int *v) {
    int movidos = 0;
    for (int i = 1; i < N; i++) {
        int este = v[i], hueco = i;
        for (; hueco > 0 && v[hueco - 1] > este; hueco--, movidos++) v[hueco] = v[hueco - 1];
        v[hueco] = este;
    }
    return movidos;
}
// endregion

static uint32_t semilla = 1;

/** El generador de la función azar() de otros capítulos: siempre los mismos números. */
static uint32_t azar(uint32_t hasta) {
    semilla = semilla * 1103515245u + 12345u;
    return (semilla >> 16) % hasta;
}

int main(void) {
    int cuantas[N * (N - 1) / 2 + 1] = {0};
    int peor = 0;
    for (int prueba = 0; prueba < PRUEBAS; prueba++) {
        int v[N];
        for (int i = 0; i < N; i++) v[i] = i;
        for (int i = N - 1; i > 0; i--) {                 // baraja
            int j = (int)azar((uint32_t)i + 1), t = v[i];
            v[i] = v[j];
            v[j] = t;
        }
        int movidos = ordenar(v);
        cuantas[movidos]++;
        if (movidos > peor) peor = movidos;
    }
    printf("en un millón de pruebas, el peor caso ha movido %d datos (%d vez)\n", peor, cuantas[peor]);

    int del_reves[N];
    for (int i = 0; i < N; i++) del_reves[i] = N - i;
    printf("con los datos del revés mueve %d\n", ordenar(del_reves));
}
