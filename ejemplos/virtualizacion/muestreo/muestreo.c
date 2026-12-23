#define _GNU_SOURCE
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>

enum { PAGINAS = 65536, MUESTRA = 100 }; // 256 MiB de invitado
static unsigned char *ram;
static volatile sig_atomic_t tocadas;

// region: contar
// Alguien ha tocado una de las páginas elegidas: se cuenta y se le devuelve.
static void al_tocar(int senal, siginfo_t *datos, void *contexto) {
    size_t pagina = (size_t)((unsigned char *)datos->si_addr - ram) / 4096;
    mprotect(ram + pagina * 4096, 4096, PROT_READ | PROT_WRITE);
    tocadas += 1;
}
// endregion

// region: medir
// Quita el permiso a cien páginas al azar y deja correr al invitado.
static double en_uso(int activas) {
    tocadas = 0;
    for (int i = 0; i < MUESTRA; i++)
        mprotect(ram + rand() % PAGINAS * 4096l, 4096, PROT_NONE);
    for (int vuelta = 0; vuelta < 3; vuelta++)
        for (int i = 0; i < activas; i++) ram[i * 4096l] += 1;
    mprotect(ram, PAGINAS * 4096l, PROT_READ | PROT_WRITE);
    return 100.0 * tocadas / MUESTRA;
}
// endregion

int main(int cuantos, char *argumentos[]) {
    srand(cuantos > 1 ? (unsigned)atoi(argumentos[1]) : 1);
    ram = mmap(nullptr, PAGINAS * 4096l, PROT_READ | PROT_WRITE,
               MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    struct sigaction plan = {.sa_sigaction = al_tocar,
                             .sa_flags = SA_SIGINFO};
    sigaction(SIGSEGV, &plan, nullptr);
    for (int porcentaje = 10; porcentaje <= 90; porcentaje += 20) {
        printf("usa el %d %%, y se estima ", porcentaje);
        for (int vez = 0; vez < 4; vez++)
            printf("%3.0f %%", en_uso(PAGINAS / 100 * porcentaje));
        puts("");
    }
}
