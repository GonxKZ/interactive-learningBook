#include <stdio.h>
#include <stdlib.h>
#include <time.h>

enum { N = 100000 };
typedef long Funcion(const int *v, long n);
Funcion suma_salto, suma_cmov, mayor_salto, mayor_cmov, cadena;

static double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return (double)t.tv_sec * 1e9 + (double)t.tv_nsec;
}

/* El menor tiempo de 3000 intentos, repartido entre los números del array. */
static double menor(Funcion *funcion, const int *v) {
    double mejor = 1e12;
    for (int i = 0; i < 3000; i++) {
        double antes = ahora();
        funcion(v, N);
        double tarda = ahora() - antes;
        if (tarda < mejor) mejor = tarda;
    }
    return mejor / N;
}

static int compara(const void *a, const void *b) {
    return *(const int *)a - *(const int *)b;
}

int main(void) {
    static int v[N];
    double ciclo = menor(cadena, v);
    for (int i = 0; i < N; i++) v[i] = rand() % 100;
    puts("ciclos por número                     salto   cmov");
    printf("sumar los menores de 50, al azar     %5.1f  %5.1f\n", menor(suma_salto, v) / ciclo, menor(suma_cmov, v) / ciclo);
    printf("el mayor de todos, al azar           %5.1f  %5.1f\n", menor(mayor_salto, v) / ciclo, menor(mayor_cmov, v) / ciclo);
    qsort(v, N, sizeof v[0], compara);
    printf("sumar los menores de 50, ordenados   %5.1f  %5.1f\n", menor(suma_salto, v) / ciclo, menor(suma_cmov, v) / ciclo);
}
