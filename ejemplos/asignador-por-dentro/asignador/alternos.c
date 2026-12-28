#include "asignador.h"
#include <stdio.h>

enum { CUANTOS = 2000 };

// region: main
int main(void) {
    static char *p[CUANTOS];
    iniciar(1 << 16);
    int n = 0;
    while (n < CUANTOS && (p[n] = pedir(56)) != nullptr) n++;
    int libres = 0;
    for (int i = 0; i + 1 < n; i += 2, libres++) liberar(p[i]);
    printf("caben %d bloques, y se liberan %d\n", n, libres);
    printf("quedan libres %d bytes\n", libres * 64);
    printf("pedir(100) %s\n", pedir(100) == nullptr ? "no encuentra sitio" : "encuentra sitio");
}
// endregion
