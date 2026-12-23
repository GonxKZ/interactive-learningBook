#include <fcntl.h>
#include <stdio.h>
#include <sys/stat.h>
#include <unistd.h>

int main(int argc, char **argv) {
    for (int i = 1; i < argc; i++) {
        struct stat datos;
        char letras[4096];
        int fd = open(argv[i], O_RDONLY);
        if (fd < 0 || fstat(fd, &datos) < 0) {
            perror(argv[i]);
            continue;
        }
        long leidos = read(fd, letras, sizeof letras);
        printf("%s\n  tamaño según el inodo: %ld; bytes leídos: %ld\n", argv[i], datos.st_size, leidos);
        close(fd);
    }
}
