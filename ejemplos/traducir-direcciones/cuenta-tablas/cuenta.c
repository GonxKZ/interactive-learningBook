#define _GNU_SOURCE
#include <fcntl.h>
#include <inttypes.h>
#include <stdio.h>
#include <string.h>
#include <unistd.h>

/* Lee una línea «VmPTE:  56 kB» de /proc/self/status. */
static long kib(const char *campo) {
    char linea[256];
    long valor = -1;
    FILE *f = fopen("/proc/self/status", "r");
    while (fgets(linea, sizeof linea, f))
        if (strncmp(linea, campo, strlen(campo)) == 0)
            sscanf(linea + strlen(campo), ": %ld", &valor);
    fclose(f);
    return valor;
}

int main(void) {
    static char mapa[1 << 16];
    int m = open("/proc/self/maps", O_RDONLY);
    size_t n = 0;
    ssize_t leido;
    long segun_linux = kib("VmPTE");
    while ((leido = read(m, mapa + n, sizeof mapa - 1 - n)) > 0)
        n += (size_t)leido;
    mapa[n] = '\0';

    int fichas = open("/proc/self/pagemap", O_RDONLY);
    uint64_t paginas = 0, tablas[4] = {0}, ultima[4] = {-1, -1, -1, -1};
    // #region contar
    for (char *linea = strtok(mapa, "\n"); linea; linea = strtok(NULL, "\n")) {
        uint64_t desde, hasta;
        sscanf(linea, "%" SCNx64 "-%" SCNx64, &desde, &hasta);
        if (desde >> 47)
            continue;
        for (uint64_t va = desde; va < hasta; va += 4096) {
            uint64_t ficha = 0;
            pread(fichas, &ficha, sizeof ficha, va / 4096 * 8);
            if (ficha >> 63 == 0)
                continue;
            paginas++;
            for (int nivel = 0; nivel < 4; nivel++) {
                uint64_t cual = va >> (21 + 9 * nivel);
                if (cual != ultima[nivel])
                    tablas[nivel]++;
                ultima[nivel] = cual;
            }
        }
    }
    // #endregion contar
    printf("páginas en la RAM: %" PRIu64 "\n", paginas);
    printf("PML4: %" PRIu64 ", PDPT: %" PRIu64 ", PD: %" PRIu64 ", PT: %" PRIu64 "\n",
           tablas[3], tablas[2], tablas[1], tablas[0]);
    printf("PT, PD y PDPT ocupan %" PRIu64 " KiB\n", 4 * (tablas[0] + tablas[1] + tablas[2]));
    printf("VmPTE, según Linux:  %ld KiB\n", segun_linux);
    return 0;
}
