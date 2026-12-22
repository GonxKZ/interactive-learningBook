#include <fcntl.h>
#include <stdio.h>
#include <string.h>
#include <sys/wait.h>
#include <unistd.h>

enum { TAMANO = 4096, VECES = 50000 };

static void escribir(const char *ruta, char letra) {
    char trozo[TAMANO / 4];
    memset(trozo, letra, sizeof trozo);
    int fd = open(ruta, O_WRONLY | O_CREAT | O_TRUNC, 0644);
    for (int i = 0; i < 4; i++) write(fd, trozo, sizeof trozo);
    close(fd);
}

int main(int argc, char **) {
    bool renombrar = argc > 1;
    escribir("documento", 'a');
    if (fork() == 0) {
        for (int i = 0; i < VECES; i++) {
            char letra = 'a' + i % 26;
            escribir(renombrar ? "nuevo" : "documento", letra);
            if (renombrar) rename("nuevo", "documento");
        }
        _exit(0);
    }

    int enteros = 0, vacios = 0, cortados = 0;
    while (waitpid(-1, nullptr, WNOHANG) == 0) {
        char contenido[TAMANO];
        int fd = open("documento", O_RDONLY);
        ssize_t leidos = 0, n;
        while ((n = read(fd, contenido + leidos, TAMANO - leidos)) > 0) leidos += n;
        close(fd);
        if (leidos == TAMANO) enteros++;
        else if (leidos == 0) vacios++;
        else cortados++;
    }
    printf("leído entero %d veces, vacío %d, cortado %d\n", enteros, vacios, cortados);
}
