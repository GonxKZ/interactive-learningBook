#include <fcntl.h>
#include <stdio.h>
#include <sys/mman.h>
#include <unistd.h>

enum { PAGINA = 4096 };

int main(void) {
    int fd = open("nota", O_RDWR | O_CREAT | O_TRUNC, 0600);
    if (write(fd, "hola", 4) != 4) return 1;

    int leer_y_escribir = PROT_READ | PROT_WRITE;
    char *archivo = mmap(NULL, PAGINA, leer_y_escribir, MAP_SHARED, fd, 0);
    char *anonima = mmap(NULL, PAGINA, leer_y_escribir,
                         MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    // region: olvidar
    archivo[0] = 'b';
    anonima[0] = 'b';

    madvise(archivo, PAGINA, MADV_DONTNEED);
    madvise(anonima, PAGINA, MADV_DONTNEED);
    printf("archivo[0] vale %d; anonima[0] vale %d\n", archivo[0], anonima[0]);
    // endregion
}
