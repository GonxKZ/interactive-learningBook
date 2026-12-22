#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>
#include <sys/wait.h>
#include <unistd.h>

enum { PAGINA = 4096 };

static void escribir(char *region, int paginas) {
    for (int i = 0; i < paginas; i++) region[i * PAGINA] = 1;
}

// region: repartir
int main() {
    char *region = mmap(nullptr, 257 * PAGINA, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    if (region == MAP_FAILED) return 1;
    munmap(region + 256 * PAGINA, PAGINA);  // un hueco detrás, para que Linux no la junte con la vecina

    escribir(region, 100);
    if (fork() == 0) {
        sleep(1);
        return 0;
    }
    escribir(region, 30);

    char orden[128];
    snprintf(orden, sizeof orden, "grep -A 22 '^%lx' /proc/%d/smaps", (unsigned long)region, getpid());
    if (system(orden) != 0) return 1;
    wait(nullptr);
}
// endregion: repartir
