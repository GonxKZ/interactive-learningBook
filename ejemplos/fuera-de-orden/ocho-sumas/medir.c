#include <stdio.h>
#include <time.h>

// Están todas en sumas.s.
typedef long bucle(long vueltas, long sumando);
extern bucle una_cadena, dos_cadenas, cuatro_cadenas, ocho_cadenas, ocho_largas;

#define VUELTAS 5000
#define TANDAS 20000

// Nanosegundos por vuelta en la tanda más rápida, la que menos estorbos ha tenido.
static double cronometrar(bucle *b) {
    double mejor = 1e9;
    for (int i = 0; i < TANDAS; i++) {
        struct timespec antes, despues;
        clock_gettime(CLOCK_MONOTONIC, &antes);
        b(VUELTAS, 5);
        clock_gettime(CLOCK_MONOTONIC, &despues);
        double ns = (despues.tv_sec - antes.tv_sec) * 1e9
                  + (despues.tv_nsec - antes.tv_nsec);
        if (ns / VUELTAS < mejor) mejor = ns / VUELTAS;
    }
    return mejor;
}

static void contar(const char *nombre, bucle *b, int sumas, double ciclo) {
    double ns = cronometrar(b);
    printf("%-23s %5.2f ns, %5.2f ciclos, %.2f sumas por ciclo\n",
           nombre, ns, ns / ciclo, sumas * ciclo / ns);
}

int main(void) {
    cronometrar(una_cadena);                // para que el reloj del núcleo suba del todo
    double ciclo = cronometrar(una_cadena) / 8;     // cada suma encadenada tarda un ciclo
    contar("una cadena", una_cadena, 8, ciclo);
    contar("dos cadenas", dos_cadenas, 8, ciclo);
    contar("cuatro cadenas", cuatro_cadenas, 8, ciclo);
    contar("ocho cadenas", ocho_cadenas, 8, ciclo);
    contar("ocho cadenas, 48 sumas", ocho_largas, 48, ciclo);
}
