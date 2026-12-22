#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>
#include <sys/stat.h>
#include <unistd.h>

enum { PAGINA = 4096 };

// region: mirar
static void mirar(const char *ruta) {
    struct stat datos;
    int fd = open(ruta, O_RDONLY);
    if (fd < 0 || fstat(fd, &datos) != 0) {
        perror(ruta);
        return;
    }
    size_t paginas = (datos.st_size + PAGINA - 1) / PAGINA;
    unsigned char *esta = malloc(paginas);
    void *p = mmap(NULL, datos.st_size, PROT_READ, MAP_SHARED, fd, 0);
    if (p == MAP_FAILED || mincore(p, datos.st_size, esta) != 0) {
        perror(ruta);
    } else {
        size_t dentro = 0;
        for (size_t i = 0; i < paginas; i++) {
            dentro += esta[i] & 1;
        }
        printf("%s: %zu de %zu páginas\n", ruta, dentro, paginas);
        munmap(p, datos.st_size);
    }
    free(esta);
    close(fd);
}
// endregion

int main(int argc, char *argv[]) {
    for (int i = 1; i < argc; i++) {
        mirar(argv[i]);
    }
}
