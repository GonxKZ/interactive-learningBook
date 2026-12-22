#include <stddef.h>

struct arena {
    struct arena *siguiente;
    char *limite;
    char *disponible;
};

extern struct arena *actual;
void *saltar_de_bloque(size_t n);

void *pedir_48_bytes(void) {
    char *p = actual->disponible;
    if ((actual->disponible += 48) > actual->limite) return saltar_de_bloque(48);
    return p;
}
