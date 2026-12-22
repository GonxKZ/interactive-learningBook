#include <fcntl.h>
#include <stdio.h>
#include <sys/stat.h>
#include <unistd.h>

int main() {
    int fd = open("hueco.dat", O_RDWR | O_CREAT | O_TRUNC, 0644);
    lseek(fd, 100'000'000, SEEK_SET);
    if (write(fd, "x", 1) < 0) perror("write");

    struct stat datos;
    fstat(fd, &datos);
    printf("tamaño: %ld bytes\n", datos.st_size);
    printf("en el disco: %ld bytes\n", datos.st_blocks * 512);

    char medio = '?';
    if (pread(fd, &medio, 1, 50'000'000) < 0) perror("pread");
    printf("byte 50 000 000: %d\n", medio);
}
