// Pregunta a Linux cuántas tablas gasta para llegar a unas páginas.
//
// Lee casos por la entrada, uno por línea: cuántas páginas y el número de cada una, que es su dirección entre 4096.
// Para cada caso pone esas páginas en su propio espacio, escribe un byte en cada una y mira cuánto ha crecido
// `VmPTE`. Contesta cuántas tablas son. Esa cuenta no incluye la primera, que Linux no apunta ahí.
#include <err.h>
#include <fcntl.h>
#include <inttypes.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <sys/prctl.h>
#include <unistd.h>

static long kib_de_tablas(void) {
    char texto[8192];
    int f = open("/proc/self/status", O_RDONLY);
    ssize_t n = read(f, texto, sizeof texto - 1);
    close(f);
    if (n <= 0) err(1, "status");
    texto[n] = '\0';
    const char *linea = strstr(texto, "VmPTE:");
    if (linea == NULL) errx(1, "no está VmPTE");
    return strtol(linea + 6, NULL, 10);
}

static void *donde(uint64_t pagina) { return (void *)(uintptr_t)(pagina * 4096); }

int main(void) {
    static uint64_t paginas[4096];
    int cuantas;
    prctl(PR_SET_THP_DISABLE, 1, 0, 0, 0);
    while (scanf("%d", &cuantas) == 1) {
        if (cuantas < 0 || cuantas > 4096) errx(1, "caso roto");
        for (int i = 0; i < cuantas; i++)
            if (scanf("%" SCNu64, &paginas[i]) != 1) errx(1, "caso roto");
        long antes = kib_de_tablas();
        for (int i = 0; i < cuantas; i++) {
            char *p = mmap(donde(paginas[i]), 4096, PROT_READ | PROT_WRITE,
                           MAP_PRIVATE | MAP_ANONYMOUS | MAP_FIXED_NOREPLACE, -1, 0);
            if (p == MAP_FAILED) err(1, "la página %" PRIu64, paginas[i]);
            *p = 1;
        }
        long despues = kib_de_tablas();
        for (int i = 0; i < cuantas; i++) munmap(donde(paginas[i]), 4096);
        if (kib_de_tablas() != antes) errx(1, "Linux no ha liberado las tablas");
        printf("%ld\n", (despues - antes) / 4);
    }
    return 0;
}
