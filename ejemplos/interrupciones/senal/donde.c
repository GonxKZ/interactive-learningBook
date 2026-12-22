#define _GNU_SOURCE
#include <signal.h>
#include <stdint.h>
#include <stdio.h>
#include <sys/time.h>
#include <ucontext.h>

static volatile long total;
static volatile long pillada[64]; // cuántas veces, por distancia al principio de sumar()

__attribute__((noinline)) static void sumar(long vueltas) {
    for (long i = 0; i < vueltas; i++) {
        total = total + 1;
    }
}

static void al_avisar(int senal, siginfo_t *info, void *contexto) {
    (void)senal, (void)info;
    ucontext_t *dejado = contexto;
    uintptr_t siguiente = (uintptr_t)dejado->uc_mcontext.gregs[REG_RIP];
    uintptr_t distancia = siguiente - (uintptr_t)sumar;
    if (distancia < 64) {
        pillada[distancia]++;
    }
}

int main(void) {
    struct sigaction accion = {.sa_sigaction = al_avisar, .sa_flags = SA_SIGINFO};
    struct itimerval cada = {{0, 20}, {0, 20}};
    struct itimerval nunca = {{0, 0}, {0, 0}};

    sigaction(SIGALRM, &accion, NULL);
    setitimer(ITIMER_REAL, &cada, NULL);
    sumar(200'000'000);
    setitimer(ITIMER_REAL, &nunca, NULL);

    for (int i = 0; i < 64; i++) {
        if (pillada[i] > 0) {
            printf("a punto de ejecutar sumar+%#x: %ld veces\n", (unsigned)i, pillada[i]);
        }
    }
}
