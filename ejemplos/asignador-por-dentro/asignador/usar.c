#include "asignador.h"

// region: main
int main(void) {
    iniciar(4096);
    pintar("recién hecho      ");
    char *a = pedir(100), *b = pedir(100), *c = pedir(100);
    pintar("tres de 100       ");
    liberar(b);
    pintar("sin el de en medio");
    char *d = pedir(40);
    pintar("uno de 40         ");
    liberar(a);
    pintar("sin el primero    ");
    liberar(d);
    pintar("sin el de 40      ");
    liberar(c);
    pintar("sin nada          ");
}
// endregion
