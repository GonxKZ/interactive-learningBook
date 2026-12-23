#include <fcntl.h>
#include <stdio.h>
#include <sys/mman.h>
#include <sys/stat.h>
#include <unistd.h>

enum { PAGINA = 4096 };

int main(void) {
    struct stat datos;
    char c = '-';
    int fd = open("nota", O_RDWR | O_CREAT | O_TRUNC, 0600);
    if (ftruncate(fd, 5000) != 0) return 1; // un archivo de 5000 ceros

    // region: escrituras
    char *p = mmap(NULL, 3 * PAGINA, PROT_READ | PROT_WRITE, MAP_SHARED, fd, 0);

    p[4999] = 'a'; // el último byte del archivo
    p[5000] = 'b'; // el siguiente, en la misma página
    fstat(fd, &datos);
    fprintf(stderr, "el archivo mide %ld bytes\n", (long)datos.st_size);
    fprintf(stderr, "pread en 5000 devuelve %zd\n", pread(fd, &c, 1, 5000));

    fprintf(stderr, "voy a escribir en la tercera página\n");
    p[2 * PAGINA] = 'c';
    fprintf(stderr, "escrito\n");
    // endregion
}
