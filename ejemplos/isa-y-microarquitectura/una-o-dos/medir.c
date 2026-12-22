#include <stdio.h>
#include <time.h>

void con_una(void);
void con_dos(void);
void cadena(void);

static double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return (double)t.tv_sec * 1e9 + (double)t.tv_nsec;
}

/* El menor tiempo de 20 000 intentos, repartido entre las mil veces que se repite cada pareja. */
static double menor(char cual) {
    double mejor = 1e12;
    for (int i = 0; i < 20000; i++) {
        double antes = ahora();
        if (cual == '1') con_una();
        if (cual == '2') con_dos();
        if (cual == 'c') cadena();
        double tarda = ahora() - antes;
        if (tarda < mejor) mejor = tarda;
    }
    return mejor / 1000;
}

int main(void) {
    double ciclo = menor('c');
    printf("enter y leave:       %4.1f ciclos\n", menor('1') / ciclo);
    printf("push, mov y leave:   %4.1f ciclos\n", menor('2') / ciclo);
}
