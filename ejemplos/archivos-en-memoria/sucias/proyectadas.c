#include <fcntl.h>
#include <stdio.h>
#include <sys/mman.h>
#include <unistd.h>

enum { PAGINA = 4096, PAGINAS = 1000 };

// region: sucios
// Kilobytes sucios en todas las proyecciones del proceso.
static long sucios(void) {
    char linea[256];
    long comun = 0, propio = 0;
    FILE *f = fopen("/proc/self/smaps_rollup", "r");
    while (fgets(linea, sizeof linea, f)) {
        sscanf(linea, "Shared_Dirty: %ld", &comun);
        sscanf(linea, "Private_Dirty: %ld", &propio);
    }
    fclose(f);
    return comun + propio;
}
// endregion

int main(void) {
    int fd = open("nota", O_RDWR | O_CREAT | O_TRUNC, 0600);
    if (ftruncate(fd, PAGINAS * PAGINA) != 0) return 1;
    char *p = mmap(NULL, PAGINAS * PAGINA, PROT_READ | PROT_WRITE, MAP_SHARED,
                   fd, 0);
    printf("%d páginas de un archivo\n", PAGINAS);
    long antes = sucios();
    // region: ensuciar
    for (int i = 0; i < PAGINAS; i++) {
        p[i * PAGINA] = 1; // un byte en cada página
    }
    printf("escritas: %ld kB sucios\n", sucios() - antes);
    msync(p, PAGINAS * PAGINA, MS_SYNC);
    printf("tras msync: %ld kB sucios\n", sucios() - antes);
    p[0] = 2;
    printf("otro byte: %ld kB sucios\n", sucios() - antes);
    // endregion
}
