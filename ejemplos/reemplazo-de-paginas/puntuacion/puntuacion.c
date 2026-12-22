#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static int leer(const char *ruta) {
    int valor = 0;
    FILE *f = fopen(ruta, "r");
    if (f == nullptr || fscanf(f, "%d", &valor) != 1) exit(1);
    fclose(f);
    return valor;
}

static void nota(const char *cuando) {
    printf("%-12s ajuste %3d, nota %4d\n", cuando,
           leer("/proc/self/oom_score_adj"), leer("/proc/self/oom_score"));
}

int main(void) {
    // region: notas
    nota("al empezar:");
    char *p = malloc(1 << 30);
    memset(p, 1, 1 << 30); // con malloc solo se piden; con memset se ocupan
    nota("con 1 GiB:");

    FILE *f = fopen("/proc/self/oom_score_adj", "w");
    fprintf(f, "500");
    fclose(f);
    nota("ajustado:");
    // endregion
    return p[7] - 1;
}
