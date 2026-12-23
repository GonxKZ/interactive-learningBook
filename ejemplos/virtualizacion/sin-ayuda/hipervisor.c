#define _GNU_SOURCE
#include <signal.h>
#include <stdio.h>
#include <ucontext.h>

void encargo(void); // el núcleo invitado, en nucleo.s
extern long cuenta;
static volatile sig_atomic_t encendidas = 1; // las del invitado

static void atrapar(int senal, siginfo_t *datos, void *contexto) {
    ucontext_t *invitado = contexto;
    greg_t *registros = invitado->uc_mcontext.gregs;
    unsigned char *instruccion = (unsigned char *)registros[REG_RIP];
    if (*instruccion == 0xfa) encendidas = 0;      // cli
    else if (*instruccion == 0xfb) encendidas = 1; // sti
    else { signal(SIGSEGV, SIG_DFL); return; }
    registros[REG_RIP] += 1;
}

int main(void) {
    struct sigaction plan = {.sa_sigaction = atrapar,
                             .sa_flags = SA_SIGINFO};
    sigaction(SIGSEGV, &plan, nullptr);
    printf("antes:   encendidas = %d\n", encendidas);
    encargo();
    printf("después: encendidas = %d, y el encargo hecho %ld vez\n",
           encendidas, cuenta);
}
