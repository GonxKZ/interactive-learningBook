#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>

enum { CUANTOS = 400000, MIDE = 240 };

// region: megas
// Memoria física del proceso, sin pedir memoria para averiguarla.
static void megas(const char *cuando) {
    char texto[64] = {0};
    long paginas = 0;
    int archivo = open("/proc/self/statm", O_RDONLY);
    if (read(archivo, texto, sizeof texto - 1) > 0) sscanf(texto, "%*d %ld", &paginas);
    close(archivo);
    fprintf(stderr, "%s %4ld MB\n", cuando, paginas * 4096 / 1000000);
}
// endregion

static char *bloques[CUANTOS];

// region: main
int main(void) {
#ifdef LINEA_DE_MAS
    free(malloc(1));
#endif
    for (int i = 0; i < CUANTOS; i++) {
        bloques[i] = malloc(MIDE);
        memset(bloques[i], 1, MIDE);
    }
    megas("con los bloques  ");
    for (int i = 0; i < CUANTOS; i++) free(bloques[i]);
    megas("después de free  ");
}
// endregion
