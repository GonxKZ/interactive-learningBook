#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>

static int quedan;

// Después de cada llamada al sistema, el proceso puede morir.
static void hecho(void) {
    if (--quedan == 0) _exit(0);
}

static void escribir(const char *ruta) {
    int fd = open(ruta, O_WRONLY | O_CREAT | O_TRUNC, 0644);
    hecho();
    write(fd, "texto ", 6);
    hecho();
    write(fd, "nuevo\n", 6);
    hecho();
    close(fd);
    hecho();
}

int main(int argc, char **argv) {
    if (argc != 3) return 2;
    quedan = atoi(argv[2]);
    if (strcmp(argv[1], "encima") == 0) {
        escribir("diario.txt");
    } else {
        escribir("diario.tmp");
        rename("diario.tmp", "diario.txt");
        hecho();
    }
}
