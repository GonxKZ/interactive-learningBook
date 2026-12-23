#include <stdlib.h>

enum { CUANTOS = 400000, MIDE = 240 };

void llenar_y_vaciar(char **bloques) {
    free(malloc(1));
    for (int i = 0; i < CUANTOS; i++) bloques[i] = malloc(MIDE);
    for (int i = 0; i < CUANTOS; i++) free(bloques[i]);
}
