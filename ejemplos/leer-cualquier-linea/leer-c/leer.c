#include <signal.h>
#include <stdio.h>
#include <stdlib.h>

void (*signal(int sig, void (*func)(int)))(int);

typedef void Atiende(int);
_Static_assert(_Generic(&signal, Atiende *(*)(int, Atiende *): 1), "signal");

static int compara(void const *a, void const *b) {
    int const *x = a, *y = b;
    return (*x > *y) - (*x < *y);
}

int main(void) {
    int notas[] = {7, 3, 9, 5};
    qsort(notas, 4, sizeof *notas, compara);
    int const *const fijas = notas;
    int cual = 5;
    int *esta = bsearch(&cual, fijas, 4, sizeof *fijas, compara);
    *esta = 10;
    printf("%d %d %d %d\n", notas[0], notas[1], notas[2], notas[3]);
}
