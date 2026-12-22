#include <fcntl.h>
#include <stdio.h>
#include <sys/mman.h>
#include <unistd.h>

int main(int argc, char *argv[]) {
    char primero;
    for (int i = 1; i < argc; i++) {
        int fd = open(argv[i], O_RDONLY);
        ssize_t n = read(fd, &primero, 1);
        printf("%s: read devuelve %zd; ", argv[i], n);
        fflush(stdout);
        char *p = mmap(NULL, 1, PROT_READ, MAP_SHARED, fd, 0);
        if (p == MAP_FAILED) {
            perror("mmap");
        } else {
            printf("mmap funciona\n");
        }
        close(fd);
    }
}
