#include <limits.h>
#include <stddef.h>

struct canal {
    int numero;
};

int hay_siguiente(int n) {
    return n < INT_MAX;
}

int abrir(struct canal *c) {
    if (!c)
        return -1;
    return c->numero;
}

int cabe(char *bufer, char *fin, size_t largo) {
    return largo <= (size_t)(fin - bufer);
}
