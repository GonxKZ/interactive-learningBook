#include <fcntl.h>
#include <malloc.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>

enum { CUANTOS = 400000, MIDE = 240 };

static long megas(void) {
    char texto[64] = {0};
    long paginas = 0;
    int archivo = open("/proc/self/statm", O_RDONLY);
    if (read(archivo, texto, sizeof texto - 1) > 0) sscanf(texto, "%*d %ld", &paginas);
    close(archivo);
    return paginas * 4096 / 1000000;
}

static char *bloques[CUANTOS];

static void llenar(void) {
    for (int i = 0; i < CUANTOS; i++) {
        bloques[i] = malloc(MIDE);
        memset(bloques[i], 1, MIDE);
    }
}

// region: casos
static void nada_antes(void) {
    llenar();
    for (int i = 0; i < CUANTOS; i++) free(bloques[i]);
}

static void un_free_antes(void) {
    free(malloc(1));
    nada_antes();
}

static void al_reves(void) {
    free(malloc(1));
    llenar();
    for (int i = CUANTOS - 1; i >= 0; i--) free(bloques[i]);
}

static void queda_uno(void) {
    free(malloc(1));
    llenar();
    malloc(1000);
    for (int i = 0; i < CUANTOS; i++) free(bloques[i]);
}
// endregion

int main(int argc, char **argv) {
    static const struct { const char *nombre; void (*caso)(void); } CASOS[] = {
        {"sin ningún free antes      ", nada_antes},
        {"con un free antes          ", un_free_antes},
        {"liberando del último al 1.º", al_reves},
        {"con un bloque vivo encima  ", queda_uno},
    };
    int cual = argc > 1 ? atoi(argv[1]) : 0;
    CASOS[cual].caso();
    long despues = megas();
    malloc_trim(0);
    fprintf(stderr, "%s  %3ld MB   %3ld MB\n", CASOS[cual].nombre, despues, megas());
}
