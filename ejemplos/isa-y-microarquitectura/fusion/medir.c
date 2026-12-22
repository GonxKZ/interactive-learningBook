#include <stdio.h>
#include <time.h>

void juntas(void);
void separadas(void);
void cadena(void);

static double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return (double)t.tv_sec * 1e9 + (double)t.tv_nsec;
}

/* El menor tiempo de 4000 intentos, repartido entre las 200 000 veces que se repite cada bloque. */
static double menor(char cual) {
    double mejor = 1e12;
    for (int i = 0; i < 4000; i++) {
        double antes = ahora();
        if (cual == 'j') juntas();
        if (cual == 's') separadas();
        if (cual == 'c') cadena();
        double tarda = ahora() - antes;
        if (tarda < mejor) mejor = tarda;
    }
    return mejor / 200000;
}

int main(void) {
    double ciclo = menor('c');
    printf("un ciclo de reloj:       %.3f ns\n", ciclo);
    printf("comparar y saltar juntas:   %.2f ciclos por bloque\n", menor('j') / ciclo);
    printf("con un mov en medio:        %.2f ciclos por bloque\n", menor('s') / ciclo);
}
