#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>

static void megas(const char *cuando) {
    char texto[64] = {0};
    long paginas = 0;
    int archivo = open("/proc/self/statm", O_RDONLY);
    if (read(archivo, texto, sizeof texto - 1) > 0) sscanf(texto, "%*d %ld", &paginas);
    close(archivo);
    fprintf(stderr, "%s %4ld MB\n", cuando, paginas * 4096 / 1000000);
}

// region: main
int main(void) {
    char *p = malloc(100000000);
    if (p == nullptr) return 1;
    memset(p, 1, 100000000);
    megas("con el bloque    ");
    free(p);
    megas("después de free  ");
}
// endregion
