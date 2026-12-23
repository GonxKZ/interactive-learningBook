#include "asignador.h"

// region: main
int main(void) {
    const enum politica cuales[] = {PRIMERO_POR_DIRECCION, MEJOR, PEOR};
    const char *const nombres[] = {"primer ajuste", "mejor ajuste ", "peor ajuste  "};
    for (int i = 0; i < 3; i++) {
        iniciar(1024, cuales[i]);
        char *a = pedir(230);
        pedir(24);
        char *b = pedir(160);
        pedir(24);
        liberar(a);
        liberar(b);
        if (i == 0) pintar("los huecos   ");
        pedir(150);
        pintar(nombres[i]);
    }
}
// endregion
