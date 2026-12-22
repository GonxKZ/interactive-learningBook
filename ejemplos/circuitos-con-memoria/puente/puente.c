#include <stdio.h>

int siguiente[4][4] = {
    {0, 1, 0, 1},
    {2, 2, 2, 2},
    {2, 2, 3, 3},
    {0, 0, 0, 0},
};

int main(void) {
    int distintas = 0;
    for (int estado = 0; estado < 4; estado++)
        for (int coches = 0; coches < 4; coches++) {
            int e1 = estado >> 1, e0 = estado & 1;
            int pueblo = coches >> 1, molino = coches & 1;
            int d1 = e1 ^ e0;
            int d0 = (e1 ? pueblo : molino) & !e0;
            if (2 * d1 + d0 != siguiente[estado][coches]) distintas++;
        }
    printf("diferencias con la tabla: %d de 16\n", distintas);
    return 0;
}
