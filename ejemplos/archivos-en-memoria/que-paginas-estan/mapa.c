#include <fcntl.h>
#include <stdio.h>
#include <sys/mman.h>
#include <unistd.h>

enum { PAGINA = 4096, PAGINAS = 64 };

// region: mapa
// Una letra por página del archivo: '#' si está en memoria, '.' si no.
static void mapa(int leida, unsigned char *p) {
    unsigned char esta[PAGINAS];
    usleep(20000); // deja acabar lo que el disco tenga a medias
    mincore(p, PAGINAS * PAGINA, esta);
    printf("%2d ", leida);
    for (int i = 0; i < PAGINAS; i++) {
        putchar(esta[i] & 1 ? '#' : '.');
    }
    putchar('\n');
}
// endregion

int main(void) {
    int leer[] = {0, 1, 2, 3, 4, 5, 50};
    int cuantas = sizeof leer / sizeof leer[0];
    char c;
    int fd = open("datos", O_RDONLY);
    unsigned char *p = mmap(NULL, PAGINAS * PAGINA, PROT_READ, MAP_SHARED, fd, 0);

    // region: leer
    for (int i = 0; i < cuantas; i++) {
        if (pread(fd, &c, 1, leer[i] * PAGINA) != 1) return 1; // un solo byte
        mapa(leer[i], p);
    }
    // endregion
}
