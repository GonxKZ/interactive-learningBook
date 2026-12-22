#include <fcntl.h>
#include <stdio.h>
#include <sys/stat.h>
#include <unistd.h>

static void ficha(int fd, const char *cuando) {
    struct stat datos;
    if (fstat(fd, &datos) == 0) {
        printf("%s: nombres %lu, bytes %ld\n", cuando, datos.st_nlink, datos.st_size);
    }
}

int main() {
    int fd = open("registro.txt", O_RDWR | O_CREAT, 0644);
    dprintf(fd, "primera linea\n");
    ficha(fd, "antes de borrarlo");

    unlink("registro.txt");
    ficha(fd, "después de borrarlo");

    dprintf(fd, "segunda linea\n");
    ficha(fd, "después de escribir más");

    char texto[64] = {0};
    if (pread(fd, texto, sizeof texto - 1, 0) > 0) printf("%s", texto);

    char ruta[32], destino[64] = {0};
    snprintf(ruta, sizeof ruta, "/proc/self/fd/%d", fd);
    if (readlink(ruta, destino, sizeof destino - 1) > 0) printf("%s\n", destino);
}
