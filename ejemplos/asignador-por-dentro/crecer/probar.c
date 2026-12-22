#include "asignador.h"
#include <stdio.h>
#include <string.h>

// region: main
int main(void) {
    iniciar(1024);
    char *a = pedir(24);
    strcpy(a, "sigo aquí");
    pintar("al empezar      ");

    char *b = crecer(a, 100);
    pintar("crecer hasta 100");
    printf("%s, %s\n", b == a ? "en su sitio" : "se ha mudado", b);

    pedir(24);
    char *c = crecer(b, 200);
    pintar("crecer hasta 200");
    printf("%s, %s\n", c == b ? "en su sitio" : "se ha mudado", c);
}
// endregion
