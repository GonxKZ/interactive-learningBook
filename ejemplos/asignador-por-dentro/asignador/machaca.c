#include "asignador.h"
#include <string.h>

// region: main
int main(void) {
    iniciar(4096);
    char *a = pedir(24);
    pedir(24);
    pintar("antes  ");
    strcpy(a, "veinticuatro caracteres.");
    pintar("después");
}
// endregion
