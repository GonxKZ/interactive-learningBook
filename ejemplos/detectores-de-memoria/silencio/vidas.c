#include <stdlib.h>
#include <unistd.h>

int main() {
    int *vidas = malloc(sizeof *vidas);
    int copia = *vidas;
    int total = copia + 1;

    if (total > 3)
        write(STDOUT_FILENO, "sigues jugando\n", 15);
    write(STDOUT_FILENO, &total, sizeof total);
    free(vidas);
}
