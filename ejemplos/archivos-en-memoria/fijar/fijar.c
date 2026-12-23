#include <stdio.h>
#include <sys/mman.h>

enum { MIB = 1 << 20, PAGINA = 4096 };

static int residentes(char *p, int paginas) {
    static unsigned char esta[16 * MIB / PAGINA];
    int cuantas = 0;
    mincore(p, (size_t)paginas * PAGINA, esta);
    for (int i = 0; i < paginas; i++) {
        cuantas += esta[i] & 1;
    }
    return cuantas;
}

// region: fijar
static void fijar(int mib) {
    size_t bytes = (size_t)mib * MIB;
    char *p = mmap(NULL, bytes, PROT_READ | PROT_WRITE,
                   MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    printf("%d MiB: %d páginas en memoria\n", mib, residentes(p, bytes / PAGINA));
    fflush(stdout);
    if (mlock(p, bytes) != 0) {
        perror("  mlock");
        return;
    }
    printf("  tras mlock: %d\n", residentes(p, bytes / PAGINA));
}
// endregion

int main(void) {
    fijar(4);
    fijar(16);
}
