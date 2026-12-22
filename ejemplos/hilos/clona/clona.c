#define _GNU_SOURCE
#include <sched.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

static volatile int x;
static volatile pid_t suyo;

static int hijo(void *) {
    x = 2;
    suyo = getpid();
    return 0;
}

static void prueba(const char *que, int banderas) {
    char *pila = malloc(65536);
    int aviso[2];
    pipe(aviso);
    x = 1;
    suyo = 0;
    clone(hijo, pila + 65536, banderas, nullptr);
    usleep(100000);
    printf("%-26s x vale %d", que, x);
    if (suyo == 0) printf(", no se ha enterado de nada\n");
    else printf(", y el otro dice que es %s\n", suyo == getpid() ? "el mismo proceso" : "otro proceso");
}

int main(void) {
    prueba("sin compartir nada", SIGCHLD);
    prueba("la memoria", CLONE_VM | SIGCHLD);
    prueba("la memoria y el PID", CLONE_VM | CLONE_SIGHAND | CLONE_THREAD);
    return 0;
}
