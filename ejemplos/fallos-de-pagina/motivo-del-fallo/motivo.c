#define _GNU_SOURCE
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>
#include <ucontext.h>
#include <unistd.h>

// region: aviso
// Se ejecuta cuando llega SIGSEGV. El núcleo deja en `contexto` lo que le dijo el procesador.
static void aviso(int senal, siginfo_t *datos, void *contexto) {
    ucontext_t *c = contexto;
    long codigo = c->uc_mcontext.gregs[REG_ERR];
    long direccion = c->uc_mcontext.gregs[REG_CR2];
    printf("  dirección del fallo %p\n", (void *)direccion);
    printf("  código %ld: %s, %s, desde %s\n", codigo,
           codigo & 1 ? "hay traducción y no lo permite" : "no hay traducción",
           codigo & 2 ? "al escribir" : "al leer",
           codigo & 4 ? "modo usuario" : "modo privilegiado");
    printf("  señal %d, %s\n", senal,
           datos->si_code == SEGV_MAPERR ? "SEGV_MAPERR: ninguna región contiene esa dirección"
                                         : "SEGV_ACCERR: la región no permite ese acceso");
    fflush(stdout);
    _exit(0);
}
// endregion

int main(int argc, char **argv) {
    struct sigaction que = {.sa_sigaction = aviso, .sa_flags = SA_SIGINFO};
    sigaction(SIGSEGV, &que, NULL);

    // region: casos
    volatile char *p = mmap(NULL, 4096, PROT_READ, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    switch (argc > 1 ? atoi(argv[1]) : 1) {
    case 1:                              // escribir en una página de solo lectura sin estrenar
        printf("p[0] = 1, sin haber leído antes\n");
        p[0] = 1;
        break;
    case 2:                              // lo mismo, con la página ya leída
        printf("p[0] = 1, después de leer p[0]\n");
        (void)p[0];
        p[0] = 1;
        break;
    case 3:                              // leer donde ya no hay nada
        printf("leer p[0] después de munmap\n");
        munmap((void *)p, 4096);
        (void)p[0];
        break;
    }
    // endregion
}
