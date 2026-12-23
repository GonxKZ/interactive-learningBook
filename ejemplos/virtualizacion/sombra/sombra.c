#define _GNU_SOURCE
#include <signal.h>
#include <stdint.h>
#include <stdio.h>
#include <sys/mman.h>
#include <ucontext.h>

enum { LINEAS = 512, SIN_NADA = -1 };
// region: datos
static int64_t *del_invitado;       // virtual → «física». La escribe él.
static int64_t en_sombra[LINEAS];   // virtual → de máquina. La usa la MMU.
static int64_t pmap[LINEAS];        // «física» → de máquina. Es nuestra.
static volatile sig_atomic_t interrupciones, tocada;
// endregion

// region: vigilar
// El invitado ha intentado escribir en su tabla, que está protegida.
static void al_escribir(int senal, siginfo_t *datos, void *contexto) {
    interrupciones += 1;
    tocada = (int)((int64_t *)datos->si_addr - del_invitado);
    mprotect(del_invitado, 4096, PROT_READ | PROT_WRITE);
    ((ucontext_t *)contexto)->uc_mcontext.gregs[REG_EFL] |= 0x100;
}

// Ya ha escrito, y el procesador se ha parado una instrucción después.
static void despues(int senal, siginfo_t *datos, void *contexto) {
    int64_t fisica = del_invitado[tocada];
    en_sombra[tocada] = fisica == SIN_NADA ? SIN_NADA : pmap[fisica];
    mprotect(del_invitado, 4096, PROT_READ);
    ((ucontext_t *)contexto)->uc_mcontext.gregs[REG_EFL] &= ~0x100;
}
// endregion

int main(void) {
    del_invitado = mmap(nullptr, 4096, PROT_READ | PROT_WRITE,
                        MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    for (int i = 0; i < LINEAS; i++) {
        del_invitado[i] = en_sombra[i] = SIN_NADA;
        pmap[i] = 900 + i * 3 % LINEAS; // los marcos que había libres
    }
    mprotect(del_invitado, 4096, PROT_READ);
    struct sigaction al = {.sa_sigaction = al_escribir,
                           .sa_flags = SA_SIGINFO};
    struct sigaction tras = {.sa_sigaction = despues,
                             .sa_flags = SA_SIGINFO};
    sigaction(SIGSEGV, &al, nullptr);
    sigaction(SIGTRAP, &tras, nullptr);

    // region: invitado
    volatile int64_t *tabla = del_invitado;
    tabla[7] = 100;
    printf("el invitado apunta 7 → %ld, y la MMU usa 7 → %ld\n",
           tabla[7], en_sombra[7]);
    interrupciones = 0;
    for (int i = 0; i < LINEAS; i++) tabla[i] = LINEAS - 1 - i;
    printf("llenar la tabla: %d interrupciones\n", interrupciones);
    long suma = 0;
    interrupciones = 0;
    for (int i = 0; i < LINEAS; i++) suma += tabla[i];
    printf("leerla entera:   %d interrupciones\n", interrupciones);
    // endregion
    return suma != LINEAS * (LINEAS - 1) / 2;
}
