#define _GNU_SOURCE
#include <signal.h>
#include <stdint.h>
#include <stdio.h>
#include <sys/wait.h>
#include <ucontext.h>
#include <unistd.h>

static const char fija[] = "hola";
static unsigned char datos[] = {0xc3};

// #region atender
static void atender(int senal, siginfo_t *info, void *contexto) {
    const greg_t *r = ((ucontext_t *)contexto)->uc_mcontext.gregs;
    printf("excepción %lld, código ", r[REG_TRAPNO]);
    for (int i = 4; i >= 0; i--)
        putchar(r[REG_ERR] >> i & 1 ? '1' : '0');
    if (info->si_code == SEGV_MAPERR) puts(", SEGV_MAPERR");
    if (info->si_code == SEGV_ACCERR) puts(", SEGV_ACCERR");
    if (info->si_code == SI_KERNEL) puts(", SI_KERNEL");
    fflush(stdout);
    _exit(senal);
}
// #endregion atender

// #region probar
static void probar(int cual) {
    volatile char *vacia = (volatile char *)0x100000000000;
    volatile char *torcida = (volatile char *)0x800000000000;
    if (cual == 0) (void)*vacia;
    if (cual == 1) *vacia = 1;
    if (cual == 3) (void)*(volatile char *)fija;
    if (cual == 2 || cual == 3) *(volatile char *)fija = 'H';
    if (cual == 4) ((void (*)(void))datos)();
    if (cual == 5) (void)*torcida;
}
// #endregion probar

int main(void) {
    const char *nombre[] = {"leer donde no hay nada:      ", "escribir donde no hay nada:  ",
                            "escribir en una constante:   ", "leerla y luego escribir:     ",
                            "ejecutar un dato:            ", "leer entre las dos mitades:  "};
    struct sigaction a = {.sa_sigaction = atender, .sa_flags = SA_SIGINFO};
    sigaction(SIGSEGV, &a, NULL);
    for (int i = 0; i < 6; i++) {
        printf("%s ", nombre[i]);
        fflush(stdout);
        if (fork() == 0) {
            probar(i);
            _exit(0);
        }
        wait(NULL);
    }
    return 0;
}
