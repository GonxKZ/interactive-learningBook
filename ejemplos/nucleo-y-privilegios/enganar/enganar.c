#define _GNU_SOURCE
#include <signal.h>
#include <stdio.h>
#include <ucontext.h>

static volatile sig_atomic_t encendidas = 1; // las interrupciones de mentira

// region: atender
static void atender(int senal, siginfo_t *datos, void *contexto) {
    ucontext_t *programa = contexto;
    greg_t *registros = programa->uc_mcontext.gregs;
    unsigned char *instruccion = (unsigned char *)registros[REG_RIP];
    if (*instruccion == 0xfa) encendidas = 0;      // cli
    else if (*instruccion == 0xfb) encendidas = 1; // sti
    else { signal(SIGSEGV, SIG_DFL); return; }     // un fallo de verdad
    registros[REG_RIP] += 1; // las dos ocupan un byte: sigue detrás
}
// endregion

int main(void) {
    struct sigaction plan = {.sa_sigaction = atender, .sa_flags = SA_SIGINFO};
    sigaction(SIGSEGV, &plan, nullptr);
    __asm__("cli");
    printf("tras cli, encendidas = %d\n", encendidas);
    __asm__("sti");
    printf("tras sti, encendidas = %d\n", encendidas);
}
