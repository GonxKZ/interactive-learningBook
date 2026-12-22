#define _XOPEN_SOURCE 700
#include <signal.h>
#include <stdio.h>
#include <sys/time.h>

static volatile long total;  // lo tocan los dos
static volatile long avisos; // solo lo toca el manejador

static void al_avisar(int senal) {
    (void)senal;
    total = total + 1;
    avisos = avisos + 1;
}

int main(void) {
    const long vueltas = 200'000'000;
    struct sigaction accion = {.sa_handler = al_avisar};
    struct itimerval cada = {{0, 20}, {0, 20}}; // cada 20 microsegundos
    struct itimerval nunca = {{0, 0}, {0, 0}};

    sigaction(SIGALRM, &accion, NULL);
    setitimer(ITIMER_REAL, &cada, NULL);
    for (long i = 0; i < vueltas; i++) {
        total = total + 1;
    }
    setitimer(ITIMER_REAL, &nunca, NULL);

    printf("sumas del programa:   %ld\n", vueltas);
    printf("sumas del manejador:  %ld\n", avisos);
    printf("total:                %ld\n", total);
    printf("sumas perdidas:       %ld\n", vueltas + avisos - total);
}
