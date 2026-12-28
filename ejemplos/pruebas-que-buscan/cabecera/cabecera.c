#include "cabecera.h"
#include <stdlib.h>
#include <string.h>

typedef struct {
    const char *aqui, *fin;
} lector;

/** Si lo siguiente es `letra`, pasa a la que hay detrás. */
static bool sigue(lector *l, char letra) {
    if (l->aqui == l->fin || *l->aqui != letra) return false;
    l->aqui++;
    return true;
}

// region: parametros
/** Cuántos parámetros tiene una cabecera de L como `fn(a, b)`. Si no es una cabecera, -1. */
int parametros(const char *texto, size_t largo) {
    lector l = { texto, texto + largo };
    if (!sigue(&l, 'f')) return -1;
    if (!sigue(&l, 'n')) return -1;
    if (!sigue(&l, '(')) return -1;
    const char *cierra = memchr(l.aqui, ')', (size_t)(l.fin - l.aqui));
    if (cierra == NULL) return -1;

    // Lo que hay entre los paréntesis, sin los espacios del final.
    size_t n = (size_t)(cierra - l.aqui);
    char *lista = malloc(n + 1);
    memcpy(lista, l.aqui, n);
    while (lista[n - 1] == ' ') n--;
    lista[n] = '\0';

    int cuantos = n > 0;
    for (const char *c = lista; *c; c++) cuantos += *c == ',';
    free(lista);
    return cuantos;
}
// endregion
