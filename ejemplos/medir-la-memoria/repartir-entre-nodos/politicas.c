#include <linux/mempolicy.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <sys/syscall.h>
#include <unistd.h>

enum { TAMANO = 64 * 4096 };

// region: region
static void region(const char *nombre, int politica) {
    unsigned long nodos = 1;  // un bit por nodo: solo el 0
    char *p = mmap(nullptr, TAMANO, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    if (p == MAP_FAILED) exit(1);
    if (politica != MPOL_DEFAULT) syscall(SYS_mbind, p, TAMANO, politica, &nodos, 64, 0);
    memset(p, 1, TAMANO);

    char orden[128];
    snprintf(orden, sizeof orden, "sed -n 's/^%lx //p' /proc/%d/numa_maps", (unsigned long)p, getpid());
    printf("%-16s", nombre);
    fflush(stdout);
    if (system(orden) != 0) exit(1);
}
// endregion: region

int main() {
    region("ligada", MPOL_BIND);
    region("preferida", MPOL_PREFERRED);
    region("entrelazada", MPOL_INTERLEAVE);
    region("sin pedir nada", MPOL_DEFAULT);
}
