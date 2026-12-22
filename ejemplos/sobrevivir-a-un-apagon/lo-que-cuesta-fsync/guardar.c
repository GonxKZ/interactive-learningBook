#define _GNU_SOURCE
#include <fcntl.h>
#include <stdio.h>
#include <string.h>
#include <time.h>
#include <unistd.h>

enum { VECES = 200 };

static double ahora_us(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e6 + t.tv_nsec / 1e3;
}

int main(void) {
    char linea[100];
    memset(linea, 'x', sizeof linea);
    for (int cada = 0; cada <= VECES; cada = cada == 0 ? 1 : cada * 10) {
        int fd = open("registro", O_WRONLY | O_CREAT | O_TRUNC, 0644);
        fsync(fd);
        double empieza = ahora_us();
        for (int i = 1; i <= VECES; i++) {
            write(fd, linea, sizeof linea);
            if (cada != 0 && i % cada == 0) fsync(fd);
        }
        double cada_una = (ahora_us() - empieza) / VECES;
        close(fd);
        if (cada == 0) printf("sin fsync:             %7.1f µs por línea\n", cada_una);
        else printf("fsync cada %3d líneas: %7.1f µs por línea\n", cada, cada_una);
    }
}
