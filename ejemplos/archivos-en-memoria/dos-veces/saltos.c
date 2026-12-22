#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <time.h>
#include <unistd.h>

enum { PAGINA = 4096, PAGINAS = 32768, LECTURAS = 2000 };

static double microsegundos(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e6 + t.tv_nsec / 1e3;
}

int main(void) {
    char buf[PAGINA];
    int fd = open("datos", O_RDONLY);
    for (int vuelta = 1; vuelta <= 2; vuelta++) {
        srand(7); // la misma semilla en las dos vueltas: las mismas páginas
        double antes = microsegundos();
        for (int i = 0; i < LECTURAS; i++) {
            off_t donde = (off_t)(rand() % PAGINAS) * PAGINA;
            if (pread(fd, buf, sizeof buf, donde) != PAGINA) return 1;
        }
        double cada_una = (microsegundos() - antes) / LECTURAS;
        printf("vuelta %d: %.1f microsegundos por lectura\n", vuelta, cada_una);
    }
}
