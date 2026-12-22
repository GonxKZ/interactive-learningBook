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
    const long vueltas = 2'000'000;
    struct sigaction accion = {.sa_handler = al_avisar};
    struct itimerval cada = {{0, 20}, {0, 20}}; // cada 20 microsegundos
    struct itimerval nunca = {{0, 0}, {0, 0}};
    sigset_t la_del_reloj, antes;

    sigemptyset(&la_del_reloj);
    sigaddset(&la_del_reloj, SIGALRM);
    sigaction(SIGALRM, &accion, NULL);
    setitimer(ITIMER_REAL, &cada, NULL);
    for (long i = 0; i < vueltas; i++) {
        sigprocmask(SIG_BLOCK, &la_del_reloj, &antes);
        total = total + 1;
        sigprocmask(SIG_SETMASK, &antes, NULL);
    }
    setitimer(ITIMER_REAL, &nunca, NULL);

    printf("sumas del programa:   %ld\n", vueltas);
    printf("sumas del manejador:  %ld\n", avisos);
    printf("total:                %ld\n", total);
    printf("sumas perdidas:       %ld\n", vueltas + avisos - total);
}
