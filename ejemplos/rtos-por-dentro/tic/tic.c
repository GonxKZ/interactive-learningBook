#include <signal.h>
#include <stdint.h>
#include <stdio.h>
#include <sys/time.h>

void cambiar(uint64_t **mia, uint64_t *la_otra);

#ifndef MICROS
#define MICROS 1000             // con 0, el temporizador no arranca
#endif

enum { TAREAS = 2, TICS = 100, PALABRAS = 8192 };
static _Alignas(16) uint64_t sitio[TAREAS][PALABRAS];
static uint64_t *pila[TAREAS], *pila_main;
static volatile unsigned long vueltas[TAREAS];
static volatile int actual, tics;

// region: tareas
static void acapara(void) {
    for (;;) vueltas[actual]++;         // ni cede ni termina
}
// endregion

// region: tic
static void tic(int senal) {
    (void)senal;
    if (tics == TICS) return;           // ya se ha acabado la prueba
    tics++;
    int saliente = actual;
    actual = (actual + 1) % TAREAS;
    cambiar(&pila[saliente], tics == TICS ? pila_main : pila[actual]);
}
// endregion

int main(void) {
    for (int i = 0; i < TAREAS; i++) {
        uint64_t *cima = sitio[i] + PALABRAS;
        *--cima = 0;
        *--cima = (uint64_t)acapara;
        pila[i] = cima - 6;
    }
    // region: temporizador
    struct sigaction atender = {.sa_handler = tic, .sa_flags = SA_NODEFER};
    sigaction(SIGALRM, &atender, NULL);
    struct itimerval cada_ms = {{0, MICROS}, {0, MICROS}};
    setitimer(ITIMER_REAL, &cada_ms, NULL);
    // endregion
    cambiar(&pila_main, pila[0]);
    setitimer(ITIMER_REAL, &(struct itimerval){0}, NULL);
    printf("%d tics\n", tics);
    for (int i = 0; i < TAREAS; i++) printf("la tarea %d ha dado %lu vueltas\n", i, vueltas[i]);
}
