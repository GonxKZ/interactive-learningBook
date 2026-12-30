#include <string.h>

void pedir_clave(char *donde, size_t cuanto);
void entrar(const char *clave);

void con_memset(void) {
    char clave[32];
    pedir_clave(clave, sizeof clave);
    entrar(clave);
    memset(clave, 0, sizeof clave);
}

void con_memset_explicit(void) {
    char clave[32];
    pedir_clave(clave, sizeof clave);
    entrar(clave);
    memset_explicit(clave, 0, sizeof clave);
}
