// Lee cuentas como `7 % -3`, una por línea, y escribe lo que sale de cada una.
#include "cuentas.h"
#include <inttypes.h>
#include <stdio.h>

int main(void) {
    setvbuf(stdout, NULL, _IOLBF, 0);  // si el programa muere, que se vea lo anterior
    int64_t a, b;
    char signo;
    while (scanf("%" SCNd64 " %c %" SCNd64, &a, &signo, &b) == 3) {
        cuenta c = opera(signo, a, b);
        if (c.fallo) puts(c.fallo);
        else printf("%" PRId64 "\n", c.valor);
    }
}
