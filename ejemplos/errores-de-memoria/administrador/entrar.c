#include <stdio.h>
#include <string.h>

struct jugador {
    char apodo[24];
    int administrador;
};

int main(int argc, char *argv[]) {
    struct jugador j = {.administrador = 0};
    strcpy(j.apodo, argv[1]);
    if (j.administrador)
        puts("panel de administración");
    else
        puts("a jugar");
}
