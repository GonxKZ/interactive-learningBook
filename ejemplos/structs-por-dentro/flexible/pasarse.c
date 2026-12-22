#include <stdlib.h>

struct notas {
    int cuantas;
    int nota[] __attribute__((counted_by(cuantas)));
};

int main(void) {
    struct notas *n = malloc(sizeof *n + 4 * sizeof n->nota[0]);
    if (n == nullptr) return 1;
    n->cuantas = 4;
    for (int i = 0; i <= n->cuantas; i++) n->nota[i] = 5;
    free(n);
}
