#include <stdio.h>
#include <stdlib.h>

int main() {
    int *casillas = malloc(4 * sizeof *casillas);
    for (int i = 0; i <= 4; i++)
        casillas[i] = i;
    puts("fin");
}
