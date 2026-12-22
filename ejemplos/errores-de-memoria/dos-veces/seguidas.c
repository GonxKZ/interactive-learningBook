#include <stdlib.h>

int main(int argc, char *argv[]) {
    char *nota = malloc(atoi(argv[1]));
    free(nota);
    free(nota);
}
