#include <fcntl.h>
#include <stdio.h>
#include <string.h>
#include <unistd.h>

int main(int argc, char **argv) {
    FILE *salida = fopen("/dev/null", "w");
    int directo = open("/dev/null", O_WRONLY);
    bool guardando = argc > 1 && strcmp(argv[1], "guardando") == 0;
    for (int i = 0; i < 1000000; i++) {
        if (guardando) fputc('a', salida); // a un trozo de memoria del programa
        else write(directo, "a", 1);       // al núcleo, de una en una
    }
    fclose(salida);
}
